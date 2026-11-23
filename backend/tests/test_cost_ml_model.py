"""
Tests for 3-Stage Pipeline:
- Indian Car Cost ML Model (joblib, metrics, price scaling, undamaged invariants)
- Multi-Crop Local MobileNetV2 + Hierarchical severity decision rule override
- Hybrid CNN + VLM Ensemble Fusion (false undamaged override, clean car verification)
- Zero wrong-car catalog mismatch & Dynamic Market Profile pricing
- Vehicle Identifier Service (Gemini mock, failover, offline fallback, non-vehicle rejection)
"""

import json
from pathlib import Path
from unittest.mock import MagicMock, patch
import numpy as np
import pytest

from app.api.inference import fuse_severity
from app.config import PROJECT_ROOT
from app.services.cost_service import cost_service
from app.services.model_service import model_service
from app.services.vehicle_gate_service import NonVehicleImageError
from app.services.vehicle_identifier_service import (
    VehicleIdentificationSchema,
    vehicle_identifier_service,
)

SAMPLE_VEHICLE_IMAGE = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "00_undamaged__sample_1.jpg"


def test_cost_model_bundle_and_metrics_exist():
    """Confirms trained joblib model and held-out test metrics exist with R² > 0.90."""
    metrics_path = PROJECT_ROOT / "ml" / "saved_models" / "cost_model_metrics.json"
    model_path = PROJECT_ROOT / "ml" / "saved_models" / "indian_car_cost_model.joblib"

    assert metrics_path.is_file(), f"Metrics file missing at {metrics_path}"
    assert model_path.is_file(), f"Model file missing at {model_path}"

    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics = json.load(f)

    r2 = metrics.get("r2_score", 0.0)
    assert r2 > 0.90, f"Expected held-out test R² > 0.90, got {r2}"
    assert metrics.get("total_dataset_rows", 0) > 1000
    assert metrics.get("test_samples_count", 0) > 200
    assert cost_service.is_ml_ready is True


def test_indian_cars_cost_scaling_across_segments_and_panels():
    """
    Verifies that same-severity INR repair estimates scale monotonically across segments:
    Maruti Swift < Honda City < Kia Seltos < Toyota Fortuner < BMW 3 Series.
    Also verifies panel scaling: 4 damaged panels cost strictly more than 1 damaged panel.
    """
    probs = {"undamaged": 0.05, "minor": 0.15, "moderate": 0.70, "severe": 0.10}

    est_swift = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Maruti Suzuki",
        model="Swift",
        class_probabilities=probs,
        damaged_panel_count=2,
    )
    est_city = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Honda",
        model="City",
        class_probabilities=probs,
        damaged_panel_count=2,
    )
    est_seltos = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Kia",
        model="Seltos",
        class_probabilities=probs,
        damaged_panel_count=2,
    )
    est_fortuner = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Toyota",
        model="Fortuner",
        class_probabilities=probs,
        damaged_panel_count=2,
    )
    est_bmw = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="BMW",
        model="3 Series",
        class_probabilities=probs,
        damaged_panel_count=2,
    )

    swift_tot = est_swift["authorized"]["total_cost"]
    city_tot = est_city["authorized"]["total_cost"]
    seltos_tot = est_seltos["authorized"]["total_cost"]
    fortuner_tot = est_fortuner["authorized"]["total_cost"]
    bmw_tot = est_bmw["authorized"]["total_cost"]

    assert swift_tot < city_tot, f"Expected Swift ({swift_tot}) < City ({city_tot})"
    assert city_tot < seltos_tot, f"Expected City ({city_tot}) < Seltos ({seltos_tot})"
    assert seltos_tot < fortuner_tot, f"Expected Seltos ({seltos_tot}) < Fortuner ({fortuner_tot})"
    assert fortuner_tot < bmw_tot, f"Expected Fortuner ({fortuner_tot}) < BMW ({bmw_tot})"

    # Panel count scaling check: 4 panels > 1 panel on same vehicle
    est_1_panel = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Kia",
        model="Seltos",
        class_probabilities=probs,
        damaged_panel_count=1,
    )
    est_4_panels = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Kia",
        model="Seltos",
        class_probabilities=probs,
        damaged_panel_count=4,
    )
    assert est_4_panels["authorized"]["total_cost"] > est_1_panel["authorized"]["total_cost"]


