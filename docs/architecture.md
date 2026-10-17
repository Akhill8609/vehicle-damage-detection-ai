# System Architecture Specification

## 1. Executive Overview
The **Intelligent Vehicle Damage Detection and Comparative Repair Cost Estimation** system provides an automated pipeline for classifying vehicular body damage from uploaded static imagery or mobile walkaround video files. The system calculates empirical comparative repair estimates across **Authorized Original Equipment Manufacturer (OEM) Service Centres** and **Local Multibrand Workshops**.

---

## 2. Component Architecture

### 2.1 Frontend Presentation Tier (React 18 + Vite + TypeScript)
- **UI Components:** Built using Tailwind CSS, Radix UI/shadcn patterns, Framer Motion for micro-interactions, and Recharts for interactive probability visualization.
- **State Management:** React hooks managing inspection lifecycle (`idle`, `uploading`, `extracting_frames`, `inferring`, `completed`, `error`).
- **Media Preview:** Instant local blob preview for single photos; keyframe scrubber/gallery for extracted video frames.
- **API Client:** Axios/Fetch module interacting with the FastAPI REST endpoints.

### 2.2 Backend Application Tier (FastAPI + Python 3.12)
- **Asynchronous IO:** Handles large video uploads with chunked storage in `backend/storage/uploads/`.
- **OpenCV Video Processor (`frame_extractor.py`):**
  - Reads input video via `cv2.VideoCapture`.
  - Samples frames at a fixed temporal stride (default: 1 frame/sec) or structural change threshold.
  - Crops and resizes extracted frames to exactly `224 × 224 × 3`.
- **Inference Service (`model_service.py`):**
  - Loads MobileNetV2 architecture with custom top classifier.
  - Preprocesses inputs using standard MobileNetV2 normalization (`tf.keras.applications.mobilenet_v2.preprocess_input`).
  - Outputs softmax probability distribution across `[undamaged, minor, moderate, severe]`.
  - For videos: evaluates each frame independently, then applies aggregate peak severity pooling:
    $$\text{Severity}_{\text{overall}} = \max_{f \in \text{Frames}} \left( \text{Severity}(f) \right)$$
- **Comparative Cost Estimator (`cost_estimator.py`):**
  - Computes itemized costs for authorized vs. local repair based on vehicle category and predicted severity.
- **ReportLab PDF Generator (`pdf_generator.py`):**
  - Compiles inspection timestamp, metadata, representative damage frame snapshots, class confidence scores, and itemized cost comparisons into an academic/commercial certificate.

### 2.3 Persistence Tier (SQLite + SQLAlchemy ORM)
- Portable, zero-configuration relational database stored locally in `vehicle_damage.db`.
- Preserves historical inspections, extracted frame paths, and computed cost estimates.

---

## 3. Data Flow Diagram

```text
User Device
    │
    ▼ (Image or MP4 Video)
[FastAPI /api/v1/assessments/upload]
    │
    ├─► Video? ──► [OpenCV cv2.VideoCapture] ──► Extract N frames (224x224 RGB)
    │
    ├─► Image? ──► [Pillow / OpenCV] ─────────► Preprocess to (224x224 RGB)
    │
    ▼
[MobileNetV2 Inference Engine]
    │
    ▼ (Softmax Probabilities: Undamaged, Minor, Moderate, Severe)
[Severity Aggregator & Peak Confidence Selector]
    │
    ▼
[Comparative Repair Cost Engine]
    │── Authorized Service Centre Estimate (OEM Parts, Certified Labor, Warranty)
    └── Local Multibrand Workshop Estimate (OES/Repaired Panels, Competitive Labor)
    │
    ▼
[SQLite Storage] ──► [JSON Response to React Frontend]
    │
    ▼
[Download PDF Request] ──► [ReportLab Engine] ──► Formatted Inspection Report
```
