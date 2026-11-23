import logging
import os
import re
import shutil
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config import PROJECT_ROOT
from app.db.models import AssessmentRecord
from app.db.session import get_db
from app.services.cost_service import cost_service
from app.services.report_service import report_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/assessments", tags=["Assessments"])


class CostCalculationRequest(BaseModel):
    severity: str = Field(..., description="Damage severity tier: undamaged, minor, moderate, severe")
    vehicle_category: str = Field("sedan", description="Vehicle category: hatchback, sedan, suv, luxury")


@router.get("", response_model=List[Dict[str, Any]])
def list_assessments(
    severity: Optional[str] = Query(None, description="Filter by predicted severity"),
    search: Optional[str] = Query(None, description="Search by vehicle ID or make/model"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """
    Retrieves database-backed inspection assessment records ordered by creation date descending.
    Supports filtering by severity tier and text search across vehicle metadata.
    """
    query = db.query(AssessmentRecord)

    if severity and severity.lower() != "all":
        query = query.filter(AssessmentRecord.predicted_class == severity.strip().lower())

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            (AssessmentRecord.vehicle_id.ilike(search_pattern))
            | (AssessmentRecord.vehicle_make_model.ilike(search_pattern))
            | (AssessmentRecord.id.ilike(search_pattern))
        )

    records = query.order_by(AssessmentRecord.created_at.desc()).offset(offset).limit(limit).all()
    return [r.to_dict() for r in records]


@router.get("/{assessment_id}", response_model=Dict[str, Any])
def get_assessment_by_id(assessment_id: str, db: Session = Depends(get_db)):
    """
    Fetches a specific assessment record by UUID.
    """
    record = db.query(AssessmentRecord).filter(AssessmentRecord.id == assessment_id.strip()).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Assessment with ID '{assessment_id}' not found.",
        )
    return record.to_dict()


@router.get("/{assessment_id}/gradcam")
def get_assessment_gradcam(assessment_id: str, db: Session = Depends(get_db)):
    """
    Returns the OpenCV Grad-CAM damage heatmap JPEG for the specified assessment.
    """
    record = db.query(AssessmentRecord).filter(AssessmentRecord.id == assessment_id.strip()).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Assessment '{assessment_id}' not found.",
        )

    # Check candidate paths: record.gradcam_path, storage/uploads/{id}_gradcam.jpg, storage/temp_frames/{id}/gradcam.jpg
    candidates = []
    if record.gradcam_path:
        p = Path(record.gradcam_path)
        candidates.append(p if p.is_absolute() else (PROJECT_ROOT / p).resolve())
    candidates.append((PROJECT_ROOT / "storage" / "uploads" / f"{record.id}_gradcam.jpg").resolve())
    candidates.append((PROJECT_ROOT / "storage" / "temp_frames" / record.id / "gradcam.jpg").resolve())

    for c in candidates:
        if c.is_file():
            return FileResponse(path=str(c), media_type="image/jpeg")

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Grad-CAM explainability heatmap not available for assessment '{assessment_id}'.",
    )


@router.get("/{assessment_id}/frames/{frame_filename}")
def get_assessment_keyframe(
    assessment_id: str,
    frame_filename: str,
    db: Session = Depends(get_db),
):
    """
    Returns an extracted walkaround keyframe JPEG image with path traversal protection.
    """
    if not re.match(r"^[a-zA-Z0-9_\-]+\.(jpg|jpeg|png)$", frame_filename):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid keyframe filename parameter.",
        )

    clean_aid = assessment_id.strip()
    frame_path = (PROJECT_ROOT / "storage" / "temp_frames" / clean_aid / frame_filename).resolve()

    expected_parent = (PROJECT_ROOT / "storage" / "temp_frames" / clean_aid).resolve()
    if expected_parent not in frame_path.parents and frame_path.parent != expected_parent:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Path traversal detected.",
        )

    if not frame_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Keyframe '{frame_filename}' not found for assessment '{assessment_id}'.",
        )

    return FileResponse(path=str(frame_path), media_type="image/jpeg")


@router.get("/{assessment_id}/report.pdf")
def download_inspection_report_pdf(assessment_id: str, db: Session = Depends(get_db)):
    """
    Generates and returns an authoritative PDF inspection report for the specified assessment.
    """
    record = db.query(AssessmentRecord).filter(AssessmentRecord.id == assessment_id.strip()).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cannot generate report: Assessment '{assessment_id}' not found.",
        )

    try:
        pdf_path = report_service.generate_pdf_report(record)
        if not pdf_path.is_file():
            raise RuntimeError("Report generator finished but output PDF file was not created.")

        record.report_path = str(pdf_path)
        db.commit()

        safe_filename = f"Inspection_Report_{record.vehicle_id}_{assessment_id[:8]}.pdf"
        return FileResponse(
            path=str(pdf_path),
            media_type="application/pdf",
            filename=safe_filename,
            headers={
                "Content-Disposition": f'attachment; filename="{safe_filename}"'
            },
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate PDF inspection report: {str(e)}",
        )


