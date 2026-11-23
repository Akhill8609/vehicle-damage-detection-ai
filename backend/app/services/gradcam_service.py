"""
OpenCV Grad-CAM Damage Severity Heatmap Explainability Service.

Computes class-discriminative gradient-weighted visual explanations directly
from the loaded MobileNetV2 architecture (mobilenetv2_damage_severity.keras).

Architecture Traversal:
  Input Image (RGB) -> Preprocessing (224x224, [-1, 1])
  -> Inner Backbone (mobilenetv2_1.00_224) up to out_relu (7x7x1280)
  -> tf.GradientTape watches conv_outputs
  -> GlobalAveragePooling2D
  -> Classification Head (BN -> Dropout -> Dense -> BN -> Dropout -> Dense)
  -> Target Class Logit / Softmax Score
  -> Guided Feature Map Pooling & ReLU Activation
  -> OpenCV Jet Colormap & Alpha Blending (42% Heatmap + 58% Original)
"""

import io
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union

import cv2
import numpy as np
from PIL import Image

from app.config import PROJECT_ROOT, settings
from app.services.model_service import model_service


class GradCAMService:
    def __init__(self):
        self._conv_extractor: Optional[Any] = None
        self._head_layers: Optional[List[Any]] = None
        self._initialized: bool = False
        self._classes = ["undamaged", "minor", "moderate", "severe"]

    def _ensure_extractor(self) -> bool:
        """
        Lazily initializes the inner convolutional extractor and outer classification head
        from the loaded model in model_service.
        """
        if self._initialized and self._conv_extractor is not None:
            return True

        if not model_service.is_ready or model_service._model is None:
            return False

        try:
            import tensorflow as tf

            model = model_service._model
            # Layer 3: mobilenetv2_1.00_224 Functional submodel
            backbone = model.get_layer("mobilenetv2_1.00_224")
            out_relu = backbone.get_layer("out_relu")

            self._conv_extractor = tf.keras.Model(
                inputs=backbone.input,
                outputs=out_relu.output,
                name="gradcam_conv_extractor",
            )

            # Ordered classification head layers following backbone
            head_layer_names = [
                "batch_normalization",
                "dropout",
                "dense",
                "batch_normalization_1",
                "dropout_1",
                "severity_output",
            ]
            self._head_layers = [model.get_layer(name) for name in head_layer_names]
            self._initialized = True
            return True
        except Exception:
            self._initialized = False
            self._conv_extractor = None
            self._head_layers = None
            return False

    @property
    def is_ready(self) -> bool:
        return self._ensure_extractor()

    def generate_gradcam(
        self,
        image_input: Union[bytes, io.BytesIO, Image.Image, np.ndarray],
        target_class_idx: Optional[int] = None,
        output_path: Optional[Union[str, Path]] = None,
        assessment_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Generates a Grad-CAM heatmap overlay for the given image.

        Args:
            image_input: Raw image bytes, PIL Image, or numpy array.
            target_class_idx: Optional integer (0: undamaged, 1: minor, 2: moderate, 3: severe).
                              If None, auto-selects based on predicted severity or highest damage mass.
            output_path: Optional target file path to persist the blended JPEG.
            assessment_id: Optional assessment UUID used for default storage path.

        Returns:
            Dictionary containing gradcam_path, target_class, class_name, peak_intensity,
            computation_time_ms, and status details.
        """
        start_time = time.perf_counter()

        if not self._ensure_extractor():
            return {
                "success": False,
                "error": "Model weights or Grad-CAM extractor not ready.",
                "gradcam_path": None,
                "gradcam_time_ms": 0.0,
            }

        # 1. Parse input to RGB PIL Image and uint8 numpy array
        if isinstance(image_input, Image.Image):
            pil_img = image_input.convert("RGB")
        elif isinstance(image_input, np.ndarray):
            # Check if BGR (from cv2.imread / VideoCapture) or RGB
            if image_input.ndim == 3 and image_input.shape[2] == 3:
                # Assume OpenCV BGR if passed as ndarray
                rgb_arr = cv2.cvtColor(image_input, cv2.COLOR_BGR2RGB)
                pil_img = Image.fromarray(rgb_arr)
            else:
                pil_img = Image.fromarray(image_input).convert("RGB")
        elif isinstance(image_input, (bytes, io.BytesIO)):
            stream = io.BytesIO(image_input) if isinstance(image_input, bytes) else image_input
            stream.seek(0)
            pil_img = Image.open(stream).convert("RGB")
        else:
            raise ValueError(f"Unsupported image input type for Grad-CAM: {type(image_input)}")

        orig_w, orig_h = pil_img.size
        orig_np = np.asarray(pil_img, dtype=np.uint8)

        # 2. Resize to 224x224 and scale to [-1.0, 1.0] for MobileNetV2 backbone
        resized = pil_img.resize((settings.IMAGE_TARGET_SIZE, settings.IMAGE_TARGET_SIZE), Image.Resampling.BILINEAR)
        img_array = np.asarray(resized, dtype=np.float32)
        # Scale to [-1, 1] for direct backbone input
        normalized_tensor = (img_array / 127.5) - 1.0
        input_tensor = np.expand_dims(normalized_tensor, axis=0)

        import tensorflow as tf

        input_tf = tf.convert_to_tensor(input_tensor, dtype=tf.float32)

        # 3. Compute gradients via tf.GradientTape
        with tf.GradientTape() as tape:
            conv_outputs = self._conv_extractor(input_tf, training=False)
            tape.watch(conv_outputs)

            # Global average pooling (7x7 -> 1280)
            pooled = tf.reduce_mean(conv_outputs, axis=[1, 2])

            # Forward through classification head
            x = pooled
            for layer in self._head_layers:
                x = layer(x, training=False)
            predictions = x

            # Auto-select target class if not explicitly provided
            preds_np = predictions[0].numpy()
            if target_class_idx is None or not (0 <= target_class_idx < len(self._classes)):
                top_idx = int(np.argmax(preds_np))
                damage_mass = float(np.sum(preds_np[1:]))

                # If predicted undamaged but notable damage mass exists (>=0.25),
                # highlight the damage feature maps to explain potential defects
                if top_idx == 0 and damage_mass >= 0.25:
                    target_class = int(np.argmax(preds_np[1:]) + 1)
                else:
                    target_class = top_idx
            else:
                target_class = int(target_class_idx)

            target_score = predictions[:, target_class]

        grads = tape.gradient(target_score, conv_outputs)
        if grads is None:
            return {
                "success": False,
                "error": "Gradient computation returned None.",
                "gradcam_path": None,
                "gradcam_time_ms": 0.0,
            }

        # 4. Global average pooling of gradients -> importance weights
        pooled_grads = tf.reduce_mean(grads, axis=[0, 1, 2]).numpy()
        conv_outputs_val = conv_outputs[0].numpy()

        # 5. Weighted combination of forward activation maps
        cam = np.zeros(conv_outputs_val.shape[0:2], dtype=np.float32)
        for i, weight in enumerate(pooled_grads):
            cam += weight * conv_outputs_val[:, :, i]

        # 6. Apply ReLU: keep only features with positive influence on target class
        cam = np.maximum(cam, 0)
        cam_max = float(np.max(cam))
        if cam_max > 1e-8:
            cam = cam / cam_max
        else:
            cam = np.zeros_like(cam)

        # 7. Upsample to original image resolution
        cam_resized = cv2.resize(cam, (orig_w, orig_h), interpolation=cv2.INTER_LINEAR)

        # 8. Colormap colorization (OpenCV COLORMAP_JET)
        heatmap_uint8 = np.uint8(255 * cam_resized)
        heatmap_bgr = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
        heatmap_rgb = cv2.cvtColor(heatmap_bgr, cv2.COLOR_BGR2RGB)

        # 9. Alpha blend: 42% heatmap + 58% original
        alpha = 0.42
        blended_rgb = np.uint8(alpha * heatmap_rgb.astype(np.float32) + (1.0 - alpha) * orig_np.astype(np.float32))

        # 10. Persist blended output to disk if requested
        final_dest: Optional[Path] = None
        if output_path is not None:
            final_dest = Path(output_path).resolve()
        elif assessment_id:
            uploads_dir = (PROJECT_ROOT / "storage" / "uploads").resolve()
            uploads_dir.mkdir(parents=True, exist_ok=True)
            final_dest = uploads_dir / f"{assessment_id}_gradcam.jpg"

        if final_dest is not None:
            final_dest.parent.mkdir(parents=True, exist_ok=True)
            # Save as high-quality JPEG
            Image.fromarray(blended_rgb).save(str(final_dest), "JPEG", quality=92, optimize=True)

        elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)

        return {
            "success": True,
            "gradcam_path": str(final_dest) if final_dest else None,
            "gradcam_rel_path": str(final_dest.relative_to(PROJECT_ROOT)).replace("\\", "/") if final_dest else None,
            "target_class": target_class,
            "target_class_name": self._classes[target_class],
            "peak_intensity": round(float(np.max(cam_resized)), 4),
            "mean_intensity": round(float(np.mean(cam_resized)), 4),
            "gradcam_time_ms": elapsed_ms,
            "overlay_rgb": blended_rgb,
        }


# Singleton Grad-CAM service instance
gradcam_service = GradCAMService()

