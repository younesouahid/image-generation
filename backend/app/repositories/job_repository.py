from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.generation_job import GenerationJob
from app.models.message import Message
from app.models.chat import Chat
from app.models.enums import JobStatus
from app.repositories.base_repository import BaseRepository


class GenerationJobRepository(BaseRepository[GenerationJob]):

    def __init__(self, db: Session):
        super().__init__(db, GenerationJob)

    def find_owned_job(
        self,
        job_id: UUID,
        user_id: UUID
    ) -> GenerationJob | None:

        statement = (
            select(GenerationJob)
            .join(GenerationJob.input_message)
            .join(Message.chat)
            .where(
                GenerationJob.id == job_id,
                Chat.user_id == user_id
            )
        )

        return self.db.scalar(statement)

    def find_next_queued(self) -> GenerationJob | None:

        statement = (
            select(GenerationJob)
            .where(
                GenerationJob.status == JobStatus.QUEUED
            )
            .order_by(
                GenerationJob.created_at.asc(),
                GenerationJob.id.asc()
            )
            .limit(1)
            .with_for_update(skip_locked=True)
        )

        return self.db.scalar(statement)

    def find_active_by_chat(
        self,
        chat_id: UUID
    ) -> GenerationJob | None:

        statement = (
            select(GenerationJob)
            .join(GenerationJob.input_message)
            .where(
                Message.chat_id == chat_id,
                GenerationJob.status.in_([
                    JobStatus.QUEUED,
                    JobStatus.PROCESSING
                ])
            )
            .limit(1)
        )

        return self.db.scalar(statement)

    def find_by_id_for_update(
        self,
        job_id: UUID
    ) -> GenerationJob | None:

        statement = (
            select(GenerationJob)
            .where(GenerationJob.id == job_id)
            .with_for_update()
        )

        return self.db.scalar(statement)

    def find_owned_job_for_update(
        self,
        job_id: UUID,
        user_id: UUID
    ) -> GenerationJob | None:

        statement = (
            select(GenerationJob)
            .join(GenerationJob.input_message)
            .join(Message.chat)
            .where(
                GenerationJob.id == job_id,
                Chat.user_id == user_id
            )
            .with_for_update(of=GenerationJob)
        )

        return self.db.scalar(statement)