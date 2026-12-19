from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.enums import (
    ChatMode,
    MessageRole,
    MessageType,
    MessageStatus,
    JobType,
    JobStatus
)

from app.models.message import Message
from app.models.generation_job import GenerationJob

from app.repositories.chat_repository import ChatRepository
from app.repositories.message_repository import MessageRepository
from app.repositories.settings_repository import SettingsRepository
from app.repositories.job_repository import GenerationJobRepository

from app.schemas.message import (
    MessageCreate,
    MessageAcceptedResponse
)


class MessageService:

    def __init__(self, db: Session):

        self.db = db

        self.chat_repository = ChatRepository(db)
        self.message_repository = MessageRepository(db)
        self.settings_repository = SettingsRepository(db)
        self.job_repository = GenerationJobRepository(db)

    def create_message(
        self,
        chat_id: UUID,
        user_id: UUID,
        data: MessageCreate
    ) -> MessageAcceptedResponse:

        try:

            # 1. Validate ownership and lock conversation
            chat = self.chat_repository.find_owned_chat_for_update(
                chat_id=chat_id,
                user_id=user_id
            )

            if not chat:

                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Conversation not found."
                )

            # 2. Prevent overlapping jobs in the same chat
            active_job = self.job_repository.find_active_by_chat(
                chat_id=chat_id
            )

            if active_job:

                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        "This conversation already has "
                        "an active generation job."
                    )
                )

            # 3. Retrieve user preferences
            user_settings = (
                self.settings_repository.find_by_user_id(user_id)
            )

            if not user_settings:

                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="User settings are missing."
                )

            # 4. Resolve requested mode
            requested_mode = (
                data.mode
                if data.mode is not None
                else chat.mode
            )

            # 5. Prepare generation parameters
            parameters = {
                "width": (
                    data.width
                    if data.width is not None
                    else user_settings.default_width
                ),
                "height": (
                    data.height
                    if data.height is not None
                    else user_settings.default_height
                ),
                "prompt_enhancement": (
                    data.prompt_enhancement
                    if data.prompt_enhancement is not None
                    else user_settings.prompt_enhancement
                ),
                "max_new_tokens": user_settings.max_new_tokens,
                "streaming_enabled": user_settings.streaming_enabled,
                "steps": 8,
                "cfg_scale": 1.0,
                "seed": None
            }

            # 6. Create user message
            message = Message(
                chat_id=chat_id,
                role=MessageRole.USER,
                type=MessageType.TEXT,
                content=data.content,
                status=MessageStatus.COMPLETED
            )

            self.message_repository.create(message)

            # 7. Resolve job type for manual modes
            job_type = None

            if requested_mode == ChatMode.CHAT:
                job_type = JobType.CHAT

            elif requested_mode == ChatMode.IMAGE:
                job_type = JobType.IMAGE

            # 8. Create generation job
            job = GenerationJob(
                input_message_id=message.id,
                requested_mode=requested_mode,
                type=job_type,
                status=JobStatus.QUEUED,
                parameters=parameters
            )

            self.job_repository.create(job)

            # 9. Update conversation activity
            chat.updated_at = datetime.now(timezone.utc)

            self.chat_repository.save(chat)

            # 10. Prepare response
            response = MessageAcceptedResponse(
                message_id=message.id,
                job_id=job.id,
                status=job.status
            )

            # 11. Commit the entire transaction
            self.db.commit()

            return response

        except Exception:

            self.db.rollback()

            raise

    def get_messages(
        self,
        chat_id: UUID,
        user_id: UUID,
        limit: int = 50,
        offset: int = 0
    ) -> list[Message]:

        chat = self.chat_repository.find_owned_chat(
            chat_id=chat_id,
            user_id=user_id
        )

        if not chat:

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found."
            )

        return self.message_repository.find_by_chat(
            chat_id=chat_id,
            user_id=user_id,
            limit=limit,
            offset=offset
        )

    def get_message(
        self,
        message_id: UUID,
        user_id: UUID
    ) -> Message:

        message = self.message_repository.find_owned_message(
            message_id=message_id,
            user_id=user_id
        )

        if not message:

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found."
            )

        return message