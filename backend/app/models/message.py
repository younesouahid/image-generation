import uuid

from sqlalchemy import String, Text, ForeignKey, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin
from app.models.enums import (
    MessageRole,
    MessageType,
    MessageStatus
)


class Message(Base, TimestampMixin):

    __tablename__ = "messages"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    chat_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("chats.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    parent_message_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("messages.id", ondelete="SET NULL"),
        nullable=True
    )

    role: Mapped[MessageRole] = mapped_column(
        Enum(MessageRole),
        nullable=False
    )

    type: Mapped[MessageType] = mapped_column(
        Enum(MessageType),
        default=MessageType.TEXT,
        nullable=False
    )

    content: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    status: Mapped[MessageStatus] = mapped_column(
        Enum(MessageStatus),
        default=MessageStatus.COMPLETED,
        nullable=False
    )

    model_used: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    chat = relationship(
        "Chat",
        back_populates="messages"
    )

    parent_message = relationship(
        "Message",
        remote_side=[id]
    )

    images = relationship(
        "Image",
        back_populates="message",
        cascade="all, delete-orphan"
    )

    input_jobs = relationship(
        "GenerationJob",
        foreign_keys="GenerationJob.input_message_id",
        back_populates="input_message",
        cascade="all, delete-orphan"
    )

    output_job = relationship(
        "GenerationJob",
        foreign_keys="GenerationJob.output_message_id",
        back_populates="output_message",
        uselist=False
    )