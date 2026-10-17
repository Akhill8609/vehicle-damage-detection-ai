import os
from fastapi import APIRouter
from app.config import settings

router = APIRouter(tags=["System"])


@router.get("/health")
def health_check():
    """
    System health and environment inspection endpoint.
    Exposes service status, model availability, and runtime parameters.
    """
    model_exists = os.path.isfile(settings.MODEL_WEIGHTS_PATH)
    
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "environment": settings.APP_ENV,
        "api_version": "1.0.0",
        "model": {
            "target_architecture": "MobileNetV2 (Transfer Learning, 224x224)",
            "weights_path": settings.MODEL_WEIGHTS_PATH,
            "weights_present": model_exists,
            "supported_classes": settings.severity_classes_list,
            "status": "ready" if model_exists else "weights_pending_training"
        },
        "storage": {
            "uploads_dir_exists": os.path.exists(settings.UPLOAD_DIR),
            "frames_dir_exists": os.path.exists(settings.FRAME_DIR),
            "reports_dir_exists": os.path.exists(settings.REPORT_DIR)
        }
    }
