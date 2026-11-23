import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import PROJECT_ROOT, settings
from app.db.models import AssessmentRecord
from app.db.session import get_db
from app.services.cost_service import cost_service
from app.services.gradcam_service import gradcam_service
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
from app.services.video_service import VideoProcessingError, video_service

router = APIRouter(tags=["Inference"])

SEVERITY_ORDER: List[str] = ["undamaged", "minor", "moderate", "severe"]


def fuse_severity(cnn_result: Dict[str, Any], vision_result: Dict[str, Any]) -> Dict[str, Any]:
    """
    Ensemble fusion of Stage 2 Local MobileNetV2 Multi-Crop CNN and Stage 1 High-Resolution Vision.
    Solves the low-res 224x224 generalization failure where crumpled bonnets, cracked bumpers,
    or dented panels are misclassified as undamaged.
    """
    id_source = vision_result.get("identification_source", "local_fallback")
    is_damaged_vis = bool(vision_result.get("is_damaged") or len(vision_result.get("damaged_panels", [])) > 0)
    vis_sev = vision_result.get("visual_severity", "undamaged")
    vis_conf = float(vision_result.get("visual_severity_confidence", 0.50))

    cnn_class = cnn_result["predicted_class"]
    cnn_conf = float(cnn_result["confidence"])
    probs = cnn_result.get("class_probabilities", {})
    damage_prob = float(
        cnn_result.get("damage_probability")
        if cnn_result.get("damage_probability") is not None
        else (probs.get("minor", 0.0) + probs.get("moderate", 0.0) + probs.get("severe", 0.0))
    )

    if id_source in ["gemini_vision", "gemini_api"]:
        decision_source = "hybrid_cnn_vlm_ensemble"

        if is_damaged_vis:
            candidate = vis_sev if vis_sev != "undamaged" else "minor"

            if vis_conf >= 0.60:
                cand_idx = SEVERITY_ORDER.index(candidate) if candidate in SEVERITY_ORDER else 1
                cnn_idx = SEVERITY_ORDER.index(cnn_class) if cnn_class in SEVERITY_ORDER else cand_idx

                # If local CNN strongly detects a HIGHER damage tier at >= 0.70 confidence, promote it
                if cnn_idx > cand_idx and cnn_conf >= 0.70:
                    fused_class = cnn_class
                    fused_conf = cnn_conf
                    rationale = (
                        f"Visual damage ({candidate}) confirmed and promoted to {cnn_class} by high-confidence "
                        f"local CNN ({cnn_conf*100:.1f}%)."
                    )
                else:
                    fused_class = candidate
                    fused_conf = vis_conf
                    rationale = (
                        f"High-resolution visual inspection detected verified damage on "
                        f"{len(vision_result.get('damaged_panels', []))} panel(s) ({candidate})."
                    )
            else:
                if cnn_class in ["minor", "moderate", "severe"]:
                    fused_class = cnn_class
                    fused_conf = cnn_conf
                    rationale = f"Visual damage observed; adopted local CNN prediction ({cnn_class}, {cnn_conf*100:.1f}%)."
                else:
                    fused_class = candidate
                    fused_conf = max(0.55, vis_conf)
                    rationale = f"Visual damage detected on panels; overridden low-res undamaged to {candidate}."

            # Hard invariant: verified visible panel damage CANNOT be classified as undamaged
            if fused_class == "undamaged":
                fused_class = "minor"
                fused_conf = 0.60

        elif not is_damaged_vis and len(vision_result.get("damaged_panels", [])) == 0:
            # Symmetry for subtle scratches: if Vision predicts undamaged with < 0.90 certainty,
            # but local MobileNetV2 multi-crop detected damage mass >= 0.50, preserve minor
            if vis_conf < 0.90 and damage_prob >= 0.50:
                fused_class = "minor" if cnn_class in ["undamaged", "minor"] else cnn_class
                fused_conf = max(0.55, damage_prob)
                rationale = (
                    f"Local MobileNetV2 detected damage mass ({damage_prob*100:.1f}%); "
                    f"preserved minor severity for subtle scuff/scratch against lower visual certainty ({vis_conf*100:.1f}%)."
                )
            elif cnn_class in ["moderate", "severe"] and cnn_conf >= 0.75:
                fused_class = cnn_class
                fused_conf = cnn_conf
                rationale = f"Local CNN strongly detected {cnn_class} ({cnn_conf*100:.1f}%), taking precedence over pristine visual appearance."
            elif vis_conf >= 0.75:
                fused_class = "undamaged"
                fused_conf = vis_conf
                rationale = "High-resolution visual inspection confirmed all exterior panels intact with pristine factory finish."
            else:
                if cnn_class in ["minor", "moderate", "severe"]:
                    fused_class = cnn_class
                    fused_conf = cnn_conf
                    rationale = f"Evaluated via hybrid ensemble (CNN: {cnn_class})."
                else:
                    fused_class = vis_sev
                    fused_conf = vis_conf
                    rationale = f"Evaluated via hybrid ensemble (Visual: {vis_sev})."
    else:
        # Offline fallback: Local MobileNetV2 Multi-Crop + hierarchical damage-mass rule
        decision_source = "local_mobilenetv2_multicrop"
        fused_class = cnn_class
        fused_conf = cnn_conf
        rationale = f"Offline local multi-crop CNN prediction ({cnn_result.get('decision_rule', 'direct_argmax')})."

    return {
        "overall_severity": fused_class,
        "fused_confidence": round(fused_conf, 4),
        "decision_source": decision_source,
        "fusion_rationale": rationale,
    }


