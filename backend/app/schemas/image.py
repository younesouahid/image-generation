from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict, computed_field

from app.core.config import get_settings


class ImageResponse(BaseModel):

    id: UUID
    message_id: UUID
    source_image_id: UUID | None

    original_prompt: str
    enhanced_prompt: str | None

    width: int
    height: int
    seed: int | None
    steps: int
    cfg_scale: float

    model_name: str
    generation_time: float
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @computed_field
    @property
    def image_url(self) -> str:
        prefix = get_settings().api_prefix
        return f"{prefix}/images/{self.id}/content"