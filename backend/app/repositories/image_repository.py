from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.chat import Chat
from app.models.message import Message
from app.models.image import Image
from app.repositories.base_repository import BaseRepository


class ImageRepository(BaseRepository[Image]):

    def __init__(self, db: Session):
        super().__init__(db, Image)

    def find_owned_image(
        self,
        image_id: UUID,
        user_id: UUID
    ) -> Image | None:

        statement = (
            select(Image)
            .join(Image.message)
            .join(Message.chat)
            .where(
                Image.id == image_id,
                Chat.user_id == user_id
            )
        )

        return self.db.scalar(statement)

    def find_all_by_user(
        self,
        user_id: UUID,
        limit: int = 50,
        offset: int = 0
    ) -> list[Image]:

        statement = (
            select(Image)
            .join(Image.message)
            .join(Message.chat)
            .where(Chat.user_id == user_id)
            .order_by(
                Image.created_at.desc(),
                Image.id.desc()
            )
            .limit(limit)
            .offset(offset)
        )

        return list(self.db.scalars(statement).all())