import uuid

from sqlalchemy import (
    String,
    Boolean,
    Integer,
    Float,
    ForeignKey,
    Enum
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin
from app.models.enums import Theme, ChatMode


class UserSettings(Base, TimestampMixin):

    __tablename__ = "user_settings"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    theme: Mapped[Theme] = mapped_column(
        Enum(Theme),
        default=Theme.SYSTEM
    )

    language: Mapped[str] = mapped_column(
        String(10),
        default="en"
    )

    default_chat_mode: Mapped[ChatMode] = mapped_column(
        Enum(ChatMode),
        default=ChatMode.AUTO
    )

    default_width: Mapped[int] = mapped_column(
        Integer,
        default=512
    )

    default_height: Mapped[int] = mapped_column(
        Integer,
        default=512
    )

    default_steps: Mapped[int] = mapped_column(
        Integer,
        default=8
    )

    default_cfg_scale: Mapped[float] = mapped_column(
        Float,
        default=1.0
    )

    prompt_enhancement: Mapped[bool] = mapped_column(
        Boolean,
        default=True
    )

    streaming_enabled: Mapped[bool] = mapped_column(
        Boolean,
        default=True
    )

    max_new_tokens: Mapped[int] = mapped_column(
        Integer,
        default=512
    )

    user = relationship(
        "User",
        back_populates="settings"
    )