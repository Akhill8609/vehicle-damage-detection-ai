# API Specification

## Base URL
- Local Development: `http://127.0.0.1:8000/api/v1`

---

## 1. System Endpoints

### 1.1 Health Check
- **Endpoint:** `GET /health`
- **Description:** Verifies service availability, model readiness, and storage permissions.
- **Response `200 OK`:**
  ```json
  {
    "status": "healthy",
    "service": "Intelligent Vehicle Damage Detection & Comparative Cost Estimation",
    "environment": "development",
    "api_version": "1.0.0",
    "model": {
      "target_architecture": "MobileNetV2 (Transfer Learning, 224x224)",
      "weights_path": "../ml/saved_models/mobilenetv2_damage_severity.keras",
      "weights_present": false,
      "supported_classes": ["undamaged", "minor", "moderate", "severe"],
      "status": "weights_pending_training"
    },
    "storage": {
      "uploads_dir_exists": true,
      "frames_dir_exists": true,
      "reports_dir_exists": true
    }
  }
  ```

---

## 2. Assessment Endpoints (Scheduled Phase 3)

### 2.1 Image Assessment
- **Endpoint:** `POST /assessments/upload-image`
- **Content-Type:** `multipart/form-data`
- **Parameters:**
  - `file`: `UploadFile` (JPG, PNG, WebP)
  - `vehicle_category`: `string` (`hatchback` | `sedan` | `suv` | `luxury`, default: `sedan`)
- **Response `200 OK`:**
  ```json
  {
    "assessment_id": "a9f8b7c6-...",
    "media_type": "image",
    "timestamp": "2026-10-17T17:30:00Z",
    "overall_severity": "moderate",
    "confidence": 0.884,
    "class_probabilities": {
      "undamaged": 0.012,
      "minor": 0.064,
      "moderate": 0.884,
      "severe": 0.040
    },
    "estimates": {
      "currency": "INR",
      "vehicle_category": "sedan",
      "authorized_service_center": {
        "parts_cost": 20625,
        "labor_cost": 14375,
        "total_cost": 38750,
        "turnaround_days": 5,
        "repair_scope": "OEM panel repair & paint booth finishing"
      },
      "local_workshop": {
        "parts_cost": 10625,
        "labor_cost": 8125,
        "total_cost": 19750,
        "turnaround_days": 3,
        "repair_scope": "Panel repair beating & 2K paint finish"
      },
      "comparative_savings_amount": 19000,
      "comparative_savings_percentage": 49.03
    }
  }
  ```

### 2.2 Video Assessment
- **Endpoint:** `POST /assessments/upload-video`
- **Content-Type:** `multipart/form-data`
- **Parameters:**
  - `file`: `UploadFile` (MP4, AVI, MOV)
  - `vehicle_category`: `string` (`hatchback` | `sedan` | `suv` | `luxury`)
  - `sample_interval_sec`: `float` (default: 1.0)
- **Response `200 OK`:**
  - Extracted frame list with individual severity tags, timestamps, and overall peak severity.

### 2.3 Download Inspection Report
- **Endpoint:** `GET /assessments/{assessment_id}/report.pdf`
- **Response `200 OK`:** `application/pdf` binary stream.
