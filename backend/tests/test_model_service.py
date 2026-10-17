import io
import pytest
import numpy as np
from PIL import Image

from app.services.model_service import (
    VehicleDamageModelService,
    ModelNotReadyError,
    ImageValidationError
)


@pytest.fixture
def model_service():
    # Service with non-existent dummy weights path
    return VehicleDamageModelService(weights_path="ml/saved_models/non_existent_weights.keras")


def create_test_image_bytes(width: int = 224, height: int = 224, color: tuple = (255, 0, 0), format: str = "JPEG") -> bytes:
    img = Image.new("RGB", (width, height), color=color)
    buf = io.BytesIO()
    img.save(buf, format=format)
    return buf.getvalue()


def test_model_service_initial_status(model_service):
    status = model_service.get_status()
    assert status["is_ready"] is False
    assert status["status"] == "weights_pending_training"
    assert status["weights_present"] is False
    assert "MobileNetV2" in status["target_architecture"]
    assert set(status["supported_classes"]) == {"undamaged", "minor", "moderate", "severe"}
    assert "colab_training_notebook.ipynb" in status["detail"]


def test_validate_image_valid(model_service):
    valid_bytes = create_test_image_bytes(300, 300)
    pil_img = model_service.validate_image_input(valid_bytes)
    assert pil_img.size == (300, 300)


def test_validate_image_rejects_empty_bytes(model_service):
    with pytest.raises(ImageValidationError) as exc:
        model_service.validate_image_input(b"")
    assert "empty" in str(exc.value).lower()


def test_validate_image_rejects_corrupted_bytes(model_service):
    with pytest.raises(ImageValidationError) as exc:
        model_service.validate_image_input(b"GARBAGE_BYTES_CORRUPTED_FILE")
    assert "invalid" in str(exc.value).lower() or "corrupted" in str(exc.value).lower()


def test_validate_image_rejects_too_small(model_service):
    tiny_bytes = create_test_image_bytes(16, 16)
    with pytest.raises(ImageValidationError) as exc:
        model_service.validate_image_input(tiny_bytes)
    assert "too small" in str(exc.value).lower()


def test_preprocess_image_normalization(model_service):
    # Pure white image: pixels = 255 -> (255 / 127.5) - 1.0 = +1.0
    white_bytes = create_test_image_bytes(100, 100, color=(255, 255, 255))
    tensor = model_service.preprocess_image(white_bytes)

    assert tensor.shape == (1, 224, 224, 3)
    assert tensor.dtype == np.float32
    assert np.allclose(tensor, 1.0, atol=1e-2)

    # Pure black image: pixels = 0 -> (0 / 127.5) - 1.0 = -1.0
    black_bytes = create_test_image_bytes(100, 100, color=(0, 0, 0))
    tensor_black = model_service.preprocess_image(black_bytes)
    assert np.allclose(tensor_black, -1.0, atol=1e-2)


def test_predict_without_weights_raises_model_not_ready(model_service):
    valid_bytes = create_test_image_bytes(224, 224)
    with pytest.raises(ModelNotReadyError) as exc:
        model_service.predict(valid_bytes)
    assert "not found" in str(exc.value).lower() or "not available" in str(exc.value).lower()
