import uuid

from app.database.session import SessionLocal

from app.models.user import User
from app.models.settings import UserSettings
from app.models.chat import Chat

from app.repositories.user_repository import UserRepository
from app.repositories.settings_repository import SettingsRepository
from app.repositories.chat_repository import ChatRepository


def test_repositories():

    db = SessionLocal()

    try:
        user_repository = UserRepository(db)
        settings_repository = SettingsRepository(db)
        chat_repository = ChatRepository(db)

        email = f"test-{uuid.uuid4().hex}@example.com"

        # Create a test user
        user = user_repository.create(
            User(
                username="Test User",
                email=email,
                password_hash="repository-test-only"
            )
        )

        print("User created:", user.id)

        # Create default settings
        settings = settings_repository.create(
            UserSettings(user_id=user.id)
        )

        print("Settings created:", settings.id)

        # Create a conversation
        chat = chat_repository.create(
            Chat(
                user_id=user.id,
                title="Test Conversation"
            )
        )

        print("Chat created:", chat.id)

        # Test repository queries
        assert user_repository.find_by_email(email).id == user.id

        assert (
            settings_repository.find_by_user_id(user.id).id
            == settings.id
        )

        assert (
            chat_repository.find_owned_chat(chat.id, user.id).id
            == chat.id
        )

        # Verify that another user cannot access the conversation
        assert chat_repository.find_owned_chat(
            chat.id,
            uuid.uuid4()
        ) is None

        print("All repository tests passed!")

    finally:
        # Do not permanently save the test data
        db.rollback()
        db.close()


if __name__ == "__main__":
    test_repositories()