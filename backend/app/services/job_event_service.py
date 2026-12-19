import asyncio
import json
import logging
import time

from typing import AsyncIterator
from uuid import UUID

from app.database.session import SessionLocal

from app.models.enums import JobStatus

from app.repositories.job_repository import (
    GenerationJobRepository
)

from app.ai.streaming_buffer import text_stream_buffer


logger = logging.getLogger(__name__)


class JobEventService:

    TERMINAL_STATUSES = {
        JobStatus.COMPLETED.value,
        JobStatus.FAILED.value,
        JobStatus.CANCELLED.value
    }

    def __init__(
        self,
        poll_interval: float = 1.0,
        heartbeat_interval: float = 15.0,
        session_factory=SessionLocal
    ):

        self.poll_interval = poll_interval
        self.heartbeat_interval = heartbeat_interval
        self.session_factory = session_factory

        self.text_interval = 0.15

    # Retrieve current generation job state
    def get_snapshot(
        self,
        job_id: UUID,
        user_id: UUID
    ) -> dict | None:

        with self.session_factory() as db:

            repository = GenerationJobRepository(db)

            job = repository.find_owned_job(
                job_id=job_id,
                user_id=user_id
            )

            if not job:
                return None

            return {
                "job_id": str(job.id),

                "status": job.status.value,

                "type": (
                    job.type.value
                    if job.type is not None
                    else None
                ),

                "output_message_id": (
                    str(job.output_message_id)
                    if job.output_message_id is not None
                    else None
                ),

                "error_message": job.error_message,

                "started_at": (
                    job.started_at.isoformat()
                    if job.started_at is not None
                    else None
                ),

                "completed_at": (
                    job.completed_at.isoformat()
                    if job.completed_at is not None
                    else None
                )
            }

    # Format data according to the SSE protocol
    @staticmethod
    def _format_event(
        event: str,
        data: dict
    ) -> str:

        return (
            f"event: {event}\n"
            f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
        )

    # Stream job status and generated text
    async def stream(
        self,
        job_id: UUID,
        user_id: UUID,
        initial_snapshot: dict
    ) -> AsyncIterator[str]:

        snapshot = initial_snapshot

        last_text = ""

        # Send initial job status immediately
        yield self._format_event(
            event="status",
            data=snapshot
        )

        last_event_at = time.monotonic()

        next_status_check = (
            time.monotonic() + self.poll_interval
        )

        try:

            while snapshot["status"] not in self.TERMINAL_STATUSES:

                # Calculate the time until the next database check
                remaining = max(
                    0.0,
                    next_status_check - time.monotonic()
                )

                # Check streamed text more frequently than database
                await asyncio.sleep(
                    min(
                        self.text_interval,
                        remaining
                    )
                )

                # 1. Retrieve partial generated text
                current_text = text_stream_buffer.get_text(
                    job_id
                )

                # 2. Send a text event when the content changes
                if (
                    current_text
                    and current_text != last_text
                ):

                    last_text = current_text

                    yield self._format_event(
                        event="text",
                        data={
                            "job_id": str(job_id),
                            "text": current_text
                        }
                    )

                    last_event_at = time.monotonic()

                # 3. Check PostgreSQL job status periodically
                if time.monotonic() >= next_status_check:

                    updated_snapshot = await asyncio.to_thread(
                        self.get_snapshot,
                        job_id,
                        user_id
                    )

                    next_status_check = (
                        time.monotonic()
                        + self.poll_interval
                    )

                    # Job no longer exists or access is denied
                    if updated_snapshot is None:

                        yield self._format_event(
                            event="stream_error",
                            data={
                                "detail": (
                                    "Generation job not found."
                                )
                            }
                        )

                        return

                    # 4. Send changed job status
                    if updated_snapshot != snapshot:

                        snapshot = updated_snapshot

                        yield self._format_event(
                            event="status",
                            data=snapshot
                        )

                        last_event_at = time.monotonic()

                    # 5. Close stream after terminal status
                    if (
                        snapshot["status"]
                        in self.TERMINAL_STATUSES
                    ):

                        return

                # 6. Keep idle HTTP connections active
                if (
                    time.monotonic() - last_event_at
                    >= self.heartbeat_interval
                ):

                    yield ": heartbeat\n\n"

                    last_event_at = time.monotonic()

        except asyncio.CancelledError:

            # Client disconnected from the SSE endpoint
            logger.debug(
                "Job event stream disconnected: %s",
                job_id
            )

            raise

        except Exception:

            # Handle unexpected streaming failures
            logger.exception(
                "Job event stream failed: %s",
                job_id
            )

            yield self._format_event(
                event="stream_error",
                data={
                    "detail": (
                        "Unable to retrieve generation updates."
                    )
                }
            )