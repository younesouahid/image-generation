from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.services.settings_service import SettingsService

from app.schemas.settings import (
    SettingsResponse,
    SettingsUpdate
)


router = APIRouter(
    prefix="/settings",
    tags=["Settings"]
)


@router.get("", response_model=SettingsResponse)
def get_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return SettingsService(db).get_settings(
        current_user.id
    )


@router.patch("", response_model=SettingsResponse)
def update_settings(
    data: SettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return SettingsService(db).update_settings(
        current_user.id,
        data
    )