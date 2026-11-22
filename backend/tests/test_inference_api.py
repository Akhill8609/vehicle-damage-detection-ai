import io
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import PROJECT_ROOT
from app.main import app
from app.services.model_service import ModelNotReadyError, model_service

client = TestClient(app)


def create_image_file(width: int = 224, height: int = 224, color: tuple = (255, 128, 0)):
    buf = io.BytesIO()
    img = Image.new("RGB", (width, height), color=color)
    img.save(buf, format="JPEG")
    buf.seek(0)
    return buf


def test_health_endpoint_shows_model_ready():
    """Health check reports model ready when real weights artifact is loaded."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["model"]["is_ready"] is True
    assert data["model"]["status"] == "ready"
    assert data["model"]["weights_present"] is True
    assert data["model"]["has_internal_rescaling"] is True


def test_predict_endpoint_with_real_vehicle_image():
    """Verify inference endpoint processing a real vehicle image."""
    sample_path = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "00_undamaged__sample_1.jpg"
    assert sample_path.is_file(), f"Real sample image missing at {sample_path}"

    with open(sample_path, "rb") as f:
        response = client.post(
            "/api/v1/predict",
            files={"file": ("vehicle.jpg", f, "image/jpeg")}
        )

    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["filename"] == "vehicle.jpg"
    assert data["predicted_class"] in ["undamaged", "minor", "moderate", "severe"]
    assert 0.0 <= data["confidence"] <= 1.0

    # Probabilities verification
    probs = data["class_probabilities"]
    assert set(probs.keys()) == {"undamaged", "minor", "moderate", "severe"}
    assert all(val >= 0.0 for val in probs.values())
    assert 0.98 <= sum(probs.values()) <= 1.02

    # Measured duration
    assert data["inference_time_ms"] > 0
    assert data["is_trained_inference"] is True

    # Stage-1 Vehicle verification block
    assert "vehicle_verification" in data
    assert data["vehicle_verification"]["is_vehicle"] is True
    assert data["vehicle_verification"]["vehicle_probability"] >= 0.10


def test_assessments_upload_image_with_real_vehicle_image():
    """Verify assessment upload endpoint processing a real vehicle image."""
    sample_path = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "01_minor__sample_1.jpeg"
    assert sample_path.is_file(), f"Real sample image missing at {sample_path}"

    with open(sample_path, "rb") as f:
        response = client.post(
            "/api/v1/assessments/upload-image",
            files={"file": ("damage.jpg", f, "image/jpeg")},
            data={"vehicle_category": "suv"}
        )

    assert response.status_code == 200
    data = response.json()
    assert "assessment_id" in data
    assert data["success"] is True
    assert data["media_type"] == "image"
    assert data["vehicle_category"] == "suv"
    assert data["overall_severity"] in ["undamaged", "minor", "moderate", "severe"]
    assert data["confidence"] > 0
    assert data["inference_time_ms"] > 0
    assert "vehicle_verification" in data
    assert data["vehicle_verification"]["is_vehicle"] is True
    assert data["vehicle_verification"]["vehicle_probability"] > 0.10


def test_predict_endpoint_rejects_empty_payload():
    """Empty 0-byte file payload must be rejected with 400 Bad Request."""
    response = client.post(
        "/api/v1/predict",
        files={"file": ("empty.jpg", b"", "image/jpeg")}
    )
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_predict_endpoint_rejects_corrupted_file():
    """Corrupted garbage bytes must be rejected with 400 Bad Request."""
    response = client.post(
        "/api/v1/predict",
        files={"file": ("corrupt.jpg", b"NOT_A_VALID_IMAGE_BYTES_STREAM", "image/jpeg")}
    )
    assert response.status_code == 400
    assert "invalid" in response.json()["detail"].lower() or "corrupt" in response.json()["detail"].lower()


def test_predict_endpoint_rejects_too_small_dimensions():
    """Images with dimensions under minimum threshold must be rejected with 400 Bad Request."""
    tiny_img = create_image_file(width=16, height=16)
    response = client.post(
        "/api/v1/predict",
        files={"file": ("tiny.jpg", tiny_img, "image/jpeg")}
    )
    assert response.status_code == 400
    assert "too small" in response.json()["detail"].lower()


def test_predict_endpoint_handles_unready_model(monkeypatch):
    """When model is unready, predict endpoint must return HTTP 503."""
    monkeypatch.setattr(model_service, "_model", None)
    real_sample = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "00_undamaged__sample_1.jpg"
    with open(real_sample, "rb") as f:
        response = client.post(
            "/api/v1/predict",
            files={"file": ("test.jpg", f, "image/jpeg")}
        )
    assert response.status_code == 503
    assert "unavailable" in response.json()["detail"].lower()
