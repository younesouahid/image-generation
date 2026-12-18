from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.services.auth_service import AuthService

from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    RefreshTokenRequest,
    TokenResponse
)

from app.schemas.user import UserResponse


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=201
)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):

    return AuthService(db).register(data)


@router.post(
    "/login",
    response_model=TokenResponse
)
def login(
    data: LoginRequest,
    response: Response,
    db: Session = Depends(get_db)
):

    response.headers["Cache-Control"] = "no-store"

    return AuthService(db).login(data)


@router.post(
    "/refresh",
    response_model=TokenResponse
)
def refresh(
    data: RefreshTokenRequest,
    response: Response,
    db: Session = Depends(get_db)
):

    response.headers["Cache-Control"] = "no-store"

    return AuthService(db).refresh(
        data.refresh_token.get_secret_value()
    )


@router.post("/logout", status_code=204)
def logout(
    data: RefreshTokenRequest,
    db: Session = Depends(get_db)
):

    AuthService(db).logout(
        data.refresh_token.get_secret_value()
    )

    return Response(status_code=204)