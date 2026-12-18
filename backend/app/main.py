from fastapi import FastAPI

from app.core.config import get_settings
from app.api.v1.router import api_router


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Local AI assistant for conversational chat and image generation."
)

app.include_router(
    api_router,
    prefix=settings.api_prefix
)


@app.get("/", tags=["Application"])
def root():

    return {
        "application": settings.app_name,
        "version": "1.0.0",
        "status": "running"
    }