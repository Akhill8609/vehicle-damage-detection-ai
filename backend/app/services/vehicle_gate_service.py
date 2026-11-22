"""
Stage-1 Vehicle Verification Gate Service.

Implements pre-classification validation to ensure only genuine motor vehicles
and automotive panels reach the downstream MobileNetV2 damage severity model.

Key capabilities:
  - MobileNetV2 (ImageNet-1K pretrained) loaded as an in-memory singleton.
  - ImageNet-1K synset allowlist covering motor vehicles and automotive parts.
  - Cumulative vehicle probability calculation across full 1000-class vector.
  - Empirical threshold evaluation with structured NonVehicleImageError rejection.
  - Measured gate verification duration in milliseconds.
"""

import io
import json
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple, Union

import numpy as np
from PIL import Image

from app.config import PROJECT_ROOT, settings
from app.services.model_service import ImageValidationError, model_service


# Explicit ImageNet-1K Motor-Vehicle and Automotive-Part Synset Allowlist
VEHICLE_SYNSET_ALLOWLIST: Set[str] = {
    # Road Passenger & Commercial Vehicles
    "sports_car",
    "convertible",
    "minivan",
    "beach_wagon",
    "cab",
    "jeep",
    "limousine",
    "pickup",
    "racer",
    "Model_T",
    "recreational_vehicle",
    "tow_truck",
    "trailer_truck",
    "moving_van",
    "police_van",
    "ambulance",
    "fire_engine",
    "garbage_truck",
    "minibus",
    "school_bus",
    "trolleybus",
    "passenger_car",
    "streetcar",
    "snowplow",
    "amphibian",
    "half_track",
    "tank",
    "golfcart",
    "go-kart",
    "motor_scooter",
    "moped",
    "forklift",
    "tractor",
    "tricycle",
    # Automotive Components & Close-up Damage Features
    "car_wheel",
    "grille",
    "car_mirror",
}

# Fallback pre-mapped ImageNet-1K indices for VEHICLE_SYNSET_ALLOWLIST
FALLBACK_VEHICLE_INDICES: List[int] = [
    407, 408, 436, 468, 475, 479, 511, 555, 561, 569, 573, 575, 581, 586,
    609, 627, 654, 656, 661, 665, 670, 675, 705, 717, 734, 751, 757, 779,
    803, 817, 829, 847, 864, 866, 867, 870, 874
]


class NonVehicleImageError(Exception):
    """
    Raised when an uploaded image fails Stage-1 Vehicle Verification Gate checks.
    Contains structured diagnostic details for API consumers.
    """

    def __init__(
        self,
        message: str,
        detected_subject: str,
        detected_confidence: float,
        vehicle_probability: float,
        top_predictions: List[Dict[str, Any]],
        gate_time_ms: float,
        matched_vehicle_labels: Optional[List[Dict[str, Any]]] = None,
        error_code: str = "NON_VEHICLE_IMAGE",
    ):
        super().__init__(message)
        self.error_code: str = error_code
        self.message: str = message
        self.detected_subject: str = detected_subject
        self.detected_confidence: float = round(detected_confidence, 4)
        self.vehicle_probability: float = round(vehicle_probability, 4)
        self.top_predictions: List[Dict[str, Any]] = top_predictions
        self.gate_time_ms: float = round(gate_time_ms, 2)
        self.matched_vehicle_labels: List[Dict[str, Any]] = matched_vehicle_labels or []

    def to_dict(self) -> Dict[str, Any]:
        """Provides structured dictionary for HTTP 422 JSON response."""
        return {
            "error_code": self.error_code,
            "message": self.message,
            "detected_subject": self.detected_subject,
            "detected_confidence": self.detected_confidence,
            "vehicle_probability": self.vehicle_probability,
            "top_predictions": self.top_predictions,
            "gate_time_ms": self.gate_time_ms,
            "matched_vehicle_labels": self.matched_vehicle_labels,
        }


