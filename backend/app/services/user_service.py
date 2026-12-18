from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user import UserUpdate, ChangePasswordRequest
from app.repositories.user_repository import UserRepository
from app.repositories.token_repository import RefreshTokenRepository
from app.core.security import hash_password, verify_password


class UserService:

    def __init__(self, db: Session):
        self.db = db
        self.users = UserRepository(db)
        self.tokens = RefreshTokenRepository(db)

    def update_profile(
        self,
        user: User,
        data: UserUpdate
    ) -> User:

        updates = data.model_dump(exclude_unset=True)

        if "username" in updates:

            username = updates["username"]

            if username is None or len(username.strip()) < 3:
                raise HTTPException(
                    status_code=422,
                    detail="Invalid username"
                )

            user.username = username.strip()

        if "avatar_url" in updates:
            user.avatar_url = updates["avatar_url"]

        try:
            self.users.save(user)
            self.db.commit()
            self.db.refresh(user)

            return user

        except Exception:
            self.db.rollback()
            raise

    def change_password(
        self,
        user: User,
        data: ChangePasswordRequest
    ) -> None:

        current_password = data.current_password.get_secret_value()
        new_password = data.new_password.get_secret_value()

        if not verify_password(
            current_password,
            user.password_hash
        ):
            raise HTTPException(
                status_code=400,
                detail="Current password is incorrect"
            )

        if current_password == new_password:
            raise HTTPException(
                status_code=400,
                detail="New password must be different"
            )

        try:
            user.password_hash = hash_password(new_password)

            self.users.save(user)

            # Revoke all existing refresh tokens
            self.tokens.revoke_all_by_user(user.id)

            self.db.commit()

        except Exception:
            self.db.rollback()
            raise