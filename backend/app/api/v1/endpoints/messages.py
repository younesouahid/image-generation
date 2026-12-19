from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    Query,
    status
)

from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User

from app.schemas.message import (
    MessageCreate,
    MessageResponse,
    MessageAcceptedResponse
)

from app.services.message_service import MessageService


router = APIRouter(tags=["Messages"])


@router.post(
    "/chats/{chat_id}/messages",
    response_model=MessageAcceptedResponse,
    status_code=status.HTTP_202_ACCEPTED
)
def create_message(
    chat_id: UUID,
    data: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = MessageService(db)

    return service.create_message(
        chat_id=chat_id,
        user_id=current_user.id,
        data=data
    )


@router.get(
    "/chats/{chat_id}/messages",
    response_model=list[MessageResponse]
)
def get_messages(
    chat_id: UUID,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = MessageService(db)

    return service.get_messages(
        chat_id=chat_id,
        user_id=current_user.id,
        limit=limit,
        offset=offset
    )


@router.get(
    "/messages/{message_id}",
    response_model=MessageResponse
)
def get_message(
    message_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = MessageService(db)

    return service.get_message(
        message_id=message_id,
        user_id=current_user.id
    )