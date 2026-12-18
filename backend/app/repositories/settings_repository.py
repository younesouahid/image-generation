from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.settings import UserSettings
from app.repositories.base_repository import BaseRepository


class SettingsRepository(BaseRepository[UserSettings]):

    def __init__(self, db: Session):
        super().__init__(db, UserSettings)

    def find_by_user_id(
        self,
        user_id: UUID
    ) -> UserSettings | None:

        statement = select(UserSettings).where(
            UserSettings.user_id == user_id
        )

        return self.db.scalar(statement)