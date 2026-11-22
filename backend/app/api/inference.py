import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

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
from app.services.vehicle_gate_service import (
    NonVehicleImageError,
    vehicle_gate_service,
)
from app.services.vehicle_identifier_service import vehicle_identifier_service

router = APIRouter(tags=["Inference"])


def _run_gate_and_prediction(
    image_bytes: bytes, filename: Optional[str] = None
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """
    Validates image payload, executes Stage-1 Vehicle Verification Gate,
    and runs downstream MobileNetV2 damage severity inference.
    """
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

    # 1. Structural image validation (integrity, channels, minimum dimensions)
    try:
        model_service.validate_image_input(image_bytes)
    except ImageValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid image: {str(e)}",
        )

    # 2. Stage-1 Vehicle Verification Gate
    try:
        gate_result = vehicle_identifier_service.identify_vehicle(image_bytes, filename=filename)
    except NonVehicleImageError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=e.to_dict(),
        )
    except ImageValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid image: {str(e)}",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Vehicle verification gate failure: {str(e)}",
        )

    # 3. Stage-2 MobileNetV2 Damage Severity Classification
    try:
        prediction = model_service.predict(image_bytes)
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

    return prediction, gate_result


@router.post("/predict")
async def predict_damage_severity(
    file: UploadFile = File(..., description="Vehicle damage photo (JPEG, PNG, WebP)"),
):
    """
    Two-stage deep learning inference endpoint:
      Stage 1: Vehicle verification gate (MobileNetV2 ImageNet-1K).
      Stage 2: 4-class damage severity classification (MobileNetV2 fine-tuned).
    """
    content = await file.read()
    prediction, gate_result = _run_gate_and_prediction(content, filename=file.filename)

    return {
        "success": True,
        "filename": file.filename,
        "predicted_class": prediction["predicted_class"],
        "confidence": prediction["confidence"],
        "class_probabilities": prediction["class_probabilities"],
        "inference_time_ms": prediction["inference_time_ms"],
        "target_architecture": prediction["target_architecture"],
        "is_trained_inference": prediction["is_trained_inference"],
        "vehicle_verification": {
            "is_vehicle": True,
            "vehicle_probability": gate_result.get("vehicle_confidence") or gate_result.get("vehicle_probability", 1.0),
            "matched_label": gate_result.get("detected_subject") or gate_result.get("matched_label", "vehicle"),
            "gate_time_ms": gate_result.get("gate_time_ms", 0.0),
            "brand": gate_result.get("brand"),
            "model": gate_result.get("model"),
            "body_segment": gate_result.get("body_segment"),
            "registration_plate": gate_result.get("registration_plate"),
            "identification_source": gate_result.get("identification_source", "local_fallback"),
        },
    }


@router.post("/assessments/upload-image")
async def upload_image_assessment(
    file: UploadFile = File(..., description="Vehicle damage photo"),
    vehicle_category: Optional[str] = Form("auto", description="Vehicle body type: hatchback, sedan, suv, luxury, or auto"),
    vehicle_id: Optional[str] = Form(None, description="Vehicle registration identifier (optional, auto-detected if visible)"),
    vehicle_make_model: Optional[str] = Form(None, description="Vehicle make and model (optional, auto-detected if recognized)"),
    db: Session = Depends(get_db),
):
    """
    Assessment image upload endpoint matching API specification section 2.1.
    Integrates Stage-1 Vehicle Verification Gate, genuine MobileNetV2 severity inference,
    authoritative repair cost calculation, managed image file storage, and SQLite persistence.
    """
    content = await file.read()
    prediction, gate_result = _run_gate_and_prediction(content, filename=file.filename)

    assessment_id = str(uuid.uuid4())

    # Extract Stage 1 vehicle identity
    detected_brand = gate_result.get("brand")
    detected_model = gate_result.get("model")
    detected_segment = gate_result.get("body_segment") or "sedan"
    detected_plate = gate_result.get("registration_plate")
    vehicle_conf = gate_result.get("vehicle_confidence")
    id_source = gate_result.get("identification_source", "local_fallback")

    # Determine effective category (explicit non-auto input takes priority)
    cleaned_category = (vehicle_category or "auto").strip().lower()
    if cleaned_category != "auto" and cleaned_category in ["hatchback", "sedan", "suv", "luxury"]:
        effective_category = cleaned_category
    else:
        effective_category = detected_segment

    # Determine vehicle id / registration (explicit custom value takes priority)
    if vehicle_id and vehicle_id.strip() and vehicle_id.strip() not in ["MH-12-AB-3042", "auto"]:
        final_vehicle_id = vehicle_id.strip()
    elif detected_plate:
        final_vehicle_id = detected_plate
    else:
        final_vehicle_id = f"IND-{assessment_id[:6].upper()}"

    # Determine vehicle make & model description (explicit custom value takes priority)
    if vehicle_make_model and vehicle_make_model.strip() and vehicle_make_model.strip() not in ["Vehicle (Standard)", "auto"]:
        final_make_model = vehicle_make_model.strip()
    elif detected_brand and detected_model:
        final_make_model = f"{detected_brand} {detected_model}"
    else:
        final_make_model = gate_result.get("detected_subject") or "Indian Market Vehicle"

    # Calculate authoritative comparative repair cost estimates using trained Indian Car ML model
    estimates = cost_service.calculate_repair_cost(
        severity=prediction["predicted_class"],
        vehicle_category=effective_category,
        brand=detected_brand,
        model=detected_model,
        class_probabilities=prediction["class_probabilities"],
        damage_probability=prediction.get("damage_probability"),
    )

    # Managed safe image storage (executed only after Stage 1 & 2 verification)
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
        vehicle_id=final_vehicle_id,
        vehicle_make_model=final_make_model,
        vehicle_category=effective_category,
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
        detected_brand=detected_brand,
        detected_model=detected_model,
        detected_segment=effective_category,
        vehicle_confidence=vehicle_conf,
        detected_registration=detected_plate,
        identification_source=id_source,
        matched_catalog_vehicle=estimates.get("matched_catalog_vehicle"),
        pricing_engine=estimates.get("pricing_engine", "trained_indian_car_ml_model"),
        damage_probability=prediction.get("damage_probability"),
        decision_rule=prediction.get("decision_rule", "direct_argmax"),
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

    record_dict = record.to_dict()
    record_dict["vehicle_verification"] = {
        "is_vehicle": True,
        "vehicle_probability": gate_result.get("vehicle_confidence") or gate_result.get("vehicle_probability", 1.0),
        "matched_label": gate_result.get("detected_subject") or gate_result.get("matched_label", "vehicle"),
        "gate_time_ms": gate_result.get("gate_time_ms", 0.0),
        "brand": detected_brand,
        "model": detected_model,
        "body_segment": effective_category,
        "registration_plate": detected_plate,
        "identification_source": id_source,
    }
    return record_dict
