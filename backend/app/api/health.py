import os
from fastapi import APIRouter
from app.config import settings
from app.services.model_service import model_service

router = APIRouter(tags=["System"])


@router.get("/health")
def health_check():
    """
    System health and environment inspection endpoint.
    Exposes service status, model availability, and runtime parameters.
    Reports 'healthy' only when the genuine trained model has loaded successfully.
    """
    model_status = model_service.get_status()
    overall_status = "healthy" if model_status["is_ready"] else "unavailable"

    return {
        "status": overall_status,
        "service": settings.PROJECT_NAME,
        "environment": settings.APP_ENV,
        "api_version": "1.0.0",
        "model": model_status,
        "storage": {
            "uploads_dir_exists": os.path.exists(settings.UPLOAD_DIR),
            "frames_dir_exists": os.path.exists(settings.FRAME_DIR),
            "reports_dir_exists": os.path.exists(settings.REPORT_DIR)
        }
    }