def _run_gate_and_prediction(
    image_bytes: bytes, filename: Optional[str] = None
) -> Tuple[Dict[str, Any], Dict[str, Any], Dict[str, Any]]:
    """
    Validates image payload, executes Stage-1 Vehicle Verification Gate & Visual Inspection,
    runs downstream MobileNetV2 Multi-Crop inference, and computes hybrid ensemble fusion.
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

    # 2. Stage-1 Vehicle Verification Gate & Visual Inspection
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

    # 3. Stage-2 MobileNetV2 Multi-Crop Severity Classification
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

    # 4. Hybrid CNN + VLM Ensemble Fusion
    fused = fuse_severity(prediction, gate_result)

    return prediction, gate_result, fused


@router.post("/predict")
async def predict_damage_severity(
    file: UploadFile = File(..., description="Vehicle damage photo (JPEG, PNG, WebP)"),
):
    """
    3-Stage Hybrid Deep Learning Inference Endpoint:
      Stage 1: Vehicle verification & High-Resolution visual exterior inspection.
      Stage 2: 4-class multi-crop MobileNetV2 damage severity inference.
      Ensemble: Hybrid CNN + VLM fusion resolving false undamaged classifications.
    """
    content = await file.read()
    prediction, gate_result, fused = _run_gate_and_prediction(content, filename=file.filename)

    return {
        "success": True,
        "filename": file.filename,
        "predicted_class": fused["overall_severity"],
        "overall_severity": fused["overall_severity"],
        "confidence": fused["fused_confidence"],
        "decision_source": fused["decision_source"],
        "fusion_rationale": fused["fusion_rationale"],
        "class_probabilities": prediction["class_probabilities"],
        "cnn_raw_prediction": {
            "predicted_class": prediction["predicted_class"],
            "raw_top_class": prediction.get("raw_top_class"),
            "confidence": prediction["confidence"],
            "damage_probability": prediction.get("damage_probability"),
            "decision_rule": prediction.get("decision_rule"),
            "crop_count": prediction.get("crop_count", 5),
        },
        "visual_inspection": {
            "is_damaged": gate_result.get("is_damaged", False),
            "visual_severity": gate_result.get("visual_severity", "undamaged"),
            "visual_severity_confidence": gate_result.get("visual_severity_confidence", 0.50),
            "damaged_panels": gate_result.get("damaged_panels", []),
            "damage_observations": gate_result.get("damage_observations", ""),
        },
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
            "brand_tier": gate_result.get("brand_tier"),
            "estimated_ex_showroom_lakhs": gate_result.get("estimated_ex_showroom_lakhs"),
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
    Integrates Stage-1 Vehicle Verification Gate & Visual Inspection, Stage-2 Multi-Crop MobileNetV2 severity inference,
    Hybrid CNN+VLM Ensemble Fusion, Stage-3 Panel-Aware Indian Car Repair Cost calculation, managed image file storage,
    and SQLite persistence.
    """
    content = await file.read()
    prediction, gate_result, fused = _run_gate_and_prediction(content, filename=file.filename)

    assessment_id = str(uuid.uuid4())
    final_severity = fused["overall_severity"]

    # Extract Stage 1 vehicle identity
    detected_brand = gate_result.get("brand")
    detected_model = gate_result.get("model")
    detected_segment = gate_result.get("body_segment") or "sedan"
    detected_plate = gate_result.get("registration_plate")
    vehicle_conf = gate_result.get("vehicle_confidence")
    id_source = gate_result.get("identification_source", "local_fallback")
    damaged_panels = gate_result.get("damaged_panels", [])
    damage_observations = gate_result.get("damage_observations", "")
    visual_severity = gate_result.get("visual_severity", "undamaged")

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
        severity=final_severity,
        vehicle_category=effective_category,
        brand=detected_brand,
        model=detected_model,
        class_probabilities=prediction["class_probabilities"],
        damage_probability=prediction.get("damage_probability"),
        damaged_panel_count=len(damaged_panels),
        estimated_ex_showroom_lakhs=gate_result.get("estimated_ex_showroom_lakhs"),
        brand_tier=gate_result.get("brand_tier"),
        damaged_panels=damaged_panels,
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

    # Generate OpenCV Grad-CAM explainability heatmap from MobileNetV2
    gradcam_dest = upload_dir / f"{assessment_id}_gradcam.jpg"
    try:
        target_idx = SEVERITY_ORDER.index(final_severity) if final_severity in SEVERITY_ORDER else None
        # If undamaged but damage mass exists, target damage class to reveal scuffs
        if target_idx == 0 and prediction.get("damage_probability", 0.0) >= 0.25:
            target_idx = 1
        gradcam_res = gradcam_service.generate_gradcam(
            image_input=content,
            target_class_idx=target_idx,
            output_path=gradcam_dest,
            assessment_id=assessment_id,
        )
        rel_gradcam_path = f"storage/uploads/{assessment_id}_gradcam.jpg" if gradcam_dest.is_file() else None
    except Exception:
        rel_gradcam_path = None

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
        gradcam_path=rel_gradcam_path,
        predicted_class=final_severity,
        confidence=fused["fused_confidence"],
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
        damaged_panels_json=damaged_panels,
        damage_observations=damage_observations,
        visual_severity=visual_severity,
        decision_source=fused["decision_source"],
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
    record_dict["raw_predicted_class"] = prediction.get("raw_top_class") or prediction.get("predicted_class") or "-"
    record_dict["overall_severity"] = final_severity
    record_dict["decision_source"] = fused["decision_source"]
    record_dict["fusion_rationale"] = fused["fusion_rationale"]
    record_dict["damaged_panels"] = damaged_panels
    record_dict["damage_observations"] = damage_observations
    record_dict["visual_severity"] = visual_severity
    record_dict["vehicle_verification"] = {
        "is_vehicle": True,
        "vehicle_probability": gate_result.get("vehicle_confidence") or gate_result.get("vehicle_probability", 1.0),
        "matched_label": gate_result.get("detected_subject") or gate_result.get("matched_label", "vehicle"),
        "gate_time_ms": gate_result.get("gate_time_ms", 0.0),
        "brand": detected_brand,
        "model": detected_model,
        "body_segment": effective_category,
        "brand_tier": gate_result.get("brand_tier"),
        "estimated_ex_showroom_lakhs": gate_result.get("estimated_ex_showroom_lakhs"),
        "registration_plate": detected_plate,
        "identification_source": id_source,
        "is_damaged": gate_result.get("is_damaged", False),
        "visual_severity": visual_severity,
        "damaged_panels": damaged_panels,
        "damage_observations": damage_observations,
    }
    return record_dict


