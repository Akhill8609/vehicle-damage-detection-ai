# Intelligent Vehicle Damage Detection and Comparative Repair Cost Estimation Using Deep Learning

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%20%7C%20TypeScript%20%7C%20Vite-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TensorFlow](https://img.shields.io/badge/Model-MobileNetV2%20(224x224)-FF6F00?style=flat-square&logo=tensorflow)](https://tensorflow.org)
[![OpenCV](https://img.shields.io/badge/Vision-OpenCV%20Frame%20Extraction-5C3EE8?style=flat-square&logo=opencv)](https://opencv.org)
[![TailwindCSS](https://img.shields.io/badge/UI-TailwindCSS%20%2B%20shadcn-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com)

A university Problem-Based Learning (PBL) software engineering project implementing end-to-end computer vision assessment of vehicle damage severity and algorithmic repair cost estimation.

---

## 📌 IEEE Paper Requirements & Alignment

| Requirement | Implementation Specification |
| :--- | :--- |
| **Model Architecture** | MobileNetV2 Transfer Learning pretrained on ImageNet with custom classification head |
| **Input Dimensions** | 224 × 224 pixels RGB normalized to `[-1.0, 1.0]` |
| **Severity Classes (4-tier)** | `Undamaged`, `Minor`, `Moderate`, `Severe` |
| **Video Processing** | OpenCV `cv2.VideoCapture` frame extraction, temporal stride sampling & peak severity aggregation |
| **Comparative Estimation** | Algorithmic breakdown comparing **Authorized Service Centres** vs. **Local Workshops** |
| **Reporting** | Automated PDF inspection certificate generation with visual evidence and cost tables |

---

## 🏛️ System Architecture

```text
┌────────────────────────────────────────────────────────┐
│             React + TypeScript + Vite UI               │
│  - Image / Video Walkaround Ingestion                  │
│  - Recharts Severity Distribution & Frame Timeline     │
│  - Comparative Repair Cost Cards (OEM vs Local)        │
│  - PDF Inspection Certificate Download                │
└───────────────────────────▲────────────────────────────┘
                            │ REST API (JSON / FormData)
┌───────────────────────────▼────────────────────────────┐
│                  FastAPI Backend Engine                │
│  - CORS Middleware & Static Storage Manager            │
│  - OpenCV Video Keyframe Extractor (224x224 RGB)       │
│  - MobileNetV2 Inference Service (4-class Softmax)     │
│  - Comparative Cost Estimation Engine                  │
│  - ReportLab PDF Generation Service                    │
│  - SQLite Database (SQLAlchemy ORM)                    │
└───────────────────────────▲────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│                    Machine Learning                    │
│  - Google Colab GPU Transfer Learning Pipeline         │
│  - 4-Class Balanced Dataset Split (Train / Val / Test) │
│  - Exported weights: mobilenetv2_damage_severity.keras │
└────────────────────────────────────────────────────────┘
```

---

## 📂 Repository Structure

```text
PBL Project/
├── .gitignore                     # Git ignore rules for Python, Node, DB, ML
├── README.md                      # Project documentation and quickstart
├── docs/                          # Detailed engineering documentation
│   ├── architecture.md            # System architecture and data flow
│   ├── api_specification.md       # API contracts, requests, and schemas
│   └── dataset_and_model_evaluation.md # Dataset analysis & training plan
├── backend/                       # Python FastAPI Backend
│   ├── .env.example               # Environment template
│   ├── requirements.txt           # Python dependencies
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                # FastAPI entrypoint
│   │   ├── config.py              # Configuration & storage initialization
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   └── health.py          # Health check endpoint
│   │   ├── models/                # SQLAlchemy database entities (Phase 3)
│   │   ├── schemas/               # Pydantic schemas (Phase 3)
│   │   └── services/              # Vision, Model, Cost & PDF services (Phase 3)
│   └── tests/
│       ├── __init__.py
│       └── test_health.py         # Pytest verification suite
├── frontend/                      # React TypeScript + Vite + Tailwind Frontend
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── index.html
│   └── src/
│       ├── App.tsx                # Interactive system dashboard
│       ├── main.tsx               # React DOM mount
│       └── index.css              # Tailwind and design system tokens
└── ml/                            # Machine Learning & Colab Resources
    ├── README.md                  # Model architecture specifications
    ├── cost_matrix.json           # Empirical parts & labor cost matrix
    └── saved_models/              # Trained .keras / .h5 weight storage
```

---

## ⚡ Quickstart

### 1. Backend Setup (FastAPI)

1. Open PowerShell and activate the virtual environment:
   ```powershell
   backend\venv\Scripts\Activate.ps1
   ```
2. Start the development server:
   ```powershell
   uvicorn app.main:app --reload --port 8000
   ```
3. Run the automated test suite:
   ```powershell
   pytest backend\tests
   ```
4. Access Swagger UI: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 2. Frontend Setup (React + Vite)

1. Navigate to `frontend/`:
   ```powershell
   cd frontend
   npm run dev
   ```
2. Open the application in your browser: [http://localhost:5173](http://localhost:5173)

---

## 🗓️ Implementation Schedule (Target: Wednesday, Oct 21, 2026)

- **Phase 1 (Sat Oct 17) [COMPLETE]**: Workspace inspection, architecture design, scaffold foundation, virtual environments, automated health checks, React dashboard shell.
- **Phase 2 (Sun Oct 18)**: Dataset assembly, Google Colab GPU training script, MobileNetV2 fine-tuning, `.keras` weight export, confusion matrix & metrics.
- **Phase 3 (Mon Oct 19)**: Backend core services: OpenCV video frame extraction (224x224), inference engine, SQLite database schema, comparative cost calculator, PDF generation.
- **Phase 4 (Tue Oct 20)**: Frontend modules: drag-and-drop image & video uploader, Recharts probability charts, frame breakdown carousel, comparative cost savings cards, one-click PDF export.
- **Phase 5 (Wed Oct 21)**: End-to-end integration testing, sample validation tests, final rehearsal, documentation freeze.
- **Presentation Day (Thu Oct 22)**: University PBL project evaluation.
