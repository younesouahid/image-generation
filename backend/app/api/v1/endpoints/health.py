from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import get_db


router = APIRouter(
    prefix="/health",
    tags=["Health"]
)


@router.get("")
def health_check(db: Session = Depends(get_db)):

    settings = get_settings()

    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "UP",
            "database": "CONNECTED",
            "application": settings.app_name,
            "models_directory_exists": settings.models_path.is_dir()
        }

    except SQLAlchemyError:
        return JSONResponse(
            status_code=503,
            content={
                "status": "DOWN",
                "database": "DISCONNECTED"
            }
        )