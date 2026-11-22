"""
Tests for 3-Stage Pipeline:
- Indian Car Cost ML Model (joblib, metrics, price scaling, undamaged invariants)
- Hierarchical severity decision rule override
- Vehicle Identifier Service (Gemini mock, failover, offline fallback, non-vehicle rejection)
"""

import json
from pathlib import Path
from unittest.mock import MagicMock, patch
import numpy as np
import pytest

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
    assert metrics.get("train_samples", 0) > 1000
    assert metrics.get("test_samples", 0) > 200
    assert cost_service.is_ml_ready is True


def test_indian_cars_cost_scaling():
    """
    Verifies that same-severity INR repair estimates scale realistically across Indian car market:
    Maruti Suzuki Swift (hatchback) < Kia Seltos (SUV) < BMW 3 Series (luxury).
    """
    probs = {"undamaged": 0.05, "minor": 0.15, "moderate": 0.70, "severe": 0.10}

    est_swift = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Maruti Suzuki",
        model="Swift",
        class_probabilities=probs,
    )
    est_seltos = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="Kia",
        model="Seltos",
        class_probabilities=probs,
    )
    est_bmw = cost_service.calculate_repair_cost(
        severity="moderate",
        brand="BMW",
        model="3 Series",
        class_probabilities=probs,
    )

    swift_total = est_swift["authorized"]["total_cost"]
    seltos_total = est_seltos["authorized"]["total_cost"]
    bmw_total = est_bmw["authorized"]["total_cost"]

    assert swift_total < seltos_total, f"Expected Swift ({swift_total}) < Seltos ({seltos_total})"
    assert seltos_total < bmw_total, f"Expected Seltos ({seltos_total}) < BMW ({bmw_total})"

    # Ensure multibrand workshop is also cheaper than dealership for each
    assert est_swift["authorized"]["total_cost"] > est_swift["local"]["total_cost"]
    assert est_seltos["authorized"]["total_cost"] > est_seltos["local"]["total_cost"]
    assert est_bmw["authorized"]["total_cost"] > est_bmw["local"]["total_cost"]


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
        )

        assert est["is_repair_required"] is False
        assert est["authorized"]["parts_cost"] == 0
        assert est["authorized"]["labor_cost"] == 0
        assert est["authorized"]["total_cost"] == est["authorized"]["inspection_fee"]

        assert est["local"]["parts_cost"] == 0
        assert est["local"]["labor_cost"] == 0
        assert est["local"]["total_cost"] == est["local"]["inspection_fee"]


def test_hierarchical_severity_decision_override():
    """
    Verifies hierarchical damage mass resolution:
    If argmax is undamaged (e.g. 0.46) but damage probability mass P(minor) + P(moderate) + P(severe) >= 0.50 (e.g. 0.54),
    the model overrides the prediction to the highest damage category among {minor, moderate, severe} (here: moderate, 0.21).
    """
    mock_model = MagicMock()
    # probabilities: [undamaged, minor, moderate, severe]
    mock_model.predict.return_value = np.array([[0.46, 0.20, 0.21, 0.13]])

    with patch.object(model_service, "_model", mock_model):
        from PIL import Image
        dummy_img = Image.new("RGB", (224, 224), color=(100, 100, 100))
        pred = model_service.predict(dummy_img)

        assert pred["raw_top_class"] == "undamaged"
        assert pred["damage_probability"] == pytest.approx(0.54, abs=0.01)
        assert pred["decision_rule"] == "hierarchical_damage_mass_override"
        assert pred["predicted_class"] == "moderate"
        assert pred["confidence"] == pytest.approx(0.21, abs=0.01)


def test_gemini_vehicle_id_mocked():
    """Tests Stage-1 Gemini vehicle identification with mocked Google AI Studio response."""
    mock_schema = VehicleIdentificationSchema(
        is_vehicle=True,
        detected_subject="Kia Seltos",
        brand="Kia",
        model="Seltos",
        body_segment="suv",
        vehicle_confidence=0.96,
        registration_plate="MH12AB1234",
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
        assert res["identification_source"] == "gemini_api"


def test_gemini_503_failover_to_fallback_model():
    """Verifies that if primary model fails with 503 or timeout, it retries on the fallback model."""
    mock_schema = VehicleIdentificationSchema(
        is_vehicle=True,
        detected_subject="Hyundai Creta",
        brand="Hyundai",
        model="Creta",
        body_segment="suv",
        vehicle_confidence=0.94,
        registration_plate=None,
    )

    mock_client = MagicMock()
    # First model raises 503, second model succeeds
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
        assert res["identification_source"] == "gemini_api"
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
        vehicle_confidence=0.02,
        registration_plate=None,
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
