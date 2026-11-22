"""
Stage-1 Vehicle Verification & Identification + High-Resolution Visual Inspection Service.

Uses Google AI Studio via `google-genai` (primary: gemini-3.5-flash-lite, fallback:
gemini-3.6-flash, gemini-3.8-flash) for comprehensive single-pass vehicle intelligence:
- Vehicle verification (rejects non-vehicles with NonVehicleImageError / HTTP 422)
- Automotive Make, Model, Body Segment, Brand Tier, and Ex-Showroom estimate
- Legible registration plate extraction
- High-resolution visual exterior panel inspection, identifying damaged panels and visual severity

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

CANONICAL_DAMAGED_PANELS = [
    "bonnet_hood",
    "front_bumper",
    "rear_bumper",
    "front_grille",
    "headlamp",
    "taillamp",
    "fender",
    "door_panel",
    "quarter_panel",
    "windshield",
    "side_mirror",
    "roof_pillar",
    "wheel_tyre",
    "chassis_structural",
]


class VehicleIdentificationSchema(BaseModel):
    is_vehicle: bool = Field(
        ...,
        description="Whether the image depicts a real motor vehicle (car, SUV, van, truck, bus, etc.). Must be false for persons, food, animals, laptops, blank cards, documents, or random noise.",
    )
    detected_subject: str = Field(
        ...,
        description="Short title of the detected subject, e.g. 'Kia Seltos', 'Honda Civic', 'Solid White', 'Laptop'.",
    )
    brand: Optional[str] = Field(
        None,
        description="Automotive make or brand if recognized (e.g. 'Honda', 'Kia', 'Hyundai', 'Maruti Suzuki', 'Tata', 'Toyota', 'BMW', 'Mercedes-Benz'), else null.",
    )
    model: Optional[str] = Field(
        None,
        description="Automotive model name if recognized (e.g. 'Civic', 'City', 'Seltos', 'Creta', 'Swift', 'Nexon', 'Fortuner', '3 Series'), else null.",
    )
    body_segment: Literal["hatchback", "sedan", "suv", "luxury"] = Field(
        "sedan",
        description="Classified vehicle body segment: hatchback, sedan, suv, or luxury.",
    )
    brand_tier: Literal["mass_indian", "mass_global", "premium_mass", "luxury"] = Field(
        "mass_global",
        description="Automotive market brand tier: mass_indian, mass_global, premium_mass, or luxury.",
    )
    estimated_ex_showroom_lakhs: Optional[float] = Field(
        None,
        description="Realistic Indian market ex-showroom price in Lakhs INR (e.g., Swift ~7.5, City ~14.0, Civic ~20.0, Seltos ~15.5, Fortuner ~40.0, BMW 3 Series ~72.0).",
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
    is_damaged: bool = Field(
        ...,
        description="Whether any physical exterior damage (dent, scratch, scuff, crack, crease, crumple, fracture, detachment) is visible anywhere on the vehicle.",
    )
    visual_severity: Literal["undamaged", "minor", "moderate", "severe"] = Field(
        ...,
        description="Strict visual severity: 'undamaged' (pristine/intact, zero damage), 'minor' (subtle scratches, paint scuffs, hairline bumper cracks, shallow small panel dents), 'moderate' (standard single or multi-panel collisions: crumpled/creased bonnet, cracked/detached bumper, smashed grille, broken headlamp/taillamp, dented fender/door/quarter-panel WITHOUT pillar/frame collapse), 'severe' (STRICTLY reserved for collapsed crumple zones, bent A/B/C pillars, crumpled roof, displaced wheels/axles, shattered windshield with crushed front/rear ends, or deployed airbags).",
    )
    visual_severity_confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Confidence in visual damage severity diagnosis between 0.0 and 1.0.",
    )
    damaged_panels: List[str] = Field(
        default_factory=list,
        description="List of all visibly damaged exterior panels chosen from canonical list: bonnet_hood, front_bumper, rear_bumper, front_grille, headlamp, taillamp, fender, door_panel, quarter_panel, windshield, side_mirror, roof_pillar, wheel_tyre, chassis_structural. NOTE: chassis_structural MUST ONLY be included if structural pillars, subframe, or chassis rails are visibly bent or collapsed.",
    )
    damage_observations: str = Field(
        ...,
        description="1-2 crisp factual sentences describing exact visible exterior condition or confirming pristine intact finish.",
    )


PROMPT_VEHICLE_INSPECTION = (
    "You are an expert Automotive Assessor & Vehicle Identification Classifier in an insurance appraisal platform.\n"
    "Carefully inspect the uploaded high-resolution photograph and execute a rigorous, factual evaluation:\n"
    "1. VEHICLE VERIFICATION: Determine if the photo shows a real motor vehicle or automotive component. Set is_vehicle=false for persons, animals, food, electronics, indoor rooms, documents, textures, or blank/noise images.\n"
    "2. VEHICLE MAKE & MODEL: Identify Brand/Make, Model Name (recognizing Indian or global vehicles e.g. Maruti Suzuki, Hyundai, Tata, Mahindra, Honda, Toyota, Kia, Volkswagen, Skoda, MG, Ford, Renault, Nissan, Jeep, BMW, Mercedes-Benz, Audi, Volvo, Porsche, etc.), body_segment ('hatchback', 'sedan', 'suv', or 'luxury'), brand_tier ('mass_indian', 'mass_global', 'premium_mass', 'luxury'), and realistic Indian market ex-showroom price in Lakhs INR.\n"
    "3. LICENSE PLATE: Extract registration plate characters ONLY if crisply and unambiguously legible. If blurry or missing, set registration_plate=null.\n"
    "4. HIGH-RESOLUTION VISUAL DAMAGE INSPECTION:\n"
    "   Examine all visible exterior zones (bonnet, bumpers, grilles, lights, fenders, doors, glass, pillars, wheels) regardless of paint color (white, silver, black, grey, red, blue), lighting reflection, workshop shadows, or camera angle.\n"
    "   - 'undamaged': ALL visible panels, bumpers, lights, and glass are completely intact with zero dents, creases, cracks, deep scratches, or panel misalignment. Set is_damaged=false and damaged_panels=[].\n"
    "   - 'minor': Subtle surface scratches, paint scuffs, hairline bumper cracks, or shallow panel dents without crumpled metal, cracked/detached bumpers, or broken lights. Inspect closely for subtle scratches/scuffs and mark them 'minor' rather than 'undamaged'. Set is_damaged=true.\n"
    "   - 'moderate': Standard single or multi-panel body damage (crumpled/buckled bonnet, cracked or detached bumper, smashed grille, broken headlamp/taillamp, dented fender, door, or quarter-panel). These standard outer body collisions MUST be classified as 'moderate' (NOT 'severe', and WITHOUT chassis_structural). Set is_damaged=true.\n"
    "   - 'severe': STRICTLY reserved for major structural accidents: visibly collapsed front/rear crumple zones, bent A/B/C pillars, crumpled roof, displaced wheels/axles, shattered windshield with crushed front/rear ends, or deployed airbags. Include chassis_structural ONLY under these severe conditions. Set is_damaged=true.\n"
    "   STRICT INVARIANT: If damaged_panels is non-empty, is_damaged MUST be true and visual_severity CANNOT be 'undamaged'. If is_damaged is false, damaged_panels MUST be [] and visual_severity MUST be 'undamaged'.\n"
    "5. Provide 1-2 crisp factual sentences in damage_observations describing the exact visible condition."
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
        Executes Stage-1 Vehicle Verification and Visual Damage Inspection.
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
                logger.info(f"Invoking Stage-1 Vehicle ID & Visual Inspection via Gemini model '{model_name}'...")
                response = self._client.models.generate_content(
                    model=model_name,
                    contents=[PROMPT_VEHICLE_INSPECTION, image_part],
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

                # Sanitize invariants
                panels = [p for p in schema.damaged_panels if p in CANONICAL_DAMAGED_PANELS]
                is_damaged = schema.is_damaged or len(panels) > 0
                vis_severity = schema.visual_severity

                if is_damaged and vis_severity == "undamaged":
                    vis_severity = "minor" if len(panels) <= 2 else "moderate"
                elif not is_damaged:
                    vis_severity = "undamaged"
                    panels = []

                return {
                    "is_vehicle": True,
                    "detected_subject": schema.detected_subject,
                    "brand": schema.brand,
                    "model": schema.model,
                    "body_segment": schema.body_segment,
                    "brand_tier": schema.brand_tier,
                    "estimated_ex_showroom_lakhs": (
                        round(float(schema.estimated_ex_showroom_lakhs), 2)
                        if schema.estimated_ex_showroom_lakhs is not None
                        else None
                    ),
                    "vehicle_confidence": round(schema.vehicle_confidence, 4),
                    "registration_plate": schema.registration_plate,
                    "is_damaged": is_damaged,
                    "visual_severity": vis_severity,
                    "visual_severity_confidence": round(schema.visual_severity_confidence, 4),
                    "damaged_panels": panels,
                    "damage_observations": schema.damage_observations.strip(),
                    "identification_source": "gemini_vision",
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
        elif any(k in synset_lower for k in ["sports_car", "convertible", "cab", "sedan", "beach_wagon", "racer"]):
            segment = "sedan"
        elif any(k in synset_lower for k in ["limousine"]):
            segment = "luxury"
        else:
            segment = "sedan"

        return {
            "is_vehicle": True,
            "detected_subject": top_synset,
            "brand": None,
            "model": None,
            "body_segment": segment,
            "brand_tier": "luxury" if segment == "luxury" else "mass_indian",
            "estimated_ex_showroom_lakhs": None,
            "vehicle_confidence": gate_res["vehicle_probability"],
            "registration_plate": None,
            "is_damaged": False,
            "visual_severity": "undamaged",
            "visual_severity_confidence": 0.50,
            "damaged_panels": [],
            "damage_observations": "Offline fallback: Visual panel inspection unavailable; evaluated via local CNN.",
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


# Singleton service instance
vehicle_identifier_service = VehicleIdentifierService()
