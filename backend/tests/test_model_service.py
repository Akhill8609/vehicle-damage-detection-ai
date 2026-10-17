import io
from pathlib import Path
import pytest
import numpy as np
from PIL import Image

from app.config import PROJECT_ROOT
from app.services.model_service import (
    VehicleDamageModelService,
    ModelNotReadyError,
    ImageValidationError
)


def create_test_image_bytes(
    width: int = 224,
    height: int = 224,
    color: tuple = (255, 0, 0),
    format: str = "JPEG"
) -> bytes:
    img = Image.new("RGB", (width, height), color=color)
    buf = io.BytesIO()
    img.save(buf, format=format)
    return buf.getvalue()


@pytest.fixture
def missing_model_service(tmp_path):
    """Service with an explicitly missing temporary model path."""
    explicitly_missing = tmp_path / "explicitly_missing_model.keras"
    return VehicleDamageModelService(weights_path=explicitly_missing)


@pytest.fixture
def real_model_service():
    """Service loaded with the genuine project model weights artifact."""
    service = VehicleDamageModelService()
    return service


# ============================================================================
# Missing / Unready Model Tests
# ============================================================================

def test_model_service_missing_weights_status(missing_model_service):
    """Verifies that an unready/missing model reports honest unavailable status."""
    status = missing_model_service.get_status()
    assert status["is_ready"] is False
    assert status["status"] == "unavailable"
    assert status["weights_present"] is False
    assert "MobileNetV2" in status["target_architecture"]
    assert set(status["supported_classes"]) == {"undamaged", "minor", "moderate", "severe"}
    assert "not found" in status["detail"].lower()


def test_predict_without_weights_raises_model_not_ready(missing_model_service):
    """Attempting inference without trained weights must raise ModelNotReadyError."""
    valid_bytes = create_test_image_bytes(224, 224)
    with pytest.raises(ModelNotReadyError) as exc:
        missing_model_service.predict(valid_bytes)
    assert "not found" in str(exc.value).lower() or "not available" in str(exc.value).lower()


# ============================================================================
# Real Model Artifact Loading and Architecture Verification
# ============================================================================

def test_real_model_artifact_loads(real_model_service):
    """Verifies that the genuine trained .keras artifact loads cleanly."""
    assert real_model_service.is_ready is True
    status = real_model_service.get_status()
    assert status["status"] == "ready"
    assert status["weights_present"] is True
    assert status["has_internal_rescaling"] is True
    assert "Model loaded successfully" in status["detail"]


def test_real_model_input_and_output_shapes(real_model_service):
    """Verifies expected input shape (None, 224, 224, 3) and 4 output classes."""
    assert real_model_service._model is not None
    # Input shape
    input_shape = real_model_service._model.input_shape
    assert input_shape == (None, 224, 224, 3)
    # Output shape
    output_shape = real_model_service._model.output_shape
    assert output_shape == (None, 4)


def test_real_model_class_mapping(real_model_service):
    """Preserves canonical output class ordering: 0=undamaged, 1=minor, 2=moderate, 3=severe."""
    expected_order = ["undamaged", "minor", "moderate", "severe"]
    assert real_model_service.classes == expected_order


# ============================================================================
# Preprocessing and Rescaling Verification
# ============================================================================

def test_preprocess_image_passes_raw_float_range_for_internal_rescaling(real_model_service):
    """
    CRITICAL: The genuine MobileNetV2 artifact contains an internal Rescaling layer
    ([0, 255] -> [-1, 1]). Preprocessing must pass float32 values in [0, 255]
    to prevent double-normalization.
    """
    # Pure white image: pixel value 255
    white_bytes = create_test_image_bytes(100, 100, color=(255, 255, 255))
    tensor_white = real_model_service.preprocess_image(white_bytes)

    assert tensor_white.shape == (1, 224, 224, 3)
    assert tensor_white.dtype == np.float32
    assert np.allclose(tensor_white, 255.0, atol=1e-2)

    # Pure black image: pixel value 0
    black_bytes = create_test_image_bytes(100, 100, color=(0, 0, 0))
    tensor_black = real_model_service.preprocess_image(black_bytes)
    assert np.allclose(tensor_black, 0.0, atol=1e-2)


# ============================================================================
# Image Validation (Rejections & Integrity Checks)
# ============================================================================

def test_validate_image_valid(real_model_service):
    valid_bytes = create_test_image_bytes(300, 300)
    pil_img = real_model_service.validate_image_input(valid_bytes)
    assert pil_img.size == (300, 300)


def test_validate_image_rejects_empty_bytes(real_model_service):
    with pytest.raises(ImageValidationError) as exc:
        real_model_service.validate_image_input(b"")
    assert "empty" in str(exc.value).lower()


def test_validate_image_rejects_corrupted_bytes(real_model_service):
    with pytest.raises(ImageValidationError) as exc:
        real_model_service.validate_image_input(b"GARBAGE_BYTES_CORRUPTED_FILE")
    assert "invalid" in str(exc.value).lower() or "corrupted" in str(exc.value).lower()


def test_validate_image_rejects_too_small(real_model_service):
    tiny_bytes = create_test_image_bytes(16, 16)
    with pytest.raises(ImageValidationError) as exc:
        real_model_service.validate_image_input(tiny_bytes)
    assert "too small" in str(exc.value).lower()


# ============================================================================
# Genuine Inference on Real Vehicle Image
# ============================================================================

def test_real_vehicle_image_prediction(real_model_service):
    """Processes genuine vehicle image from dataset through real model."""
    sample_path = PROJECT_ROOT / "ml" / "data" / "sample_raw" / "data1a" / "training" / "01-whole" / "sample_undamaged_0.jpg"
    assert sample_path.is_file(), f"Sample image missing at {sample_path}"

    with open(sample_path, "rb") as f:
        image_bytes = f.read()

    result = real_model_service.predict(image_bytes)

    # Valid schema
    assert "predicted_class" in result
    assert result["predicted_class"] in ["undamaged", "minor", "moderate", "severe"]
    assert "confidence" in result
    assert 0.0 <= result["confidence"] <= 1.0

    # Probabilities verification
    probs = result["class_probabilities"]
    assert set(probs.keys()) == {"undamaged", "minor", "moderate", "severe"}
    assert all(np.isfinite(val) for val in probs.values())
    assert all(val >= 0.0 for val in probs.values())
    assert 0.98 <= sum(probs.values()) <= 1.02

    # Timing and provenance verification
    assert result["inference_time_ms"] > 0
    assert result["is_trained_inference"] is True
    assert "MobileNetV2" in result["target_architecture"]