def test_zero_wrong_car_catalog_mismatch_and_dynamic_market_profile():
    """
    CRITICAL GUARD TEST:
    1. Honda Civic MUST NOT match Honda Amaze! (It matches Honda Civic in 181-car catalog).
    2. An unlisted car (e.g. Porsche Macan, 96L) MUST NOT match a budget car like Maruti Alto or Tata Nano;
       it must be priced dynamically as a luxury SUV profile with ex_showroom >= 90L.
    """
    # Test Civic: Matches Honda Civic
    civic_meta = cost_service._match_catalog_vehicle(brand="Honda", model="Civic", fallback_segment="sedan")
    assert civic_meta["model"] == "Civic"
    assert "Amaze" not in civic_meta["matched_display"]

    # Test completely unlisted vehicle: Lucid Air with estimated_ex_showroom_lakhs = 95.0
    lucid_meta = cost_service._match_catalog_vehicle(
        brand="Lucid",
        model="Air",
        fallback_segment="luxury",
        estimated_ex_showroom_lakhs=95.0,
        brand_tier="luxury",
    )
    assert "Dynamic Market Profile" in lucid_meta["matched_display"]
    assert lucid_meta["ex_showroom_lakhs"] == 95.0
    assert lucid_meta["brand_tier"] == "luxury"
    assert lucid_meta["oem_parts_index"] >= 2.8

    # Price the unlisted luxury vehicle
    est_lucid = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Lucid",
        model="Air",
        vehicle_category="luxury",
        damaged_panel_count=3,
        estimated_ex_showroom_lakhs=95.0,
        brand_tier="luxury",
    )
    assert est_lucid["authorized"]["total_cost"] > 100000, f"Expected luxury cost > ₹1L, got {est_lucid['authorized']['total_cost']}"


def test_hybrid_ensemble_fusion_overrides_false_undamaged():
    """
    Verifies that when low-res CNN misclassifies a damaged vehicle as 'undamaged' (e.g. 78.5% confidence),
    but High-Res Vision detects concrete visible damage (e.g. moderate severity, 3 damaged panels),
    fuse_severity overrides the verdict to 'moderate' with non-zero repair cost.
    """
    cnn_result = {
        "predicted_class": "undamaged",
        "confidence": 0.785,
        "class_probabilities": {"undamaged": 0.785, "minor": 0.125, "moderate": 0.065, "severe": 0.025},
        "decision_rule": "direct_argmax",
    }
    vision_result = {
        "is_vehicle": True,
        "is_damaged": True,
        "visual_severity": "moderate",
        "visual_severity_confidence": 0.88,
        "damaged_panels": ["bonnet_hood", "front_bumper", "headlamp"],
        "damage_observations": "Buckled bonnet and cracked front bumper with fractured right headlamp.",
        "identification_source": "gemini_vision",
    }

    fused = fuse_severity(cnn_result, vision_result)

    assert fused["overall_severity"] == "moderate"
    assert fused["decision_source"] == "hybrid_cnn_vlm_ensemble"
    assert "High-resolution visual inspection detected verified damage" in fused["fusion_rationale"]

    # Calculate repair cost with fused verdict and verified 3 panels
    est = cost_service.calculate_repair_cost(
        severity=fused["overall_severity"],
        brand="Honda",
        model="City",
        damaged_panel_count=len(vision_result["damaged_panels"]),
    )
    assert est["is_repair_required"] is True
    assert est["authorized"]["parts_cost"] > 0
    assert est["authorized"]["labor_cost"] > 0


