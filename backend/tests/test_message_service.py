from uuid import uuid4

import app.models

from fastapi import HTTPException

from app.database.session import SessionLocal

from app.models.user import User
from app.models.settings import UserSettings
from app.models.chat import Chat
from app.models.generation_job import GenerationJob

from app.models.enums import (
    ChatMode,
    MessageRole,
    JobStatus,
    JobType
)

from app.schemas.message import MessageCreate
from app.services.message_service import MessageService


def test_message_service():

    db = SessionLocal()

    user_id = None

    try:

        # Prepare temporary test data
        unique_id = uuid4().hex[:12]

        user = User(
            username=f"test_{unique_id}",
            email=f"test_{unique_id}@example.invalid",
            password_hash="test-only"
        )

        db.add(user)
        db.flush()

        user_id = user.id

        settings = UserSettings(
            user_id=user_id,
            default_width=768,
            default_height=512,
            prompt_enhancement=True,
            max_new_tokens=256
        )

        chat = Chat(
            user_id=user_id,
            title="Message service test",
            mode=ChatMode.AUTO
        )

        db.add_all([settings, chat])
        db.commit()

        chat_id = chat.id

        service = MessageService(db)

        # Test 1: Create user message and generation job
        result = service.create_message(
            chat_id=chat_id,
            user_id=user_id,
            data=MessageCreate(
                content="Generate a futuristic Moroccan city",
                prompt_enhancement=False
            )
        )

        assert result.message_id is not None
        assert result.job_id is not None
        assert result.status == JobStatus.QUEUED

        print("Message and job creation: PASSED")

        # Test 2: Verify persisted settings
        job = db.get(
            GenerationJob,
            result.job_id
        )

        assert job.input_message_id == result.message_id
        assert job.requested_mode == ChatMode.AUTO
        assert job.type is None

        assert job.parameters["width"] == 768
        assert job.parameters["height"] == 512
        assert job.parameters["max_new_tokens"] == 256
        assert job.parameters["prompt_enhancement"] is False

        print("Generation parameters snapshot: PASSED")

        # Test 3: Retrieve conversation messages
        messages = service.get_messages(
            chat_id=chat_id,
            user_id=user_id
        )

        assert len(messages) == 1
        assert messages[0].role == MessageRole.USER

        print("Retrieve conversation messages: PASSED")

        # Test 4: Retrieve specific message
        message = service.get_message(
            message_id=result.message_id,
            user_id=user_id
        )

        assert message.content == (
            "Generate a futuristic Moroccan city"
        )

        print("Retrieve individual message: PASSED")

        # Test 5: Prevent duplicate active generation
        try:

            service.create_message(
                chat_id=chat_id,
                user_id=user_id,
                data=MessageCreate(content="Another request")
            )

            raise AssertionError("Expected HTTP 409")

        except HTTPException as exc:

            assert exc.status_code == 409

            print("Active job protection: PASSED")

        # Ensure rejected request did not create a message
        messages = service.get_messages(
            chat_id=chat_id,
            user_id=user_id
        )

        assert len(messages) == 1

        # Test 6: Reject unauthorized access
        try:

            service.get_messages(
                chat_id=chat_id,
                user_id=uuid4()
            )

            raise AssertionError("Expected HTTP 404")

        except HTTPException as exc:

            assert exc.status_code == 404

            print("Conversation ownership validation: PASSED")

        # Test 7: Allow new requests after job cancellation
        job = db.get(GenerationJob, result.job_id)

        job.status = JobStatus.CANCELLED

        db.commit()

        new_result = service.create_message(
            chat_id=chat_id,
            user_id=user_id,
            data=MessageCreate(
                content="A beautiful mountain landscape",
                mode=ChatMode.IMAGE,
                width=512,
                height=512
            )
        )

        new_job = db.get(
            GenerationJob,
            new_result.job_id
        )

        assert new_job.type == JobType.IMAGE
        assert new_job.parameters["width"] == 512

        print("Manual mode and parameter override: PASSED")

        print()
        print("All Message Service tests passed!")

    finally:

        db.rollback()

        # Remove temporary test records
        try:

            if user_id is not None:

                test_user = db.get(User, user_id)

                if test_user is not None:

                    db.delete(test_user)
                    db.commit()

        finally:

            db.close()


if __name__ == "__main__":
    test_message_service()