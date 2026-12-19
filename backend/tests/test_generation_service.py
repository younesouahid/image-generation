from pathlib import Path
from unittest.mock import Mock
from uuid import uuid4

import app.models

from app.database.session import SessionLocal

from app.ai.engines.qwen_image import ImageResult
from app.ai.orchestrator import OrchestrationResult

from app.models.user import User
from app.models.settings import UserSettings
from app.models.chat import Chat
from app.models.generation_job import GenerationJob

from app.models.enums import (
    ChatMode,
    MessageType,
    MessageRole,
    JobStatus,
    JobType
)

from app.schemas.message import MessageCreate

from app.services.message_service import MessageService
from app.services.generation_service import GenerationService


def test_generation_service():

    db = SessionLocal()
    user_id = None

    try:

        unique_id = uuid4().hex[:12]

        user = User(
            username=f"test_{unique_id}",
            email=f"test_{unique_id}@example.invalid",
            password_hash="test-only"
        )

        db.add(user)
        db.flush()

        user_id = user.id

        settings = UserSettings(user_id=user_id)

        chat = Chat(
            user_id=user_id,
            title="Generation service test",
            mode=ChatMode.AUTO
        )

        db.add_all([settings, chat])
        db.commit()

        chat_id = chat.id

        message_service = MessageService(db)

        orchestrator = Mock()

        generation_service = GenerationService(
            orchestrator=orchestrator
        )

        # Test 1: Chat generation
        accepted = message_service.create_message(
            chat_id=chat_id,
            user_id=user_id,
            data=MessageCreate(
                content="Hello Qwen"
            )
        )

        orchestrator.process.return_value = (
            OrchestrationResult(
                intent=ChatMode.CHAT,
                message_type=MessageType.TEXT,
                content="Hello! How can I help you?",
                model_used="Qwen2.5-1.5B-Instruct"
            )
        )

        generation_service.process_job(
            accepted.job_id
        )

        db.expire_all()

        job = db.get(
            GenerationJob,
            accepted.job_id
        )

        assert job.status == JobStatus.COMPLETED
        assert job.type == JobType.CHAT
        assert job.started_at is not None
        assert job.completed_at is not None

        assert job.output_message.role == (
            MessageRole.ASSISTANT
        )

        assert job.output_message.content == (
            "Hello! How can I help you?"
        )

        assert job.output_message.parent_message_id == (
            accepted.message_id
        )

        print("Chat generation persistence: PASSED")

        # Test 2: Prevent reprocessing completed jobs
        result = generation_service.process_job(
            accepted.job_id
        )

        assert result is None

        print("Duplicate job processing protection: PASSED")

        # Test 3: Image generation
        accepted = message_service.create_message(
            chat_id=chat_id,
            user_id=user_id,
            data=MessageCreate(
                content="A futuristic Moroccan city",
                mode=ChatMode.IMAGE
            )
        )

        file_path = f"images/{uuid4().hex}.png"

        orchestrator.process.return_value = (
            OrchestrationResult(
                intent=ChatMode.IMAGE,
                message_type=MessageType.MIXED,
                content="Your image is ready.",
                model_used="Qwen-Image-2.1-Turbo-Q4_K",
                original_prompt="A futuristic Moroccan city",
                enhanced_prompt=(
                    "A futuristic Moroccan city at sunset"
                ),
                generation_prompt=(
                    "A futuristic Moroccan city at sunset"
                ),
                image=ImageResult(
                    file_path=file_path,
                    absolute_path=Path(file_path).resolve(),
                    width=512,
                    height=512,
                    seed=42,
                    generation_time=43.0,
                    model_name="Qwen-Image-2.1-Turbo-Q4_K"
                )
            )
        )

        generation_service.process_job(
            accepted.job_id
        )

        db.expire_all()

        job = db.get(
            GenerationJob,
            accepted.job_id
        )

        assert job.status == JobStatus.COMPLETED
        assert job.type == JobType.IMAGE

        images = job.output_message.images

        assert len(images) == 1
        assert images[0].file_path == file_path
        assert images[0].seed == 42

        print("Image metadata persistence: PASSED")

        # Test 4: Generation failure
        accepted = message_service.create_message(
            chat_id=chat_id,
            user_id=user_id,
            data=MessageCreate(
                content="Generate another image"
            )
        )

        orchestrator.process.side_effect = RuntimeError(
            "Simulated AI generation failure"
        )

        generation_service.process_job(
            accepted.job_id
        )

        db.expire_all()

        job = db.get(
            GenerationJob,
            accepted.job_id
        )

        assert job.status == JobStatus.FAILED
        assert job.error_message is not None
        assert job.completed_at is not None
        assert job.output_message_id is None

        print("Generation failure handling: PASSED")

        print()
        print("All Generation Service tests passed!")

    finally:

        db.rollback()

        try:

            if user_id is not None:

                test_user = db.get(User, user_id)

                if test_user is not None:

                    db.delete(test_user)
                    db.commit()

        finally:

            db.close()


if __name__ == "__main__":
    test_generation_service()