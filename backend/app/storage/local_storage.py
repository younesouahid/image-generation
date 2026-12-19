from pathlib import Path

from app.core.config import get_settings

import logging


class InvalidStoragePath(ValueError):
    pass

logger = logging.getLogger(__name__)


class LocalStorage:

    def __init__(self, root: Path | None = None):

        self.root = (
            root if root is not None
            else get_settings().outputs_path
        ).resolve()

    def resolve(self, file_path: str) -> Path:

        relative_path = Path(file_path)

        # Only permit relative storage paths
        if relative_path.anchor:

            raise InvalidStoragePath(
                "Absolute paths are not allowed."
            )

        # Prevent directory traversal
        if ".." in relative_path.parts:

            raise InvalidStoragePath(
                "Invalid storage path."
            )

        # Only permit generated PNG images
        if (
            not relative_path.parts
            or relative_path.parts[0] != "images"
            or relative_path.suffix.lower() != ".png"
        ):

            raise InvalidStoragePath(
                "Invalid image path."
            )

        try:

            absolute_path = (
                self.root / relative_path
            ).resolve()

        except (OSError, RuntimeError) as exc:

            raise InvalidStoragePath(
                "Invalid storage path."
            ) from exc

        # Prevent access outside the image directory
        images_directory = self.root / "images"

        if not absolute_path.is_relative_to(
            images_directory
        ):

            raise InvalidStoragePath(
                "Path is outside the images directory."
            )

        return absolute_path

    def get_file(self, file_path: str) -> Path:

        absolute_path = self.resolve(file_path)

        if not absolute_path.is_file():

            raise FileNotFoundError(
                "Image file not found."
            )

        return absolute_path

    def exists(self, file_path: str) -> bool:

        try:

            return self.get_file(file_path).is_file()

        except (FileNotFoundError, InvalidStoragePath):

            return False

    def delete(self, file_path: str) -> None:

        absolute_path = self.resolve(file_path)

        absolute_path.unlink(missing_ok=True)


    def delete_best_effort(
        self,
        file_path: str
    ) -> bool:

        try:

            self.delete(file_path)

            return True

        except (OSError, InvalidStoragePath):

            logger.warning(
                "Failed to delete image file: %s",
                file_path,
                exc_info=True
            )

            return False