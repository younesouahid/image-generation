from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.settings import UserSettings
from app.schemas.settings import SettingsUpdate
from app.repositories.settings_repository import SettingsRepository


class SettingsService:

    def __init__(self, db: Session):
        self.db = db
        self.settings_repository = SettingsRepository(db)

    def get_settings(
        self,
        user_id: UUID
    ) -> UserSettings:

        settings = self.settings_repository.find_by_user_id(
            user_id
        )

        if settings is None:
            raise HTTPException(
                status_code=404,
                detail="User settings not found"
            )

        return settings

    def update_settings(
        self,
        user_id: UUID,
        data: SettingsUpdate
    ) -> UserSettings:

        settings = self.get_settings(user_id)

        updates = data.model_dump(exclude_unset=True)

        for field, value in updates.items():

            if value is None:
                raise HTTPException(
                    status_code=422,
                    detail=f"{field} cannot be null"
                )

        try:
            for field, value in updates.items():
                setattr(settings, field, value)

            self.settings_repository.save(settings)

            self.db.commit()
            self.db.refresh(settings)

            return settings

        except Exception:
            self.db.rollback()
            raise