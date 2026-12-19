from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.generation_job import GenerationJob
from app.models.enums import JobStatus

from app.repositories.job_repository import (
    GenerationJobRepository
)


class JobService:

    def __init__(self, db: Session):

        self.db = db

        self.job_repository = GenerationJobRepository(db)

    def get_job(
        self,
        job_id: UUID,
        user_id: UUID
    ) -> GenerationJob:

        job = self.job_repository.find_owned_job(
            job_id=job_id,
            user_id=user_id
        )

        if not job:

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Generation job not found."
            )

        return job

    def cancel_job(
        self,
        job_id: UUID,
        user_id: UUID
    ) -> GenerationJob:

        try:

            job = self.job_repository.find_owned_job_for_update(
                job_id=job_id,
                user_id=user_id
            )

            if not job:

                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Generation job not found."
                )

            # Cancellation is idempotent
            if job.status == JobStatus.CANCELLED:

                self.db.commit()

                return job

            # Only queued jobs can be cancelled for now
            if job.status != JobStatus.QUEUED:

                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        "Only queued generation jobs "
                        "can be cancelled."
                    )
                )

            job.status = JobStatus.CANCELLED
            job.completed_at = datetime.now(timezone.utc)

            self.job_repository.save(job)

            self.db.commit()

            self.db.refresh(job)

            return job

        except Exception:

            self.db.rollback()

            raise