import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import PROJECT_ROOT, settings
from app.db.models import AssessmentRecord
from app.db.session import get_db
from app.services.cost_service import cost_service
from app.services.model_service import (
    ImageValidationError,
    ModelNotReadyError,
    model_service,
)
from app.services.report_service import report_service

router = APIRouter(tags=["Inference"])


def _run_prediction(image_bytes: bytes, filename: Optional[str] = None) -> Dict[str, Any]:
    """Helper to run model inference and handle service exceptions."""
    if len(image_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image payload is empty (0 bytes).",
        )

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(image_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image size ({len(image_bytes)/(1024*1024):.2f} MB) exceeds maximum allowed limit ({settings.MAX_UPLOAD_SIZE_MB} MB).",
        )

    try:
        return model_service.predict(image_bytes)
    except ModelNotReadyError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model unavailable: {str(e)}",
        )
    except ImageValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid image: {str(e)}",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference pipeline error: {str(e)}",
        )


@router.post("/predict")
async def predict_damage_severity(
    file: UploadFile = File(..., description="Vehicle damage photo (JPEG, PNG, WebP)"),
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
        "is_trained_inference": prediction["is_trained_inference"],
    }


@router.post("/assessments/upload-image")
async def upload_image_assessment(
    file: UploadFile = File(..., description="Vehicle damage photo"),
    vehicle_category: str = Form("sedan", description="Vehicle body type: hatchback, sedan, suv, luxury"),
    vehicle_id: str = Form("MH-12-AB-3042", description="Vehicle registration identifier"),
    vehicle_make_model: str = Form("Vehicle (Standard)", description="Vehicle make and model"),
    db: Session = Depends(get_db),
):
    """
    Assessment image upload endpoint matching API specification section 2.1.
    Integrates genuine MobileNetV2 severity inference, authoritative repair cost calculation,
    managed image file storage, and SQLite persistence.
    """
    content = await file.read()
    prediction = _run_prediction(content, filename=file.filename)

    assessment_id = str(uuid.uuid4())
    cleaned_category = vehicle_category.strip().lower()

    # Calculate authoritative comparative repair cost estimates
    estimates = cost_service.calculate_repair_cost(
        severity=prediction["predicted_class"],
        vehicle_category=cleaned_category,
    )

    # Managed safe image storage
    upload_dir = (PROJECT_ROOT / "storage" / "uploads").resolve()
    upload_dir.mkdir(parents=True, exist_ok=True)
    orig_ext = Path(file.filename or "upload.jpg").suffix.lower() or ".jpg"
    if orig_ext not in [".jpg", ".jpeg", ".png", ".webp"]:
        orig_ext = ".jpg"
    safe_filename = f"{assessment_id}{orig_ext}"
    image_dest = upload_dir / safe_filename
    image_dest.write_bytes(content)
    rel_image_path = f"storage/uploads/{safe_filename}"

    # Database record persistence
    record = AssessmentRecord(
        id=assessment_id,
        created_at=datetime.now(timezone.utc),
        vehicle_id=vehicle_id.strip() if vehicle_id else "VEH-UNKNOWN",
        vehicle_make_model=vehicle_make_model.strip() if vehicle_make_model else "Vehicle (Standard)",
        vehicle_category=cleaned_category,
        media_type="image",
        image_filename=file.filename or safe_filename,
        image_path=rel_image_path,
        predicted_class=prediction["predicted_class"],
        confidence=prediction["confidence"],
        class_probabilities=prediction["class_probabilities"],
        inference_time_ms=prediction["inference_time_ms"],
        target_architecture=prediction["target_architecture"],
        is_trained_inference=prediction["is_trained_inference"],
        estimates=estimates,
    )

    # Pre-generate PDF report
    try:
        pdf_path = report_service.generate_pdf_report(record)
        record.report_path = str(pdf_path)
    except Exception:
        # Fall back to on-demand generation
        pass

    db.add(record)
    db.commit()
    db.refresh(record)

    return record.to_dict()
