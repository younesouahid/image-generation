from pathlib import Path
from tempfile import TemporaryDirectory

from app.storage.local_storage import (
    LocalStorage,
    InvalidStoragePath
)


def test_local_storage():

    with TemporaryDirectory() as directory:

        root = Path(directory)

        images_dir = root / "images"

        images_dir.mkdir()

        test_file = images_dir / "test.png"

        test_file.write_bytes(b"test file")

        storage = LocalStorage(root=root)

        # Test 1: Valid path resolution
        resolved = storage.resolve("images/test.png")

        assert resolved == test_file.resolve()

        print("Path resolution: PASSED")

        # Test 2: Retrieve existing file
        assert storage.get_file(
            "images/test.png"
        ).is_file()

        print("File retrieval: PASSED")

        # Test 3: File existence
        assert storage.exists("images/test.png")
        assert not storage.exists("images/missing.png")

        print("File existence: PASSED")

        # Test 4: Path traversal protection
        try:

            storage.resolve("../test.png")

            raise AssertionError(
                "Expected InvalidStoragePath"
            )

        except InvalidStoragePath:

            print("Path traversal protection: PASSED")

        # Test 5: Absolute path protection
        try:

            storage.resolve(
                str(test_file.resolve())
            )

            raise AssertionError(
                "Expected InvalidStoragePath"
            )

        except InvalidStoragePath:

            print("Absolute path protection: PASSED")

        # Test 6: Invalid extension protection
        try:

            storage.resolve("images/test.txt")

            raise AssertionError(
                "Expected InvalidStoragePath"
            )

        except InvalidStoragePath:

            print("Invalid extension protection: PASSED")

        # Test 7: File deletion
        storage.delete("images/test.png")

        assert not test_file.exists()

        print("File deletion: PASSED")

        print()
        print("All Local Storage tests passed!")


if __name__ == "__main__":
    test_local_storage()