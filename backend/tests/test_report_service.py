import io
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import PROJECT_ROOT
from app.main import app
from app.services.report_service import report_service

client = TestClient(app)


def create_test_image_bytes():
    real_sample = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "00_undamaged__sample_1.jpg"
    if real_sample.is_file():
        return real_sample.read_bytes()
    buf = io.BytesIO()
    img = Image.new("RGB", (224, 224), color=(100, 150, 200))
    img.save(buf, format="JPEG")
    buf.seek(0)
    return buf.getvalue()


def test_pdf_report_generation_service():
    sample_record = {
        "id": "11111111-2222-3333-4444-555555555555",
        "assessment_id": "11111111-2222-3333-4444-555555555555",
        "vehicle_id": "MH-01-AB-1234",
        "vehicle_make_model": "Honda City ZX (2022)",
        "vehicle_category": "sedan",
        "predicted_class": "moderate",
        "confidence": 0.8845,
        "class_probabilities": {
            "undamaged": 0.012,
            "minor": 0.063,
            "moderate": 0.8845,
            "severe": 0.0405,
        },
        "inference_time_ms": 52.4,
        "image_path": None,
        "estimates": {
            "authorized": {
                "inspection_fee": 3750,
                "parts_cost": 20625,
                "labor_cost": 14375,
                "total_cost": 38750,
                "turnaround_days": 5,
            },
            "local": {
                "inspection_fee": 1000,
                "parts_cost": 10625,
                "labor_cost": 8125,
                "total_cost": 19750,
                "turnaround_days": 3,
            },
            "savings_amount": 19000,
            "savings_percentage": 49.03,
        },
    }

    pdf_path = report_service.generate_pdf_report(sample_record)
    assert pdf_path.is_file()
    assert pdf_path.stat().st_size > 1000  # Genuine readable PDF file

    # Verify PDF magic bytes
    with open(pdf_path, "rb") as f:
        header = f.read(5)
        assert header == b"%PDF-"


def test_download_report_pdf_endpoint():
    # 1. Create a real assessment first
    img_bytes = create_test_image_bytes()
    upload_res = client.post(
        "/api/v1/assessments/upload-image",
        files={"file": ("damage_for_pdf.jpg", img_bytes, "image/jpeg")},
        data={"vehicle_category": "sedan", "vehicle_id": "PDF-TEST-001"},
    )
    assert upload_res.status_code == 200
    data = upload_res.json()
    assessment_id = data["assessment_id"]

    # 2. Download PDF via GET /api/v1/assessments/{id}/report.pdf
    pdf_res = client.get(f"/api/v1/assessments/{assessment_id}/report.pdf")
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert "attachment" in pdf_res.headers.get("content-disposition", "")
    assert len(pdf_res.content) > 1000
    assert pdf_res.content[:5] == b"%PDF-"


def test_download_report_for_missing_assessment_returns_404():
    res = client.get("/api/v1/assessments/00000000-0000-0000-0000-000000000000/report.pdf")
    assert res.status_code == 404
    assert "not found" in res.json()["detail"].lower()


def test_pdf_report_generation_for_undamaged_vehicle():
    undamaged_record = {
        "id": "22222222-3333-4444-5555-666666666666",
        "assessment_id": "22222222-3333-4444-5555-666666666666",
        "vehicle_id": "MH-12-UV-9999",
        "vehicle_make_model": "Tata Harrier XZA+",
        "vehicle_category": "suv",
        "predicted_class": "undamaged",
        "confidence": 0.965,
        "class_probabilities": {
            "undamaged": 0.965,
            "minor": 0.021,
            "moderate": 0.010,
            "severe": 0.004,
        },
        "inference_time_ms": 48.2,
        "image_path": None,
        "estimates": {
            "authorized": {
                "inspection_fee": 2325,
                "parts_cost": 0,
                "labor_cost": 0,
                "total_cost": 2325,
                "turnaround_days": 1,
            },
            "local": {
                "inspection_fee": 775,
                "parts_cost": 0,
                "labor_cost": 0,
                "total_cost": 775,
                "turnaround_days": 1,
            },
            "savings_amount": 1550,
            "savings_percentage": 66.67,
        },
    }

    pdf_path = report_service.generate_pdf_report(undamaged_record)
    assert pdf_path.is_file()
    assert pdf_path.stat().st_size > 1000
    with open(pdf_path, "rb") as f:
        header = f.read(5)
        assert header == b"%PDF-"
