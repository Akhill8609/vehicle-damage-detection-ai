"""
Vehicle Damage Severity Inference Service.

Implements:
  - Strict input image validation (integrity, dimensions, color channels).
  - Consistent MobileNetV2 preprocessing (224x224 RGB, [-1, 1] range).
  - Genuine Keras model loading from weights path.
  - 4-class softmax probability distribution.
  - Explicit 'ModelNotReadyError' reporting when model weights are not present
    (never presenting mocked predictions as real AI).
"""

import io
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union

import numpy as np
from PIL import Image, UnidentifiedImageError

from app.config import settings


class ModelNotReadyError(RuntimeError):
    """Raised when inference is requested before trained weights are loaded."""
    pass


class ImageValidationError(ValueError):
    """Raised when an uploaded media item fails image validation."""
    pass


class VehicleDamageModelService:
    def __init__(self, weights_path: Optional[str] = None):
        self.weights_path = Path(weights_path or settings.MODEL_WEIGHTS_PATH)
        self.classes: List[str] = settings.severity_classes_list
        self.target_size: Tuple[int, int] = (settings.IMAGE_TARGET_SIZE, settings.IMAGE_TARGET_SIZE)
        self._model: Optional[Any] = None
        self._tf: Optional[Any] = None
        self._initialization_error: Optional[str] = None

        self._attempt_load_model()

    def _attempt_load_model(self) -> None:
        """
        Attempts to load the trained Keras model if the artifact exists.
        Avoids failing application startup if weights are pending training.
        """
        if not self.weights_path.is_file():
            self._initialization_error = (
                f"Trained model artifact not found at '{self.weights_path}'. "
                f"Execute the Google Colab training pipeline at 'ml/colab_training_notebook.ipynb' "
                f"and place 'mobilenetv2_damage_severity.keras' in 'ml/saved_models/'."
            )
            return

        try:
            import tensorflow as tf
            self._tf = tf
            loaded = tf.keras.models.load_model(str(self.weights_path))

            # Verify model has exactly 4 output logits / probabilities
            expected_classes = len(self.classes)
            actual_outputs = loaded.output_shape[-1]
            if actual_outputs != expected_classes:
                self._initialization_error = (
                    f"Model architecture mismatch: expected {expected_classes} output classes, "
                    f"but model at '{self.weights_path}' has {actual_outputs} outputs."
                )
                self._model = None
                return

            self._model = loaded
            self._initialization_error = None
        except ImportError:
            self._initialization_error = "TensorFlow is not installed in the runtime environment."
        except Exception as e:
            self._initialization_error = f"Failed to load model from '{self.weights_path}': {str(e)}"

    @property
    def is_ready(self) -> bool:
        """Returns True only when genuine model weights are loaded and ready."""
        return self._model is not None

    def get_status(self) -> Dict[str, Any]:
        """Provides status details regarding model readiness and runtime framework."""
        return {
            "is_ready": self.is_ready,
            "status": "ready" if self.is_ready else "weights_pending_training",
            "weights_path": str(self.weights_path),
            "weights_present": self.weights_path.is_file(),
            "target_architecture": f"MobileNetV2 (Transfer Learning, {self.target_size[0]}x{self.target_size[1]})",
            "supported_classes": self.classes,
            "detail": self._initialization_error if not self.is_ready else "Model loaded successfully."
        }

    def validate_image_input(self, image_data: Union[bytes, io.BytesIO, Image.Image]) -> Image.Image:
        """
        Validates raw image bytes or PIL Image object.
        Rejects corrupt data, zero-byte streams, and unsupported dimensions.
        """
        if isinstance(image_data, Image.Image):
            pil_img = image_data
        elif isinstance(image_data, (bytes, io.BytesIO)):
            stream = io.BytesIO(image_data) if isinstance(image_data, bytes) else image_data
            if stream.getbuffer().nbytes == 0:
                raise ImageValidationError("Input image stream is empty (0 bytes).")
            try:
                pil_img = Image.open(stream)
                # Verify structural integrity
                pil_img.verify()
                # Reopen to load pixel buffer after verify()
                stream.seek(0)
                pil_img = Image.open(stream)
                pil_img.load()
            except UnidentifiedImageError as e:
                raise ImageValidationError(f"Invalid or unrecognized image format: {str(e)}")
            except Exception as e:
                raise ImageValidationError(f"Corrupted image payload: {str(e)}")
        else:
            raise ImageValidationError(f"Unsupported image input type: {type(image_data)}")

        width, height = pil_img.size
        if width < 32 or height < 32:
            raise ImageValidationError(f"Image dimensions ({width}x{height}) are too small (min 32x32 required).")

        return pil_img

    def preprocess_image(self, image_input: Union[bytes, io.BytesIO, Image.Image]) -> np.ndarray:
        """
        Applies exact MobileNetV2 preprocessing:
          1. Converts to RGB (handles RGBA, grayscale, CMYK).
          2. Resizes via bilinear interpolation to (224, 224).
          3. Converts to float32 array.
          4. Scales pixels to [-1.0, 1.0] via standard formula: (x / 127.5) - 1.0.
          5. Adds batch dimension: (1, 224, 224, 3).
        """
        pil_img = self.validate_image_input(image_input)

        # Convert to RGB
        if pil_img.mode != "RGB":
            pil_img = pil_img.convert("RGB")

        # Bilinear resize to 224x224
        pil_img = pil_img.resize(self.target_size, Image.Resampling.BILINEAR)

        # Convert to float32 numpy array
        img_array = np.asarray(pil_img, dtype=np.float32)

        # Scale [0.0, 255.0] -> [-1.0, 1.0] (Identical to tf.keras.applications.mobilenet_v2.preprocess_input)
        img_array = (img_array / 127.5) - 1.0

        # Expand batch dimension -> (1, 224, 224, 3)
        return np.expand_dims(img_array, axis=0)

    def predict(self, image_input: Union[bytes, io.BytesIO, Image.Image]) -> Dict[str, Any]:
        """
        Executes genuine deep learning inference on the validated preprocessed image.
        Raises ModelNotReadyError if model weights have not been trained yet.
        """
        if not self.is_ready:
            raise ModelNotReadyError(
                self._initialization_error or "Model weights are not currently available."
            )

        tensor = self.preprocess_image(image_input)
        raw_predictions = self._model.predict(tensor, verbose=0)[0]

        if len(raw_predictions) != len(self.classes):
            raise RuntimeError(
                f"Model output dimension mismatch: model returned {len(raw_predictions)} outputs, "
                f"but {len(self.classes)} classes are configured."
            )

        # Extract probabilities with canonical clean class names
        probabilities: Dict[str, float] = {}
        for idx, cls_name in enumerate(self.classes):
            clean_name = cls_name.split("_", 1)[-1] if cls_name.startswith(("00_", "01_", "02_", "03_")) else cls_name
            probabilities[clean_name] = float(raw_predictions[idx])

        top_class_idx = int(np.argmax(raw_predictions))
        raw_top_name = self.classes[top_class_idx]
        predicted_class = raw_top_name.split("_", 1)[-1] if raw_top_name.startswith(("00_", "01_", "02_", "03_")) else raw_top_name
        confidence = float(raw_predictions[top_class_idx])

        return {
            "predicted_class": predicted_class,
            "confidence": round(confidence, 4),
            "class_probabilities": {k: round(v, 4) for k, v in probabilities.items()},
            "target_architecture": "MobileNetV2 (224x224 RGB)",
            "is_trained_inference": True
        }


# Singleton service instance
model_service = VehicleDamageModelService()
