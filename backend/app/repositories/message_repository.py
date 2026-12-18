from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.chat import Chat
from app.models.message import Message
from app.models.enums import MessageStatus
from app.repositories.base_repository import BaseRepository


class MessageRepository(BaseRepository[Message]):

    def __init__(self, db: Session):
        super().__init__(db, Message)

    def find_owned_message(
        self,
        message_id: UUID,
        user_id: UUID
    ) -> Message | None:

        statement = (
            select(Message)
            .join(Message.chat)
            .options(selectinload(Message.images))
            .where(
                Message.id == message_id,
                Chat.user_id == user_id
            )
        )

        return self.db.scalar(statement)

    def find_by_chat(
        self,
        chat_id: UUID,
        user_id: UUID,
        limit: int = 50,
        offset: int = 0
    ) -> list[Message]:

        statement = (
            select(Message)
            .join(Message.chat)
            .options(selectinload(Message.images))
            .where(
                Message.chat_id == chat_id,
                Chat.user_id == user_id
            )
            .order_by(
                Message.created_at.asc(),
                Message.id.asc()
            )
            .limit(limit)
            .offset(offset)
        )

        return list(self.db.scalars(statement).all())

    def find_recent_context(
        self,
        chat_id: UUID,
        user_id: UUID,
        limit: int = 10
    ) -> list[Message]:

        statement = (
            select(Message)
            .join(Message.chat)
            .options(selectinload(Message.images))
            .where(
                Message.chat_id == chat_id,
                Chat.user_id == user_id,
                Message.status == MessageStatus.COMPLETED
            )
            .order_by(
                Message.created_at.desc(),
                Message.id.desc()
            )
            .limit(limit)
        )

        messages = list(self.db.scalars(statement).all())

        return list(reversed(messages))