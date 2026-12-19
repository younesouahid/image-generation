from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.chat import Chat
from app.models.enums import ChatMode

from app.repositories.chat_repository import ChatRepository
from app.repositories.job_repository import GenerationJobRepository

from app.schemas.chat import ChatCreate, ChatUpdate

from app.storage.local_storage import LocalStorage


class ChatService:

    def __init__(self, db: Session):

        self.db = db

        self.chat_repository = ChatRepository(db)
        self.job_repository = GenerationJobRepository(db)

        self.storage = LocalStorage()

    # Create a new conversation
    def create_chat(
        self,
        user_id: UUID,
        data: ChatCreate
    ) -> Chat:

        chat = Chat(
            user_id=user_id,
            title=data.title or "New chat",
            mode=data.mode or ChatMode.AUTO
        )

        try:

            self.chat_repository.create(chat)

            self.db.commit()

        except Exception:

            self.db.rollback()

            raise

        self.db.refresh(chat)

        return chat

    # Retrieve all conversations belonging to the user
    def get_chats(
        self,
        user_id: UUID,
        archived: bool = False,
        limit: int = 50,
        offset: int = 0
    ) -> list[Chat]:

        return self.chat_repository.find_all_by_user(
            user_id=user_id,
            archived=archived,
            limit=limit,
            offset=offset
        )

    # Retrieve a specific conversation
    def get_chat(
        self,
        chat_id: UUID,
        user_id: UUID
    ) -> Chat:

        chat = self.chat_repository.find_owned_chat(
            chat_id=chat_id,
            user_id=user_id
        )

        if not chat:

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found."
            )

        return chat

    # Update conversation information
    def update_chat(
        self,
        chat_id: UUID,
        user_id: UUID,
        data: ChatUpdate
    ) -> Chat:

        chat = self.get_chat(
            chat_id=chat_id,
            user_id=user_id
        )

        changes = data.model_dump(
            exclude_unset=True,
            exclude_none=True
        )

        allowed_fields = {
            "title",
            "mode",
            "is_archived",
            "is_pinned",
            "archived",
            "pinned"
        }

        for field, value in changes.items():

            if (
                field in allowed_fields
                and hasattr(chat, field)
            ):

                setattr(chat, field, value)

        try:

            self.chat_repository.save(chat)

            self.db.commit()

        except Exception:

            self.db.rollback()

            raise

        self.db.refresh(chat)

        return chat

    # Delete conversation and associated generated images
    def delete_chat(
        self,
        chat_id: UUID,
        user_id: UUID
    ) -> None:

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

            # 2. Check for active generation jobs
            active_job = self.job_repository.find_active_by_chat(
                chat_id=chat_id
            )

            if active_job:

                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        "Cannot delete a conversation "
                        "with an active generation job."
                    )
                )

            # 3. Collect physical image paths before deletion
            file_paths = [
                image.file_path
                for message in chat.messages
                for image in message.images
            ]

            # 4. Delete conversation and related database records
            self.chat_repository.delete(chat)

            self.db.commit()

        except Exception:

            self.db.rollback()

            raise

        # 5. Delete physical images after successful commit
        for file_path in file_paths:

            self.storage.delete_best_effort(file_path)