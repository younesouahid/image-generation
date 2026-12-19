from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.chat import Chat
from app.repositories.base_repository import BaseRepository


class ChatRepository(BaseRepository[Chat]):

    def __init__(self, db: Session):
        super().__init__(db, Chat)

    def find_owned_chat(
        self,
        chat_id: UUID,
        user_id: UUID
    ) -> Chat | None:

        statement = select(Chat).where(
            Chat.id == chat_id,
            Chat.user_id == user_id
        )

        return self.db.scalar(statement)

    def find_all_by_user(
        self,
        user_id: UUID,
        archived: bool = False,
        limit: int = 50,
        offset: int = 0
    ) -> list[Chat]:

        statement = (
            select(Chat)
            .where(
                Chat.user_id == user_id,
                Chat.is_archived == archived
            )
            .order_by(
                Chat.is_pinned.desc(),
                Chat.updated_at.desc(),
                Chat.id
            )
            .limit(limit)
            .offset(offset)
        )

        return list(self.db.scalars(statement).all())

    def search(
        self,
        user_id: UUID,
        query: str,
        limit: int = 50
    ) -> list[Chat]:

        statement = (
            select(Chat)
            .where(
                Chat.user_id == user_id,
                Chat.title.ilike(f"%{query}%")
            )
            .order_by(Chat.updated_at.desc())
            .limit(limit)
        )

        return list(self.db.scalars(statement).all())

    def find_owned_chat_for_update(
        self,
        chat_id: UUID,
        user_id: UUID
    ) -> Chat | None:

        statement = (
           select(Chat)
           .where(
               Chat.id == chat_id,
               Chat.user_id == user_id
           )
           .with_for_update()
        )

        return self.db.scalar(statement)