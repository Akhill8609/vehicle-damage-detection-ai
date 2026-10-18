# Intelligent Vehicle Damage Detection and Comparative Repair Cost Estimation Using Deep Learning

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%7C%20TypeScript%20%7C%20Vite-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TensorFlow](https://img.shields.io/badge/Model-MobileNetV2%20(224x224)-FF6F00?style=flat-square&logo=tensorflow)](https://tensorflow.org)
[![OpenCV](https://img.shields.io/badge/Vision-OpenCV%20Image%20Processing-5C3EE8?style=flat-square&logo=opencv)](https://opencv.org)
[![ReportLab](https://img.shields.io/badge/PDF-ReportLab%20Engine-D12424?style=flat-square)](https://www.reportlab.com)
[![TailwindCSS](https://img.shields.io/badge/UI-TailwindCSS%20Design%20System-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com)

An end-to-end computer vision and software engineering system developed for academic Problem-Based Learning (PBL). The application classifies vehicular exterior body damage into four discrete severity classes using transfer learning with **MobileNetV2**, computes itemized comparative repair estimates between **Authorized OEM Dealerships** and **Verified Multibrand Workshops**, persists audit records in SQLite, and generates printable PDF inspection reports.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement & Motivation](#2-problem-statement--motivation)
3. [Implemented Features](#3-implemented-features)
4. [System Architecture](#4-system-architecture)
5. [Technology Stack](#5-technology-stack)
6. [Image Classification Pipeline](#6-image-classification-pipeline)
7. [The 4 Canonical Severity Classes](#7-the-4-canonical-severity-classes)
8. [Neural Network Architecture & Input Preprocessing](#8-neural-network-architecture--input-preprocessing)
9. [Empirical Model Evaluation & Benchmark Results](#9-empirical-model-evaluation--benchmark-results)
10. [Repair Cost Estimation Methodology & Academic Disclaimer](#10-repair-cost-estimation-methodology--academic-disclaimer)
11. [Repository Structure](#11-repository-structure)
12. [Prerequisites](#12-prerequisites)
13. [Installation & Setup (Windows PowerShell)](#13-installation--setup-windows-powershell)
14. [Backend Startup](#14-backend-startup)
15. [Frontend Startup](#15-frontend-startup)
16. [API Endpoints & Interactive Documentation](#16-api-endpoints--interactive-documentation)
17. [Running an Inspection](#17-running-an-inspection)
18. [Accessing Saved History & Downloading PDF Reports](#18-accessing-saved-history--downloading-pdf-reports)
19. [Configuration & Environment Variables](#19-configuration--environment-variables)
20. [Dataset Provenance & Model Artifact Setup](#20-dataset-provenance--model-artifact-setup)
21. [Automated Backend Test Suite](#21-automated-backend-test-suite)
22. [Building Frontend for Production](#22-building-frontend-for-production)
23. [Known Limitations](#23-known-limitations)
24. [Privacy & Security Notes](#24-privacy--security-notes)
25. [Future Improvements](#25-future-improvements)
26. [Academic Disclaimer & Acknowledgements](#26-academic-disclaimer--acknowledgements)

---

## 1. Project Overview

**Intelligent Vehicle Damage Detection and Comparative Repair Cost Estimation** automates the preliminary assessment of physical vehicular damage. By combining convolutional neural networks with structured repair economics, the application provides vehicle owners, insurance evaluators, and automotive repairers with:

- Categorical classification of damage severity from standard RGB photographs.
- Full softmax posterior probability distributions across all 4 trained classes.
- Measured inference execution duration (latency in milliseconds).
- Transparent financial comparisons between authorized dealership list rates and independent multibrand workshop estimates scaled by vehicle category.
- Permanent relational SQLite audit records and server-side PDF inspection certificates.

---

## 2. Problem Statement & Motivation

Traditional automotive insurance assessment and repair estimation present several challenges:

1. **Subjective Damage Appraisals:** Visual inspections by human evaluators often result in inconsistent categorization of surface scratches versus deeper structural panel dents.
2. **Opaque Pricing Models:** Vehicle owners typically lack objective benchmarks comparing OEM dealership replacement quotes with independent multibrand workshop repair options.
3. **Delayed Claims Processing:** Manual scheduling and on-site adjuster physical inspections introduce multi-day bottlenecks before repair authorization.
4. **Lack of Standardized Audit Records:** Informal estimates rarely provide verifiable photographic timestamps, classification confidence scores, and structured breakdowns in an exportable audit certificate.

This project addresses these challenges by delivering an automated, reproducible inspection pipeline capable of sub-100ms CPU inference, transparent pricing formulas, and immutable audit logs.

---

## 3. Implemented Features

### Core Capabilities
- **Single-Image Damage Evaluation:** Ingests JPG, JPEG, PNG, or WebP photographs up to 50 MB and predicts damage severity with high precision.
- **4-Class Softmax Vector:** Computes and displays complete probability distribution across `undamaged`, `minor`, `moderate`, and `severe`.
- **Comparative Repair Economics:** Calculates itemized inspection fees, OEM/OES replacement parts, and labor costs for both Authorized Dealerships and Multibrand Workshops, scaled by vehicle segment (`hatchback`, `sedan`, `suv`, `luxury`).
- **Relational SQLite Audit Registry:** Every inspection is automatically stored in `vehicle_damage.db` with unique UUIDs, timestamps, vehicle metadata, softmax probabilities, and calculated totals.
- **Server-Side PDF Generation:** Automated Python ReportLab pipeline compiles inspection metadata, evidence photos, confidence telemetry, and itemized repair tables into downloadable PDF certificates.
- **Real-Time System Health Inspector:** `/api/v1/health` endpoint reports model readiness, resolved weights path, TensorFlow status, and file storage permissions.
- **Interactive Single-Page Application (SPA):** High-density dark automotive design system with 3D Three.js vehicle canvas, interactive filters, search toolbar, and dynamic repair cost recalculations.

---

## 4. System Architecture

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        React 18 + Vite Frontend                        │
│  - Public Marketing Landing Page (3D Canvas, Hero Diagnostics)         │
│  - Application Shell (Dark Graphite Design System, Live Telemetry)    │
│  - Command Center Dashboard (/dashboard)                               │
│  - Diagnostic Workspace (/inspection/new)                              │
│  - Inspection Outcome View (/results/:id)                              │
│  - Repair Economics Explorer (/costs)                                  │
│  - Audit Registry (/history) & Technical Architecture (/model)         │
└───────────────────────────────────▲────────────────────────────────────┘
                                    │ HTTP / JSON / Multipart
┌───────────────────────────────────▼────────────────────────────────────┐
│                         FastAPI Backend Engine                         │
│  - Router Architecture (/api/v1/health, /predict, /assessments)       │
│  - Input Image Validation (PIL Structural Verification & Channels)     │
│  - Bilinear Resampling to 224x224 RGB Tensor                          │
│  - VehicleDamageModelService (MobileNetV2 Inference Engine)            │
│  - Comparative Cost Estimation Service (Vehicle Multipliers)           │
│  - ReportLab PDF Generation Engine                                     │
│  - SQLAlchemy ORM & SQLite Persistence (vehicle_damage.db)             │
└───────────────────────────────────▲────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                           Storage & Models                             │
│  - Weights Artifact: ml/saved_models/mobilenetv2_damage_severity.keras │
│  - SQLite Database: vehicle_damage.db (Root)                          │
│  - Managed Uploads: storage/uploads/                                   │
│  - Generated PDF Reports: storage/reports/                             │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Technology Stack

### Backend
- **Language:** Python 3.12+
- **Web Framework:** FastAPI (`>=0.110.0`) with Uvicorn ASGI server
- **Validation:** Pydantic v2 & Pydantic-Settings
- **Deep Learning:** TensorFlow / Keras 2.16+ (CPU-optimized serving)
- **Computer Vision & Imaging:** OpenCV (`opencv-python-headless`), Pillow (`PIL`)
- **Database & ORM:** SQLAlchemy 2.0 with SQLite
- **PDF Generation:** ReportLab 4.1+
- **Testing:** Pytest & HTTPX TestClient

### Frontend
- **Framework:** React 18.2 with TypeScript 5.2
- **Build Tool:** Vite 5.1
- **Styling:** Vanilla CSS design tokens + Tailwind CSS 3.4
- **Routing:** React Router DOM v7
- **3D Graphics:** Three.js, `@react-three/fiber`, `@react-three/drei`
- **Icons:** Lucide React
- **HTTP Client:** Axios

---

## 6. Image Classification Pipeline

1. **Ingestion & Validation:** The client uploads a vehicle photograph via `multipart/form-data`. The backend validates that the file exists, has a non-zero byte size, matches supported formats (JPG/PNG/WebP), and passes structural PIL decoding.
2. **Tensor Preprocessing:** The image is converted to 3-channel RGB, resized using bilinear interpolation to `(224, 224)`, converted to a Float32 NumPy array with batch dimension `(1, 224, 224, 3)`, and passed directly into the model.
3. **Internal Model Rescaling:** The model artifact contains an internal Keras `Rescaling(scale=1./127.5, offset=-1.0)` layer that normalizes raw `[0.0, 255.0]` inputs into the canonical MobileNetV2 `[-1.0, 1.0]` range.
4. **Softmax Inference:** MobileNetV2 backbone extracts feature maps through inverted residual blocks; the classification head applies Global Average Pooling, Dropout, and a 4-unit Dense softmax layer.
5. **Output Validation:** The backend verifies that predicted probabilities are finite, non-negative, and sum to `1.0 ± 0.01`.
6. **Economics & Persistence:** Predicted severity triggers automated cost calculation against the vehicle segment matrix, stores the assessment record in SQLite, and returns a consolidated JSON payload.

---

## 7. The 4 Canonical Severity Classes

| Class Index | Canonical Label | Visual & Physical Characteristics | Repair & Servicing Scope |
| :---: | :--- | :--- | :--- |
| **0** | **`undamaged`** | Pristine body panels, factory clear-coat integrity, correct panel gaps, zero structural impact. | ₹0 Parts, ₹0 Labor. Indicative diagnostic safety inspection check only (₹500 local vs. ₹1,500 dealership). |
| **1** | **`minor`** | Superficial clear-coat scratches, shallow paint scuffs under 5 cm, localized bumper abrasions. | Spot touch-up, high-speed compound rubbing, polishing, and minor bumper plastic refinishing. |
| **2** | **`moderate`** | Deep crease panel dents, bumper clip detachment, cracked headlamp/taillamp lenses, multi-stage paint scraping. | Panel beating, dent puller realignment, primer surfacing, and 2-stage paint baking booth respray. |
| **3** | **`severe`** | Major structural crumple deformation, chassis misalignment, radiator/suspension damage, crushed quarter panels. | Structural jig realignment, full OEM panel cut/weld replacement, factory assembly, and complete paint refinishing. |

---

## 8. Neural Network Architecture & Input Preprocessing

The model uses **MobileNetV2** transfer learning pretrained on ImageNet:

- **Backbone:** Depthwise separable convolutions with inverted residual bottlenecks and linear shortcuts (`154` layers).
- **Classification Head:**
  ```python
  x = base_model.output
  x = tf.keras.layers.GlobalAveragePooling2D()(x)
  x = tf.keras.layers.BatchNormalization()(x)
  x = tf.keras.layers.Dropout(0.3)(x)
  x = tf.keras.layers.Dense(128, activation='relu')(x)
  x = tf.keras.layers.Dropout(0.2)(x)
  outputs = tf.keras.layers.Dense(4, activation='softmax')(x)
  ```
- **Input Dimensions:** `(224, 224, 3)` RGB.
- **Normalization:** Internal `Rescaling(1./127.5, offset=-1.0)`.

---

## 9. Empirical Model Evaluation & Benchmark Results

Model performance was evaluated on a held-out test split of **419 test images** partitioned using deterministic SHA-256 deduplication and stratified sampling:

| Metric | Held-Out Test Split Result |
| :--- | :--- |
| **Test Accuracy** | **71.84%** |
| **Macro F1-Score** | **66.31%** |
| **Evaluated Test Samples** | **419 samples** |
| **Inference Latency** | **~50–70 ms (Local CPU)** |

### Rigor in Confidence vs. Accuracy
A critical distinction maintained throughout AutoDamage AI:
- **Softmax Confidence:** Measures the posterior mathematical probability assigned by the model to a single image (e.g., `85% confidence`).
- **Benchmark Accuracy:** Measures audited empirical correctness over the verified **419 held-out test images** (`71.84%`). High confidence on an individual image does not guarantee ground-truth infallibility.

---

## 10. Repair Cost Estimation Methodology & Academic Disclaimer

Repair costs are calibrated across vehicle segments using base cost matrices defined in `ml/cost_matrix.json`:

$$\text{Total Cost} = \left( \text{Inspection Fee} + \text{Parts Cost} + \text{Labor Cost} \right) \times \text{Segment Multiplier}$$

### Vehicle Segment Multipliers
- **Hatchback:** `1.00×` (Base: Swift, i20, Polo)
- **Sedan:** `1.25×` (City, Verna, Ciaz)
- **Compact / Full SUV:** `1.55×` (Creta, Seltos, Fortuner)
- **Luxury / Premium:** `2.80×` (BMW, Mercedes-Benz, Audi)

### Undamaged Vehicle Handling
For vehicles classified as `undamaged`, replacement parts and repair labor are strictly **₹0**. Only an indicative diagnostic inspection check fee is shown (₹500 for Multibrand Workshop vs. ₹1,500 for Authorized Dealership).

> [!WARNING]
> **Academic Estimation Disclaimer:**
> All repair figures are algorithmic baseline estimates derived from configurable industry assumptions for comparative academic evaluation. They do not constitute binding commercial quotations, formal insurance claim adjustments, or physical component defect certifications.

---

## 11. Repository Structure

```text
vehicle-damage-detection-ai/
├── .gitignore                     # Git ignore rules (protects venv, DB, weights, caches)
├── README.md                      # Comprehensive project documentation
├── vehicle_damage.db              # Local SQLite database (git-ignored runtime data)
├── docs/                          # Engineering and architecture specifications
│   ├── api_specification.md       # REST endpoint contracts and schemas
│   ├── architecture.md            # System topology and data flow diagram
│   └── dataset_and_model_evaluation.md # Dataset provenance, deduplication & metrics
├── backend/                       # Python FastAPI Backend
│   ├── .env                       # Local runtime environment file (git-ignored)
│   ├── .env.example               # Reference environment template
│   ├── requirements.txt           # Python dependency specifications
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py              # Settings and model path resolver
│   │   ├── main.py                # FastAPI initialization, CORS, static mounts
│   │   ├── api/
│   │   │   ├── health.py          # GET /api/v1/health
│   │   │   ├── inference.py       # POST /api/v1/predict
│   │   │   └── assessments.py     # POST /api/v1/assessments/upload-image, PDF, DB
│   │   ├── db/
│   │   │   ├── session.py         # SQLAlchemy engine and session lifecycle
│   │   │   └── models.py          # AssessmentRecord ORM entity
│   │   └── services/
│   │       ├── model_service.py   # TensorFlow MobileNetV2 inference engine
│   │       ├── cost_service.py    # Comparative repair cost matrix engine
│   │       └── report_service.py  # ReportLab PDF report generation engine
│   └── tests/                     # 59-test pytest automated verification suite
│       ├── test_health.py
│       ├── test_inference_api.py
│       ├── test_model_service.py
│       ├── test_assessments_db.py
│       ├── test_cost_service.py
│       ├── test_report_service.py
│       ├── test_data_prep.py
│       └── test_smoke_inference.py
├── frontend/                      # React TypeScript + Vite + Tailwind Frontend
│   ├── index.html                 # Single page application HTML entrypoint
│   ├── package.json               # Node dependencies and build scripts
│   ├── package-lock.json
│   ├── tailwind.config.js         # Dark graphite design system tokens
│   ├── postcss.config.js
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── public/                    # Favicons and public SVG assets
│   └── src/
│       ├── main.tsx               # React DOM root render
│       ├── App.tsx                # Client-side router and state provider
│       ├── index.css              # Custom styling, dark scrollbars, inputs
│       ├── api.ts                 # Axios API service client
│       ├── types.ts               # Shared TypeScript interfaces
│       ├── components/
│       │   ├── AppShell.tsx       # Dark glassmorphic navigation shell & footer
│       │   ├── DashboardView.tsx  # Telemetry command center
│       │   ├── NewInspectionView.tsx # Diagnostic workstation & upload HUD
│       │   ├── AnalysisResultsView.tsx # Diagnosis outcome & probability vector
│       │   ├── CostComparisonView.tsx # Comparative repair economics cards
│       │   ├── HistoryView.tsx    # SQLite audit registry table
│       │   ├── ModelArchitectureView.tsx # MobileNetV2 technical specs
│       │   ├── SystemStatusModal.tsx # Runtime telemetry modal inspector
│       │   ├── StatsCard.tsx      # Monospace metric summary cards
│       │   ├── ModelBenchmarkCard.tsx # Test set accuracy callout
│       │   ├── SeverityGrid.tsx   # 4-tier interactive class cards
│       │   ├── RecentInspectionsTable.tsx # Dashboard inspection table
│       │   ├── Badge.tsx          # Glowing automotive severity badges
│       │   └── VehicleScene.tsx   # Three.js 3D automotive hero canvas
│       └── pages/
│           └── LandingPage.tsx    # Public marketing landing page
├── ml/                            # Machine Learning Resources & Training
│   ├── README.md                  # Colab training guide and specifications
│   ├── cost_matrix.json           # Industry baseline parts & labor matrix
│   ├── data_prep.py               # Dataset validation, hashing & splitting tool
│   ├── smoke_test_inference.py    # Local model verification helper
│   ├── colab_training_notebook.ipynb # GPU transfer learning training notebook
│   └── saved_models/              # Destination for trained .keras weights
└── storage/                       # Local managed file storage (git-ignored)
    ├── uploads/                   # Uploaded vehicle photographs
    ├── reports/                   # Generated PDF reports
    └── temp_frames/               # Extracted frames
```

---

## 12. Prerequisites

Before installing the project, verify that the following tools are installed:

- **Operating System:** Windows 10/11, macOS, or Linux (Windows PowerShell tested).
- **Python:** Version `3.10`, `3.11`, or `3.12`.
- **Node.js:** Version `18.x` or `20.x` LTS.
- **npm:** Version `9.x` or `10.x`.
- **Git:** Version `2.x`.

---

## 13. Installation & Setup (Windows PowerShell)

### Step 1: Clone the Repository
```powershell
git clone https://github.com/Akhill8609/vehicle-damage-detection-ai.git
cd vehicle-damage-detection-ai
```

### Step 2: Configure Python Virtual Environment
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

### Step 5: Install Frontend Dependencies
```powershell
Push-Location .\frontend
npm install
Pop-Location
```

---

## 14. Backend Startup

To start the FastAPI backend server with hot-reload enabled:

```powershell
.\backend\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The server initializes database tables and runs on:
**`http://127.0.0.1:8000`**

---

## 15. Frontend Startup

In a separate PowerShell terminal, start the Vite development server:

```powershell
Push-Location .\frontend
npm run dev
Pop-Location
```

The client application runs on:
**`http://localhost:5173`**

---

## 16. API Endpoints & Interactive Documentation

FastAPI automatically generates interactive API documentation:
- **Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

### Primary REST Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service health, model readiness, and storage permissions |
| `POST` | `/api/v1/predict` | Lightweight image inference returning class and confidence |
| `POST` | `/api/v1/assessments/upload-image` | Full assessment: image upload, inference, SQLite persistence, cost estimate |
| `GET` | `/api/v1/assessments/` | List historical audit assessments with optional severity filter |
| `GET` | `/api/v1/assessments/{id}` | Retrieve specific assessment record by UUID |
| `GET` | `/api/v1/assessments/{id}/report.pdf` | Download formal PDF inspection certificate |
| `POST` | `/api/v1/assessments/calculate-cost` | Calculate standalone comparative repair economics |

---

## 17. Running an Inspection

1. Open **`http://localhost:5173`** and click **Start Inspection** (or navigate to `/inspection/new`).
2. Enter vehicle metadata:
   - **Vehicle Registration / Identifier** (e.g., `KA-01-MJ-8821`).
   - **Make & Model** (e.g., `Hyundai Creta SX`).
   - **Vehicle Segment** (`Hatchback`, `Sedan`, `SUV`, `Luxury`).
3. Drag-and-drop or browse to upload a vehicle photograph (JPG, PNG, WebP).
4. Review the real-time image preview and click **Run AI Assessment**.
5. The application redirects to `/results/:id` showing:
   - Evaluated vehicle photograph.
   - Predicted damage severity badge.
   - Individual image softmax confidence.
   - Complete 4-class probability distribution vector.
   - Actual CPU inference execution latency (ms).
   - Side-by-side Authorized Dealership vs. Multibrand Workshop repair estimate cards.

---

## 18. Accessing Saved History & Downloading PDF Reports

- **Audit Registry View:** Navigate to **`/history`** to browse all historical inspections stored in the SQLite database.
- **Search & Filters:** Search by registration number, make/model, or filter by damage severity tier.
- **Review Assessment:** Click any record to inspect its diagnostic outcome and probability breakdown.
- **Download PDF Certificate:** Click the **PDF** icon next to any record (or use the **Download PDF** button on the results screen). The backend compiles and streams a ReportLab PDF inspection report with vehicle details, probability breakdown, cost table, and academic disclaimers.

---

## 19. Configuration & Environment Variables

All settings are configured via `backend/.env` (using Pydantic-Settings in `backend/app/config.py`):

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `APP_ENV` | `development` | Application runtime environment |
| `DEBUG` | `True` | Enable debug logs and hot reload |
| `API_V1_PREFIX` | `/api/v1` | URL prefix for versioned REST routes |
| `HOST` | `127.0.0.1` | Local listening host |
| `PORT` | `8000` | Local listening port |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `DATABASE_URL` | `sqlite:///./vehicle_damage.db` | SQLAlchemy SQLite database connection string |
| `STORAGE_DIR` | `./storage` | Base root for managed file storage |
| `UPLOAD_DIR` | `./storage/uploads` | Directory for uploaded vehicle photographs |
| `FRAME_DIR` | `./storage/temp_frames` | Temporary frame extraction directory |
| `REPORT_DIR` | `./storage/reports` | Generated PDF report destination |
| `IMAGE_TARGET_SIZE` | `224` | Input tensor resolution (224×224 RGB) |
| `MODEL_WEIGHTS_PATH` | `../ml/saved_models/mobilenetv2_damage_severity.keras` | Path to trained MobileNetV2 artifact |
| `SEVERITY_CLASSES` | `undamaged,minor,moderate,severe` | Canonical 4-class classification labels |

---

## 20. Dataset Provenance & Model Artifact Setup

### Ground-Truth Datasets
The model was trained on authentic insurance inspection photographs sourced from Kaggle:
- **`anujms/car-damage-detection`**: Originating from the Georgia Tech insurance claim benchmark. Provides pristine whole cars (`data1a/01-whole` $\rightarrow$ `00_undamaged`).
- **`prajwalbhamere/car-damage-severity-dataset`**: Provides authentic insurance damage severities (`01-minor`, `02-moderate`, `03-severe`).

### Model Artifact Placement
Because the trained `.keras` weight file is an 11.13 MB binary artifact, it is excluded from Git tracking via `.gitignore`.

**To enable live inference on a fresh clone:**
1. Train the model using the provided Google Colab notebook: `ml/colab_training_notebook.ipynb` on a free GPU runtime (T4).
2. Download the exported `mobilenetv2_damage_severity.keras` artifact.
3. Place the file at the exact target location:
   ```text
   ml/saved_models/mobilenetv2_damage_severity.keras
   ```
4. Verify readiness via `GET http://127.0.0.1:8000/api/v1/health`. The endpoint will report `"weights_present": true` and `"is_ready": true`.

If weights are not present, the backend gracefully starts in standby mode and raises explicit `ModelNotReadyError` (HTTP 503) on prediction attempts without crashing.

---

## 21. Automated Backend Test Suite

The backend includes a comprehensive 59-test suite covering health checks, model loading, tensor preprocessing, inference endpoints, database persistence, repair calculations, and PDF generation.

Run all tests via PowerShell:

```powershell
.\backend\venv\Scripts\pytest.exe backend\tests -v
```

Expected result:
```text
======================= 59 passed in ~14 seconds =======================
```

---

## 22. Building Frontend for Production

To validate TypeScript compilation and generate the optimized production bundle:

```powershell
Push-Location .\frontend
npm run build
Pop-Location
```

Build outputs are compiled to `frontend/dist/` (HTML, minified CSS, chunked JS, and Three.js canvas assets).

---

## 23. Known Limitations

1. **2D Surface Imagery vs. Structural Realities:** Photographic evaluation evaluates visible exterior deformation. It cannot detect internal chassis stress, unibody micro-fractures, wheel hub misalignment, or radiator core leaks obscured behind plastic bumpers without OBD-II diagnostics or physical disassembly.
2. **Camera Angles & Glare:** Extreme direct sunlight reflections, shadows, dirt, or low-resolution imagery can affect classification confidence.
3. **Regional Pricing Variations:** Repair cost matrices represent baseline Indian market assumptions (INR). Labor rates and parts availability vary significantly across metro and non-metro locations.

---

## 24. Privacy & Security Notes

- **Zero External Telemetry:** All deep learning inference executes strictly on the local CPU host. No vehicle images or metadata are transmitted to third-party cloud services.
- **Local SQLite Storage:** Assessment records and image uploads are saved locally on disk in `vehicle_damage.db` and `storage/uploads/`.
- **Environment Isolation:** `.env` files, local database files, virtual environments, and personal test images are ignored by `.gitignore`.

---

## 25. Future Improvements

- [ ] **Multi-Angle Ensemble:** Aggregate multiple photographs (front, rear, lateral) into a single unified inspection assessment.
- [ ] **Automated Keyframe Extraction:** Process walkaround MP4 video recordings using OpenCV frame difference algorithms.
- [ ] **Localization Heatmaps:** Integrate Grad-CAM visual attention overlays to highlight the specific surface regions influencing model predictions.
- [ ] **OBD-II Telemetry Fusion:** Combine visual inspection scores with vehicle diagnostic trouble codes (DTCs).

---

## 26. Academic Disclaimer & Acknowledgements

This project was developed for a university **Problem-Based Learning (PBL)** engineering curriculum under the project title:
**Intelligent Vehicle Damage Detection and Comparative Repair Cost Estimation Using Deep Learning**

- **Frameworks:** TensorFlow / Keras, FastAPI, React, Three.js, ReportLab.
- **Dataset Acknowledgement:** Ground-truth training data adapted from the public insurance benchmark archives created by Georgia Tech researchers and open Kaggle contributors (`anujms`, `prajwalbhamere`).
