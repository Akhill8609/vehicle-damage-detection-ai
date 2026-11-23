import io
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import PROJECT_ROOT
from app.main import app

client = TestClient(app)


def create_test_image_bytes():
    real_sample = PROJECT_ROOT / "ml" / "data" / "real_test_samples" / "00_undamaged__sample_1.jpg"
    if real_sample.is_file():
        return real_sample.read_bytes()
    buf = io.BytesIO()
    img = Image.new("RGB", (224, 224), color=(200, 100, 50))
    img.save(buf, format="JPEG")
    buf.seek(0)
    return buf.getvalue()


def test_upload_image_persists_to_sqlite():
    img_bytes = create_test_image_bytes()
    response = client.post(
        "/api/v1/assessments/upload-image",
        files={"file": ("test_car.jpg", img_bytes, "image/jpeg")},
        data={
            "vehicle_category": "sedan",
            "vehicle_id": "TEST-REG-9999",
            "vehicle_make_model": "Toyota Camry Hybrid",
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "assessment_id" in data
    assessment_id = data["assessment_id"]
    assert data["vehicle_id"] == "TEST-REG-9999"
    assert data["vehicle_make_model"] == "Toyota Camry Hybrid"
    assert data["vehicle_category"] == "sedan"
    assert "estimates" in data
    assert data["estimates"]["currency"] == "INR"
    assert data["estimates"]["authorized"]["total_cost"] >= 0
    assert data["estimates"]["local"]["total_cost"] >= 0
    if data["predicted_class"] == "undamaged":
        assert data["estimates"]["authorized"]["total_cost"] == 0
        assert data["estimates"]["local"]["total_cost"] == 0
        assert data["estimates"]["authorized"]["parts_cost"] == 0
        assert data["estimates"]["authorized"]["labor_cost"] == 0
        assert data["estimates"]["authorized"]["turnaround_days"] == 0

    # Verify retrieval via GET /api/v1/assessments/{id}
    fetch_resp = client.get(f"/api/v1/assessments/{assessment_id}")
    assert fetch_resp.status_code == 200
    fetched = fetch_resp.json()
    assert fetched["assessment_id"] == assessment_id
    assert fetched["vehicle_id"] == "TEST-REG-9999"
    assert fetched["predicted_class"] == data["predicted_class"]
    assert fetched["estimates"]["authorized"]["total_cost"] == data["estimates"]["authorized"]["total_cost"]


def test_list_assessments_and_filtering():
    # Insert two distinct records
    img_bytes = create_test_image_bytes()
    r1 = client.post(
        "/api/v1/assessments/upload-image",
        files={"file": ("suv_damage.jpg", img_bytes, "image/jpeg")},
        data={
            "vehicle_category": "suv",
            "vehicle_id": "SUV-FILTER-101",
            "vehicle_make_model": "Ford Endeavour",
        },
    )
    assert r1.status_code == 200

    r2 = client.post(
        "/api/v1/assessments/upload-image",
        files={"file": ("hatch_damage.jpg", img_bytes, "image/jpeg")},
        data={
            "vehicle_category": "hatchback",
            "vehicle_id": "HATCH-FILTER-202",
            "vehicle_make_model": "Volkswagen Polo GT",
        },
    )
    assert r2.status_code == 200

    # List all
    list_resp = client.get("/api/v1/assessments?limit=10")
    assert list_resp.status_code == 200
    records = list_resp.json()
    assert isinstance(records, list)
    assert len(records) >= 2

    # Search filter by vehicle ID
    search_resp = client.get("/api/v1/assessments?search=SUV-FILTER-101")
    assert search_resp.status_code == 200
    search_records = search_resp.json()
    assert any(rec["vehicle_id"] == "SUV-FILTER-101" for rec in search_records)
    assert not any(rec["vehicle_id"] == "HATCH-FILTER-202" for rec in search_records)


def test_get_non_existent_assessment_returns_404():
    resp = client.get("/api/v1/assessments/00000000-0000-0000-0000-000000000000")
    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()


def test_standalone_cost_calculation_endpoint():
    resp = client.post(
        "/api/v1/assessments/calculate-cost",
        json={"severity": "moderate", "vehicle_category": "luxury"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["severity"] == "moderate"
    assert data["vehicle_category"] == "luxury"
    assert data["category_multiplier"] == 2.80
    assert data["authorized"]["total_cost"] > data["local"]["total_cost"]
    assert data["savings_amount"] > 0


def test_standalone_cost_calculation_invalid_input():
    resp = client.post(
        "/api/v1/assessments/calculate-cost",
        json={"severity": "catastrophic", "vehicle_category": "submarine"},
    )
    assert resp.status_code == 400


def test_delete_assessment_by_id_and_file_cleanup():
    # 1. Create an assessment
    img_bytes = create_test_image_bytes()
    resp = client.post(
        "/api/v1/assessments/upload-image",
        files={"file": ("to_delete.jpg", img_bytes, "image/jpeg")},
        data={"vehicle_category": "sedan", "vehicle_id": "DEL-ID-123", "vehicle_make_model": "Honda City"},
    )
    assert resp.status_code == 200
    aid = resp.json()["assessment_id"]

    # 2. Verify it exists
    get_resp = client.get(f"/api/v1/assessments/{aid}")
    assert get_resp.status_code == 200

    # 3. Delete by ID
    del_resp = client.delete(f"/api/v1/assessments/{aid}")
    assert del_resp.status_code == 200
    del_data = del_resp.json()
    assert del_data["success"] is True
    assert del_data["deleted_id"] == aid

    # 4. Verify 404 on subsequent GET
    get_after = client.get(f"/api/v1/assessments/{aid}")
    assert get_after.status_code == 404


def test_delete_all_assessments_clears_db():
    # 1. Ensure at least one record exists
    img_bytes = create_test_image_bytes()
    client.post(
        "/api/v1/assessments/upload-image",
        files={"file": ("to_clear.jpg", img_bytes, "image/jpeg")},
        data={"vehicle_category": "suv", "vehicle_id": "CLEAR-101", "vehicle_make_model": "Tata Harrier"},
    )

    # 2. Call DELETE /api/v1/assessments
    del_resp = client.delete("/api/v1/assessments")
    assert del_resp.status_code == 200
    del_data = del_resp.json()
    assert del_data["success"] is True
    assert del_data["deleted_count"] >= 1

    # 3. Verify list is now empty
    list_resp = client.get("/api/v1/assessments")
    assert list_resp.status_code == 200
    assert list_resp.json() == []
