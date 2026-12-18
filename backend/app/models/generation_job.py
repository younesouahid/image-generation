import uuid

from datetime import datetime

from sqlalchemy import (
    Text,
    DateTime,
    ForeignKey,
    Enum
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin
from app.models.enums import JobType, JobStatus, ChatMode


class GenerationJob(Base, TimestampMixin):

    __tablename__ = "generation_jobs"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    input_message_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("messages.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    output_message_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("messages.id", ondelete="SET NULL"),
        unique=True,
        nullable=True
    )

    requested_mode: Mapped[ChatMode] = mapped_column(
        Enum(ChatMode),
        default=ChatMode.AUTO,
        nullable=False
    )

    type: Mapped[JobType | None] = mapped_column(
        Enum(JobType),
        nullable=True
    )

    status: Mapped[JobStatus] = mapped_column(
        Enum(JobStatus),
        default=JobStatus.QUEUED,
        nullable=False,
        index=True
    )

    parameters: Mapped[dict] = mapped_column(
        JSONB,
        default=dict,
        nullable=False
    )

    error_message: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    input_message = relationship(
        "Message",
        foreign_keys=[input_message_id],
        back_populates="input_jobs"
    )

    output_message = relationship(
        "Message",
        foreign_keys=[output_message_id],
        back_populates="output_job"
    )