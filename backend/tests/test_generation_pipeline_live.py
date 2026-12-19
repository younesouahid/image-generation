import argparse

from uuid import UUID

import app.models

from app.core.config import get_settings
from app.database.session import SessionLocal

from app.ai.model_manager import get_model_manager

from app.models.enums import JobStatus, JobType
from app.models.generation_job import GenerationJob

from app.services.generation_service import (
    get_generation_service
)


def test_live(
    job_id: UUID,
    expected_type: str | None = None
):

    manager = get_model_manager()
    service = get_generation_service()

    try:

        print("\n========== GENERATION TEST ==========\n")

        print(f"Processing job: {job_id}")

        # Process the queued job
        processed_id = service.process_job(job_id)

        if processed_id is None:

            raise RuntimeError(
                "Job does not exist or is not queued."
            )

        with SessionLocal() as db:

            job = db.get(
                GenerationJob,
                job_id
            )

            if not job:
                raise RuntimeError("Job no longer exists.")

            print("\n========== JOB RESULT ==========\n")

            print("Job ID:", job.id)
            print("Job type:", job.type)
            print("Status:", job.status.value)
            print("Started at:", job.started_at)
            print("Completed at:", job.completed_at)

            # Verify successful generation
            if job.status != JobStatus.COMPLETED:

                raise RuntimeError(
                    f"Generation failed: {job.error_message}"
                )

            # Verify that the correct intent was detected
            if expected_type is not None:

                actual_type = (
                    job.type.value
                    if job.type is not None
                    else None
                )

                assert actual_type == expected_type, (
                    f"Expected job type {expected_type}, "
                    f"but received {actual_type}"
                )

                print(
                    f"Intent validation: PASSED "
                    f"({actual_type})"
                )

            # Retrieve assistant message
            message = job.output_message

            assert message is not None, (
                "Assistant message was not created."
            )

            # Verify that IMAGE jobs contain generated images
            if job.type == JobType.IMAGE:

                assert len(message.images) > 0, (
                    "IMAGE job completed without "
                    "a generated image."
                )

            print("\n========== ASSISTANT MESSAGE ==========\n")

            print("Message ID:", message.id)
            print("Role:", message.role.value)
            print("Type:", message.type.value)
            print("Content:", message.content)
            print("Model used:", message.model_used)

            # Verify generated images
            for image in message.images:

                print("\n========== GENERATED IMAGE ==========\n")

                print("Image ID:", image.id)
                print("File path:", image.file_path)
                print("Original prompt:", image.original_prompt)
                print("Enhanced prompt:", image.enhanced_prompt)
                print("Width:", image.width)
                print("Height:", image.height)
                print("Seed:", image.seed)
                print(
                    "Generation time:",
                    image.generation_time
                )

                absolute_path = (
                    get_settings().outputs_path
                    / image.file_path
                )

                assert absolute_path.is_file(), (
                    f"Image file not found: {absolute_path}"
                )

                print("Absolute path:", absolute_path)
                print("Image file verified successfully.")

            print("\nEnd-to-end generation test passed!")

    finally:

        manager.shutdown()


if __name__ == "__main__":

    parser = argparse.ArgumentParser(
        description="Test the complete AI generation pipeline."
    )

    parser.add_argument(
        "job_id",
        type=UUID,
        help="UUID of the queued generation job"
    )

    parser.add_argument(
        "--expect",
        choices=["CHAT", "IMAGE"],
        default=None,
        help="Expected generation job type"
    )

    args = parser.parse_args()

    test_live(
        job_id=args.job_id,
        expected_type=args.expect
    )