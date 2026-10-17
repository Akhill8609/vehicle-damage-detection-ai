import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "Welcome" in data["message"]
    assert data["health_check"] == "/api/v1/health"


def test_health_check_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "service" in data
    assert "model" in data
    assert data["model"]["target_architecture"] == "MobileNetV2 (Transfer Learning, 224x224)"
    assert set(data["model"]["supported_classes"]) == {"undamaged", "minor", "moderate", "severe"}
    assert "storage" in data
    assert data["storage"]["uploads_dir_exists"] is True
