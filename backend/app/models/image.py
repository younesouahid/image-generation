import uuid

from sqlalchemy import (
    String,
    Text,
    Integer,
    BigInteger,
    Float,
    ForeignKey
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin


class Image(Base, TimestampMixin):

    __tablename__ = "images"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    message_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("messages.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    source_image_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("images.id", ondelete="SET NULL"),
        nullable=True
    )

    file_path: Mapped[str] = mapped_column(
        String(500),
        unique=True,
        nullable=False
    )

    original_prompt: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    enhanced_prompt: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    width: Mapped[int] = mapped_column(Integer, nullable=False)
    height: Mapped[int] = mapped_column(Integer, nullable=False)

    seed: Mapped[int | None] = mapped_column(
        BigInteger,
        nullable=True
    )

    steps: Mapped[int] = mapped_column(
        Integer,
        default=8
    )

    cfg_scale: Mapped[float] = mapped_column(
        Float,
        default=1.0
    )

    model_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    generation_time: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    message = relationship(
        "Message",
        back_populates="images"
    )

    source_image = relationship(
        "Image",
        remote_side=[id]
    )