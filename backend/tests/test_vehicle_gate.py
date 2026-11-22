import io
from pathlib import Path
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from sqlalchemy import func

from app.config import PROJECT_ROOT, settings
from app.db.models import AssessmentRecord
from app.db.session import SessionLocal
from app.main import app
from app.services.vehicle_gate_service import (
    NonVehicleImageError,
    vehicle_gate_service,
)

client = TestClient(app)

CANONICAL_REAL_SAMPLES = [
    "00_undamaged__sample_1.jpg",
    "00_undamaged__sample_2.jpg",
    "01_minor__sample_1.jpeg",
    "01_minor__sample_2.jpeg",
    "02_moderate__sample_1.jpeg",
    "02_moderate__sample_2.jpeg",
    "03_severe__sample_1.jpeg",
    "03_severe__sample_2.jpeg",
]


def create_synthetic_image(variant: str) -> bytes:
    """Helper generating deterministic non-vehicle synthetic images."""
    buf = io.BytesIO()
    if variant == "solid_black":
        img = Image.new("RGB", (224, 224), color=(0, 0, 0))
    elif variant == "solid_white":
        img = Image.new("RGB", (224, 224), color=(255, 255, 255))
    elif variant == "solid_orange":
        img = Image.new("RGB", (224, 224), color=(255, 128, 0))
    elif variant == "noise":
        rng = np.random.RandomState(42)
        arr = rng.randint(0, 256, (224, 224, 3), dtype=np.uint8)
        img = Image.fromarray(arr)
    elif variant == "checkerboard":
        arr = np.zeros((224, 224, 3), dtype=np.uint8)
        for r in range(0, 224, 32):
            for c in range(0, 224, 32):
                arr[r : r + 16, c : c + 16] = 255
                arr[r + 16 : r + 32, c + 16 : c + 32] = 255
        img = Image.fromarray(arr)
    elif variant == "text_document":
        img = Image.new("RGB", (224, 224), color=(255, 255, 255))
        d = ImageDraw.Draw(img)
        for y in range(20, 200, 15):
            d.line([(20, y), (200, y)], fill=(50, 50, 50), width=3)
    elif variant == "geometric_shapes":
        img = Image.new("RGB", (224, 224), color=(240, 240, 240))
        d = ImageDraw.Draw(img)
        d.rectangle([30, 30, 90, 90], fill=(200, 50, 50))
        d.ellipse([120, 30, 190, 100], fill=(50, 100, 200))
        d.polygon([(100, 120), (50, 200), (150, 200)], fill=(50, 180, 50))
    else:
        img = Image.new("RGB", (224, 224), color=(128, 128, 128))

    img.save(buf, format="JPEG")
    buf.seek(0)
    return buf.getvalue()


def test_all_8_real_vehicle_samples_pass_stage1_gate():
    """Verify that ALL 8 canonical real vehicle images in ml/data/real_test_samples/ pass Stage 1 (8/8 pass)."""
    samples_dir = PROJECT_ROOT / "ml" / "data" / "real_test_samples"
    assert samples_dir.is_dir(), f"Real samples directory missing at {samples_dir}"

    for sample_filename in CANONICAL_REAL_SAMPLES:
        sample_path = samples_dir / sample_filename
        assert sample_path.is_file(), f"Real test image '{sample_filename}' not found."

        img_bytes = sample_path.read_bytes()

        # 1. Direct service verification check
        result = vehicle_gate_service.verify_vehicle(img_bytes)
        assert result["is_vehicle"] is True
        assert result["vehicle_probability"] >= settings.VEHICLE_GATE_MIN_PROBABILITY
        assert result["gate_time_ms"] > 0
        assert len(result["top_predictions"]) >= 1

        # 2. Endpoint integration check via POST /api/v1/predict
        response = client.post(
            "/api/v1/predict",
            files={"file": (sample_filename, img_bytes, "image/jpeg")},
        )
        assert response.status_code == 200, f"Endpoint rejected real vehicle sample '{sample_filename}': {response.text}"
        data = response.json()
        assert data["success"] is True
        assert "vehicle_verification" in data
        assert data["vehicle_verification"]["is_vehicle"] is True
        assert data["vehicle_verification"]["vehicle_probability"] >= settings.VEHICLE_GATE_MIN_PROBABILITY


