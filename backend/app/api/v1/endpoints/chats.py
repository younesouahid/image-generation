from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    Query,
    Response,
    status
)

from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.chat import (
    ChatCreate,
    ChatUpdate,
    ChatResponse
)
from app.services.chat_service import ChatService


router = APIRouter(
    prefix="/chats",
    tags=["Chats"]
)


@router.post(
    "",
    response_model=ChatResponse,
    status_code=status.HTTP_201_CREATED
)
def create_chat(
    data: ChatCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ChatService(db)

    return service.create_chat(
        user_id=current_user.id,
        data=data
    )


@router.get(
    "",
    response_model=list[ChatResponse]
)
def get_chats(
    archived: bool = False,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ChatService(db)

    return service.get_chats(
        user_id=current_user.id,
        archived=archived,
        limit=limit,
        offset=offset
    )


@router.get(
    "/{chat_id}",
    response_model=ChatResponse
)
def get_chat(
    chat_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ChatService(db)

    return service.get_chat(
        chat_id=chat_id,
        user_id=current_user.id
    )


@router.patch(
    "/{chat_id}",
    response_model=ChatResponse
)
def update_chat(
    chat_id: UUID,
    data: ChatUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ChatService(db)

    return service.update_chat(
        chat_id=chat_id,
        user_id=current_user.id,
        data=data
    )


@router.delete(
    "/{chat_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response
)
def delete_chat(
    chat_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    service = ChatService(db)

    service.delete_chat(
        chat_id=chat_id,
        user_id=current_user.id
    )

    return Response(
        status_code=status.HTTP_204_NO_CONTENT
    )