@router.post("/calculate-cost", response_model=Dict[str, Any])
def calculate_repair_cost_endpoint(payload: CostCalculationRequest):
    """
    Standalone calculation endpoint for dynamic cost benchmarking.
    Enables frontend sliders and matrix exploration using authoritative backend rates.
    """
    try:
        return cost_service.calculate_repair_cost(
            severity=payload.severity,
            vehicle_category=payload.vehicle_category,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.delete("/{assessment_id}", response_model=Dict[str, Any])
def delete_assessment_by_id(assessment_id: str, db: Session = Depends(get_db)):
    """
    Permanently deletes a specific assessment record from SQLite database
    and safely removes all associated files on disk (uploaded image, Grad-CAM heatmap,
    temp frames directory, and generated PDF reports).
    """
    clean_aid = assessment_id.strip()
    record = db.query(AssessmentRecord).filter(AssessmentRecord.id == clean_aid).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Assessment with ID '{clean_aid}' not found.",
        )

    # 1. Clean up record's referenced file paths
    file_paths_to_delete = []
    if record.image_path:
        p = Path(record.image_path)
        file_paths_to_delete.append(p if p.is_absolute() else PROJECT_ROOT / p)
    if record.gradcam_path:
        p = Path(record.gradcam_path)
        file_paths_to_delete.append(p if p.is_absolute() else PROJECT_ROOT / p)
    if record.report_path:
        p = Path(record.report_path)
        file_paths_to_delete.append(p if p.is_absolute() else PROJECT_ROOT / p)

    # 2. Check storage/uploads for files starting with ID
    uploads_dir = PROJECT_ROOT / "storage" / "uploads"
    if uploads_dir.is_dir():
        for f in uploads_dir.glob(f"{clean_aid}*"):
            file_paths_to_delete.append(f)

    # 3. Check storage/reports for generated PDFs matching ID
    reports_dir = PROJECT_ROOT / "storage" / "reports"
    if reports_dir.is_dir():
        for f in reports_dir.glob(f"*{clean_aid[:8]}*.pdf"):
            file_paths_to_delete.append(f)
        for f in reports_dir.glob(f"{clean_aid}*.pdf"):
            file_paths_to_delete.append(f)

    for fp in file_paths_to_delete:
        try:
            if fp.is_file():
                fp.unlink(missing_ok=True)
        except Exception as e:
            logger.warning(f"Error deleting file {fp}: {e}")

    # 4. Check storage/temp_frames for directory matching ID
    frames_dir = PROJECT_ROOT / "storage" / "temp_frames" / clean_aid
    if frames_dir.is_dir():
        try:
            shutil.rmtree(frames_dir, ignore_errors=True)
        except Exception as e:
            logger.warning(f"Error deleting temp frames directory {frames_dir}: {e}")

    # 5. Delete DB record
    db.delete(record)
    db.commit()

    return {
        "success": True,
        "deleted_id": clean_aid,
        "message": "Inspection deleted permanently.",
    }


@router.delete("", response_model=Dict[str, Any])
def delete_all_assessments(db: Session = Depends(get_db)):
    """
    Permanently deletes all assessment records from SQLite database
    and safely removes all uploaded images, temp frame directories, and generated reports,
    while keeping storage root directories intact.
    """
    count = db.query(AssessmentRecord).count()
    db.query(AssessmentRecord).delete()
    db.commit()

    # Clean up storage directories (keeping root directories)
    uploads_dir = PROJECT_ROOT / "storage" / "uploads"
    if uploads_dir.is_dir():
        for item in uploads_dir.iterdir():
            try:
                if item.is_file():
                    item.unlink(missing_ok=True)
                elif item.is_dir():
                    shutil.rmtree(item, ignore_errors=True)
            except Exception as e:
                logger.warning(f"Error cleaning {item}: {e}")

    temp_frames_dir = PROJECT_ROOT / "storage" / "temp_frames"
    if temp_frames_dir.is_dir():
        for item in temp_frames_dir.iterdir():
            try:
                if item.is_dir():
                    shutil.rmtree(item, ignore_errors=True)
                elif item.is_file():
                    item.unlink(missing_ok=True)
            except Exception as e:
                logger.warning(f"Error cleaning {item}: {e}")

    reports_dir = PROJECT_ROOT / "storage" / "reports"
    if reports_dir.is_dir():
        for item in reports_dir.glob("*.pdf"):
            try:
                item.unlink(missing_ok=True)
            except Exception as e:
                logger.warning(f"Error cleaning {item}: {e}")

    return {
        "success": True,
        "deleted_count": count,
        "message": "All inspections cleared.",
    }
