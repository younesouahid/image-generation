from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict

from app.models.enums import ChatMode


class ChatCreate(BaseModel):

    title: str = Field(
        default="New Chat",
        min_length=1,
        max_length=255
    )

    mode: ChatMode | None = None

    model_config = ConfigDict(extra="forbid")


class ChatUpdate(BaseModel):

    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=255
    )

    mode: ChatMode | None = None
    is_archived: bool | None = None
    is_pinned: bool | None = None

    model_config = ConfigDict(extra="forbid")


class ChatResponse(BaseModel):

    id: UUID
    user_id: UUID
    title: str
    mode: ChatMode
    is_archived: bool
    is_pinned: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)