from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User
from app.repositories.base_repository import BaseRepository


class UserRepository(BaseRepository[User]):

    def __init__(self, db: Session):
        super().__init__(db, User)

    def find_by_email(self, email: str) -> User | None:

        statement = select(User).where(
            User.email == email.strip().lower()
        )

        return self.db.scalar(statement)

    def exists_by_email(self, email: str) -> bool:
        return self.find_by_email(email) is not None