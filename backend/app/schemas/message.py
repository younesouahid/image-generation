from uuid import UUID
from datetime import datetime
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    StringConstraints
)

from app.models.enums import (
    ChatMode,
    MessageRole,
    MessageType,
    MessageStatus,
    JobStatus
)

from app.schemas.image import ImageResponse


class MessageCreate(BaseModel):

    content: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            min_length=1,
            max_length=4000
        )
    ]

    mode: ChatMode | None = None

    width: Literal[512, 768, 1024] | None = None
    height: Literal[512, 768, 1024] | None = None

    prompt_enhancement: bool | None = None

    model_config = ConfigDict(extra="forbid")


class MessageResponse(BaseModel):

    id: UUID
    chat_id: UUID
    parent_message_id: UUID | None

    role: MessageRole
    type: MessageType
    content: str | None
    status: MessageStatus

    model_used: str | None

    images: list[ImageResponse] = Field(
        default_factory=list
    )

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MessageAcceptedResponse(BaseModel):

    message_id: UUID
    job_id: UUID
    status: JobStatus