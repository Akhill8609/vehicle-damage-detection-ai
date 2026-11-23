# Intelligent Vehicle Damage Detection and Comparative Repair Cost Estimation Using Deep Learning

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%7C%20TypeScript%20%7C%20Vite-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TensorFlow](https://img.shields.io/badge/Model-MobileNetV2%20(224x224)-FF6F00?style=flat-square&logo=tensorflow)](https://tensorflow.org)
[![OpenCV](https://img.shields.io/badge/Vision-OpenCV%20Image%20Processing-5C3EE8?style=flat-square&logo=opencv)](https://opencv.org)
[![ReportLab](https://img.shields.io/badge/PDF-ReportLab%20Engine-D12424?style=flat-square)](https://www.reportlab.com)
[![TailwindCSS](https://img.shields.io/badge/UI-TailwindCSS%20Design%20System-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com)

An end-to-end computer vision and software engineering platform developed for academic Problem-Based Learning (PBL). The system implements a production-grade **3-Stage Hybrid Architecture**:
1. **Stage 1 (Vehicle Verification & Identification):** Google AI Studio via `google-genai` (`gemini-3.5-flash-lite`, with multi-tier fallback to `gemini-3.6-flash`, `gemini-3.8-flash`, and offline local `vehicle_gate_service`) verifies vehicle validity (rejecting non-vehicles with HTTP 422), detects brand/model, body segment (`hatchback`, `sedan`, `suv`, `luxury`), registration plate, and high-resolution visible panel damage.
2. **Stage 2 (Damage Severity Classification):** 100% Local multi-crop convolutional neural network (`MobileNetV2` 224×224 RGB) with hierarchical damage mass resolution classifying damage into 4 canonical classes: `undamaged`, `minor`, `moderate`, and `severe`.
3. **Stage 3 (Indian Cars Catalog & Trained ML Cost Estimation):** 181-car Indian market catalog (`ml/data/indian_cars_catalog.csv`) paired with a trained multi-output Random Forest regressor (`ml/saved_models/indian_car_cost_model.joblib`, $R^2 > 0.999$, $MAE < \text{₹600}$) delivering itemized repair quotes comparing **Authorized Dealerships** vs. **Verified Multibrand Workshops**.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [3-Stage Hybrid System Architecture](#2-3-stage-hybrid-system-architecture)
3. [Core Technical Capabilities](#3-core-technical-capabilities)
4. [Strict ₹0 Intact Invariant & Clean Certificate](#4-strict-0-intact-invariant--clean-certificate)
5. [Indian Motor Insurance Claim Advisor](#5-indian-motor-insurance-claim-advisor)
6. [Explainable AI: OpenCV Grad-CAM Heatmaps](#6-explainable-ai-opencv-grad-cam-heatmaps)
7. [OpenCV Walkaround Video Pipeline](#7-opencv-walkaround-video-pipeline)
8. [Live Camera Capture Viewfinder](#8-live-camera-capture-viewfinder)
9. [Technology Stack](#9-technology-stack)
10. [Empirical Model Evaluation & Benchmarks](#10-empirical-model-evaluation--benchmarks)
11. [Indian Market Catalog & ML Cost Engine](#11-indian-market-catalog--ml-cost-engine)
12. [Repository Structure](#12-repository-structure)
13. [Installation & Setup (Windows PowerShell)](#13-installation--setup-windows-powershell)
14. [Backend & Frontend Startup](#14-backend--frontend-startup)
15. [Automated Verification & Test Suite](#15-automated-verification--test-suite)
16. [API Endpoints & Swagger Documentation](#16-api-endpoints--swagger-documentation)
17. [Academic Disclaimer & Acknowledgements](#17-academic-disclaimer--acknowledgements)

---

## 1. Project Overview

**AutoDamage AI** automates and standardizes preliminary automotive physical damage inspections:
- **Zero Human Subjectivity:** Algorithmic categorization replaces subjective roadside appraiser bias.
- **Strict Mathematical Invariants:** Undamaged vehicles strictly yield ₹0 repair outlay, ₹0 parts, ₹0 labor, 0 working days, and 100% No Claim Bonus protection.
- **Transparent Repair Economics:** Instant side-by-side pricing between OEM authorized service centers and verified multibrand workshops, calibrated against a 181-car Indian catalog.
- **Deep Explanations:** Spatial attribution through OpenCV Grad-CAM overlays reveals the exact pixels driving severity decisions.
- **Complete Ingestion Options:** Single photo upload, live device camera capture, or multi-frame walkaround video.

---

## 2. 3-Stage Hybrid System Architecture

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               React 18 + Vite SPA Frontend                              │
│   - Ingestion Modes: Single Photo | OpenCV Walkaround Video | Live Device Camera       │
│   - Interactive Analysis: Softmax Vector | Grad-CAM Salience Toggle | Keyframe Strip  │
│   - Economic Intelligence: Dual Cost Cards | Insurance Claim Advisor | ₹0 Certificate  │
│   - Interactive Tools: Three.js 3D Vehicle Canvas | Audit History | ReportLab PDF Export│
└───────────────────────────────────────────▲────────────────────────────────────────────┘
                                            │ HTTP / JSON / Multipart
┌───────────────────────────────────────────▼────────────────────────────────────────────┐
│                                FastAPI Backend Engine                                  │
│                                                                                        │
│  ┌──────────────────────────────────────────────────────────────────────────────────┐  │
│  │ STAGE 1: Vehicle Verification & Identification Gate                              │  │
│  │  - Primary: Google AI Studio (gemini-3.5-flash-lite, fallback: 3.6 & 3.8)        │  │
│  │  - Non-Vehicle Gate: Rejects animals, food, documents with HTTP 422              │  │
│  │  - Extraction: Brand, Model, Segment (Hatchback/Sedan/SUV/Luxury), Plate No.      │  │
│  │  - High-Res Visual Inspection: Detects cracked lamps, scuffs, panel misalignment │  │
│  │  - Offline Fallback: Local MobileNetV2 ImageNet Gate with allowlisted classes    │  │
│  └─────────────────────────────────────────▲────────────────────────────────────────┘  │
│                                            │ Verified Vehicle Tensor                   │
│  ┌─────────────────────────────────────────▼────────────────────────────────────────┐  │
│  │ STAGE 2: Deep Learning Severity Diagnosis (100% Local Inference)                 │  │
│  │  - MobileNetV2 Multi-Crop Backbone (5 spatial views: Center + 4 Corners)         │  │
│  │  - Hierarchical Decision Rule: P(damage) >= 0.50 overrides false undamaged       │  │
│  │  - Hybrid CNN + VLM Ensemble Fusion: Combines visual panel hits & CNN logits     │  │
│  │  - Grad-CAM Engine: tf.GradientTape attribution on layer `out_relu` (7x7x1280)  │  │
│  └─────────────────────────────────────────▲────────────────────────────────────────┘  │
│                                            │ Severity Class + Damaged Panel Count      │
│  ┌─────────────────────────────────────────▼────────────────────────────────────────┐  │
│  │ STAGE 3: Indian Cars Catalog & Trained Repair Cost ML Model                      │  │
│  │  - 181-Car Indian Catalog: Exact match or Dynamic Market Profile                 │  │
│  │  - Trained Random Forest Regressors (Dealership + Multibrand, R² > 0.999)        │  │
│  │  - Strict Zero Invariant: Undamaged vehicles strictly yield ₹0 repair outlay     │  │
│  │  - Indian Motor Insurance Claim Advisor: Compulsory deductible & NCB calculation│  │
│  │  - ReportLab PDF Engine: Generates printable audit certificate with Grad-CAM     │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Core Technical Capabilities

- **Multi-Modal Ingestion:** Supports high-resolution single photographs (JPEG, PNG, WebP), OpenCV video keyframe walkarounds (MP4, MOV, WebM, AVI), and live camera stream capture.
- **Strict Non-Vehicle Gate (HTTP 422):** Validates uploaded images before downstream processing; non-vehicle inputs (animals, landscapes, food, geometric shapes, synthetic noise) are strictly rejected with HTTP 422 and structured diagnostic details.
- **Multi-Crop 5-View Inference:** Evaluates center and four corner crops of the vehicle image to prevent localized scratches or dents from being missed due to global downsampling.
- **Hierarchical Damage Mass Resolution:** If raw softmax argmax is `undamaged` but cumulative damage probability $P(\text{damage}) = P(\text{minor}) + P(\text{moderate}) + P(\text{severe}) \ge 0.50$, the system hierarchically elevates the verdict to the leading damage tier.
- **Hybrid CNN + VLM Ensemble:** Integrates high-resolution Stage-1 visual panel observations with local MobileNetV2 confidence to eliminate false undamaged classifications on crumpled bonnets, cracked bumpers, and fractured headlamps.

---

## 4. Strict ₹0 Intact Invariant & Clean Certificate

For any vehicle classified as `undamaged` (clean body panels, factory clear-coat, pristine alignment):
- **Parts Cost:** strictly **₹0**
- **Labor & Paint Cost:** strictly **₹0**
- **Inspection Fee:** strictly **₹0**
- **Total Estimated Outlay:** strictly **₹0**
- **Turnaround Duration:** strictly **0 Working Days**
- **Savings Amount:** strictly **₹0 (0.0%)**
- **Intact Vehicle Certificate:** Rendered in dark emerald in the web UI and prominently embedded into the ReportLab PDF inspection report.

---

## 5. Indian Motor Insurance Claim Advisor

An actuarial guidance module comparing estimated repair outlay against standard Indian Insurance Regulatory and Development Authority (IRDAI) rules:
- **Compulsory Deductible:**
  - **₹1,000** for Hatchbacks and Sedans ($\le 1500\text{cc}$)
  - **₹2,000** for Compact / Full SUVs and Luxury Vehicles ($> 1500\text{cc}$)
- **Actuarial Decision Tiers:**
  - `no_claim_needed`: For `undamaged` vehicles. 100% protection of the owner's No Claim Bonus (NCB).
  - `pay_out_of_pocket`: For `minor` damage (outlay $\le \text{₹18,000}$). Paying multibrand workshop rates out-of-pocket saves more money than forfeiting the 20%–50% NCB renewal discount.
  - `claim_recommended`: For `moderate` multi-panel damage. OEM repair costs significantly exceed NCB renewal savings; filing a comprehensive / zero-depreciation claim at an Authorized Dealership is financially preferable.
  - `claim_strongly_recommended`: For `severe` structural damage. Immediate authorized dealership survey and formal insurer loss assessment required.

---

## 6. Explainable AI: OpenCV Grad-CAM Heatmaps

To satisfy IEEE PBL academic evaluation standards, model decisions are fully explainable via **Gradient-weighted Class Activation Mapping (Grad-CAM)**:
- **Target Layer:** Final convolutional layer `out_relu` (feature dimensions: $7 \times 7 \times 1280$).
- **Attribution Math:** Uses `tf.GradientTape` to compute gradients of the top predicted class score with respect to feature activation maps.
- **Color Mapping:** Guided activations are processed through OpenCV `COLORMAP_JET` and blended with the original photographic tensor ($0.55 \cdot \text{orig} + 0.45 \cdot \text{heatmap}$).
- **Interactive UI Toggle:** Users can switch between **Original**, **Grad-CAM**, and side-by-side **Split** views in `AnalysisResultsView.tsx`.
- **PDF Embedding:** The Grad-CAM heatmap is automatically rendered alongside the original vehicle photo in downloaded PDF reports.

---

## 7. OpenCV Walkaround Video Pipeline

Endpoint: `POST /api/v1/assessments/upload-video`
1. **Container Decoding:** Decodes uploaded video files sequentially via `cv2.VideoCapture`.
2. **Laplacian Blur Rejection:** Computes the variance of the Laplacian ($\text{Var}(\nabla^2 I)$) on each frame; motion-blurred frames below threshold are filtered out.
3. **Temporal Binning:** Partitions the video into 4 to 6 equal temporal segments and selects the single sharpest keyframe per segment.
4. **Vehicle Verification:** Verifies vehicle presence on keyframes (HTTP 422 if non-vehicle).
5. **Multi-Frame Inference:** Runs MobileNetV2 multi-crop severity inference across all extracted keyframes.
6. **Peak-Damage Aggregation:** Identifies the highest-severity keyframe as the primary assessment image and computes Grad-CAM salience on that keyframe.
7. **Keyframe Ribbon UI:** Displays an interactive horizontal ribbon of all analyzed frames with individual timestamp, Laplacian sharpness score, predicted severity, and peak indicator.

---

## 8. Live Camera Capture Viewfinder

Integrated directly into `NewInspectionView.tsx`:
- Accesses device cameras via browser `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })`.
- Displays real-time video viewfinder with centered target reticle overlay.
- One-click snapshot converts active frame into high-quality JPEG `File` and routes directly into the assessment pipeline.
- Automatic hardware stream cleanup: All media tracks are immediately stopped upon photo capture, tab switch, or view unmount, turning off the device camera indicator light.

---

## 9. Technology Stack

### Backend
- **Framework:** FastAPI (`>=0.110.0`) with Uvicorn ASGI server
- **Deep Learning:** TensorFlow 2.16+ / Keras 3 (MobileNetV2 224×224 CPU serving)
- **Computer Vision:** OpenCV (`opencv-python-headless`), Pillow (`PIL`)
- **Machine Learning:** Scikit-learn, Joblib, Pandas, NumPy
- **Generative AI:** Google GenAI SDK (`google-genai` `gemini-3.5-flash-lite`)
- **PDF Generation:** ReportLab 4.1+ (Two-pass `NumberedCanvas` with Grad-CAM embedding)
- **Database & ORM:** SQLAlchemy 2.0 with SQLite (`vehicle_damage.db`)
- **Testing:** Pytest & HTTPX TestClient

### Frontend
- **Framework:** React 18.2 with TypeScript 5.2
- **Build Tool:** Vite 5.1
- **Styling:** Tailwind CSS 3.4 (Dark Navy `#0a0f1d` & Electric Blue `#38bdf8`)
- **Icons:** Lucide React
- **HTTP Client:** Axios
- **3D Graphics:** Three.js, `@react-three/fiber`, `@react-three/drei`

---

## 10. Empirical Model Evaluation & Benchmarks

The MobileNetV2 damage severity classification model was evaluated on a verified held-out test split of **419 authentic insurance photographs**:

| Metric | Result | Notes |
| :--- | :--- | :--- |
| **Test Accuracy** | **71.84%** | Evaluated on 419 unseen test images |
| **Macro F1-Score** | **66.31%** | Balanced across all 4 severity classes |
| **Inference Latency** | **45–65 ms** | Measured on standard local CPU |
| **Cost Model $R^2$** | **0.9994** | Scikit-learn multi-output Random Forest |
| **Cost Model MAE** | **₹544.63** | Mean Absolute Error across all repair components |
| **Automated Tests** | **92 Passed** | Comprehensive backend verification suite |

---

## 11. Indian Market Catalog & ML Cost Engine

The cost estimation service leverages an authentic 181-car catalog covering active Indian models, discontinued vehicles, EVs, MPVs, pickups, and luxury cars (`ml/data/indian_cars_catalog.csv`):
- **Exact Token & Similarity Matching:** Uses token overlap and sequence matching ($\ge 0.82$) to match vehicles without incorrect down-tier matching (e.g., Honda Civic is never matched to Honda Amaze).
- **Dynamic Market Profile:** For unlisted or imported models (e.g., Lucid Air, Porsche Macan), dynamically constructs calibrated profiles based on brand tier, body segment, and estimated ex-showroom value.
- **Trained Machine Learning Model:** Multi-output Random Forest regressor predicting authorized dealership and verified multibrand inspection fees, parts replacement, and labor outlays.

---

## 12. Repository Structure

```text
vehicle-damage-detection-ai/
├── backend/                       # Python FastAPI Backend
│   ├── app/
│   │   ├── api/                   # REST endpoints (health, inference, assessments)
│   │   ├── config.py              # Settings, model paths, Gemini model chain
│   │   ├── db/                    # SQLAlchemy models and session lifecycle
│   │   ├── main.py                # FastAPI app initialization & route registration
│   │   └── services/
│   │       ├── cost_service.py    # 181-car ML cost model & insurance claim advisor
│   │       ├── gradcam_service.py # OpenCV Grad-CAM explainability engine
│   │       ├── model_service.py   # Multi-crop MobileNetV2 inference engine
│   │       ├── report_service.py  # ReportLab PDF generator with Grad-CAM & certificate
│   │       ├── vehicle_gate_service.py       # Offline ImageNet vehicle verification gate
│   │       ├── vehicle_identifier_service.py # Stage 1 Gemini VLM vehicle identification
│   │       └── video_service.py   # OpenCV walkaround video keyframe extraction
│   ├── tests/                     # 92-test automated pytest verification suite
│   ├── requirements.txt           # Python backend dependencies
│   └── .env.example               # Reference environment variables template
├── frontend/                      # React 18 + TypeScript + Vite Frontend
│   ├── src/
│   │   ├── api.ts                 # Axios API service client & client fallback
│   │   ├── types.ts               # Shared TypeScript schemas & interfaces
│   │   └── components/
│   │       ├── AnalysisResultsView.tsx # Results, Grad-CAM toggle, claim advisor
│   │       ├── CostComparisonView.tsx  # Dual cost cards & Indian car selector
│   │       ├── DashboardView.tsx       # System telemetry command center
│   │       ├── HistoryView.tsx         # SQLite audit registry table
│   │       ├── NewInspectionView.tsx   # Photo, Video, and Live Camera workstation
│   │       └── SeverityGrid.tsx        # 4-tier interactive classification cards
│   └── package.json               # Node dependencies and build scripts
├── ml/                            # Machine Learning Artifacts & Training
│   ├── data/
│   │   ├── indian_cars_catalog.csv # 181-car Indian automotive catalog
│   │   └── real_test_samples/      # Verified real test sample photographs
│   ├── saved_models/
│   │   ├── cost_model_metrics.json # R² > 0.999, MAE test metrics
│   │   └── indian_car_cost_model.joblib # Trained Random Forest regressor
│   ├── cost_matrix.json           # Baseline automotive repair matrix
│   └── train_cost_model.py        # ML cost model training script
├── storage/                       # Local managed file storage (git-ignored)
│   ├── reports/                   # Generated PDF inspection certificates
│   ├── temp_frames/               # Extracted video keyframes
│   └── uploads/                   # Inspected vehicle photographs & Grad-CAMs
└── README.md                      # Comprehensive project documentation
```

---

## 13. Installation & Setup (Windows PowerShell)

### Step 1: Clone the Repository
```powershell
git clone https://github.com/Akhill8609/vehicle-damage-detection-ai.git
cd "vehicle-damage-detection-ai"
```

### Step 2: Set Up Python Virtual Environment
```powershell
python -m venv backend\venv
.\backend\venv\Scripts\Activate.ps1
```

### Step 3: Install Backend Dependencies
```powershell
pip install --upgrade pip
pip install -r backend\requirements.txt
```

### Step 4: Configure Backend Environment Variables
```powershell
Copy-Item backend\.env.example backend\.env
```
Ensure `backend/.env` contains your Google AI Studio key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODELS=gemini-3.6-flash,gemini-3.8-flash
VISION_TIMEOUT_SECONDS=12.0
```

### Step 5: Install Frontend Dependencies
```powershell
Push-Location .\frontend
npm install
Pop-Location
```

---

## 14. Backend & Frontend Startup

### Start the FastAPI Backend Server
```powershell
.\backend\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir backend --reload
```
Backend runs at: **`http://127.0.0.1:8000`**

### Start the Vite Frontend Development Server
In a second PowerShell terminal:
```powershell
Push-Location .\frontend
npm run dev -- --host 127.0.0.1 --port 5173
Pop-Location
```
Frontend runs at: **`http://localhost:5173`**

---

## 15. Automated Verification & Test Suite

Run the full automated test suite (92 tests) via PowerShell:
```powershell
.\backend\venv\Scripts\python.exe -m pytest backend\tests -v
```

Validate frontend production build:
```powershell
Push-Location .\frontend
npm run build
Pop-Location
```

---

## 16. API Endpoints & Swagger Documentation

Interactive API documentation is automatically available:
- **Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Backend health, Stage-1 gate status, model readiness |
| `POST` | `/api/v1/predict` | Lightweight image inference returning class & softmax |
| `POST` | `/api/v1/assessments/upload-image` | Full Stage 1–3 single image inspection pipeline |
| `POST` | `/api/v1/assessments/upload-video` | OpenCV walkaround video keyframe inspection pipeline |
| `GET` | `/api/v1/assessments` | Query historical inspection records with search & filters |
| `GET` | `/api/v1/assessments/{id}` | Fetch individual inspection record by UUID |
| `GET` | `/api/v1/assessments/{id}/gradcam` | Fetch OpenCV Grad-CAM explainability heatmap JPEG |
| `GET` | `/api/v1/assessments/{id}/frames/{filename}` | Retrieve specific walkaround video keyframe |
| `GET` | `/api/v1/assessments/{id}/report.pdf` | Download ReportLab PDF inspection certificate |
| `POST` | `/api/v1/assessments/calculate-cost` | Standalone Indian car comparative cost calculation |

---

## 17. Academic Disclaimer & Acknowledgements

This project was developed for a university **Problem-Based Learning (PBL)** engineering curriculum under the title:
**Intelligent Vehicle Damage Detection and Comparative Repair Cost Estimation Using Deep Learning**

> [!WARNING]
> **Academic Estimation Disclaimer:**
> All predicted severities, repair scopes, and cost estimates represent configurable baseline models developed for academic evaluation rather than binding commercial quotations, physical structural teardowns, or statutory insurance loss adjustments.