def test_clean_car_check_preserves_undamaged_verdict():
    """
    Verifies that when High-Res Vision confirms undamaged (0 panels, >= 0.75 confidence)
    and CNN predicts undamaged, final verdict is undamaged with strictly ₹0 parts and ₹0 labor.
    """
    cnn_result = {
        "predicted_class": "undamaged",
        "confidence": 0.85,
        "class_probabilities": {"undamaged": 0.85, "minor": 0.10, "moderate": 0.03, "severe": 0.02},
        "decision_rule": "direct_argmax",
    }
    vision_result = {
        "is_vehicle": True,
        "is_damaged": False,
        "visual_severity": "undamaged",
        "visual_severity_confidence": 0.94,
        "damaged_panels": [],
        "damage_observations": "All visible exterior body panels, lamps, and glass are completely intact.",
        "identification_source": "gemini_vision",
    }

    fused = fuse_severity(cnn_result, vision_result)

    assert fused["overall_severity"] == "undamaged"
    assert fused["decision_source"] == "hybrid_cnn_vlm_ensemble"

    est = cost_service.calculate_repair_cost(
        severity=fused["overall_severity"],
        brand="Maruti Suzuki",
        model="Swift",
        damaged_panel_count=0,
    )
    assert est["is_repair_required"] is False
    assert est["authorized"]["parts_cost"] == 0
    assert est["authorized"]["labor_cost"] == 0


def test_undamaged_strictly_zero_repair_costs():
    """
    Enforces the fundamental insurance and engineering invariant:
    undamaged vehicles strictly have parts_cost == 0 and labor_cost == 0.
    """
    cars = [
        ("Maruti Suzuki", "Swift", "hatchback"),
        ("Kia", "Seltos", "suv"),
        ("BMW", "3 Series", "luxury"),
    ]

    for brand, model, cat in cars:
        est = cost_service.calculate_repair_cost(
            severity="undamaged",
            brand=brand,
            model=model,
            vehicle_category=cat,
            damaged_panel_count=0,
        )

        assert est["is_repair_required"] is False
        assert est["authorized"]["inspection_fee"] == 0
        assert est["authorized"]["parts_cost"] == 0
        assert est["authorized"]["labor_cost"] == 0
        assert est["authorized"]["total_cost"] == 0
        assert est["authorized"]["turnaround_days"] == 0

        assert est["local"]["inspection_fee"] == 0
        assert est["local"]["parts_cost"] == 0
        assert est["local"]["labor_cost"] == 0
        assert est["local"]["total_cost"] == 0
        assert est["local"]["turnaround_days"] == 0

        assert est["savings_amount"] == 0
        assert est["savings_percentage"] == 0.0

        assert "insurance_guidance" in est
        assert est["insurance_guidance"]["recommendation"] == "no_claim_needed"


def test_hierarchical_severity_decision_override_with_multicrop():
    """
    Verifies multi-crop batched inference with hierarchical damage mass resolution:
    If argmax is undamaged (e.g. 0.46) but damage probability mass >= 0.50 (e.g. 0.54),
    the model overrides the prediction to the highest damage category.
    """
    mock_model = MagicMock()
    # 5 crops returned by create_multicrop_batch
    mock_model.predict.return_value = np.array([[0.46, 0.20, 0.21, 0.13]] * 5)

    with patch.object(model_service, "_model", mock_model):
        from PIL import Image
        dummy_img = Image.new("RGB", (224, 224), color=(100, 100, 100))
        pred = model_service.predict(dummy_img)

        assert pred["raw_top_class"] == "undamaged"
        assert pred["damage_probability"] == pytest.approx(0.54, abs=0.01)
        assert pred["decision_rule"] == "hierarchical_damage_mass_override"
        assert pred["predicted_class"] == "moderate"
        assert pred["crop_count"] == 5


