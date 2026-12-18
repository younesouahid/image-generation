from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, ConfigDict, SecretStr

from app.models.enums import UserRole


class UserResponse(BaseModel):

    id: UUID
    username: str
    email: EmailStr
    avatar_url: str | None
    role: UserRole
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserUpdate(BaseModel):

    username: str | None = Field(
        default=None,
        min_length=3,
        max_length=100
    )

    avatar_url: str | None = Field(
        default=None,
        max_length=500
    )

    model_config = ConfigDict(extra="forbid")


class ChangePasswordRequest(BaseModel):

    current_password: SecretStr

    new_password: SecretStr = Field(
        min_length=8,
        max_length=128
    )