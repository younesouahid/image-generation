from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import (
    JobType,
    JobStatus,
    ChatMode
)


class GenerationJobResponse(BaseModel):

    id: UUID

    input_message_id: UUID
    output_message_id: UUID | None

    requested_mode: ChatMode
    type: JobType | None
    status: JobStatus

    error_message: str | None

    created_at: datetime
    started_at: datetime | None
    completed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)