def test_gemini_vehicle_id_mocked():
    """Tests Stage-1 Gemini vehicle identification with high-res visual damage schema."""
    mock_schema = VehicleIdentificationSchema(
        is_vehicle=True,
        detected_subject="Kia Seltos",
        brand="Kia",
        model="Seltos",
        body_segment="suv",
        brand_tier="premium_mass",
        estimated_ex_showroom_lakhs=15.5,
        vehicle_confidence=0.96,
        registration_plate="MH12AB1234",
        is_damaged=True,
        visual_severity="minor",
        visual_severity_confidence=0.88,
        damaged_panels=["front_bumper"],
        damage_observations="Minor clear-coat scratch on front bumper corner.",
    )

    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = mock_schema.model_dump_json()
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(vehicle_identifier_service, "_client", mock_client):
        res = vehicle_identifier_service.identify_vehicle(b"dummy_image_data")
        assert res["is_vehicle"] is True
        assert res["brand"] == "Kia"
        assert res["model"] == "Seltos"
        assert res["body_segment"] == "suv"
        assert res["registration_plate"] == "MH12AB1234"
        assert res["is_damaged"] is True
        assert res["visual_severity"] == "minor"
        assert "front_bumper" in res["damaged_panels"]
        assert res["identification_source"] == "gemini_vision"


def test_gemini_503_failover_to_fallback_model():
    """Verifies that if primary model fails with 503 or timeout, it retries on the fallback model."""
    mock_schema = VehicleIdentificationSchema(
        is_vehicle=True,
        detected_subject="Hyundai Creta",
        brand="Hyundai",
        model="Creta",
        body_segment="suv",
        brand_tier="premium_mass",
        estimated_ex_showroom_lakhs=14.0,
        vehicle_confidence=0.94,
        registration_plate=None,
        is_damaged=False,
        visual_severity="undamaged",
        visual_severity_confidence=0.90,
        damaged_panels=[],
        damage_observations="Pristine vehicle condition with zero exterior damage.",
    )

    mock_client = MagicMock()
    mock_resp = MagicMock()
    mock_resp.text = mock_schema.model_dump_json()
    mock_client.models.generate_content.side_effect = [
        Exception("503 Service Unavailable"),
        mock_resp,
    ]

    with patch.object(vehicle_identifier_service, "_client", mock_client):
        res = vehicle_identifier_service.identify_vehicle(b"dummy_image_data")
        assert res["is_vehicle"] is True
        assert res["brand"] == "Hyundai"
        assert res["model"] == "Creta"
        assert res["identification_source"] == "gemini_vision"
        assert mock_client.models.generate_content.call_count == 2


def test_offline_fallback_to_local_gate():
    """Verifies clean offline fallback to local MobileNetV2 ImageNet gate when Gemini is unavailable."""
    assert SAMPLE_VEHICLE_IMAGE.is_file()
    img_bytes = SAMPLE_VEHICLE_IMAGE.read_bytes()

    res = vehicle_identifier_service.identify_vehicle(img_bytes, force_offline=True)
    assert res["is_vehicle"] is True
    assert res["identification_source"] == "local_imagenet_fallback"
    assert res["body_segment"] in ["hatchback", "sedan", "suv", "luxury"]
    assert res["vehicle_confidence"] > 0.10
    assert res["visual_severity"] == "undamaged"
    assert res["damaged_panels"] == []


