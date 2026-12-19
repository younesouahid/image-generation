import logging

from dataclasses import dataclass
from datetime import datetime, timezone
from uuid import UUID

from app.database.session import SessionLocal

from app.ai.context_builder import (
    ContextBuilder,
    ConversationContext
)

from app.ai.orchestrator import (
    AIOrchestrator,
    OrchestrationResult,
    get_orchestrator
)

from app.ai.streaming_buffer import text_stream_buffer

from app.models.enums import (
    ChatMode,
    JobType,
    JobStatus,
    MessageRole,
    MessageStatus
)

from app.models.message import Message
from app.models.image import Image

from app.repositories.job_repository import GenerationJobRepository
from app.repositories.message_repository import MessageRepository
from app.repositories.image_repository import ImageRepository


logger = logging.getLogger(__name__)


@dataclass
class GenerationTask:

    context: ConversationContext
    mode: ChatMode
    parameters: dict


class GenerationService:

    def __init__(
        self,
        orchestrator: AIOrchestrator,
        session_factory=SessionLocal
    ):

        self.orchestrator = orchestrator
        self.session_factory = session_factory

    # Process the oldest queued generation job
    def process_next_job(self) -> UUID | None:

        return self._run()

    # Process a specific generation job
    def process_job(
        self,
        job_id: UUID
    ) -> UUID | None:

        return self._run(job_id)

    # Main generation execution workflow
    def _run(
        self,
        job_id: UUID | None = None
    ) -> UUID | None:

        claimed_id = self._claim_job(job_id)

        if claimed_id is None:
            return None

        result = None

        try:

            # Prepare conversation context and parameters
            task = self._prepare_task(claimed_id)

            if task is None:
                return claimed_id

            parameters = task.parameters

            # Retrieve streaming preference
            streaming_enabled = parameters.get(
                "streaming_enabled",
                True
            )

            # Callback for generated text chunks
            def publish_chunk(chunk: str):

                text_stream_buffer.append(
                    job_id=claimed_id,
                    chunk=chunk
                )

            on_text_chunk = (
                publish_chunk
                if streaming_enabled
                else None
            )

            # Execute AI inference outside database sessions
            result = self.orchestrator.process(
                context=task.context,
                mode=task.mode,
                width=parameters.get("width", 512),
                height=parameters.get("height", 512),
                seed=parameters.get("seed"),
                prompt_enhancement=parameters.get(
                    "prompt_enhancement", True
                ),
                max_new_tokens=parameters.get(
                    "max_new_tokens", 512
                ),
                on_text_chunk=on_text_chunk
            )

            # Persist completed generation result
            saved = self._complete_job(
                job_id=claimed_id,
                result=result,
                parameters=parameters
            )

            # Remove generated image if result was not saved
            if not saved:

                self._discard_image(result)

        except Exception as exc:

            logger.exception(
                "Generation job %s failed.",
                claimed_id
            )

            # Mark the generation job as failed
            marked_failed = self._fail_job(
                job_id=claimed_id,
                error=exc
            )

            # Clean up unused generated image
            if marked_failed and result is not None:

                self._discard_image(result)

        finally:

            # Remove temporary streamed text
            text_stream_buffer.clear(claimed_id)

        return claimed_id

    # Claim a queued generation job
    def _claim_job(
        self,
        job_id: UUID | None = None
    ) -> UUID | None:

        with self.session_factory() as db:

            repository = GenerationJobRepository(db)

            if job_id is None:

                job = repository.find_next_queued()

            else:

                job = repository.find_by_id_for_update(
                    job_id
                )

            if (
                not job
                or job.status != JobStatus.QUEUED
            ):

                return None

            claimed_id = job.id

            job.status = JobStatus.PROCESSING

            job.started_at = datetime.now(timezone.utc)

            job.error_message = None

            repository.save(job)

            db.commit()

            return claimed_id

    # Prepare conversation context and generation parameters
    def _prepare_task(
        self,
        job_id: UUID
    ) -> GenerationTask | None:

        with self.session_factory() as db:

            job_repository = GenerationJobRepository(db)

            job = job_repository.find_by_id(job_id)

            if (
                not job
                or job.status != JobStatus.PROCESSING
            ):

                return None

            message = job.input_message

            context_builder = ContextBuilder(
                MessageRepository(db)
            )

            context = context_builder.build(
                chat_id=message.chat_id,
                user_id=message.chat.user_id,
                current_prompt=message.content or "",
                current_message_id=message.id
            )

            return GenerationTask(
                context=context,
                mode=job.requested_mode,
                parameters=dict(job.parameters)
            )

    # Persist assistant message and generated image metadata
    def _complete_job(
        self,
        job_id: UUID,
        result: OrchestrationResult,
        parameters: dict
    ) -> bool:

        with self.session_factory() as db:

            job_repository = GenerationJobRepository(db)
            message_repository = MessageRepository(db)
            image_repository = ImageRepository(db)

            job = job_repository.find_by_id_for_update(
                job_id
            )

            if (
                not job
                or job.status != JobStatus.PROCESSING
            ):

                return False

            try:

                # Create assistant message
                message = Message(
                    chat_id=job.input_message.chat_id,
                    parent_message_id=job.input_message_id,
                    role=MessageRole.ASSISTANT,
                    type=result.message_type,
                    content=result.content,
                    status=MessageStatus.COMPLETED,
                    model_used=result.model_used
                )

                message_repository.create(message)

                # Persist image metadata if an image was generated
                if result.image is not None:

                    generated_image = result.image

                    image = Image(
                        message_id=message.id,
                        file_path=generated_image.file_path,

                        original_prompt=(
                            result.original_prompt
                            or job.input_message.content
                        ),

                        enhanced_prompt=result.enhanced_prompt,

                        width=generated_image.width,
                        height=generated_image.height,

                        seed=generated_image.seed,

                        steps=parameters.get(
                            "steps", 8
                        ),

                        cfg_scale=parameters.get(
                            "cfg_scale", 1.0
                        ),

                        model_name=generated_image.model_name,

                        generation_time=(
                            generated_image.generation_time
                        )
                    )

                    image_repository.create(image)

                # Associate assistant message with generation job
                job.output_message_id = message.id

                # Resolve final generation type
                job.type = (
                    JobType.IMAGE
                    if result.intent == ChatMode.IMAGE
                    else JobType.CHAT
                )

                # Mark job as completed
                job.status = JobStatus.COMPLETED

                job.completed_at = datetime.now(timezone.utc)

                job.error_message = None

                job_repository.save(job)

                # Commit assistant message, image and job together
                db.commit()

                return True

            except Exception:

                db.rollback()

                raise

    # Handle generation failure
    def _fail_job(
        self,
        job_id: UUID,
        error: Exception
    ) -> bool:

        with self.session_factory() as db:

            repository = GenerationJobRepository(db)

            job = repository.find_by_id_for_update(
                job_id
            )

            if (
                not job
                or job.status != JobStatus.PROCESSING
            ):

                return False

            try:

                job.status = JobStatus.FAILED

                job.error_message = (
                    f"Generation failed ({type(error).__name__})."
                )

                job.completed_at = datetime.now(timezone.utc)

                repository.save(job)

                db.commit()

                return True

            except Exception:

                db.rollback()

                raise

    # Remove an unused generated image
    @staticmethod
    def _discard_image(
        result: OrchestrationResult
    ) -> None:

        if result.image is None:
            return

        try:

            result.image.absolute_path.unlink(
                missing_ok=True
            )

        except OSError:

            logger.warning(
                "Could not remove unused generated image.",
                exc_info=True
            )


# Generation Service factory
def get_generation_service() -> GenerationService:

    return GenerationService(
        orchestrator=get_orchestrator()
    )