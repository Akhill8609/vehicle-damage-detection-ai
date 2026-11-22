import os
from fastapi import APIRouter
from app.config import settings
from app.services.cost_service import cost_service
from app.services.model_service import model_service
from app.services.vehicle_gate_service import vehicle_gate_service
from app.services.vehicle_identifier_service import vehicle_identifier_service

router = APIRouter(tags=["System"])


@router.get("/health")
def health_check():
    """
    System health and environment inspection endpoint.
    Reports all 3 stages of the pipeline:
      Stage 1: Vehicle Identifier (Google AI Studio Gemini API with local fallback)
      Stage 2: Damage Severity (Local Fine-Tuned MobileNetV2 CNN)
      Stage 3: Comparative Repair Cost (Trained Indian Car ML Model)
    """
    model_status = model_service.get_status()
    cost_status = cost_service.get_status()
    identifier_status = vehicle_identifier_service.get_status()

    is_healthy = model_status["is_ready"] and cost_status["is_ready"]
    overall_status = "healthy" if is_healthy else "degraded"

    return {
        "status": overall_status,
        "service": settings.PROJECT_NAME,
        "environment": settings.APP_ENV,
        "api_version": "1.0.0",
        "pipeline_stages": {
            "stage_1_vehicle_identifier": identifier_status,
            "stage_2_damage_severity": model_status,
            "stage_3_repair_cost_ml": cost_status,
        },
        "model": model_status,
        "damage_model": model_status,
        "vehicle_identifier": identifier_status,
        "vehicle_gate": vehicle_gate_service.get_status(),
        "cost_model": cost_status,
        "storage": {
            "uploads_dir_exists": os.path.exists(settings.UPLOAD_DIR),
            "frames_dir_exists": os.path.exists(settings.FRAME_DIR),
            "reports_dir_exists": os.path.exists(settings.REPORT_DIR),
        },
    }
