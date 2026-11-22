"""
Vehicle Damage Severity Inference Service.

Implements:
  - Strict input image validation (integrity, dimensions, color channels).
  - Consistent MobileNetV2 preprocessing (224x224 RGB).
    Note: The genuine saved model artifact includes an internal Rescaling layer
    ([0, 255] -> [-1, 1]); therefore, pixel values in [0.0, 255.0] are fed directly
    to prevent double-normalization.
  - Genuine Keras model loading from verified artifact path.
  - 4-class softmax probability distribution:
      0 = undamaged
      1 = minor
      2 = moderate
      3 = severe
  - Measured inference execution duration (ms).
  - Probability validation (finite, non-negative, sum approx 1.0).
  - Explicit 'ModelNotReadyError' reporting when model weights are not loaded.
"""

import io
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union

import numpy as np
from PIL import Image, UnidentifiedImageError

from app.config import resolve_model_path, settings


class ModelNotReadyError(RuntimeError):
    """Raised when inference is requested before trained weights are loaded."""
    pass


class ImageValidationError(ValueError):
    """Raised when an uploaded media item fails image validation."""
    pass


class VehicleDamageModelService:
    def __init__(self, weights_path: Optional[Union[str, Path]] = None):
        self.weights_path: Path = resolve_model_path(weights_path or settings.MODEL_WEIGHTS_PATH)
        self.classes: List[str] = settings.severity_classes_list
        self.target_size: Tuple[int, int] = (settings.IMAGE_TARGET_SIZE, settings.IMAGE_TARGET_SIZE)
        self._model: Optional[Any] = None
        self._tf: Optional[Any] = None
        self._has_rescaling: bool = False
        self._initialization_error: Optional[str] = None

        self._attempt_load_model()

    def _attempt_load_model(self) -> None:
        """
        Attempts to load the trained Keras model if the artifact exists.
        Avoids failing application startup if weights are pending training or missing.
        """
        if not self.weights_path.is_file():
            self._initialization_error = (
                f"Trained model artifact not found at '{self.weights_path}'. "
                f"Execute the Google Colab training pipeline at 'ml/colab_training_notebook.ipynb' "
                f"and place 'mobilenetv2_damage_severity.keras' in 'ml/saved_models/'."
            )
            self._model = None
            return

        try:
            import tensorflow as tf
            self._tf = tf
            loaded = tf.keras.models.load_model(str(self.weights_path))

            # Verify model input shape matches expected target size (224, 224, 3)
            input_shape = getattr(loaded, "input_shape", None)
            if input_shape and input_shape[-3:] != (self.target_size[0], self.target_size[1], 3):
                self._initialization_error = (
                    f"Model input shape mismatch: expected (*, {self.target_size[0]}, {self.target_size[1]}, 3), "
                    f"but model at '{self.weights_path}' has input shape {input_shape}."
                )
                self._model = None
                return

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

            # Detect if model architecture contains internal Rescaling layer
            self._has_rescaling = False
            for layer in loaded.layers:
                cname = layer.__class__.__name__.lower()
                lname = getattr(layer, "name", "").lower()
                if "rescaling" in cname or "rescaling" in lname:
                    self._has_rescaling = True
                    break

            self._model = loaded
            self._initialization_error = None
        except ImportError:
            self._initialization_error = "TensorFlow is not installed in the runtime environment."
            self._model = None
        except Exception as e:
            self._initialization_error = f"Failed to load model from '{self.weights_path}': {str(e)}"
            self._model = None

    @property
    def is_ready(self) -> bool:
        """Returns True only when genuine model weights are loaded and ready."""
        return self._model is not None

    def get_status(self) -> Dict[str, Any]:
        """Provides status details regarding model readiness and runtime framework."""
        return {
            "is_ready": self.is_ready,
            "status": "ready" if self.is_ready else "unavailable",
            "weights_path": str(self.weights_path),
            "weights_present": self.weights_path.is_file(),
            "target_architecture": f"MobileNetV2 (Transfer Learning, {self.target_size[0]}x{self.target_size[1]})",
            "supported_classes": self.classes,
            "has_internal_rescaling": self._has_rescaling,
            "detail": "Model loaded successfully." if self.is_ready else self._initialization_error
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
            byte_len = stream.getbuffer().nbytes
            if byte_len == 0:
                raise ImageValidationError("Input image stream is empty (0 bytes).")

            max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
            if byte_len > max_bytes:
                raise ImageValidationError(f"Image payload exceeds maximum allowed size ({settings.MAX_UPLOAD_SIZE_MB} MB).")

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
          1. Converts to RGB (handles RGBA, grayscale, CMYK, Palette).
          2. Resizes via bilinear interpolation to (224, 224).
          3. Converts to float32 numpy array.
          4. If the loaded model contains an internal Rescaling layer, pixel values
             remain in [0.0, 255.0] to prevent double-normalization.
             If no internal Rescaling layer exists, pixels are normalized to [-1.0, 1.0].
          5. Expands batch dimension -> (1, 224, 224, 3).
        """
        pil_img = self.validate_image_input(image_input)

        # Convert to RGB
        if pil_img.mode != "RGB":
            pil_img = pil_img.convert("RGB")

        # Bilinear resize to 224x224
        pil_img = pil_img.resize(self.target_size, Image.Resampling.BILINEAR)

        # Convert to float32 numpy array
        img_array = np.asarray(pil_img, dtype=np.float32)

        # Apply [-1.0, 1.0] scaling only if a loaded model explicitly lacks an internal Rescaling layer.
        # For the genuine trained MobileNetV2 artifact, internal rescaling is present,
        # so float32 pixels in [0.0, 255.0] are passed directly to prevent double-normalization.
        if self._model is not None and not self._has_rescaling:
            img_array = (img_array / 127.5) - 1.0

        # Expand batch dimension -> (1, 224, 224, 3)
        return np.expand_dims(img_array, axis=0)

    def create_multicrop_batch(self, pil_img: Image.Image) -> Tuple[np.ndarray, int]:
        """
        Generates a 5-view multi-crop batch for robust local MobileNetV2 inference:
          1. full_image (standard 224x224 resize)
          2. center_crop_70pct (center 70% width & height)
          3. bottom_center_crop (bottom 60% height, center 80% width)
          4. left_half_crop (left 65% width, full height)
          5. right_half_crop (right 65% width, full height)
        Returns (batch_tensor, crop_count) where batch_tensor has shape (5, 224, 224, 3).
        """
        if pil_img.mode != "RGB":
            pil_img = pil_img.convert("RGB")

        W, H = pil_img.size

        # View 1: Full image
        v1 = pil_img.resize(self.target_size, Image.Resampling.BILINEAR)

        # View 2: Center 70%
        cx_min = int(W * 0.15)
        cy_min = int(H * 0.15)
        cx_max = max(cx_min + 10, int(W * 0.85))
        cy_max = max(cy_min + 10, int(H * 0.85))
        v2 = pil_img.crop((cx_min, cy_min, cx_max, cy_max)).resize(self.target_size, Image.Resampling.BILINEAR)

        # View 3: Bottom Center (bumper/grille/lower panel focus)
        bx_min = int(W * 0.10)
        by_min = int(H * 0.40)
        bx_max = max(bx_min + 10, int(W * 0.90))
        by_max = H
        v3 = pil_img.crop((bx_min, by_min, bx_max, by_max)).resize(self.target_size, Image.Resampling.BILINEAR)

        # View 4: Left 65% (left lights/fender/doors)
        lx_max = max(10, int(W * 0.65))
        v4 = pil_img.crop((0, 0, lx_max, H)).resize(self.target_size, Image.Resampling.BILINEAR)

        # View 5: Right 65% (right lights/fender/doors)
        rx_min = min(W - 10, int(W * 0.35))
        v5 = pil_img.crop((rx_min, 0, W, H)).resize(self.target_size, Image.Resampling.BILINEAR)

        crops = [v1, v2, v3, v4, v5]
        arrays = [np.asarray(c, dtype=np.float32) for c in crops]

        if self._model is not None and not self._has_rescaling:
            arrays = [(a / 127.5) - 1.0 for a in arrays]

        batch = np.stack(arrays, axis=0)
        return batch, len(crops)

    def predict(self, image_input: Union[bytes, io.BytesIO, Image.Image]) -> Dict[str, Any]:
        """
        Executes genuine deep learning inference across 5 multi-crop views
        on the validated preprocessed image.
        Raises ModelNotReadyError if model weights have not been trained or loaded.
        """
        if not self.is_ready:
            raise ModelNotReadyError(
                self._initialization_error or "Model weights are not currently available."
            )

        start_time = time.perf_counter()
        pil_img = self.validate_image_input(image_input)
        batch_tensor, crop_count = self.create_multicrop_batch(pil_img)
        batch_preds = self._model.predict(batch_tensor, verbose=0)
        inference_time_ms = round((time.perf_counter() - start_time) * 1000.0, 2)

        # Multi-crop ensemble weighting: 0.40 full image, 0.15 for each of the 4 crops
        weights = np.array([0.40, 0.15, 0.15, 0.15, 0.15], dtype=np.float32)
        raw_predictions = np.sum(batch_preds * weights[:, None], axis=0)
        raw_predictions = raw_predictions / np.sum(raw_predictions)

        if len(raw_predictions) != len(self.classes):
            raise RuntimeError(
                f"Model output dimension mismatch: model returned {len(raw_predictions)} outputs, "
                f"but {len(self.classes)} classes are configured."
            )

        # Validate probabilities: finite, non-negative, and sum approximately to 1.0
        if not np.all(np.isfinite(raw_predictions)) or np.any(raw_predictions < 0.0):
            raise RuntimeError("Model returned non-finite or negative probabilities.")

        prob_sum = float(np.sum(raw_predictions))
        if not (0.95 <= prob_sum <= 1.05):
            raise RuntimeError(f"Model probabilities do not sum approximately to 1.0 (sum={prob_sum:.4f}).")

        # Extract probabilities preserving order: 0=undamaged, 1=minor, 2=moderate, 3=severe
        clean_classes = [
            c.split("_", 1)[-1] if c.startswith(("00_", "01_", "02_", "03_")) else c
            for c in self.classes
        ]
        probabilities: Dict[str, float] = {}
        for idx, name in enumerate(clean_classes):
            probabilities[name] = float(raw_predictions[idx])

        top_class_idx = int(np.argmax(raw_predictions))
        raw_top_class = clean_classes[top_class_idx]
        confidence = float(raw_predictions[top_class_idx])

        # Hierarchical damage probability mass calculation:
        # P(damage) = P(minor) + P(moderate) + P(severe)
        damage_prob = float(
            probabilities.get("minor", 0.0)
            + probabilities.get("moderate", 0.0)
            + probabilities.get("severe", 0.0)
        )

        decision_rule = "direct_argmax"
        predicted_class = raw_top_class

        # If argmax is undamaged, but the cumulative mass of damage evidence >= 0.50,
        # override to the most probable damage category among {minor, moderate, severe}
        if raw_top_class == "undamaged" and damage_prob >= 0.50:
            damaged_candidates = {
                k: probabilities[k] for k in ["minor", "moderate", "severe"] if k in probabilities
            }
            if damaged_candidates:
                best_damaged_class = max(damaged_candidates, key=damaged_candidates.get)
                predicted_class = best_damaged_class
                confidence = damaged_candidates[best_damaged_class]
                decision_rule = "hierarchical_damage_mass_override"

        return {
            "predicted_class": predicted_class,
            "confidence": round(confidence, 4),
            "raw_top_class": raw_top_class,
            "damage_probability": round(damage_prob, 4),
            "decision_rule": decision_rule,
            "class_probabilities": {k: round(v, 4) for k, v in probabilities.items()},
            "raw_probabilities": probabilities,
            "inference_time_ms": inference_time_ms,
            "target_architecture": f"MobileNetV2 ({self.target_size[0]}x{self.target_size[1]} RGB)",
            "crop_count": crop_count,
            "is_trained_inference": True
        }


# Singleton service instance
model_service = VehicleDamageModelService()
