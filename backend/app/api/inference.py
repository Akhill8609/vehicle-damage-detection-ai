import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status

from app.config import settings
from app.services.model_service import (
    ImageValidationError,
    ModelNotReadyError,
    model_service
)

router = APIRouter(tags=["Inference"])


def _run_prediction(image_bytes: bytes, filename: Optional[str] = None) -> Dict[str, Any]:
    """Helper to run model inference and handle service exceptions."""
    if len(image_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image payload is empty (0 bytes)."
        )

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(image_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image size ({len(image_bytes)/(1024*1024):.2f} MB) exceeds maximum allowed limit ({settings.MAX_UPLOAD_SIZE_MB} MB)."
        )

    try:
        return model_service.predict(image_bytes)
    except ModelNotReadyError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model unavailable: {str(e)}"
        )
    except ImageValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid image: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference pipeline error: {str(e)}"
        )


@router.post("/predict")
async def predict_damage_severity(
    file: UploadFile = File(..., description="Vehicle damage photo (JPEG, PNG, WebP)")
):
    """
    Genuine deep learning inference endpoint for vehicle damage severity classification.
    Processes uploaded image with trained MobileNetV2 model.
    Returns predicted class, 4-class probabilities, and measured inference duration.
    """
    content = await file.read()
    prediction = _run_prediction(content, filename=file.filename)

    return {
        "success": True,
        "filename": file.filename,
        "predicted_class": prediction["predicted_class"],
        "confidence": prediction["confidence"],
        "class_probabilities": prediction["class_probabilities"],
        "inference_time_ms": prediction["inference_time_ms"],
        "target_architecture": prediction["target_architecture"],
        "is_trained_inference": prediction["is_trained_inference"]
    }


@router.post("/assessments/upload-image")
async def upload_image_assessment(
    file: UploadFile = File(..., description="Vehicle damage photo"),
    vehicle_category: str = Form("sedan", description="Vehicle body type: hatchback, sedan, suv, luxury")
):
    """
    Assessment image upload endpoint matching API specification section 2.1.
    Integrates genuine MobileNetV2 severity inference.
    """
    content = await file.read()
    prediction = _run_prediction(content, filename=file.filename)

    return {
        "success": True,
        "assessment_id": str(uuid.uuid4()),
        "media_type": "image",
        "filename": file.filename,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "vehicle_category": vehicle_category,
        "overall_severity": prediction["predicted_class"],
        "predicted_class": prediction["predicted_class"],
        "confidence": prediction["confidence"],
        "class_probabilities": prediction["class_probabilities"],
        "inference_time_ms": prediction["inference_time_ms"],
        "target_architecture": prediction["target_architecture"],
        "is_trained_inference": prediction["is_trained_inference"]
    }