@router.post("/assessments/upload-video")
async def upload_video_assessment(
    file: UploadFile = File(..., description="Vehicle walkaround video (.mp4, .mov, .webm, .avi, .mkv)"),
    vehicle_category: Optional[str] = Form("auto", description="Vehicle body type: hatchback, sedan, suv, luxury, or auto"),
    vehicle_id: Optional[str] = Form(None, description="Vehicle registration identifier (optional, auto-detected if visible)"),
    vehicle_make_model: Optional[str] = Form(None, description="Vehicle make and model (optional, auto-detected if recognized)"),
    db: Session = Depends(get_db),
):
    """
    OpenCV Walkaround Video Inspection Pipeline:
      1. Validates video payload (size, container, zero-byte guard).
      2. Decodes frames sequentially with OpenCV VideoCapture.
      3. Measures Laplacian variance sharpness to reject motion blur.
      4. Partitions walkaround video into equal temporal bins, selecting the sharpest keyframe per bin.
      5. Runs Stage-1 Vehicle Verification Gate on candidate keyframe (422 rejection if non-vehicle).
      6. Runs Stage-2 MobileNetV2 Multi-Crop severity inference across all extracted keyframes.
      7. Aggregates worst-case peak damage and extracts representative keyframe.
      8. Generates genuine Grad-CAM damage heatmap directly from MobileNetV2 on the peak keyframe.
      9. Estimates repair cost via Stage-3 Panel-Aware Indian Car ML Cost Model.
      10. Persists keyframe metadata and AssessmentRecord to database.
    """
    content = await file.read()
    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded video payload is empty (0 bytes).",
        )

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Video size ({len(content)/(1024*1024):.1f} MB) exceeds maximum allowed limit ({settings.MAX_UPLOAD_SIZE_MB} MB).",
        )

    assessment_id = str(uuid.uuid4())

    try:
        video_result = video_service.process_walkaround_video(
            video_bytes=content,
            filename=file.filename or "walkaround.mp4",
            assessment_id=assessment_id,
            vehicle_category=vehicle_category or "auto",
            vehicle_id=vehicle_id,
            vehicle_make_model=vehicle_make_model,
        )
    except NonVehicleImageError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=e.to_dict(),
        )
    except VideoProcessingError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Video walkaround processing failed: {str(e)}",
        )

    # Persist AssessmentRecord to database
    record = AssessmentRecord(
        id=assessment_id,
        created_at=datetime.now(timezone.utc),
        vehicle_id=video_result["final_vehicle_id"],
        vehicle_make_model=video_result["final_make_model"],
        vehicle_category=video_result["effective_category"],
        media_type="video",
        image_filename=video_result["image_filename"],
        image_path=video_result["image_path"],
        gradcam_path=video_result.get("gradcam_path"),
        video_duration_sec=video_result.get("video_duration_sec"),
        frames_analyzed=video_result.get("frames_analyzed"),
        keyframes_json=video_result.get("keyframes"),
        predicted_class=video_result["final_severity"],
        confidence=video_result["confidence"],
        class_probabilities=video_result["class_probabilities"],
        inference_time_ms=video_result["inference_time_ms"],
        target_architecture=video_result["target_architecture"],
        is_trained_inference=True,
        estimates=video_result["estimates"],
        detected_brand=video_result.get("detected_brand"),
        detected_model=video_result.get("detected_model"),
        detected_segment=video_result.get("detected_segment"),
        vehicle_confidence=video_result.get("vehicle_confidence"),
        detected_registration=video_result.get("detected_registration"),
        identification_source=video_result.get("identification_source"),
        matched_catalog_vehicle=video_result.get("matched_catalog_vehicle"),
        pricing_engine=video_result.get("pricing_engine"),
        damage_probability=video_result.get("damage_probability"),
        decision_rule=video_result.get("decision_rule"),
        damaged_panels_json=video_result.get("damaged_panels"),
        damage_observations=video_result.get("damage_observations"),
        visual_severity=video_result.get("visual_severity"),
        decision_source=video_result.get("decision_source"),
    )

    # Pre-generate PDF report
    try:
        pdf_path = report_service.generate_pdf_report(record)
        record.report_path = str(pdf_path)
    except Exception:
        pass

    db.add(record)
    db.commit()
    db.refresh(record)

    record_dict = record.to_dict()
    record_dict["raw_predicted_class"] = video_result.get("predicted_class")
    record_dict["overall_severity"] = video_result["final_severity"]
    record_dict["decision_source"] = video_result["decision_source"]
    record_dict["fusion_rationale"] = video_result["fusion_rationale"]
    record_dict["peak_keyframe_number"] = video_result.get("peak_keyframe_number")
    record_dict["peak_keyframe_time_sec"] = video_result.get("peak_keyframe_time_sec")
    record_dict["total_processing_time_ms"] = video_result.get("total_processing_time_ms")
    gate_res = video_result.get("gate_result", {})
    record_dict["vehicle_verification"] = {
        "is_vehicle": True,
        "vehicle_probability": gate_res.get("vehicle_confidence") or gate_res.get("vehicle_probability", 1.0),
        "matched_label": gate_res.get("detected_subject") or gate_res.get("matched_label", "vehicle"),
        "gate_time_ms": gate_res.get("gate_time_ms", 0.0),
        "brand": video_result.get("detected_brand"),
        "model": video_result.get("detected_model"),
        "body_segment": video_result.get("effective_category"),
        "brand_tier": gate_res.get("brand_tier"),
        "estimated_ex_showroom_lakhs": gate_res.get("estimated_ex_showroom_lakhs"),
        "registration_plate": video_result.get("detected_registration"),
        "identification_source": video_result.get("identification_source"),
        "is_damaged": gate_res.get("is_damaged", False),
        "visual_severity": video_result.get("visual_severity"),
        "damaged_panels": video_result.get("damaged_panels"),
        "damage_observations": video_result.get("damage_observations"),
    }
    return record_dict
