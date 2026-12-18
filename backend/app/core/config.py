from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):

    # Application configuration
    app_name: str = "Qwen Creative Studio"
    app_env: str = "development"
    api_prefix: str = "/api/v1"

    # Database
    database_url: str

    # Authentication
    jwt_secret_key: str
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    # Model and output paths
    models_dir: Path = Path("../models")
    outputs_dir: Path = Path("../outputs")

    # Hardware configuration
    max_vram_gb: int = 6
    max_concurrent_generations: int = 1
    image_generation_timeout: int = 300

    # Default generation settings
    default_image_width: int = 512
    default_image_height: int = 512
    default_image_steps: int = 8
    default_max_new_tokens: int = 512

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8-sig",
        extra="ignore"
    )

    @property
    def models_path(self) -> Path:
        return (BACKEND_DIR / self.models_dir).resolve()

    @property
    def outputs_path(self) -> Path:
        return (BACKEND_DIR / self.outputs_dir).resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()