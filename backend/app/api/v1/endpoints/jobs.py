from uuid import UUID

from fastapi import APIRouter, Depends

from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User

from app.schemas.generation_job import GenerationJobResponse

from app.services.job_service import JobService

from fastapi import HTTPException, status
from fastapi.responses import StreamingResponse

from app.services.job_event_service import JobEventService


router = APIRouter(
    prefix="/jobs",
    tags=["Generation Jobs"]
)


@router.get(
    "/{job_id}",
    response_model=GenerationJobResponse
)
def get_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = JobService(db)

    return service.get_job(
        job_id=job_id,
        user_id=current_user.id
    )


@router.post(
    "/{job_id}/cancel",
    response_model=GenerationJobResponse
)
def cancel_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = JobService(db)

    return service.cancel_job(
        job_id=job_id,
        user_id=current_user.id
    )

@router.get("/{job_id}/events")
def stream_job_events(
    job_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    user_id = current_user.id

    # Release the authentication database session
    # before starting the long-lived SSE connection
    db.close()

    service = JobEventService()

    initial_snapshot = service.get_snapshot(
        job_id=job_id,
        user_id=user_id
    )

    if initial_snapshot is None:

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Generation job not found."
        )

    return StreamingResponse(
        service.stream(
            job_id=job_id,
            user_id=user_id,
            initial_snapshot=initial_snapshot
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no"
        }
    )