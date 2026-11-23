"""
Tests for OpenCV Grad-CAM Damage Heatmap Explainability and
OpenCV Walkaround Video Inspection Pipeline.
"""

import io
import os
import tempfile
from pathlib import Path
import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import PROJECT_ROOT
from app.main import app
from app.services.gradcam_service import gradcam_service
from app.services.model_service import model_service
from app.services.video_service import video_service

client = TestClient(app)


def create_synthetic_vehicle_video(
    duration_sec: float = 1.0,
    fps: int = 10,
    width: int = 224,
    height: int = 224,
    use_real_car_image: bool = True,
) -> bytes:
    """Creates a temporary MP4 video in memory / temp file and returns its bytes."""
    with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
        temp_path = tmp.name

    try:
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        out = cv2.VideoWriter(temp_path, fourcc, fps, (width, height))

        if use_real_car_image:
            real_sample = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "01_minor__sample_1.jpeg"
            base_frame = cv2.imread(str(real_sample))
            base_frame = cv2.resize(base_frame, (width, height))
        else:
            base_frame = np.ones((height, width, 3), dtype=np.uint8) * 200

        total_frames = int(duration_sec * fps)
        for i in range(max(2, total_frames)):
            frame = base_frame.copy()
            # Add slight variation / movement across frames
            cv2.circle(frame, (30 + i * 8, 30 + i * 5), 10, (255, 255, 255), -1)
            # Intentionally blur one frame to test Laplacian blur rejection
            if i == 0:
                frame = cv2.GaussianBlur(frame, (11, 11), 0)
            out.write(frame)

        out.release()
        with open(temp_path, "rb") as f:
            video_bytes = f.read()
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

    return video_bytes


def test_gradcam_service_is_ready():
    """Verify Grad-CAM service initializes the inner conv extractor and classification head."""
    assert gradcam_service.is_ready is True


def test_gradcam_generation_on_real_vehicle_sample():
    """Verify genuine Grad-CAM generation produces valid heatmap and overlay."""
    sample_path = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "01_minor__sample_1.jpeg"
    with open(sample_path, "rb") as f:
        img_bytes = f.read()

    res = gradcam_service.generate_gradcam(
        image_input=img_bytes,
        target_class_idx=1, # minor damage
    )

    assert res["success"] is True
    assert res["target_class"] == 1
    assert res["target_class_name"] == "minor"
    assert 0.0 <= res["peak_intensity"] <= 1.0
    assert 0.0 <= res["mean_intensity"] <= 1.0
    assert res["gradcam_time_ms"] > 0.0
    assert res["overlay_rgb"] is not None
    assert res["overlay_rgb"].ndim == 3


def test_upload_image_generates_and_persists_gradcam():
    """Verify POST /api/v1/assessments/upload-image generates Grad-CAM and stores URL."""
    sample_path = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "01_minor__sample_1.jpeg"
    with open(sample_path, "rb") as f:
        response = client.post(
            "/api/v1/assessments/upload-image",
            files={"file": ("test_car.jpeg", f, "image/jpeg")},
            data={"vehicle_category": "sedan"},
        )

    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "gradcam_url" in data
    assert data["gradcam_url"] is not None
    assert data["gradcam_path"] is not None

    # Fetch Grad-CAM image via endpoint
    gcam_resp = client.get(data["gradcam_url"])
    assert gcam_resp.status_code == 200
    assert gcam_resp.headers["content-type"] in ["image/jpeg", "image/jpg"]
    assert len(gcam_resp.content) > 100


def test_walkaround_video_upload_and_keyframe_extraction():
    """Verify full walkaround video assessment pipeline with keyframe extraction and Grad-CAM."""
    video_bytes = create_synthetic_vehicle_video(duration_sec=1.5, fps=10, use_real_car_image=True)
    assert len(video_bytes) > 0

    response = client.post(
        "/api/v1/assessments/upload-video",
        files={"file": ("walkaround.mp4", io.BytesIO(video_bytes), "video/mp4")},
        data={"vehicle_category": "auto"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["media_type"] == "video"
    assert data["video_duration_sec"] >= 1.0
    assert data["frames_analyzed"] >= 2
    assert "keyframes" in data
    assert len(data["keyframes"]) >= 1

    # Verify keyframe structure
    first_kf = data["keyframes"][0]
    assert "keyframe_number" in first_kf
    assert "timestamp_sec" in first_kf
    assert "sharpness_score" in first_kf
    assert "predicted_class" in first_kf
    assert "confidence" in first_kf
    assert "url" in first_kf

    # Fetch keyframe via secure frame endpoint
    kf_url = first_kf["url"]
    kf_resp = client.get(kf_url)
    assert kf_resp.status_code == 200
    assert kf_resp.headers["content-type"] in ["image/jpeg", "image/jpg"]

    # Verify Grad-CAM generated on peak frame
    assert data["gradcam_url"] is not None
    gcam_resp = client.get(data["gradcam_url"])
    assert gcam_resp.status_code == 200


def test_video_endpoint_rejects_empty_payload():
    """Verify 400 Bad Request on empty 0-byte video payload."""
    response = client.post(
        "/api/v1/assessments/upload-video",
        files={"file": ("empty.mp4", io.BytesIO(b""), "video/mp4")},
    )
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_video_endpoint_rejects_unsupported_format():
    """Verify 400 Bad Request on unsupported video container format."""
    response = client.post(
        "/api/v1/assessments/upload-video",
        files={"file": ("sample.exe", io.BytesIO(b"dummy binary contents"), "application/octet-stream")},
    )
    assert response.status_code == 400
    assert "unsupported" in response.json()["detail"].lower()


def test_video_endpoint_rejects_corrupted_video():
    """Verify 400 Bad Request on corrupted video stream."""
    response = client.post(
        "/api/v1/assessments/upload-video",
        files={"file": ("corrupt.mp4", io.BytesIO(b"NOT A REAL VIDEO CONTENT JUNK BYTES"), "video/mp4")},
    )
    assert response.status_code == 400


def test_video_endpoint_rejects_non_vehicle_video_with_422():
    """Verify Stage-1 vehicle gate rejects videos that do not contain a vehicle with HTTP 422."""
    # Synthetic video composed of plain solid noise (no vehicle)
    noise_video_bytes = create_synthetic_vehicle_video(duration_sec=0.8, fps=10, use_real_car_image=False)

    response = client.post(
        "/api/v1/assessments/upload-video",
        files={"file": ("noise.mp4", io.BytesIO(noise_video_bytes), "video/mp4")},
    )
    assert response.status_code == 422
    data = response.json()
    assert data["detail"]["error_code"] == "NON_VEHICLE_IMAGE"


def test_keyframe_endpoint_path_traversal_protection():
    """Verify /frames/{filename} blocks directory traversal attempts."""
    # Attempt dot-dot traversal
    response = client.get("/api/v1/assessments/any_id/frames/..%2f..%2fconfig.py")
    assert response.status_code in [400, 404]

    # Attempt malicious extension
    response2 = client.get("/api/v1/assessments/any_id/frames/malicious.sh")
    assert response2.status_code == 400


def test_gradcam_endpoint_missing_returns_404():
    """Verify /assessments/{id}/gradcam returns 404 for nonexistent assessment."""
    response = client.get("/api/v1/assessments/nonexistent-id-0000/gradcam")
    assert response.status_code == 404

