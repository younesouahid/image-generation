import logging

from datetime import datetime, timezone
from threading import Event, Thread

from sqlalchemy import update

from app.database.session import SessionLocal

from app.models.enums import JobStatus
from app.models.generation_job import GenerationJob

from app.services.generation_service import GenerationService


logger = logging.getLogger(__name__)


class GenerationWorker:

    def __init__(
        self,
        generation_service: GenerationService,
        poll_interval: float = 1.0,
        session_factory=SessionLocal
    ):

        self.generation_service = generation_service

        self.poll_interval = poll_interval
        self.session_factory = session_factory

        self._stop_event = Event()

        self._thread: Thread | None = None

    @property
    def running(self) -> bool:

        return (
            self._thread is not None
            and self._thread.is_alive()
        )

    def start(self) -> None:

        if self.running:
            return

        # Recover jobs interrupted by a previous shutdown
        self._recover_interrupted_jobs()

        self._stop_event.clear()

        self._thread = Thread(
            target=self._run,
            name="generation-worker",
            daemon=False
        )

        self._thread.start()

        logger.info("Generation worker started.")

    def stop(self) -> None:

        self._stop_event.set()

        if self._thread is not None:

            self._thread.join()

            self._thread = None

        logger.info("Generation worker stopped.")

    def _run(self) -> None:

        logger.info("Generation worker is polling for jobs.")

        while not self._stop_event.is_set():

            try:

                job_id = (
                    self.generation_service.process_next_job()
                )

                # No queued jobs: wait before polling again
                if job_id is None:

                    self._stop_event.wait(
                        self.poll_interval
                    )

                else:

                    logger.info(
                        "Finished processing job %s.",
                        job_id
                    )

            except Exception:

                logger.exception(
                    "Unexpected generation worker error."
                )

                self._stop_event.wait(
                    self.poll_interval
                )

    def _recover_interrupted_jobs(self) -> None:

        with self.session_factory() as db:

            try:

                statement = (
                    update(GenerationJob)
                    .where(
                        GenerationJob.status
                        == JobStatus.PROCESSING
                    )
                    .values(
                        status=JobStatus.FAILED,
                        completed_at=datetime.now(
                            timezone.utc
                        ),
                        error_message=(
                            "Generation interrupted by "
                            "an application restart."
                        )
                    )
                )

                result = db.execute(statement)

                db.commit()

                logger.info(
                    "Recovered %s interrupted jobs.",
                    result.rowcount
                )

            except Exception:

                db.rollback()

                raise