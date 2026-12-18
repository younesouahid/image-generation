from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    hash_refresh_token,
    DUMMY_PASSWORD_HASH
)

from app.models.user import User
from app.models.settings import UserSettings
from app.models.refresh_token import RefreshToken

from app.repositories.user_repository import UserRepository
from app.repositories.settings_repository import SettingsRepository
from app.repositories.token_repository import RefreshTokenRepository

from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    TokenResponse
)


class AuthService:

    def __init__(self, db: Session):

        self.db = db

        self.users = UserRepository(db)
        self.user_settings = SettingsRepository(db)
        self.tokens = RefreshTokenRepository(db)

        self.config = get_settings()

    def register(self, data: RegisterRequest) -> User:

        email = str(data.email).strip().lower()
        username = data.username.strip()

        if len(username) < 3:
            raise HTTPException(
                status_code=422,
                detail="Username must contain at least 3 characters"
            )

        if self.users.exists_by_email(email):
            raise HTTPException(
                status_code=409,
                detail="Email already registered"
            )

        try:
            user = self.users.create(
                User(
                    username=username,
                    email=email,
                    password_hash=hash_password(
                        data.password.get_secret_value()
                    )
                )
            )

            # Automatically create default settings
            self.user_settings.create(
                UserSettings(
                    user_id=user.id,
                    default_width=self.config.default_image_width,
                    default_height=self.config.default_image_height,
                    default_steps=self.config.default_image_steps,
                    max_new_tokens=self.config.default_max_new_tokens
                )
            )

            self.db.commit()
            self.db.refresh(user)

            return user

        except IntegrityError:
            self.db.rollback()

            raise HTTPException(
                status_code=409,
                detail="Unable to create account"
            )

        except Exception:
            self.db.rollback()
            raise

    def login(self, data: LoginRequest) -> TokenResponse:

        email = str(data.email).strip().lower()

        user = self.users.find_by_email(email)

        password = data.password.get_secret_value()

        stored_hash = (
            user.password_hash
            if user
            else DUMMY_PASSWORD_HASH
        )

        password_valid = verify_password(
            password,
            stored_hash
        )

        if not user or not password_valid or not user.is_active:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password",
                headers={"WWW-Authenticate": "Bearer"}
            )

        try:
            response = self._issue_tokens(user)

            self.db.commit()

            return response

        except Exception:
            self.db.rollback()
            raise

    def _issue_tokens(self, user: User) -> TokenResponse:

        access_token = create_access_token(user.id)
        refresh_token = create_refresh_token()

        expires_at = (
            datetime.now(timezone.utc)
            + timedelta(
                days=self.config.refresh_token_expire_days
            )
        )

        self.tokens.create(
            RefreshToken(
                user_id=user.id,
                token_hash=hash_refresh_token(refresh_token),
                expires_at=expires_at
            )
        )

        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token
        )

    def refresh(self, raw_token: str) -> TokenResponse:

        token_hash = hash_refresh_token(raw_token)

        token = self.tokens.find_by_hash(
            token_hash,
            for_update=True
        )

        now = datetime.now(timezone.utc)

        if token is None or token.expires_at <= now:
            self.db.rollback()

            raise HTTPException(
                status_code=401,
                detail="Invalid or expired refresh token"
            )

        if token.revoked_at is not None:
            # Potential refresh token replay
            self.tokens.revoke_all_by_user(token.user_id)
            self.db.commit()

            raise HTTPException(
                status_code=401,
                detail="Refresh token revoked. Please log in again."
            )

        user = self.users.find_by_id(token.user_id)

        if user is None or not user.is_active:
            self.db.rollback()

            raise HTTPException(
                status_code=401,
                detail="Invalid account"
            )

        try:
            # Revoke the previous refresh token
            token.revoked_at = now
            self.tokens.save(token)

            # Create a new token pair
            response = self._issue_tokens(user)

            self.db.commit()

            return response

        except Exception:
            self.db.rollback()
            raise

    def logout(self, raw_token: str) -> None:

        token = self.tokens.find_by_hash(
            hash_refresh_token(raw_token),
            for_update=True
        )

        try:
            if token and token.revoked_at is None:

                token.revoked_at = datetime.now(
                    timezone.utc
                )

                self.tokens.save(token)

            self.db.commit()

        except Exception:
            self.db.rollback()
            raise