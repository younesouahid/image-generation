from uuid import UUID
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict

from app.models.enums import Theme, ChatMode


class SettingsUpdate(BaseModel):

    theme: Theme | None = None

    language: str | None = Field(
        default=None,
        min_length=2,
        max_length=10
    )

    default_chat_mode: ChatMode | None = None

    default_width: Literal[512, 768, 1024] | None = None
    default_height: Literal[512, 768, 1024] | None = None

    default_steps: Literal[8] | None = None

    default_cfg_scale: float | None = Field(
        default=None,
        ge=1.0,
        le=1.0
    )

    prompt_enhancement: bool | None = None
    streaming_enabled: bool | None = None

    max_new_tokens: int | None = Field(
        default=None,
        ge=32,
        le=1024
    )

    model_config = ConfigDict(extra="forbid")


class SettingsResponse(BaseModel):

    id: UUID
    user_id: UUID
    theme: Theme
    language: str
    default_chat_mode: ChatMode

    default_width: int
    default_height: int
    default_steps: int
    default_cfg_scale: float

    prompt_enhancement: bool
    streaming_enabled: bool
    max_new_tokens: int

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)