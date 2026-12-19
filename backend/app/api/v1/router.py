from fastapi import APIRouter
from app.api.v1.endpoints import chats
from app.api.v1.endpoints import messages, jobs
from app.api.v1.endpoints import images

from app.api.v1.endpoints import (
    health,
    auth,
    users,
    settings
)


api_router = APIRouter()

api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(settings.router)
api_router.include_router(chats.router)
api_router.include_router(messages.router)
api_router.include_router(jobs.router)
api_router.include_router(images.router)