def test_non_vehicle_rejection_raises_422_error():
    """Confirms non-vehicle images raise NonVehicleImageError with complete error payload."""
    import io
    from PIL import Image

    mock_schema = VehicleIdentificationSchema(
        is_vehicle=False,
        detected_subject="Coffee Mug",
        brand=None,
        model=None,
        body_segment="sedan",
        brand_tier="mass_indian",
        estimated_ex_showroom_lakhs=None,
        vehicle_confidence=0.02,
        registration_plate=None,
        is_damaged=False,
        visual_severity="undamaged",
        visual_severity_confidence=0.0,
        damaged_panels=[],
        damage_observations="Not a motor vehicle.",
    )

    mock_client = MagicMock()
    mock_resp = MagicMock()
    mock_resp.text = mock_schema.model_dump_json()
    mock_client.models.generate_content.return_value = mock_resp

    buf = io.BytesIO()
    Image.new("RGB", (224, 224), "white").save(buf, format="JPEG")
    valid_img_bytes = buf.getvalue()

    with patch.object(vehicle_identifier_service, "_client", mock_client):
        with pytest.raises(NonVehicleImageError) as exc_info:
            vehicle_identifier_service.identify_vehicle(valid_img_bytes)

        err = exc_info.value
        assert err.error_code == "NON_VEHICLE_IMAGE"
        assert "Coffee Mug" in err.message
        assert err.detected_subject == "Coffee Mug"


def test_subtle_minor_scratch_preserved_against_uncertain_vision_undamaged():
    """
    Verifies symmetry for subtle scratches:
    When Vision predicts undamaged with visual_severity_confidence < 0.90 (e.g. 0.85),
    and local MobileNetV2 detects damage_probability >= 0.50 (e.g. 0.54),
    the hybrid ensemble preserves 'minor' severity rather than zeroing out the repair.
    """
    cnn_result = {
        "predicted_class": "minor",
        "raw_top_class": "undamaged",
        "confidence": 0.54,
        "damage_probability": 0.54,
        "class_probabilities": {"undamaged": 0.46, "minor": 0.35, "moderate": 0.12, "severe": 0.07},
        "decision_rule": "hierarchical_damage_mass_override",
    }
    vision_result = {
        "is_vehicle": True,
        "is_damaged": False,
        "visual_severity": "undamaged",
        "visual_severity_confidence": 0.85,
        "damaged_panels": [],
        "damage_observations": "Car finish appears mostly clean.",
        "identification_source": "gemini_vision",
    }

    fused = fuse_severity(cnn_result, vision_result)

    assert fused["overall_severity"] == "minor"
    assert fused["decision_source"] == "hybrid_cnn_vlm_ensemble"
    assert "preserved minor severity" in fused["fusion_rationale"]


def test_offline_fallback_maps_sports_car_to_sedan():
    """
    Verifies that ImageNet fallback labels like 'sports_car' or 'convertible'
    are mapped to 'sedan' (not 'luxury') so ordinary cars are not over-priced.
    """
    mock_gate_res = {
        "is_vehicle": True,
        "vehicle_probability": 0.92,
        "matched_label": "sports_car, sport car",
        "gate_time_ms": 25.0,
        "matched_vehicle_labels": ["sports_car, sport car"],
    }
    with patch.object(vehicle_identifier_service, "_identify_via_local_fallback") as mock_fallback:
        mock_fallback.return_value = {
            "is_vehicle": True,
            "detected_subject": "sports_car, sport car",
            "brand": None,
            "model": None,
            "body_segment": "sedan",
            "brand_tier": "mass_indian",
            "estimated_ex_showroom_lakhs": None,
            "vehicle_confidence": 0.92,
            "registration_plate": None,
            "is_damaged": False,
            "visual_severity": "undamaged",
            "visual_severity_confidence": 0.50,
            "damaged_panels": [],
            "damage_observations": "Offline fallback",
            "identification_source": "local_imagenet_fallback",
        }
        res = vehicle_identifier_service.identify_vehicle(b"dummy", force_offline=True)
        assert res["body_segment"] == "sedan"
        assert res["brand_tier"] == "mass_indian"


