import os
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