@pytest.mark.parametrize(
    "variant",
    ["solid_black", "solid_white", "solid_orange", "noise", "checkerboard", "text_document", "geometric_shapes"],
)
def test_synthetic_non_vehicles_rejected_with_http_422(variant: str):
    """
    Verify that synthetic non-vehicle images fail the Stage-1 gate and return
    HTTP 422 Unprocessable Entity with structured detail.
    """
    img_bytes = create_synthetic_image(variant)

    # 1. Test POST /api/v1/predict rejection
    resp_predict = client.post(
        "/api/v1/predict",
        files={"file": (f"{variant}.jpg", img_bytes, "image/jpeg")},
    )
    assert resp_predict.status_code == 422
    err_predict = resp_predict.json()["detail"]
    assert err_predict["error_code"] == "NON_VEHICLE_IMAGE"
    assert "No vehicle detected" in err_predict["message"]
    assert "detected_subject" in err_predict
    assert err_predict["vehicle_probability"] < settings.VEHICLE_GATE_MIN_PROBABILITY
    assert len(err_predict["top_predictions"]) >= 1
    assert err_predict["gate_time_ms"] > 0

    # 2. Test POST /api/v1/assessments/upload-image rejection
    resp_upload = client.post(
        "/api/v1/assessments/upload-image",
        files={"file": (f"{variant}.jpg", img_bytes, "image/jpeg")},
        data={"vehicle_category": "sedan", "vehicle_id": "REJECT-TEST"},
    )
    assert resp_upload.status_code == 422
    err_upload = resp_upload.json()["detail"]
    assert err_upload["error_code"] == "NON_VEHICLE_IMAGE"


def test_rejected_non_vehicle_creates_zero_db_records_and_zero_files():
    """
    Verify that an upload rejected by Stage 1 creates ZERO new SQLite database rows,
    ZERO storage files, and ZERO repair cost estimates.
    """
    db = SessionLocal()
    initial_count = db.query(func.count(AssessmentRecord.id)).scalar()
    db.close()

    upload_dir = PROJECT_ROOT / "storage" / "uploads"
    initial_files = set(upload_dir.glob("*")) if upload_dir.exists() else set()

    non_car_bytes = create_synthetic_image("solid_orange")

    resp = client.post(
        "/api/v1/assessments/upload-image",
        files={"file": ("blank_orange.jpg", non_car_bytes, "image/jpeg")},
        data={
            "vehicle_category": "sedan",
            "vehicle_id": "SHOULD-NEVER-PERSIST",
            "vehicle_make_model": "Ghost Car",
        },
    )
    assert resp.status_code == 422
    data = resp.json()
    assert data["detail"]["error_code"] == "NON_VEHICLE_IMAGE"

    # Verify zero database rows were added
    db = SessionLocal()
    post_count = db.query(func.count(AssessmentRecord.id)).scalar()
    persisted_record = db.query(AssessmentRecord).filter(AssessmentRecord.vehicle_id == "SHOULD-NEVER-PERSIST").first()
    db.close()

    assert post_count == initial_count, "Database record count must not change on rejected non-vehicle upload."
    assert persisted_record is None, "Rejected vehicle must never be persisted to SQLite."

    # Verify zero storage files written
    post_files = set(upload_dir.glob("*")) if upload_dir.exists() else set()
    assert post_files == initial_files, "No files should be written to storage/uploads on non-vehicle rejection."


def test_health_endpoint_reports_both_damage_model_and_vehicle_gate_ready():
    """Verify /api/v1/health exposes both model readiness and vehicle gate status."""
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()

    assert data["status"] == "healthy"
    assert data["model"]["is_ready"] is True
    assert data["model"]["status"] == "ready"

    # Vehicle Gate Status Verification
    assert "vehicle_gate" in data
    gate_status = data["vehicle_gate"]
    assert gate_status["architecture"] == "MobileNetV2 (ImageNet-1K Pretrained, 224x224 RGB)"
    assert gate_status["min_probability_threshold"] == settings.VEHICLE_GATE_MIN_PROBABILITY
    assert gate_status["allowlisted_classes_count"] == 37
    assert gate_status["gate_enabled"] is True
