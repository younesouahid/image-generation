from uuid import UUID
from datetime import datetime, timezone

from sqlalchemy import select, update, func
from sqlalchemy.orm import Session

from app.models.refresh_token import RefreshToken
from app.repositories.base_repository import BaseRepository


class RefreshTokenRepository(BaseRepository[RefreshToken]):

    def __init__(self, db: Session):
        super().__init__(db, RefreshToken)

    def find_by_hash(
        self,
        token_hash: str,
        for_update: bool = False
    ) -> RefreshToken | None:

        statement = select(RefreshToken).where(
            RefreshToken.token_hash == token_hash
        )

        if for_update:
            statement = statement.with_for_update()

        return self.db.scalar(statement)

    def find_valid_token(
        self,
        token_hash: str
    ) -> RefreshToken | None:

        statement = select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > func.now()
        )

        return self.db.scalar(statement)

    def revoke_all_by_user(
        self,
        user_id: UUID
    ) -> None:

        statement = (
            update(RefreshToken)
            .where(
                RefreshToken.user_id == user_id,
                RefreshToken.revoked_at.is_(None)
            )
            .values(
                revoked_at=datetime.now(timezone.utc)
            )
        )

        self.db.execute(statement)