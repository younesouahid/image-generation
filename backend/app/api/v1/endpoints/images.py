from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    Query,
    Response,
    status
)
from fastapi.responses import FileResponse

from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.image import ImageResponse
from app.services.image_service import ImageService


router = APIRouter(
    prefix="/images",
    tags=["Images"]
)


@router.get(
    "",
    response_model=list[ImageResponse]
)
def get_images(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ImageService(db)

    return service.get_images(
        user_id=current_user.id,
        limit=limit,
        offset=offset
    )


@router.get(
    "/{image_id}",
    response_model=ImageResponse
)
def get_image(
    image_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ImageService(db)

    return service.get_image(
        image_id=image_id,
        user_id=current_user.id
    )


@router.get(
    "/{image_id}/content",
    response_class=FileResponse
)
def get_image_content(
    image_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ImageService(db)

    file_path = service.get_image_file(
        image_id=image_id,
        user_id=current_user.id
    )

    return FileResponse(
        path=file_path,
        media_type="image/png",
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff"
        }
    )


@router.get(
    "/{image_id}/download",
    response_class=FileResponse
)
def download_image(
    image_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ImageService(db)

    file_path = service.get_image_file(
        image_id=image_id,
        user_id=current_user.id
    )

    return FileResponse(
        path=file_path,
        media_type="image/png",
        filename=f"qwen-{image_id}.png",
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff"
        }
    )

@router.delete(
    "/{image_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response
)
def delete_image(
    image_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ImageService(db)

    service.delete_image(
        image_id=image_id,
        user_id=current_user.id
    )

    return Response(
        status_code=status.HTTP_204_NO_CONTENT
    )