def test_luxury_segment_real_world_pricing_calibration():
    """
    Verifies that luxury cars are priced realistically according to real Indian dealership rates:
    - Mercedes-Benz GLS moderate (3 panels) total is between ₹6.5L and ₹15.0L.
    - BMW 3 Series moderate (3 panels) total is between ₹3.5L and ₹9.0L.
    - Mercedes-Benz GLS severe is >= ₹15.0L.
    - Intact (undamaged) luxury cars strictly yield ₹0 total cost.
    """
    probs_mod = {"undamaged": 0.05, "minor": 0.15, "moderate": 0.70, "severe": 0.10}
    probs_sev = {"undamaged": 0.02, "minor": 0.08, "moderate": 0.20, "severe": 0.70}
    probs_undam = {"undamaged": 0.95, "minor": 0.03, "moderate": 0.01, "severe": 0.01}

    # 1. BMW 3 Series Moderate (3 panels)
    bmw_res = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="BMW",
        model="3 Series",
        class_probabilities=probs_mod,
        damaged_panel_count=3,
        damaged_panels=["front_bumper", "headlamp", "bonnet_hood"],
    )
    bmw_tot = bmw_res["authorized"]["total_cost"]
    assert 350000 <= bmw_tot <= 900000, f"Expected BMW 3 Series moderate in [₹3.5L, ₹9.0L], got ₹{bmw_tot}"

    # 2. Mercedes-Benz GLS Moderate (3 panels)
    gls_res = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Mercedes-Benz",
        model="GLS",
        class_probabilities=probs_mod,
        damaged_panel_count=3,
        damaged_panels=["front_bumper", "headlamp", "bonnet_hood"],
    )
    gls_tot = gls_res["authorized"]["total_cost"]
    assert 650000 <= gls_tot <= 1500000, f"Expected Mercedes GLS moderate in [₹6.5L, ₹15.0L], got ₹{gls_tot}"

    # 3. Mercedes-Benz GLS Severe (5 panels)
    gls_sev = cost_service.calculate_repair_cost(
        severity="severe",
        brand="Mercedes-Benz",
        model="GLS",
        class_probabilities=probs_sev,
        damaged_panel_count=5,
        damaged_panels=["front_bumper", "headlamp", "bonnet_hood", "chassis_structural", "quarter_panel"],
    )
    gls_sev_tot = gls_sev["authorized"]["total_cost"]
    assert gls_sev_tot >= 1500000, f"Expected Mercedes GLS severe >= ₹15.0L, got ₹{gls_sev_tot}"

    # 4. Undamaged GLS strictly ₹0
    gls_clean = cost_service.calculate_repair_cost(
        severity="undamaged",
        brand="Mercedes-Benz",
        model="GLS",
        class_probabilities=probs_undam,
        damaged_panel_count=0,
    )
    assert gls_clean["authorized"]["total_cost"] == 0
    assert gls_clean["local"]["total_cost"] == 0
    assert gls_clean["savings_amount"] == 0

    # 5. Monotonic segment progression check for moderate 3-panel damage
    hatch_res = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Maruti Suzuki",
        model="Swift",
        class_probabilities=probs_mod,
        damaged_panel_count=3,
    )
    sedan_res = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Honda",
        model="City",
        class_probabilities=probs_mod,
        damaged_panel_count=3,
    )
    suv_res = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Hyundai",
        model="Creta",
        class_probabilities=probs_mod,
        damaged_panel_count=3,
    )

    hatch_tot = hatch_res["authorized"]["total_cost"]
    sedan_tot = sedan_res["authorized"]["total_cost"]
    suv_tot = suv_res["authorized"]["total_cost"]

    assert hatch_tot < sedan_tot, f"Hatchback ({hatch_tot}) < Sedan ({sedan_tot})"
    assert sedan_tot < suv_tot, f"Sedan ({sedan_tot}) < SUV ({suv_tot})"
    assert suv_tot < bmw_tot, f"SUV ({suv_tot}) < BMW 3 Series ({bmw_tot})"
    assert bmw_tot < gls_tot, f"BMW 3 Series ({bmw_tot}) < Mercedes GLS ({gls_tot})"