class VehicleGateService:
    """
    Stage-1 Vehicle Verification Service utilizing MobileNetV2 ImageNet-1K features.
    """

    def __init__(self):
        self.target_size: Tuple[int, int] = (224, 224)
        self.allowlist: Set[str] = set(VEHICLE_SYNSET_ALLOWLIST)
        self._model: Optional[Any] = None
        self._tf: Optional[Any] = None
        self._index_to_label: Dict[int, str] = {}
        self._vehicle_indices: List[int] = list(FALLBACK_VEHICLE_INDICES)
        self._class_index_loaded: bool = False
        self._init_class_index()

    def _init_class_index(self) -> None:
        """Loads ImageNet class index from local project copy or cache."""
        candidate_paths = [
            PROJECT_ROOT / "ml" / "imagenet_class_index.json",
            Path(__file__).resolve().parent.parent / "resources" / "imagenet_class_index.json",
            Path.home() / ".keras" / "models" / "imagenet_class_index.json",
        ]

        for p in candidate_paths:
            if p.is_file():
                try:
                    with open(p, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    self._index_to_label = {int(k): v[1] for k, v in data.items()}
                    resolved_indices = [
                        idx for idx, lbl in self._index_to_label.items() if lbl in self.allowlist
                    ]
                    if resolved_indices:
                        self._vehicle_indices = sorted(resolved_indices)
                        self._class_index_loaded = True
                        break
                except Exception:
                    continue

        if not self._class_index_loaded:
            self._vehicle_indices = sorted(FALLBACK_VEHICLE_INDICES)

    def _get_model(self) -> Any:
        """Lazy loads MobileNetV2 ImageNet pretrained model as singleton."""
        if self._model is not None:
            return self._model

        try:
            import tensorflow as tf
            from tensorflow.keras.applications.mobilenet_v2 import MobileNetV2

            self._tf = tf
            # Load MobileNetV2 with ImageNet weights (cached in ~/.keras/models/)
            self._model = MobileNetV2(weights="imagenet", include_top=True)
            return self._model
        except Exception as e:
            raise RuntimeError(f"Failed to initialize Stage-1 Vehicle Verification Gate model: {str(e)}")

    @property
    def is_ready(self) -> bool:
        """Returns True if the verification model is loaded in memory."""
        return self._model is not None

    def get_status(self) -> Dict[str, Any]:
        """Provides status details regarding Stage-1 Gate readiness and thresholds."""
        return {
            "is_ready": self.is_ready,
            "status": "ready" if self.is_ready else "lazy_loaded",
            "architecture": "MobileNetV2 (ImageNet-1K Pretrained, 224x224 RGB)",
            "min_probability_threshold": settings.VEHICLE_GATE_MIN_PROBABILITY,
            "top_match_threshold": settings.VEHICLE_GATE_TOP_MATCH_PROBABILITY,
            "top_n_match": settings.VEHICLE_GATE_TOP_N_MATCH,
            "allowlisted_classes_count": len(self._vehicle_indices),
            "gate_enabled": settings.VEHICLE_GATE_ENABLED,
        }

    def preprocess_image(self, image_input: Union[bytes, io.BytesIO, Image.Image]) -> np.ndarray:
        """
        Validates image stream and applies standard MobileNetV2 preprocessing:
          1. Validates integrity (rejects corrupt/empty/under-sized streams).
          2. Converts to RGB.
          3. Bilinear resize to 224x224.
          4. Scales pixels to [-1.0, 1.0] via tf.keras.applications.mobilenet_v2.preprocess_input.
          5. Expands batch dimension -> (1, 224, 224, 3).
        """
        pil_img = model_service.validate_image_input(image_input)

        if pil_img.mode != "RGB":
            pil_img = pil_img.convert("RGB")

        pil_img = pil_img.resize(self.target_size, Image.Resampling.BILINEAR)
        img_array = np.asarray(pil_img, dtype=np.float32)

        # Standard MobileNetV2 preprocessing: map [0, 255] to [-1, 1]
        img_array = (img_array / 127.5) - 1.0
        return np.expand_dims(img_array, axis=0)

    def verify_vehicle(self, image_input: Union[bytes, io.BytesIO, Image.Image]) -> Dict[str, Any]:
        """
        Executes Stage-1 Vehicle Verification Gate on uploaded image.

        Raises:
          ImageValidationError: If the image is corrupt, empty, or too small.
          NonVehicleImageError: If the image does not depict a motor vehicle or automotive component.

        Returns:
          Dict with verification details on success.
        """
        if not settings.VEHICLE_GATE_ENABLED:
            return {
                "is_vehicle": True,
                "vehicle_probability": 1.0,
                "matched_label": "gate_bypassed",
                "gate_time_ms": 0.0,
                "top_predictions": [],
            }

        start_time = time.perf_counter()
        tensor = self.preprocess_image(image_input)
        model = self._get_model()

        # Run inference
        raw_predictions = model.predict(tensor, verbose=0)[0]
        gate_time_ms = round((time.perf_counter() - start_time) * 1000.0, 2)

        # 1. Full 1000-class cumulative probability across allowlisted vehicle indices
        vehicle_probability = float(np.sum(raw_predictions[self._vehicle_indices]))

        # 2. Extract top predictions
        top_indices = np.argsort(raw_predictions)[::-1]
        top1_idx = int(top_indices[0])
        top1_raw_label = self._index_to_label.get(top1_idx, f"synset_{top1_idx}")
        top1_prob = float(raw_predictions[top1_idx])
        top1_clean_label = top1_raw_label.replace("_", " ")

        top_predictions: List[Dict[str, Any]] = []
        for idx in top_indices[:3]:
            lbl = self._index_to_label.get(int(idx), f"synset_{idx}").replace("_", " ")
            top_predictions.append({
                "label": lbl,
                "probability": round(float(raw_predictions[idx]), 4),
            })

        # 3. Check allowlisted vehicle classes in top-10
        matched_vehicle_labels: List[Dict[str, Any]] = []
        top_match_in_n: Optional[Tuple[str, float, int]] = None

        for rank, idx in enumerate(top_indices[:10]):
            lbl = self._index_to_label.get(int(idx), f"synset_{idx}")
            prob = float(raw_predictions[idx])
            if lbl in self.allowlist:
                clean_lbl = lbl.replace("_", " ")
                matched_vehicle_labels.append({
                    "label": clean_lbl,
                    "probability": round(prob, 4),
                    "rank": rank + 1,
                })
                if top_match_in_n is None and rank < settings.VEHICLE_GATE_TOP_N_MATCH:
                    top_match_in_n = (clean_lbl, prob, rank + 1)

        # 4. Gate Decision Logic:
        # A) Cumulative vehicle probability exceeds configured minimum threshold (default >= 0.10)
        # B) OR any allowlisted vehicle class in top-N (top 5) with probability >= top_match_threshold (default >= 0.06)
        is_valid_vehicle = False
        primary_match_label = "vehicle"

        if vehicle_probability >= settings.VEHICLE_GATE_MIN_PROBABILITY:
            is_valid_vehicle = True
            primary_match_label = (
                top_match_in_n[0]
                if top_match_in_n
                else (matched_vehicle_labels[0]["label"] if matched_vehicle_labels else "motor vehicle")
            )
        elif top_match_in_n and top_match_in_n[1] >= settings.VEHICLE_GATE_TOP_MATCH_PROBABILITY:
            is_valid_vehicle = True
            primary_match_label = top_match_in_n[0]

        if not is_valid_vehicle:
            user_message = (
                f"No vehicle detected in the uploaded image. The Stage-1 Verification Gate detected "
                f"'{top1_clean_label}' with {top1_prob * 100:.1f}% confidence (cumulative vehicle confidence: "
                f"{vehicle_probability * 100:.1f}%, required min: {settings.VEHICLE_GATE_MIN_PROBABILITY * 100:.0f}%). "
                f"Please upload a clear photograph of a car or damaged vehicle panel."
            )
            raise NonVehicleImageError(
                message=user_message,
                detected_subject=top1_clean_label,
                detected_confidence=top1_prob,
                vehicle_probability=vehicle_probability,
                top_predictions=top_predictions,
                gate_time_ms=gate_time_ms,
                matched_vehicle_labels=matched_vehicle_labels,
            )

        return {
            "is_vehicle": True,
            "vehicle_probability": round(vehicle_probability, 4),
            "matched_label": primary_match_label,
            "gate_time_ms": gate_time_ms,
            "top_predictions": top_predictions,
            "matched_vehicle_labels": matched_vehicle_labels,
        }


# Singleton service instance
vehicle_gate_service = VehicleGateService()
