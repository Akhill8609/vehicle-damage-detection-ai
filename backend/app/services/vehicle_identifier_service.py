"""
Stage-1 Vehicle Verification & Identification Service.

Uses Google AI Studio via `google-genai` (primary: gemini-3.5-flash-lite, fallback:
gemini-3.6-flash, gemini-3.8-flash) ONLY for vehicle verification, make/model recognition,
body segment classification, and legible registration plate reading.
Gemini strictly does NOT assess damage severity.

If GEMINI_API_KEY is not set or network fails/times out, falls back cleanly to the
local ImageNet MobileNetV2 Vehicle Gate service (offline viva execution guaranteed).
"""

import io
import json
import logging
import time
from typing import Any, Dict, List, Literal, Optional
from PIL import Image
from pydantic import BaseModel, Field

from app.config import settings
from app.services.vehicle_gate_service import (
    NonVehicleImageError,
    vehicle_gate_service,
)

logger = logging.getLogger(__name__)


class VehicleIdentificationSchema(BaseModel):
    is_vehicle: bool = Field(
        ...,
        description="Whether the image depicts a real motor vehicle (car, SUV, van, truck, bus, etc.). Must be false for persons, food, animals, laptops, blank cards, documents, or random noise.",
    )
    detected_subject: str = Field(
        ...,
        description="Short title of the detected subject, e.g. 'Kia Seltos', 'Sports Car', 'Laptop', 'Indoor Room', 'Solid Color'.",
    )
    brand: Optional[str] = Field(
        None,
        description="Automotive make or brand if recognized (e.g., 'Kia', 'Hyundai', 'Maruti Suzuki', 'Tata', 'Toyota', 'Honda', 'BMW', 'Mercedes-Benz'), else null.",
    )
    model: Optional[str] = Field(
        None,
        description="Automotive model name if recognized (e.g., 'Seltos', 'Creta', 'Swift', 'Nexon', 'City', 'Fortuner', '3 Series', 'C-Class'), else null.",
    )
    body_segment: Literal["hatchback", "sedan", "suv", "luxury"] = Field(
        "sedan",
        description="Classified vehicle body segment: hatchback, sedan, suv, or luxury.",
    )
    vehicle_confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Confidence score for vehicle identification between 0.0 and 1.0.",
    )
    registration_plate: Optional[str] = Field(
        None,
        description="Clearly and unambiguously legible vehicle registration plate text, otherwise null. NEVER invent or hallucinate unseen numbers.",
    )


PROMPT_VEHICLE_ID = (
    "You are an automotive identification classifier in an Indian vehicle damage assessment system.\n"
    "Analyze the uploaded photo and identify vehicle characteristics ONLY:\n"
    "1. Determine if the photo shows a real motor vehicle. Set is_vehicle=false for persons, animals, food, electronics, household objects, documents, textures, or blank/noise images.\n"
    "2. If it is a vehicle, identify its Brand/Make and Model Name (specifically recognizing Indian market vehicles such as Maruti Suzuki, Hyundai, Kia, Tata, Mahindra, Honda, Toyota, Volkswagen, Skoda, MG, BMW, Mercedes-Benz, Audi, etc.).\n"
    "3. Classify body_segment as exactly one of: 'hatchback', 'sedan', 'suv', or 'luxury'.\n"
    "4. Read the registration number plate ONLY if characters are crisp and legible. If blurry, hidden, or missing, set registration_plate=null.\n"
    "CRITICAL MANDATE: DO NOT assess, describe, or evaluate damage severity. Your role is strictly vehicle identification."
)


