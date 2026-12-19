from pathlib import Path
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.image import Image
from app.models.enums import MessageType

from app.repositories.image_repository import ImageRepository
from app.repositories.chat_repository import ChatRepository
from app.repositories.job_repository import GenerationJobRepository

from app.storage.local_storage import (
    LocalStorage,
    InvalidStoragePath
)


class ImageService:

    def __init__(self, db: Session):

        self.db = db

        self.image_repository = ImageRepository(db)
        self.chat_repository = ChatRepository(db)
        self.job_repository = GenerationJobRepository(db)

        self.storage = LocalStorage()

    # Retrieve all images belonging to the authenticated user
    def get_images(
        self,
        user_id: UUID,
        limit: int = 50,
        offset: int = 0
    ) -> list[Image]:

        return self.image_repository.find_all_by_user(
            user_id=user_id,
            limit=limit,
            offset=offset
        )

    # Retrieve individual image metadata
    def get_image(
        self,
        image_id: UUID,
        user_id: UUID
    ) -> Image:

        image = self.image_repository.find_owned_image(
            image_id=image_id,
            user_id=user_id
        )

        if not image:

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Image not found."
            )

        return image

    # Retrieve the physical image file
    def get_image_file(
        self,
        image_id: UUID,
        user_id: UUID
    ) -> Path:

        image = self.get_image(
            image_id=image_id,
            user_id=user_id
        )

        try:

            return self.storage.get_file(
                image.file_path
            )

        except (FileNotFoundError, InvalidStoragePath):

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Image file not found."
            )

    # Delete image metadata and physical file
    def delete_image(
        self,
        image_id: UUID,
        user_id: UUID
    ) -> None:

        try:

            # 1. Validate image ownership
            image = self.get_image(
                image_id=image_id,
                user_id=user_id
            )

            chat_id = image.message.chat_id

            # 2. Lock the conversation
            chat = self.chat_repository.find_owned_chat_for_update(
                chat_id=chat_id,
                user_id=user_id
            )

            if not chat:

                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Conversation not found."
                )

            # 3. Prevent deletion during active generation
            active_job = self.job_repository.find_active_by_chat(
                chat_id=chat_id
            )

            if active_job:

                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        "Cannot delete images while this "
                        "conversation has an active generation job."
                    )
                )

            # 4. Refresh data after acquiring the lock
            self.db.expire_all()

            image = self.get_image(
                image_id=image_id,
                user_id=user_id
            )

            # 5. Preserve the physical file path
            file_path = image.file_path

            message = image.message

            # 6. Check remaining images
            remaining_images = [
                item
                for item in message.images
                if item.id != image.id
            ]

            # 7. Update message type if no images remain
            if not remaining_images:

                message.type = MessageType.TEXT

                if (
                    not message.content
                    or message.content.strip()
                    == "Your image has been generated successfully."
                ):

                    message.content = "Generated image deleted."

            # 8. Delete image metadata
            self.image_repository.delete(image)

            # 9. Commit database changes
            self.db.commit()

        except Exception:

            self.db.rollback()

            raise

        # 10. Delete the physical file after database commit
        self.storage.delete_best_effort(file_path)