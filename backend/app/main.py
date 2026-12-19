from fastapi import FastAPI

from app.core.config import get_settings
from app.api.v1.router import api_router

import asyncio

from contextlib import asynccontextmanager

from app.ai.model_manager import get_model_manager

from app.services.generation_service import (
    get_generation_service
)

from app.workers.generation_worker import GenerationWorker
from fastapi.middleware.cors import CORSMiddleware




settings = get_settings()

@asynccontextmanager
async def lifespan(app: FastAPI):

    worker = GenerationWorker(
        generation_service=get_generation_service(),
        poll_interval=1.0
    )

    app.state.generation_worker = worker

    try:

        # Start background worker
        await asyncio.to_thread(worker.start)

        yield

    finally:

        # Wait for current generation to finish
        await asyncio.to_thread(worker.stop)

        # Release model resources
        await asyncio.to_thread(
            get_model_manager().shutdown
        )

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
    description="Local AI assistant for conversational chat and image generation."
)

app.include_router(
    api_router,
    prefix=settings.api_prefix
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"]
)


@app.get("/", tags=["Application"])
def root():

    return {
        "application": settings.app_name,
        "version": "1.0.0",
        "status": "running"
    }