class VehicleIdentifierService:
    def __init__(self):
        self._client = None
        self._init_error: Optional[str] = None
        self._setup_client()

    def _setup_client(self):
        key = (settings.GEMINI_API_KEY or "").strip()
        if not key:
            self._client = None
            self._init_error = "GEMINI_API_KEY not configured. Running in offline ImageNet fallback mode."
            return

        try:
            from google import genai
            from google.genai import types

            # Configure client with fail-fast timeout and 1 retry
            timeout_ms = int(settings.VISION_TIMEOUT_SECONDS * 1000)
            http_options = types.HttpOptions(
                timeout=timeout_ms,
                retry_options=types.HttpRetryOptions(attempts=1),
            )
            self._client = genai.Client(api_key=key, http_options=http_options)
            self._init_error = None
        except Exception as e:
            self._client = None
            self._init_error = f"Failed to initialize google-genai client: {str(e)}"
            logger.warning(self._init_error)

    def identify_vehicle(
        self,
        image_bytes: bytes,
        filename: Optional[str] = None,
        force_offline: bool = False,
    ) -> Dict[str, Any]:
        """
        Executes Stage-1 Vehicle Verification and Identification.
        Attempts Gemini multi-model failover chain first, falling back cleanly
        to local ImageNet MobileNetV2 gate if offline or unavailable.
        Raises NonVehicleImageError if the image is not a vehicle.
        """
        if not force_offline and self._client is not None:
            res = self._identify_via_gemini(image_bytes, filename)
            if res is not None:
                return res

        # Offline fallback
        return self._identify_via_local_fallback(image_bytes, filename)

    def _identify_via_gemini(self, image_bytes: bytes, filename: Optional[str] = None) -> Optional[Dict[str, Any]]:
        from google.genai import types

        models_chain = settings.gemini_models_chain
        start_t = time.perf_counter()

        # Format image for GenAI
        mime_type = "image/jpeg"
        if filename and filename.lower().endswith(".png"):
            mime_type = "image/png"
        elif filename and filename.lower().endswith(".webp"):
            mime_type = "image/webp"

        image_part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)

        for model_name in models_chain:
            try:
                logger.info(f"Invoking Stage-1 Vehicle ID via Gemini model '{model_name}'...")
                response = self._client.models.generate_content(
                    model=model_name,
                    contents=[PROMPT_VEHICLE_ID, image_part],
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=VehicleIdentificationSchema,
                        temperature=0.1,
                    ),
                )
                elapsed_ms = round((time.perf_counter() - start_t) * 1000, 2)
                raw_text = response.text.strip()
                data = json.loads(raw_text)
                schema = VehicleIdentificationSchema(**data)

                if not schema.is_vehicle:
                    raise NonVehicleImageError(
                        error_code="NON_VEHICLE_IMAGE",
                        message=(
                            f"No vehicle detected in the uploaded image. The verification model identified "
                            f"'{schema.detected_subject}' ({schema.vehicle_confidence*100:.1f}% confidence). "
                            "Please upload a clear photograph of a motor vehicle or damaged vehicle panel."
                        ),
                        detected_subject=schema.detected_subject,
                        detected_confidence=round(schema.vehicle_confidence, 4),
                        vehicle_probability=round(schema.vehicle_confidence if schema.is_vehicle else 0.0, 4),
                        top_predictions=[{"label": schema.detected_subject, "probability": schema.vehicle_confidence}],
                        gate_time_ms=elapsed_ms,
                        matched_vehicle_labels=[],
                    )

                return {
                    "is_vehicle": True,
                    "detected_subject": schema.detected_subject,
                    "brand": schema.brand,
                    "model": schema.model,
                    "body_segment": schema.body_segment,
                    "vehicle_confidence": round(schema.vehicle_confidence, 4),
                    "registration_plate": schema.registration_plate,
                    "identification_source": "gemini_api",
                    "model_used": model_name,
                    "gate_time_ms": elapsed_ms,
                    "matched_vehicle_labels": [schema.detected_subject],
                }
            except NonVehicleImageError:
                # Deliberate rejection, bubble up
                raise
            except Exception as e:
                logger.warning(f"Stage-1 Gemini model '{model_name}' failed: {e}. Trying next fallback...")
                continue

        logger.warning("All configured Gemini models failed or timed out. Falling back to local ImageNet gate.")
        return None

    def _identify_via_local_fallback(self, image_bytes: bytes, filename: Optional[str] = None) -> Dict[str, Any]:
        """
        Local Stage-1 gate using MobileNetV2 ImageNet-1K pretrained weights.
        """
        gate_res = vehicle_gate_service.verify_vehicle(image_bytes)

        # Infer segment from matched synset
        top_synset = gate_res.get("matched_label") or "vehicle"
        synset_lower = top_synset.lower()

        if any(k in synset_lower for k in ["minivan", "jeep", "suv", "truck", "wagon", "pickup", "ambulance"]):
            segment = "suv"
        elif any(k in synset_lower for k in ["sports_car", "convertible", "racer", "limousine"]):
            segment = "luxury"
        elif any(k in synset_lower for k in ["cab", "sedan", "beach_wagon"]):
            segment = "sedan"
        else:
            segment = "sedan"

        return {
            "is_vehicle": True,
            "detected_subject": top_synset,
            "brand": None,
            "model": None,
            "body_segment": segment,
            "vehicle_confidence": gate_res["vehicle_probability"],
            "registration_plate": None,
            "identification_source": "local_imagenet_fallback",
            "model_used": "MobileNetV2 (ImageNet-1K Local)",
            "gate_time_ms": gate_res["gate_time_ms"],
            "matched_vehicle_labels": gate_res.get("matched_vehicle_labels", [top_synset]),
        }

    def get_status(self) -> Dict[str, Any]:
        has_key = bool(settings.GEMINI_API_KEY and len(settings.GEMINI_API_KEY) > 10)
        local_status = vehicle_gate_service.get_status()
        return {
            "is_ready": True,
            "status": "ready",
            "provider": "google_genai" if has_key and self._client else "local_fallback",
            "gemini_api_configured": has_key,
            "primary_model": settings.GEMINI_MODEL,
            "fallback_models": settings.gemini_models_chain[1:],
            "timeout_seconds": settings.VISION_TIMEOUT_SECONDS,
            "local_gate_ready": local_status["is_ready"],
            "local_architecture": local_status["architecture"],
        }


vehicle_identifier_service = VehicleIdentifierService()
