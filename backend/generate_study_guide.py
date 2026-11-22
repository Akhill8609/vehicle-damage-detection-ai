"""
Script to generate the comprehensive Backend Study Guide & Viva Preparation PDF
using ReportLab. Target: 8-12 pages, professional formatting, A4 size.
"""

import os
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    HRFlowable,
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# Output destination
PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PDF_PATH = PROJECT_ROOT / "Backend_Study_Guide.pdf"


class NumberedCanvas(canvas.Canvas):
    """
    Two-pass canvas to dynamically compute and stamp total page count in footers,
    along with running header rules and page titles.
    """

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count: int):
        self.saveState()

        # Running header on pages > 1
        if self._pageNumber > 1:
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(36, 842 - 28, "AutoDamage AI — Backend Engineering Study Guide & Viva Preparation")
            self.drawRightString(595 - 36, 842 - 28, "FastAPI • MobileNetV2 • SQLAlchemy")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(36, 842 - 32, 595 - 36, 842 - 32)

        # Running footer on all pages
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(36, 34, 595 - 36, 34)

        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))
        self.drawString(36, 22, "Intelligent Vehicle Damage Detection & Comparative Cost Estimation — Technical Viva Guide")
        self.drawRightString(595 - 36, 22, f"Page {self._pageNumber} of {page_count}")

        self.restoreState()


def build_study_guide_pdf(output_path: Path):
    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        leftMargin=36,
        rightMargin=36,
        topMargin=40,
        bottomMargin=42,
    )

    styles = getSampleStyleSheet()

    # Custom styles
    c_navy = colors.HexColor("#0F172A")
    c_blue = colors.HexColor("#2563EB")
    c_slate = colors.HexColor("#334155")
    c_muted = colors.HexColor("#64748B")

    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        textColor=c_navy,
        spaceAfter=3,
    )

    subtitle_style = ParagraphStyle(
        "DocSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=c_muted,
        spaceAfter=6,
    )

    h1_style = ParagraphStyle(
        "Heading1_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=15,
        textColor=c_navy,
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        "Heading2_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.5,
        leading=13,
        textColor=c_blue,
        spaceBefore=5,
        spaceAfter=2,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        "Body_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11,
        textColor=c_slate,
        spaceAfter=3,
    )

    body_bold = ParagraphStyle(
        "BodyBold_Custom",
        parent=body_style,
        fontName="Helvetica-Bold",
        textColor=c_navy,
    )

    table_header = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7.5,
        leading=10,
        textColor=colors.white,
    )

    table_body = ParagraphStyle(
        "TableBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.5,
        leading=10,
        textColor=c_slate,
    )

    table_body_bold = ParagraphStyle(
        "TableBodyBold",
        parent=table_body,
        fontName="Helvetica-Bold",
        textColor=c_navy,
    )

    code_style = ParagraphStyle(
        "CodeText",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=7,
        leading=9,
        textColor=colors.HexColor("#0F172A"),
    )

    callout_style = ParagraphStyle(
        "CalloutText",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.8,
        leading=10.8,
        textColor=colors.HexColor("#1E293B"),
    )

    callout_bold = ParagraphStyle(
        "CalloutBold",
        parent=callout_style,
        fontName="Helvetica-Bold",
        textColor=colors.HexColor("#0F172A"),
    )

    q_style = ParagraphStyle(
        "QuestionText",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=3,
        spaceAfter=1,
        keepWithNext=True,
    )

    a_style = ParagraphStyle(
        "AnswerText",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11,
        textColor=c_slate,
        spaceAfter=4,
    )

    def make_callout(title: str, text: str, border_color="#2563EB", bg_color="#EFF6FF", width=523):
        content = [
            Paragraph(f"<b>KEY POINT: {title}</b>", callout_bold),
            Spacer(1, 2),
            Paragraph(text, callout_style),
        ]
        t = Table([[content]], colWidths=[width])
        t.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(bg_color)),
                ("BOX", (0, 0), (-1, -1), 1, colors.HexColor(border_color)),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ])
        )
        return t

    def make_code_box(title: str, code_lines: list, explanation: str, width=523):
        code_text = "<br/>".join([line.replace(" ", "&nbsp;") for line in code_lines])
        content = [
            Paragraph(f"<b>Snippet: {title}</b>", callout_bold),
            Spacer(1, 2),
            Paragraph(code_text, code_style),
            Spacer(1, 3),
            Paragraph(f"<b>Plain English Explanation:</b> {explanation}", callout_style),
        ]
        t = Table([[content]], colWidths=[width])
        t.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#CBD5E1")),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ])
        )
        return t

    elements = []

    # =========================================================================
    # PAGE 1: TITLE, BACKEND OVERVIEW, TECH STACK TABLE
    # =========================================================================
    elements.append(Paragraph("Backend Architecture & Viva Study Guide", title_style))
    elements.append(Paragraph(
        "<b>Project:</b> Intelligent Vehicle Damage Detection & Comparative Cost Estimation &nbsp;|&nbsp; "
        "<b>Framework:</b> FastAPI & Python 3.10+ &nbsp;|&nbsp; <b>Model:</b> MobileNetV2 (Keras)",
        subtitle_style,
    ))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=c_blue, spaceAfter=8))

    elements.append(Paragraph("1. Backend System Overview", h1_style))
    elements.append(Paragraph(
        "The backend is an asynchronous REST API built with <b>FastAPI</b> that powers an intelligent automotive "
        "damage inspection and comparative repair cost estimation platform. It ingests vehicle damage photos, runs computer "
        "vision inference using a fine-tuned <b>MobileNetV2</b> deep learning classifier to categorize damage into four canonical "
        "severity tiers (<i>undamaged, minor, moderate, severe</i>), and computes itemized repair cost projections comparing "
        "<b>Authorized Dealerships</b> against <b>Verified Local Workshops</b> using vehicle segment multipliers. It persists "
        "inspection records in an <b>SQLite</b> database via <b>SQLAlchemy ORM</b>, provides search and filtering capabilities, "
        "and dynamically generates publication-grade PDF inspection certificates and damage reports using <b>ReportLab</b>.",
        body_style,
    ))

    elements.append(Spacer(1, 4))
    elements.append(Paragraph("Technology Stack & Rationale", h2_style))

    tech_data = [
        [
            Paragraph("Library / Tool", table_header),
            Paragraph("Version / Requirement", table_header),
            Paragraph("Role & Why It Was Chosen", table_header),
        ],
        [
            Paragraph("<b>FastAPI</b>", table_body_bold),
            Paragraph("&gt;=0.110.0", table_body),
            Paragraph("High-performance asynchronous web framework. Native async support, automatic OpenAPI/Swagger docs, and fast request parsing.", table_body),
        ],
        [
            Paragraph("<b>Uvicorn</b>", table_body_bold),
            Paragraph("&gt;=0.28.0", table_body),
            Paragraph("Lightning-fast ASGI production server running the asynchronous FastAPI application event loop.", table_body),
        ],
        [
            Paragraph("<b>Pydantic</b>", table_body_bold),
            Paragraph("&gt;=2.6.0", table_body),
            Paragraph("Data parsing, strict type validation, and serialization using Python type annotations. Returns HTTP 422 on bad inputs.", table_body),
        ],
        [
            Paragraph("<b>Pydantic-Settings</b>", table_body_bold),
            Paragraph("&gt;=2.2.0", table_body),
            Paragraph("Type-safe application configuration management; automatically reads environment variables from <code>.env</code> file.", table_body),
        ],
        [
            Paragraph("<b>python-multipart</b>", table_body_bold),
            Paragraph("&gt;=0.0.9", table_body),
            Paragraph("Streaming form-data parser required by FastAPI to handle binary multipart image file uploads efficiently.", table_body),
        ],
        [
            Paragraph("<b>SQLAlchemy</b>", table_body_bold),
            Paragraph("&gt;=2.0.28", table_body),
            Paragraph("Python Object-Relational Mapper (ORM). Maps database rows to Python objects; shields against SQL injection vulnerabilities.", table_body),
        ],
        [
            Paragraph("<b>SQLite</b>", table_body_bold),
            Paragraph("Embedded (3.x)", table_body),
            Paragraph("Zero-configuration serverless database stored in a single disk file (<code>vehicle_damage.db</code>). Ideal for local academic serving.", table_body),
        ],
        [
            Paragraph("<b>OpenCV Headless</b>", table_body_bold),
            Paragraph("&gt;=4.9.0.80", table_body),
            Paragraph("Computer vision image manipulation library without GUI desktop dependencies for server-side image processing.", table_body),
        ],
        [
            Paragraph("<b>Pillow (PIL)</b>", table_body_bold),
            Paragraph("&gt;=10.2.0", table_body),
            Paragraph("Image verification, color-space normalization (RGBA to RGB), bilinear resizing (224x224), and byte stream parsing.", table_body),
        ],
        [
            Paragraph("<b>NumPy</b>", table_body_bold),
            Paragraph("&gt;=1.26.0, &lt;2.0", table_body),
            Paragraph("Fast multidimensional array operations for neural network tensor inputs and probability distribution verification.", table_body),
        ],
        [
            Paragraph("<b>TensorFlow-CPU</b>", table_body_bold),
            Paragraph("&gt;=2.16.1", table_body),
            Paragraph("Deep learning runtime for loading exported <code>.keras</code> model and executing MobileNetV2 inference on CPU.", table_body),
        ],
        [
            Paragraph("<b>ReportLab</b>", table_body_bold),
            Paragraph("&gt;=4.1.0 (5.0.1)", table_body),
            Paragraph("Programmatic PDF generation engine. Builds comprehensive, printable inspection certificates with dynamic 2-pass pagination.", table_body),
        ],
        [
            Paragraph("<b>Pytest</b>", table_body_bold),
            Paragraph("&gt;=8.0.0", table_body),
            Paragraph("Automated test runner executing the complete 59-test suite verifying API endpoints, ORM persistence, and ML inference.", table_body),
        ],
        [
            Paragraph("<b>HTTPX</b>", table_body_bold),
            Paragraph("&gt;=0.27.0", table_body),
            Paragraph("Asynchronous HTTP client used by FastAPI's <code>TestClient</code> for end-to-end integration and smoke testing.", table_body),
        ],
        [
            Paragraph("<b>python-dotenv</b>", table_body_bold),
            Paragraph("&gt;=1.0.1", table_body),
            Paragraph("Utility to load environment variables from <code>.env</code> into <code>os.environ</code> on startup.", table_body),
        ],
    ]

    t_tech = Table(tech_data, colWidths=[95, 80, 348])
    t_tech.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), c_navy),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 2.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ])
    )
    elements.append(t_tech)

    elements.append(Spacer(1, 5))
    elements.append(make_callout(
        "Architecture Takeaway",
        "The architecture is modular, decoupled, and stateless. The API routing layer (<code>app/api/</code>) "
        "only handles HTTP transport and validation, delegating business logic to singleton services (<code>app/services/</code>) "
        "and persistence to SQLAlchemy (<code>app/db/</code>). This ensures testability and clean separation of concerns.",
        border_color="#2563EB",
        bg_color="#EFF6FF",
    ))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 2: FOLDER STRUCTURE & REQUEST FLOW
    # =========================================================================
    elements.append(Paragraph("2. Backend Folder Structure & Organization", h1_style))
    elements.append(Paragraph(
        "The backend strictly adheres to modern FastAPI project organization standards. Each directory has a single, "
        "well-defined responsibility:",
        body_style,
    ))

    folder_data = [
        [Paragraph("Path / File", table_header), Paragraph("Type", table_header), Paragraph("Exact Role & Purpose in Backend", table_header)],
        [Paragraph("<b>backend/</b>", table_body_bold), Paragraph("Directory", table_body), Paragraph("Root workspace containing API code, tests, virtual environment, and storage.", table_body)],
        [Paragraph("├── <b>.env / .env.example</b>", table_body_bold), Paragraph("Config", table_body), Paragraph("Environment variables: server port (8000), CORS origins, paths, upload size limits.", table_body)],
        [Paragraph("├── <b>requirements.txt</b>", table_body_bold), Paragraph("Config", table_body), Paragraph("Pinned pip dependencies for FastAPI, TensorFlow, SQLAlchemy, Pillow, ReportLab.", table_body)],
        [Paragraph("├── <b>storage/</b>", table_body_bold), Paragraph("Directory", table_body), Paragraph("Managed filesystem storage for incoming photos, temp frames, and PDF reports.", table_body)],
        [Paragraph("│   ├── <b>uploads/</b>", table_body), Paragraph("Storage", table_body), Paragraph("Inspected vehicle photos stored by UUID (e.g., <code>[uuid].jpg</code>) for static serving.", table_body)],
        [Paragraph("│   ├── <b>temp_frames/</b>", table_body), Paragraph("Storage", table_body), Paragraph("Intermediate video frame storage extracted during video assessment ingestion.", table_body)],
        [Paragraph("│   └── <b>reports/</b>", table_body), Paragraph("Storage", table_body), Paragraph("Generated inspection report PDFs saved by assessment ID (e.g., <code>assessment_[uuid].pdf</code>).", table_body)],
        [Paragraph("├── <b>app/</b>", table_body_bold), Paragraph("Package", table_body), Paragraph("Core application source code package containing routers, models, and services.", table_body)],
        [Paragraph("│   ├── <b>__init__.py</b>", table_body), Paragraph("Module", table_body), Paragraph("Package marker designating <code>app</code> as an importable Python package.", table_body)],
        [Paragraph("│   ├── <b>config.py</b>", table_body_bold), Paragraph("Module", table_body), Paragraph("Pydantic BaseSettings class loading configuration and resolving model weights path.", table_body)],
        [Paragraph("│   ├── <b>main.py</b>", table_body_bold), Paragraph("Entry Point", table_body), Paragraph("Initializes FastAPI app, configures CORS, mounts static directories, and registers routers.", table_body)],
        [Paragraph("│   ├── <b>api/</b>", table_body_bold), Paragraph("Subpackage", table_body), Paragraph("HTTP route controllers exposing endpoints grouped by functional domain.", table_body)],
        [Paragraph("│   │   ├── <b>health.py</b>", table_body), Paragraph("Router", table_body), Paragraph("<code>GET /api/v1/health</code> exposing model readiness, directory status, and environment.", table_body)],
        [Paragraph("│   │   ├── <b>inference.py</b>", table_body), Paragraph("Router", table_body), Paragraph("<code>POST /predict</code> and <code>POST /assessments/upload-image</code> inference pipelines.", table_body)],
        [Paragraph("│   │   └── <b>assessments.py</b>", table_body), Paragraph("Router", table_body), Paragraph("Assessment record CRUD, PDF download, and dynamic cost calculation endpoint.", table_body)],
        [Paragraph("│   ├── <b>db/</b>", table_body_bold), Paragraph("Subpackage", table_body), Paragraph("Database session configuration and SQLAlchemy ORM model definitions.", table_body)],
        [Paragraph("│   │   ├── <b>session.py</b>", table_body), Paragraph("Module", table_body), Paragraph("SQLite engine creation, Declarative Base, and <code>get_db()</code> dependency generator.", table_body)],
        [Paragraph("│   │   └── <b>models.py</b>", table_body), Paragraph("Module", table_body), Paragraph("<code>AssessmentRecord</code> SQLAlchemy model mapping columns to <code>assessments</code> table.", table_body)],
        [Paragraph("│   └── <b>services/</b>", table_body_bold), Paragraph("Subpackage", table_body), Paragraph("Domain business logic layer isolated from HTTP request/response mechanics.", table_body)],
        [Paragraph("│       ├── <b>model_service.py</b>", table_body_bold), Paragraph("Service", table_body), Paragraph("Singleton Keras model loader, PIL image validator, preprocessor, and predictor.", table_body)],
        [Paragraph("│       ├── <b>cost_service.py</b>", table_body_bold), Paragraph("Service", table_body), Paragraph("Singleton comparative repair cost calculator applying segment multipliers.", table_body)],
        [Paragraph("│       └── <b>report_service.py</b>", table_body_bold), Paragraph("Service", table_body), Paragraph("Singleton PDF report generator using ReportLab Platypus and NumberedCanvas.", table_body)],
        [Paragraph("└── <b>tests/</b>", table_body_bold), Paragraph("Package", table_body), Paragraph("Complete Pytest automated test suite (59 unit, integration, and smoke tests).", table_body)],
    ]

    t_folder = Table(folder_data, colWidths=[120, 55, 348])
    t_folder.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), c_navy),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 2),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ])
    )
    elements.append(t_folder)

    elements.append(Spacer(1, 4))
    elements.append(Paragraph("3. Request Flow: Journey of an Assessment Upload", h1_style))
    elements.append(Paragraph(
        "Here is what happens under the hood when a client submits an image to <code>POST /api/v1/assessments/upload-image</code>:",
        body_style,
    ))

    flow_box = [
        "  [Client / Frontend Browser]",
        "       │  POST multipart/form-data (image bytes + vehicle_category + vehicle_id)",
        "       ▼",
        "  [1. CORSMiddleware] (app/main.py)",
        "       │  Validates Origin header against settings.cors_origins_list (http://localhost:5173)",
        "       ▼",
        "  [2. Dependency Injection: get_db()] (app/db/session.py)",
        "       │  Opens a scoped SQLAlchemy Session; yields `db` instance to route handler",
        "       ▼",
        "  [3. Payload Validation & Memory Ingestion] (app/api/inference.py)",
        "       │  Awaits file.read(); asserts byte length > 0 and <= MAX_UPLOAD_SIZE_MB (50MB)",
        "       ▼",
        "  [4. Preprocessing & Deep Learning Inference] (app/services/model_service.py)",
        "       │  PIL validates integrity & dimensions (min 32x32) -> Converts to RGB -> Resizes to (224, 224)",
        "       │  Passes [0.0, 255.0] float32 tensor -> model.predict() -> Softmax probabilities & argmax",
        "       ▼",
        "  [5. Algorithmic Comparative Cost Estimation] (app/services/cost_service.py)",
        "       │  Applies vehicle segment multiplier (e.g. 1.25x for sedan) to baseline repair parameters",
        "       ▼",
        "  [6. Filesystem & Database Persistence] (storage/uploads/ & app/db/models.py)",
        "       │  Writes photo to disk: storage/uploads/{uuid}.jpg",
        "       │  Instantiates AssessmentRecord ORM row -> db.add(record) -> db.commit() -> db.refresh()",
        "       ▼",
        "  [7. Background PDF Generation] (app/services/report_service.py)",
        "       │  Pre-generates inspection certificate PDF: storage/reports/assessment_{uuid}.pdf",
        "       ▼",
        "  [Client Receives HTTP 200 OK Response]",
        "          Payload: record.to_dict() JSON (UUID, severity, probabilities, itemized repair estimates)"
    ]

    elements.append(make_code_box(
        "End-to-End Request Flow Architecture",
        flow_box,
        "Every request is strictly validated at the perimeter before touching the ML model or database. "
        "The database session is guaranteed to close in a finally block via Python's yield generator.",
        width=523
    ))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 3: API ENDPOINTS TABLE
    # =========================================================================
    elements.append(Paragraph("4. Comprehensive API Endpoints Reference", h1_style))
    elements.append(Paragraph(
        "The backend exposes 8 RESTful API endpoints and one static file mount. All endpoints are prefixed with "
        "<code>/api/v1</code> (configurable via <code>settings.API_V1_PREFIX</code>) except the discovery root <code>/</code> "
        "and interactive Swagger documentation at <code>/docs</code>.",
        body_style,
    ))

    endpoint_data = [
        [
            Paragraph("Method & URL", table_header),
            Paragraph("Handler Location", table_header),
            Paragraph("Request Input", table_header),
            Paragraph("Response Output & Status Codes", table_header),
        ],
        [
            Paragraph("<b>GET /</b>", table_body_bold),
            Paragraph("<code>app/main.py</code><br/><code>root()</code>", table_body),
            Paragraph("None", table_body),
            Paragraph("<b>200 OK:</b> JSON dictionary with welcome message, API prefix links, and documentation URL.", table_body),
        ],
        [
            Paragraph("<b>GET /api/v1/health</b>", table_body_bold),
            Paragraph("<code>app/api/health.py</code><br/><code>health_check()</code>", table_body),
            Paragraph("None", table_body),
            Paragraph("<b>200 OK:</b> System status (<code>healthy</code> / <code>unavailable</code>), environment name, model readiness, classes, and storage flags.", table_body),
        ],
        [
            Paragraph("<b>POST /api/v1/predict</b>", table_body_bold),
            Paragraph("<code>app/api/inference.py</code><br/><code>predict_damage_severity()</code>", table_body),
            Paragraph("Multipart form:<br/>• <code>file</code>: UploadFile (JPEG, PNG, WebP)", table_body),
            Paragraph("<b>200 OK:</b> <code>predicted_class</code>, <code>confidence</code>, <code>class_probabilities</code> dict, <code>inference_time_ms</code>.<br/><b>400:</b> Empty/corrupt/too small image.<br/><b>503:</b> Model weights unavailable.", table_body),
        ],
        [
            Paragraph("<b>POST /api/v1/assessments/upload-image</b>", table_body_bold),
            Paragraph("<code>app/api/inference.py</code><br/><code>upload_image_assessment()</code>", table_body),
            Paragraph("Multipart form:<br/>• <code>file</code>: UploadFile<br/>• <code>vehicle_category</code>: str<br/>• <code>vehicle_id</code>: str<br/>• <code>vehicle_make_model</code>: str<br/>• <code>db</code>: Session (Depends)", table_body),
            Paragraph("<b>200 OK:</b> Full persisted <code>AssessmentRecord</code> JSON including UUID, severity, confidence, full itemized cost estimates (Authorized vs Local), and image paths.<br/><b>400 / 503 / 500:</b> Handled gracefully.", table_body),
        ],
        [
            Paragraph("<b>GET /api/v1/assessments</b>", table_body_bold),
            Paragraph("<code>app/api/assessments.py</code><br/><code>list_assessments()</code>", table_body),
            Paragraph("Query parameters:<br/>• <code>severity</code>: Optional[str]<br/>• <code>search</code>: Optional[str]<br/>• <code>limit</code>: int (1-100, def 50)<br/>• <code>offset</code>: int (def 0)<br/>• <code>db</code>: Session", table_body),
            Paragraph("<b>200 OK:</b> JSON array of assessment records ordered by <code>created_at DESC</code>. Case-insensitive search matches registration, model, or UUID.", table_body),
        ],
        [
            Paragraph("<b>GET /api/v1/assessments/{id}</b>", table_body_bold),
            Paragraph("<code>app/api/assessments.py</code><br/><code>get_assessment_by_id()</code>", table_body),
            Paragraph("Path parameter:<br/>• <code>assessment_id</code>: str (UUID)<br/>• <code>db</code>: Session", table_body),
            Paragraph("<b>200 OK:</b> Full single assessment record dictionary.<br/><b>404 Not Found:</b> If UUID does not exist in SQLite database.", table_body),
        ],
        [
            Paragraph("<b>GET /api/v1/assessments/{id}/report.pdf</b>", table_body_bold),
            Paragraph("<code>app/api/assessments.py</code><br/><code>download_inspection_report_pdf()</code>", table_body),
            Paragraph("Path parameter:<br/>• <code>assessment_id</code>: str (UUID)<br/>• <code>db</code>: Session", table_body),
            Paragraph("<b>200 OK:</b> Binary PDF stream (<code>application/pdf</code>) with <code>Content-Disposition: attachment; filename=...</code>.<br/><b>404:</b> If record missing.<br/><b>500:</b> Generator error.", table_body),
        ],
        [
            Paragraph("<b>POST /api/v1/assessments/calculate-cost</b>", table_body_bold),
            Paragraph("<code>app/api/assessments.py</code><br/><code>calculate_repair_cost_endpoint()</code>", table_body),
            Paragraph("JSON Body (Pydantic):<br/>• <code>severity</code>: str<br/>• <code>vehicle_category</code>: str", table_body),
            Paragraph("<b>200 OK:</b> Comparative cost calculation dictionary without saving a record. Powers frontend interactive cost matrix explorers.<br/><b>400:</b> Invalid severity or vehicle category.", table_body),
        ],
        [
            Paragraph("<b>Static Mount<br/>/storage/uploads</b>", table_body_bold),
            Paragraph("<code>app/main.py</code><br/><code>StaticFiles</code>", table_body),
            Paragraph("Path parameter:<br/>• <code>{filename}</code>", table_body),
            Paragraph("<b>200 OK:</b> Direct static file serving for inspected vehicle photos saved on disk. Mounts <code>PROJECT_ROOT/storage/uploads</code>.", table_body),
        ],
    ]

    t_endpoints = Table(endpoint_data, colWidths=[120, 100, 125, 178])
    t_endpoints.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), c_navy),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ])
    )
    elements.append(t_endpoints)

    elements.append(Spacer(1, 5))
    elements.append(make_callout(
        "REST Design Compliance",
        "All endpoints use standard HTTP verbs (GET for idempotent reads, POST for creation and inference actions) "
        "and standard HTTP status codes: 200 (Success), 400 (Bad Request / Image Validation Failure), 404 (Resource Not Found), "
        "422 (Unprocessable Entity / Pydantic Schema Mismatch), 500 (Internal Server Error), and 503 (Model Unavailable).",
        border_color="#059669",
        bg_color="#ECFDF5",
    ))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 4 & 5: KEY CONCEPTS USED (VERY IMPORTANT SECTION)
    # =========================================================================
    elements.append(Paragraph("5. Key Backend Engineering Concepts", h1_style))
    elements.append(Paragraph(
        "Examiners frequently ask <i>'What is concept X, where did you use it, and why did you choose it?'</i> "
        "Here is the exact breakdown for every major concept used in this backend:",
        body_style,
    ))

    concepts = [
        {
            "name": "1. FastAPI Web Framework",
            "what": "A modern, high-performance Python web framework for building APIs based on standard Python type hints and Starlette.",
            "where": "<code>app/main.py:app = FastAPI(...)</code> and across all routers in <code>app/api/</code>.",
            "why": "Chosen for native async/await concurrency, automatic interactive OpenAPI/Swagger UI generation (at <code>/docs</code>), and high throughput comparable to NodeJS and Go.",
        },
        {
            "name": "2. Pydantic Schemas & Data Validation",
            "what": "A data parsing and validation library that enforces type constraints at runtime using Python type annotations.",
            "where": "<code>app/api/assessments.py:class CostCalculationRequest(BaseModel)</code> and <code>app/config.py:class Settings(BaseSettings)</code>.",
            "why": "Eliminates manual parameter checking. Automatically validates request payloads, rejects malformed inputs with HTTP 422, and coerces data types safely.",
        },
        {
            "name": "3. SQLAlchemy Object-Relational Mapper (ORM)",
            "what": "A comprehensive database toolkit that maps Python classes to SQL database tables, allowing object-oriented database interactions.",
            "where": "<code>app/db/models.py:class AssessmentRecord(Base)</code> and <code>app/db/session.py:Base = declarative_base()</code>.",
            "why": "Shields the codebase against SQL injection attacks, provides type-safe query construction, and abstracts the underlying database engine.",
        },
        {
            "name": "4. SQLite Embedded Database",
            "what": "A lightweight, serverless, self-contained SQL database engine that reads and writes directly to an ordinary disk file.",
            "where": "Configured in <code>app/config.py:DATABASE_URL=\"sqlite:///./vehicle_damage.db\"</code> and initialized in <code>app/db/session.py</code>.",
            "why": "Zero-configuration deployment. Does not require running an external database server (like PostgreSQL or MySQL), making the project completely portable.",
        },
        {
            "name": "5. Dependency Injection Pattern",
            "what": "A software design pattern where an object receives its dependencies from an external assembler rather than creating them internally.",
            "where": "<code>app/api/inference.py:db: Session = Depends(get_db)</code> and <code>app/api/assessments.py</code>.",
            "why": "Guarantees clean database connection lifecycles. <code>get_db()</code> yields an isolated session per HTTP request and reliably closes it in a <code>finally</code> block, preventing connection leaks.",
        },
        {
            "name": "6. CORS Middleware (Cross-Origin Resource Sharing)",
            "what": "A security mechanism that uses HTTP headers to tell browsers whether a web application running at one origin can access resources from another origin.",
            "where": "<code>app/main.py:app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins_list, ...)</code>.",
            "why": "Required because the frontend runs on Vite at <code>http://localhost:5173</code> while the backend runs at <code>http://localhost:8000</code>. Without CORS, the browser blocks all API calls.",
        },
        {
            "name": "7. 12-Factor Config & Environment Management",
            "what": "The practice of strictly separating configuration from code, loading runtime parameters from environment variables and <code>.env</code> files.",
            "where": "<code>app/config.py:class Settings(BaseSettings)</code> using <code>SettingsConfigDict(env_file=\".env\")</code>.",
            "why": "Allows changing server ports, upload limits, and model paths without editing Python source code. Follows production 12-Factor App design principles.",
        },
        {
            "name": "8. Singleton Service Pattern",
            "what": "A design pattern ensuring that a class has only one single global instance throughout the entire application lifecycle.",
            "where": "<code>app/services/model_service.py:model_service = VehicleDamageModelService()</code> and <code>cost_service = RepairCostService()</code>.",
            "why": "Loading a 14MB Keras deep learning model takes ~2 seconds and 100MB+ RAM. Using a singleton loads the model once at startup, serving subsequent requests in milliseconds.",
        },
    ]

    for c in concepts:
        c_content = [
            Paragraph(f"<b>{c['name']}</b>", body_bold),
            Paragraph(f"• <b>What it is:</b> {c['what']}", body_style),
            Paragraph(f"• <b>Where used in project:</b> {c['where']}", body_style),
            Paragraph(f"• <b>Why it was chosen:</b> {c['why']}", body_style),
            Spacer(1, 1),
        ]
        elements.extend(c_content)

    elements.append(PageBreak())

    # Concepts Continued on Page 5
    elements.append(Paragraph("5. Key Backend Engineering Concepts (Continued)", h1_style))

    more_concepts = [
        {
            "name": "9. Asynchronous Streaming File Uploads",
            "what": "Handling incoming binary data streams asynchronously in chunks without loading entire multi-megabyte payloads into RAM at once.",
            "where": "<code>app/api/inference.py:async def predict_damage_severity(file: UploadFile = File(...))</code>.",
            "why": "FastAPI's <code>UploadFile</code> wraps an asynchronous SpooledTemporaryFile, buffering files over 1MB to disk and preventing memory spikes or server crashes.",
        },
        {
            "name": "10. Hierarchical Custom Error Handling",
            "what": "Defining domain-specific exception classes that are caught and translated into semantic HTTP status codes and structured JSON messages.",
            "where": "<code>app/services/model_service.py:ModelNotReadyError, ImageValidationError</code> and route catch blocks in <code>app/api/inference.py:_run_prediction()</code>.",
            "why": "Prevents raw internal Python tracebacks from leaking to clients. Translates unready weights into HTTP 503, corrupt images into HTTP 400, and system faults into HTTP 500.",
        },
        {
            "name": "11. High-Precision Performance Timing",
            "what": "Using a monotonic system clock to measure exact elapsed execution duration unaffected by system clock adjustments.",
            "where": "<code>app/services/model_service.py:predict()</code> via <code>start_time = time.perf_counter()</code>.",
            "why": "Provides sub-millisecond precision for benchmarking neural network inference latency (<code>inference_time_ms</code>), crucial for real-time edge evaluation.",
        },
        {
            "name": "12. Static File Mounting",
            "what": "Serving static assets (such as images, CSS, or PDFs) directly from a local filesystem directory through the ASGI web server.",
            "where": "<code>app/main.py:app.mount(\"/storage/uploads\", StaticFiles(directory=str(uploads_dir)), name=\"uploads\")</code>.",
            "why": "Allows the frontend client to display inspected vehicle photos using direct URL paths (e.g. <code>http://127.0.0.1:8000/storage/uploads/[uuid].jpg</code>) without custom route handlers.",
        },
        {
            "name": "13. Lifespan Context Manager",
            "what": "An asynchronous context manager in FastAPI that handles application startup and shutdown lifecycle events.",
            "where": "<code>app/main.py:@asynccontextmanager async def lifespan(app: FastAPI)</code>.",
            "why": "Replaces legacy <code>@app.on_event(\"startup\")</code> handlers. Ensures the SQLite database schema and tables are initialized before the server accepts traffic.",
        },
        {
            "name": "14. Two-Pass PDF Canvas Dynamic Pagination",
            "what": "An advanced PDF rendering technique where page states are recorded in a first pass and page numbers ('Page X of Y') are stamped in a second pass.",
            "where": "<code>app/services/report_service.py:class NumberedCanvas(canvas.Canvas)</code>.",
            "why": "ReportLab builds documents sequentially and does not know the total page count when rendering page 1. Two-pass canvas allows writing 'Page 1 of 2' accurately.",
        },
    ]

    for c in more_concepts:
        c_content = [
            Paragraph(f"<b>{c['name']}</b>", body_bold),
            Paragraph(f"• <b>What it is:</b> {c['what']}", body_style),
            Paragraph(f"• <b>Where used in project:</b> {c['where']}", body_style),
            Paragraph(f"• <b>Why it was chosen:</b> {c['why']}", body_style),
            Spacer(1, 1),
        ]
        elements.extend(c_content)

    elements.append(Spacer(1, 3))
    elements.append(make_callout(
        "Examiner Pro-Tip",
        "When asked about architecture, emphasize that you used <b>Dependency Injection</b> for database sessions, "
        "<b>Singleton Pattern</b> for ML inference to avoid memory thrashing, and <b>Pydantic Validation</b> at the boundary "
        "to ensure 100% type safety and automatic schema verification.",
        border_color="#D97706",
        bg_color="#FEF3C7",
    ))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 6: ML INFERENCE PIPELINE
    # =========================================================================
    elements.append(Paragraph("6. Machine Learning Inference Pipeline", h1_style))
    elements.append(Paragraph(
        "The backend integrates a genuine, fine-tuned deep learning classifier built on <b>MobileNetV2</b>. "
        "The model weights are stored in <code>ml/saved_models/mobilenetv2_damage_severity.keras</code> (14.2 MB) and loaded "
        "by the singleton <code>VehicleDamageModelService</code>.",
        body_style,
    ))

    elements.append(Paragraph("Phase 1: Startup Model Verification & Loading", h2_style))
    elements.append(Paragraph(
        "When the application boots, <code>_attempt_load_model()</code> executes. It resolves the weights path via "
        "<code>config.py:resolve_model_path()</code>. If present, it loads the model using <code>tf.keras.models.load_model()</code> "
        "and performs three critical architecture assertions:<br/>"
        "1. <b>Input Shape Verification:</b> Asserts input shape is <code>(*, 224, 224, 3)</code>.<br/>"
        "2. <b>Output Classes Verification:</b> Asserts <code>output_shape[-1] == 4</code> (matching the 4 classes).<br/>"
        "3. <b>Internal Rescaling Detection:</b> Scans <code>loaded.layers</code> to check if an internal <code>Rescaling</code> layer exists.",
        body_style,
    ))

    elements.append(Spacer(1, 2))
    elements.append(Paragraph("Phase 2: Strict Input Image Validation", h2_style))
    elements.append(Paragraph(
        "Before feeding an image to TensorFlow, <code>validate_image_input()</code> protects the server from crashes:<br/>"
        "• <b>Byte Length Check:</b> Rejects 0-byte uploads (raises <code>ImageValidationError(\"stream is empty\")</code>).<br/>"
        "• <b>Size Threshold:</b> Rejects files exceeding <code>settings.MAX_UPLOAD_SIZE_MB</code> (50MB).<br/>"
        "• <b>PIL Verification:</b> Calls <code>pil_img.verify()</code> to catch corrupted streams, malformed headers, or renamed text files.<br/>"
        "• <b>Minimum Resolution:</b> Rejects images with width or height under 32 pixels (prevents tiny uninformative icons).",
        body_style,
    ))

    elements.append(Spacer(1, 2))
    elements.append(Paragraph("Phase 3: Image Preprocessing & Normalization Safety", h2_style))
    elements.append(Paragraph(
        "The preprocessing function <code>preprocess_image()</code> implements a vital design safeguard:<br/>"
        "1. <b>Color Normalization:</b> Converts all image modes (RGBA, Grayscale, CMYK, Palette) to 3-channel RGB.<br/>"
        "2. <b>Bilinear Interpolation:</b> Resizes the image to exactly <code>(224, 224)</code> using <code>Image.Resampling.BILINEAR</code>.<br/>"
        "3. <b>Float32 Conversion:</b> Converts pixel buffer to a NumPy array of type <code>float32</code>.<br/>"
        "4. <b>CRITICAL: Prevention of Double-Normalization:</b> Because the genuine trained <code>.keras</code> model was built with "
        "an internal Keras <code>Rescaling([0, 255] -&gt; [-1, 1])</code> layer, raw pixel values in <code>[0.0, 255.0]</code> "
        "are passed directly! Dividing by 127.5 outside would cause double-normalization, collapsing model accuracy.<br/>"
        "5. <b>Batch Dimension:</b> <code>np.expand_dims(img_array, axis=0)</code> transforms tensor to shape <code>(1, 224, 224, 3)</code>.",
        body_style,
    ))

    elements.append(Spacer(1, 2))
    elements.append(Paragraph("Phase 4: Prediction, Softmax Distribution & Latency", h2_style))
    elements.append(Paragraph(
        "Inference is executed via <code>self._model.predict(tensor, verbose=0)[0]</code>. The backend verifies:<br/>"
        "• All 4 output probabilities are finite and non-negative (<code>&gt;= 0.0</code>).<br/>"
        "• Probabilities sum approximately to 1.0 (asserts <code>0.95 &lt;= sum(probs) &lt;= 1.05</code>).<br/>"
        "• Monotonic timer calculates elapsed CPU latency: <code>(time.perf_counter() - start_time) * 1000.0</code> (typically 40-70 ms).<br/>"
        "• Class index ordering is strictly preserved: <b>0 = undamaged, 1 = minor, 2 = moderate, 3 = severe</b>.",
        body_style,
    ))

    ml_table_data = [
        [Paragraph("Class Index", table_header), Paragraph("Severity Tier", table_header), Paragraph("Physical Damage Manifestation", table_header), Paragraph("Benchmark Metric", table_header)],
        [Paragraph("0", table_body_bold), Paragraph("<b>Undamaged</b>", table_body_bold), Paragraph("Clean body panels, no dents, factory paint intact.", table_body), Paragraph("Dataset Test Accuracy: <b>71.84%</b>", table_body)],
        [Paragraph("1", table_body_bold), Paragraph("<b>Minor</b>", table_body_bold), Paragraph("Scratches, clear-coat scuffs, shallow paintless bumper dings.", table_body), Paragraph("Macro F1-Score: <b>66.31%</b>", table_body)],
        [Paragraph("2", table_body_bold), Paragraph("<b>Moderate</b>", table_body_bold), Paragraph("Deep panel dents, creased sheet metal, cracked bumper fascia.", table_body), Paragraph("Held-out Samples: <b>419 images</b>", table_body)],
        [Paragraph("3", table_body_bold), Paragraph("<b>Severe</b>", table_body_bold), Paragraph("Structural deformation, crumpled crumple zones, radiator/chassis impact.", table_body), Paragraph("Input Target: <b>224x224 RGB</b>", table_body)],
    ]
    t_ml = Table(ml_table_data, colWidths=[60, 85, 230, 148])
    t_ml.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), c_navy),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 2.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ])
    )
    elements.append(t_ml)

    elements.append(Spacer(1, 4))
    elements.append(make_callout(
        "Critical Distinction: Accuracy vs Confidence",
        "Examiners frequently confuse these two terms. <b>Single-Image Confidence</b> is the maximum softmax probability "
        "(e.g., 91.4%) assigned to the top predicted class for one photo. <b>Model Benchmark Accuracy</b> (71.84%) and "
        "<b>Macro F1</b> (66.31%) represent the global statistical evaluation across the entire 419 held-out test dataset.",
        border_color="#DC2626",
        bg_color="#FEE2E2",
    ))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 7: COST ESTIMATION LOGIC & WORKED NUMERIC EXAMPLE
    # =========================================================================
    elements.append(Paragraph("7. Comparative Repair Cost Estimation Logic", h1_style))
    elements.append(Paragraph(
        "The cost estimation module (<code>app/services/cost_service.py</code>) provides algorithmic economic benchmarking. "
        "It compares authorized dealership estimates against local multibrand workshop rates based on classified severity, "
        "body segment multipliers, and configurable industry baseline parameters (<code>ml/cost_matrix.json</code>).",
        body_style,
    ))

    elements.append(Paragraph("Mathematical Formulas", h2_style))
    elements.append(Paragraph(
        "1. <b>For Damaged Vehicles (minor, moderate, severe):</b><br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;• <code>Inspection Fee = round(Baseline_Inspection * Multiplier)</code><br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;• <code>Parts Outlay = round(Baseline_Parts * Multiplier)</code><br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;• <code>Labor Outlay = round(Baseline_Labor * Multiplier)</code><br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;• <code>Total Outlay = Inspection Fee + Parts Outlay + Labor Outlay</code><br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;• <code>Savings Amount = max(0, Total_Authorized - Total_Local)</code><br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;• <code>Savings Percentage = round((Savings Amount / Total_Authorized) * 100.0, 2)</code><br/>"
        "2. <b>For Undamaged Vehicles:</b> Parts and Labor are strictly Rs. 0. The client pays only the inspection assessment fee.",
        body_style,
    ))

    elements.append(Spacer(1, 2))
    elements.append(Paragraph("Baseline Cost Matrix (All Figures in INR - Real Code Values)", h2_style))

    cost_matrix_table = [
        [
            Paragraph("Severity Tier", table_header),
            Paragraph("Authorized Dealership Baseline", table_header),
            Paragraph("Verified Local Workshop Baseline", table_header),
            Paragraph("Baseline Savings", table_header),
        ],
        [
            Paragraph("<b>Undamaged</b>", table_body_bold),
            Paragraph("Fee: ₹1,500 | Parts: ₹0 | Labor: ₹0<br/><b>Total: ₹1,500</b> (1 day turnaround)", table_body),
            Paragraph("Fee: ₹500 | Parts: ₹0 | Labor: ₹0<br/><b>Total: ₹500</b> (1 day turnaround)", table_body),
            Paragraph("Savings: <b>₹1,000</b> (66.67%)<br/>(Inspection fee diff)", table_body),
        ],
        [
            Paragraph("<b>Minor</b>", table_body_bold),
            Paragraph("Fee: ₹2,000 | Parts: ₹3,500 | Labor: ₹4,500<br/><b>Total: ₹10,000</b> (2 days turnaround)", table_body),
            Paragraph("Fee: ₹500 | Parts: ₹1,200 | Labor: ₹2,200<br/><b>Total: ₹3,900</b> (1 day turnaround)", table_body),
            Paragraph("Savings: <b>₹6,100</b> (61.00%)<br/>Saves 1 working day", table_body),
        ],
        [
            Paragraph("<b>Moderate</b>", table_body_bold),
            Paragraph("Fee: ₹3,000 | Parts: ₹16,500 | Labor: ₹11,500<br/><b>Total: ₹31,000</b> (5 days turnaround)", table_body),
            Paragraph("Fee: ₹800 | Parts: ₹8,500 | Labor: ₹6,500<br/><b>Total: ₹15,800</b> (3 days turnaround)", table_body),
            Paragraph("Savings: <b>₹15,200</b> (49.03%)<br/>Saves 2 working days", table_body),
        ],
        [
            Paragraph("<b>Severe</b>", table_body_bold),
            Paragraph("Fee: ₹5,000 | Parts: ₹55,000 | Labor: ₹28,000<br/><b>Total: ₹88,000</b> (14 days turnaround)", table_body),
            Paragraph("Fee: ₹1,500 | Parts: ₹32,000 | Labor: ₹16,000<br/><b>Total: ₹49,500</b> (8 days turnaround)", table_body),
            Paragraph("Savings: <b>₹38,500</b> (43.75%)<br/>Saves 6 working days", table_body),
        ],
    ]
    t_cm = Table(cost_matrix_table, colWidths=[75, 175, 175, 98])
    t_cm.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), c_navy),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 2.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ])
    )
    elements.append(t_cm)

    elements.append(Spacer(1, 3))
    elements.append(Paragraph("Vehicle Segment Multipliers", h2_style))
    elements.append(Paragraph(
        "• <b>Hatchback (1.00x baseline):</b> Compact hatchbacks (e.g. Maruti Swift, Hyundai i20, VW Polo).<br/>"
        "• <b>Sedan (1.25x multiplier):</b> Mid-size sedans (e.g. Honda City, Hyundai Verna, Maruti Ciaz).<br/>"
        "• <b>SUV (1.55x multiplier):</b> Compact / full-size SUVs (e.g. Hyundai Creta, Tata Harrier, Toyota Fortuner).<br/>"
        "• <b>Luxury (2.80x multiplier):</b> Premium luxury vehicles (e.g. Mercedes C-Class, BMW 3-Series, Audi A4).",
        body_style,
    ))

    elements.append(Spacer(1, 2))
    elements.append(Paragraph("Fully Worked Numeric Example (Taken from Code & Test Suite)", h2_style))

    worked_example = [
        "Scenario: Inspection of a Honda City (Sedan, Multiplier = 1.25) diagnosed with MODERATE damage.",
        "",
        "1. Authorized Service Center Calculation:",
        "   - Inspection Fee: round(3,000 * 1.25) = Rs. 3,750",
        "   - Parts Replacement: round(16,500 * 1.25) = Rs. 20,625",
        "   - Labor, Dent Beating & Painting: round(11,500 * 1.25) = Rs. 14,375",
        "   - Total Authorized Outlay = 3,750 + 20,625 + 14,375 = Rs. 38,750  (Turnaround: 5 working days)",
        "",
        "2. Verified Local Workshop Calculation:",
        "   - Inspection Fee: round(800 * 1.25) = Rs. 1,000",
        "   - Parts Replacement (OES): round(8,500 * 1.25) = Rs. 10,625",
        "   - Labor, Dent Beating & Painting: round(6,500 * 1.25) = Rs. 8,125",
        "   - Total Local Workshop Outlay = 1,000 + 10,625 + 8,125 = Rs. 19,750  (Turnaround: 3 working days)",
        "",
        "3. Comparative Economic Assessment:",
        "   - Absolute Outlay Difference = 38,750 - 19,750 = Rs. 19,000",
        "   - Percentage Savings = (19,000 / 38,750) * 100.0 = 49.03%",
        "   - Turnaround Time Advantage = 5 days - 3 days = 2 working days saved."
    ]

    elements.append(make_code_box(
        "Step-by-Step Mathematical Calculation",
        worked_example,
        "This exact calculation is verified in test_report_service.py:test_pdf_report_generation_service() "
        "and test_cost_service.py:test_vehicle_category_multipliers_scaling().",
        width=523
    ))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 8: DATABASE DESIGN & PDF REPORT GENERATOR
    # =========================================================================
    elements.append(Paragraph("8. Database Design & Persistence Architecture", h1_style))
    elements.append(Paragraph(
        "Persistence is handled by <b>SQLAlchemy ORM</b> connected to an embedded <b>SQLite</b> database "
        "(<code>vehicle_damage.db</code>). The schema consists of a single high-performance denormalized table: <code>assessments</code>.",
        body_style,
    ))

    db_columns = [
        [Paragraph("Column Name", table_header), Paragraph("SQL Data Type", table_header), Paragraph("Constraints & Index", table_header), Paragraph("Description & Sample Value", table_header)],
        [Paragraph("<b>id</b>", table_body_bold), Paragraph("VARCHAR(36)", table_body), Paragraph("PRIMARY KEY, INDEX", table_body), Paragraph("Unique UUIDv4 string (e.g. <code>c3b9...</code>)", table_body)],
        [Paragraph("<b>created_at</b>", table_body_bold), Paragraph("DATETIME", table_body), Paragraph("NOT NULL, INDEX", table_body), Paragraph("UTC inspection creation timestamp", table_body)],
        [Paragraph("<b>vehicle_id</b>", table_body_bold), Paragraph("VARCHAR(64)", table_body), Paragraph("NOT NULL, INDEX", table_body), Paragraph("Vehicle registration plate (e.g. <code>MH-12-AB-3042</code>)", table_body)],
        [Paragraph("<b>vehicle_make_model</b>", table_body_bold), Paragraph("VARCHAR(128)", table_body), Paragraph("NOT NULL", table_body), Paragraph("Vehicle model description (e.g. <code>Honda City ZX</code>)", table_body)],
        [Paragraph("<b>vehicle_category</b>", table_body_bold), Paragraph("VARCHAR(32)", table_body), Paragraph("NOT NULL, INDEX", table_body), Paragraph("Vehicle segment: <code>hatchback, sedan, suv, luxury</code>", table_body)],
        [Paragraph("<b>media_type</b>", table_body_bold), Paragraph("VARCHAR(32)", table_body), Paragraph("NOT NULL", table_body), Paragraph("Input media type: <code>image</code> or <code>video</code>", table_body)],
        [Paragraph("<b>image_filename</b>", table_body_bold), Paragraph("VARCHAR(256)", table_body), Paragraph("NOT NULL", table_body), Paragraph("Original uploaded file name (e.g. <code>car_front.jpg</code>)", table_body)],
        [Paragraph("<b>image_path</b>", table_body_bold), Paragraph("VARCHAR(512)", table_body), Paragraph("NOT NULL", table_body), Paragraph("Relative filesystem path: <code>storage/uploads/[uuid].jpg</code>", table_body)],
        [Paragraph("<b>predicted_class</b>", table_body_bold), Paragraph("VARCHAR(32)", table_body), Paragraph("NOT NULL, INDEX", table_body), Paragraph("Top predicted class: <code>minor, moderate, severe, undamaged</code>", table_body)],
        [Paragraph("<b>confidence</b>", table_body_bold), Paragraph("FLOAT", table_body), Paragraph("NOT NULL", table_body), Paragraph("Top softmax probability score (e.g. <code>0.8845</code>)", table_body)],
        [Paragraph("<b>class_probabilities</b>", table_body_bold), Paragraph("JSON", table_body), Paragraph("NOT NULL", table_body), Paragraph("Full 4-tier distribution: <code>{\"minor\": 0.06, \"moderate\": 0.88, ...}</code>", table_body)],
        [Paragraph("<b>inference_time_ms</b>", table_body_bold), Paragraph("FLOAT", table_body), Paragraph("NOT NULL", table_body), Paragraph("Measured inference latency in ms (e.g. <code>52.4</code>)", table_body)],
        [Paragraph("<b>target_architecture</b>", table_body_bold), Paragraph("VARCHAR(128)", table_body), Paragraph("NOT NULL", table_body), Paragraph("Provenance: <code>MobileNetV2 (224x224 RGB)</code>", table_body)],
        [Paragraph("<b>is_trained_inference</b>", table_body_bold), Paragraph("BOOLEAN", table_body), Paragraph("NOT NULL", table_body), Paragraph("Flag verifying real model executed (<code>True</code>)", table_body)],
        [Paragraph("<b>estimates</b>", table_body_bold), Paragraph("JSON", table_body), Paragraph("NOT NULL", table_body), Paragraph("Itemized costs, turnaround times, and savings breakdown", table_body)],
        [Paragraph("<b>report_path</b>", table_body_bold), Paragraph("VARCHAR(512)", table_body), Paragraph("NULLABLE", table_body), Paragraph("Path to pre-generated PDF report in <code>storage/reports/</code>", table_body)],
    ]
    t_db = Table(db_columns, colWidths=[90, 80, 95, 258])
    t_db.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), c_navy),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 1.8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1.8),
            ("LEFTPADDING", (0, 0), (-1, -1), 3),
            ("RIGHTPADDING", (0, 0), (-1, -1), 3),
        ])
    )
    elements.append(t_db)

    elements.append(Spacer(1, 3))
    elements.append(Paragraph("9. Dynamic PDF Report Generation Engine", h1_style))
    elements.append(Paragraph(
        "The report service (<code>app/services/report_service.py</code>) generates professional, tamper-evident inspection "
        "certificates using <b>ReportLab Platypus</b> (Page Layout and Typography Using Scripts):",
        body_style,
    ))
    elements.append(Paragraph(
        "• <b>SimpleDocTemplate:</b> Configured with Letter page size, 54pt (0.75in) margins, and flowable story objects.<br/>"
        "• <b>NumberedCanvas (Two-Pass Mechanics):</b> Overrides <code>canvas.Canvas</code>. When ReportLab renders, <code>showPage()</code> "
        "intercepts each page state into <code>_saved_page_states</code>. In <code>save()</code>, it counts total pages and draws "
        "the running header, hairline divider, and <code>Page X of Y</code> footer before flushing bytes to disk.<br/>"
        "• <b>Side-by-Side Visual Inspection:</b> Embeds the inspected vehicle photo side-by-side with the deep learning diagnosis table.<br/>"
        "• <b>Academic Distinction Box:</b> Explicitly notes the 71.84% benchmark accuracy on 419 test samples vs single-image confidence.<br/>"
        "• <b>Comparative Economics Table:</b> Renders an itemized matrix of authorized dealership vs local workshop costs, turnaround times, and net savings.",
        body_style,
    ))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 9: TESTING SUITE & HOW TO RUN THE BACKEND
    # =========================================================================
    elements.append(Paragraph("10. Testing Strategy & Test Suite Coverage", h1_style))
    elements.append(Paragraph(
        "The backend is backed by an automated <b>59-test suite</b> implemented in Pytest. "
        "Every layer (routes, services, database, image processing, and ML model) is tested without external dependencies:",
        body_style,
    ))

    test_data = [
        [Paragraph("Test File", table_header), Paragraph("Test Count", table_header), Paragraph("Exact Coverage & Verification Focus", table_header)],
        [
            Paragraph("<b>test_health.py</b>", table_body_bold),
            Paragraph("2 tests", table_body),
            Paragraph("Verifies discovery root <code>/</code> and <code>/api/v1/health</code> reporting <code>status: healthy</code>, model ready, and storage directories.", table_body),
        ],
        [
            Paragraph("<b>test_inference_api.py</b>", table_body_bold),
            Paragraph("7 tests", table_body),
            Paragraph("Tests <code>/predict</code> and <code>/assessments/upload-image</code> with real dataset images, 0-byte rejection (400), corrupt files (400), tiny 16x16 images (400), and unready model monkeypatch (503).", table_body),
        ],
        [
            Paragraph("<b>test_assessments_db.py</b>", table_body_bold),
            Paragraph("5 tests", table_body),
            Paragraph("Verifies end-to-end SQLite persistence, record fetching by UUID, pagination (limit/offset), text search filtering, 404 responses, and standalone cost endpoint.", table_body),
        ],
        [
            Paragraph("<b>test_cost_service.py</b>", table_body_bold),
            Paragraph("21 tests", table_body),
            Paragraph("Verifies arithmetic across all 16 combinations (4 severities x 4 categories), undamaged zero-cost logic, multiplier scaling, and invalid input value errors.", table_body),
        ],
        [
            Paragraph("<b>test_model_service.py</b>", table_body_bold),
            Paragraph("11 tests", table_body),
            Paragraph("Tests genuine <code>.keras</code> loading, input shape <code>(None, 224, 224, 3)</code>, output shape <code>(None, 4)</code>, float32 range check for internal rescaling, image integrity validation, and real inference.", table_body),
        ],
        [
            Paragraph("<b>test_report_service.py</b>", table_body_bold),
            Paragraph("4 tests", table_body),
            Paragraph("Verifies ReportLab PDF generation, PDF magic bytes (<code>%PDF-</code>), file size &gt; 1000 bytes, download endpoint <code>/report.pdf</code>, and undamaged report formatting.", table_body),
        ],
        [
            Paragraph("<b>test_smoke_inference.py</b>", table_body_bold),
            Paragraph("3 tests", table_body),
            Paragraph("Harness validating genuine <code>.keras</code> file hash, finding and classifying 8 real test sample images, and verifying probability normalization.", table_body),
        ],
        [
            Paragraph("<b>test_data_prep.py</b>", table_body_bold),
            Paragraph("6 tests", table_body),
            Paragraph("Verifies image validation helper, train/val/test splitting pipeline, corrupt image rejection, duplicate removal, and class directory order locking.", table_body),
        ],
    ]
    t_test = Table(test_data, colWidths=[120, 55, 348])
    t_test.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), c_navy),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 2.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ])
    )
    elements.append(t_test)

    elements.append(Spacer(1, 3))
    elements.append(Paragraph("11. How to Run the Backend (Step-by-Step Commands)", h1_style))
    elements.append(Paragraph(
        "Here are the exact terminal commands to install, run, test, and inspect the backend:",
        body_style,
    ))

    run_commands = [
        "# Step 1: Navigate to the backend directory",
        "cd \"c:\\Users\\DELL\\Desktop\\PBL Project\\backend\"",
        "",
        "# Step 2: Create and activate virtual environment (Windows PowerShell)",
        "python -m venv venv",
        ".\\venv\\Scripts\\activate",
        "",
        "# Step 3: Install all required pinned dependencies",
        "pip install -r requirements.txt",
        "",
        "# Step 4: Start the FastAPI development server with hot-reloading",
        "uvicorn app.main:app --reload --host 127.0.0.1 --port 8000",
        "",
        "# Step 5: Execute the automated test suite (all 59 tests)",
        "python -m pytest -v",
        "",
        "# Step 6: Access interactive OpenAPI documentation in your browser",
        "# Swagger UI: http://127.0.0.1:8000/docs",
        "# ReDoc UI:    http://127.0.0.1:8000/redoc"
    ]

    elements.append(make_code_box(
        "Terminal Commands for Local Execution",
        run_commands,
        "The server binds to 127.0.0.1:8000 by default. Static uploaded photos are accessible at "
        "http://127.0.0.1:8000/storage/uploads/[uuid].jpg.",
        width=523
    ))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 10: IMPORTANT CODE SNIPPETS WITH LINE-BY-LINE EXPLANATION
    # =========================================================================
    elements.append(Paragraph("12. Important Code Snippets & Explanations", h1_style))
    elements.append(Paragraph(
        "Examiners often say: <i>'Show me your most important code and explain it line-by-line.'</i> "
        "Here are the 4 most critical backend code snippets:",
        body_style,
    ))

    # Snippet 1
    s1_code = [
        "# app/services/model_service.py (Lines 71-80)",
        "loaded = tf.keras.models.load_model(str(self.weights_path))",
        "input_shape = getattr(loaded, 'input_shape', None)",
        "if input_shape and input_shape[-3:] != (self.target_size[0], self.target_size[1], 3):",
        "    self._initialization_error = f'Input shape mismatch: expected (224, 224, 3)'",
        "    self._model = None",
        "    return",
        "for layer in loaded.layers:",
        "    if 'rescaling' in layer.__class__.__name__.lower():",
        "        self._has_rescaling = True; break",
        "self._model = loaded"
    ]
    s1_expl = (
        "Line 2 loads the genuine Keras artifact from disk. "
        "Lines 3-7 inspect the model's tensor input shape to verify it strictly expects 224x224 RGB images, "
        "failing gracefully if an incompatible model was supplied. "
        "Lines 8-10 loop through the model layers to inspect if an internal Keras Rescaling layer exists, "
        "setting self._has_rescaling = True so our preprocessing pipeline knows not to double-normalize pixel values. "
        "Line 11 stores the verified model into the instance variable."
    )
    elements.append(make_code_box("1. Keras Model Loading & Rescaling Layer Detection", s1_code, s1_expl, width=523))
    elements.append(Spacer(1, 4))

    # Snippet 2
    s2_code = [
        "# app/services/model_service.py (Lines 181-198)",
        "if pil_img.mode != 'RGB':",
        "    pil_img = pil_img.convert('RGB')",
        "pil_img = pil_img.resize(self.target_size, Image.Resampling.BILINEAR)",
        "img_array = np.asarray(pil_img, dtype=np.float32)",
        "if self._model is not None and not self._has_rescaling:",
        "    img_array = (img_array / 127.5) - 1.0",
        "return np.expand_dims(img_array, axis=0)"
    ]
    s2_expl = (
        "Lines 1-2 guarantee that 4-channel RGBA or 1-channel Grayscale images are converted to 3-channel RGB. "
        "Line 3 resizes the photo to 224x224 using high-quality bilinear interpolation. "
        "Line 4 casts the pixel values into 32-bit floating point numbers. "
        "Lines 5-6 conditionally apply [-1.0, 1.0] normalization only if the model lacks an internal rescaling layer. "
        "Because our model has internal rescaling, pixels remain in [0.0, 255.0] to prevent fatal double-normalization! "
        "Line 7 adds a batch dimension, producing a tensor of shape (1, 224, 224, 3)."
    )
    elements.append(make_code_box("2. Safe Preprocessing & Double-Normalization Safeguard", s2_code, s2_expl, width=523))
    elements.append(Spacer(1, 4))

    # Snippet 3
    s3_code = [
        "# app/services/cost_service.py (Lines 161-186)",
        "auth_fee = int(round(auth_base['inspection_fee'] * mult))",
        "auth_parts = int(round(auth_base['parts_cost'] * mult))",
        "auth_labor = int(round(auth_base['labor_cost'] * mult))",
        "auth_total = auth_fee + auth_parts + auth_labor",
        "local_fee = int(round(local_base['inspection_fee'] * mult))",
        "local_parts = int(round(local_base['parts_cost'] * mult))",
        "local_labor = int(round(local_base['labor_cost'] * mult))",
        "local_total = local_fee + local_parts + local_labor",
        "savings_amount = max(0, auth_total - local_total)",
        "savings_percentage = round((savings_amount / auth_total) * 100.0, 2)"
    ]
    s3_expl = (
        "Lines 1-3 scale authorized dealership baseline fees, parts, and labor by the vehicle segment multiplier "
        "(1.0x hatchback, 1.25x sedan, 1.55x SUV, 2.80x luxury). Line 4 computes total authorized outlay. "
        "Lines 5-8 apply the identical multiplier to local workshop baseline rates. "
        "Line 9 calculates absolute monetary savings (clamped to non-negative values). "
        "Line 10 computes percentage savings relative to the authorized dealership total."
    )
    elements.append(make_code_box("3. Algorithmic Repair Cost Estimation Formula", s3_code, s3_expl, width=523))
    elements.append(Spacer(1, 4))

    # Snippet 4
    s4_code = [
        "# app/db/session.py (Lines 30-37)",
        "def get_db():",
        "    '''FastAPI dependency for database session lifecycle.'''",
        "    db = SessionLocal()",
        "    try:",
        "        yield db",
        "    finally:",
        "        db.close()"
    ]
    s4_expl = (
        "Line 1 defines the generator dependency function injected into routes via Depends(get_db). "
        "Line 3 creates a fresh, isolated SQLAlchemy SessionLocal connection. "
        "Line 5 yields the session to the route handler, pausing get_db() while the endpoint executes. "
        "Lines 6-7 execute in the finally block after the HTTP response has been sent, guaranteeing that the database "
        "connection is closed immediately, completely eliminating connection leaks."
    )
    elements.append(make_code_box("4. Database Session Dependency Injection Lifecycle", s4_code, s4_expl, width=523))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 11: VIVA PREPARATION (QUESTIONS 1 TO 12)
    # =========================================================================
    elements.append(Paragraph("13. Viva Preparation: 20 Likely Questions & Answers", h1_style))
    elements.append(Paragraph(
        "Examiners test whether you truly understand your code or just ran an AI script. "
        "Here are the top 20 questions with concise, technically accurate answers based on the actual codebase:",
        body_style,
    ))

    viva_q1_10 = [
        (
            "Q1. What deep learning model does your backend use for damage detection, and why?",
            "We use MobileNetV2 fine-tuned via transfer learning. It was chosen because its inverted residual blocks and depthwise "
            "separable convolutions make it lightweight (~14 MB), enabling fast CPU inference (40-70 ms) without requiring an expensive GPU server."
        ),
        (
            "Q2. How is the model loaded in the backend? Is it loaded on every request?",
            "No. It is loaded once at application startup using the Singleton pattern in app/services/model_service.py. "
            "Re-loading a 14MB model on every request would cause 2-second delays and exhaust server memory. The singleton instance stays in RAM."
        ),
        (
            "Q3. What are the input dimensions expected by your model?",
            "The model expects a 4D tensor of shape (1, 224, 224, 3) representing batch size 1, height 224, width 224, and 3 RGB color channels."
        ),
        (
            "Q4. Why does your preprocessing not divide pixel values by 255.0 or 127.5?",
            "Because our trained MobileNetV2 Keras model artifact contains an internal Rescaling layer ([0, 255] -> [-1, 1]). "
            "In model_service.py, we detect this layer and pass float32 values in [0.0, 255.0] directly. Normalizing outside would cause double-normalization and destroy predictions."
        ),
        (
            "Q5. What are the four output severity classes and their index mapping?",
            "The 4 classes are: Index 0 = undamaged, Index 1 = minor, Index 2 = moderate, and Index 3 = severe. "
            "These indices were locked during training using zero-padded directories (00_undamaged, 01_minor, etc.)."
        ),
        (
            "Q6. What happens if a user uploads a corrupted file or an empty 0-byte file?",
            "app/services/model_service.py:validate_image_input() checks byte length (raising ImageValidationError if 0) "
            "and calls PIL's pil_img.verify(). If corrupted, it catches the error and the router returns HTTP 400 Bad Request with a clear JSON error."
        ),
        (
            "Q7. What happens if the backend starts up but the model file (.keras) is missing?",
            "The server still boots successfully! model_service._attempt_load_model() catches the missing file and sets is_ready = False. "
            "GET /health reports status: unavailable, and calling /predict returns HTTP 503 Service Unavailable instead of crashing the server."
        ),
        (
            "Q8. What database are you using, and why did you choose it over PostgreSQL?",
            "We use SQLite via SQLAlchemy ORM. SQLite stores data in a single local file (vehicle_damage.db), requiring zero external database "
            "server configuration or network setup. This makes the project 100% portable for academic evaluation."
        ),
        (
            "Q9. Explain how Dependency Injection works in your database sessions.",
            "In app/db/session.py, get_db() creates a SessionLocal and yields it. Route functions declare db: Session = Depends(get_db). "
            "FastAPI injects the session into the route and guarantees it executes db.close() in the finally block after the response is returned."
        ),
        (
            "Q10. Why did you use JSON columns for class_probabilities and estimates instead of separate relational tables?",
            "Because each inspection record is an immutable historical snapshot. Storing probabilities and itemized estimates as JSON columns "
            "keeps the record completely self-contained in a single row, eliminating slow multi-table SQL JOINs and simplifying audit archiving."
        ),
        (
            "Q11. How do you handle CORS, and what would happen if you removed it?",
            "We configure CORSMiddleware in app/main.py with allow_origins=settings.cors_origins_list (http://localhost:5173). "
            "If removed, web browsers would block all frontend API requests due to Same-Origin Policy, as frontend (5173) and backend (8000) use different ports."
        ),
        (
            "Q12. Is the repair cost estimation calculated by machine learning or an algorithm?",
            "It is calculated algorithmically by app/services/cost_service.py. The ML model predicts damage severity (minor, moderate, severe), "
            "and the cost engine applies automotive industry baseline matrices and vehicle segment multipliers to compute comparative outlays."
        ),
    ]

    for q, a in viva_q1_10:
        elements.append(Paragraph(q, q_style))
        elements.append(Paragraph(a, a_style))

    elements.append(PageBreak())

    # =========================================================================
    # PAGE 12: VIVA PREPARATION (13 TO 20) & ONE-PAGE CHEAT SHEET
    # =========================================================================
    elements.append(Paragraph("13. Viva Preparation: Questions 13 to 20", h1_style))

    viva_q11_20 = [
        (
            "Q13. What are the vehicle segment multipliers, and why are they needed?",
            "Hatchback = 1.00x, Sedan = 1.25x, SUV = 1.55x, and Luxury = 2.80x. Repairing a luxury vehicle (e.g. BMW) requires specialized OEM "
            "parts and paint matching that cost significantly more than repairing a mass-market hatchback (e.g. Swift)."
        ),
        (
            "Q14. How does your cost estimation handle an 'undamaged' vehicle?",
            "In cost_service.py, if severity is 'undamaged', parts cost and labor cost are strictly set to Rs. 0. "
            "The client is only charged a standard multi-point inspection assessment fee (Rs. 1,500 authorized vs Rs. 500 local for hatchback)."
        ),
        (
            "Q15. How is the PDF inspection report generated, and what library is used?",
            "We use ReportLab Platypus in app/services/report_service.py. It constructs flowable story objects (Tables, Paragraphs, Images) "
            "and builds the PDF document to disk in storage/reports/, returning it to the user via FastAPI's FileResponse."
        ),
        (
            "Q16. How did you solve the 'Page X of Total Y' problem in ReportLab?",
            "ReportLab builds pages sequentially and does not know total pages initially. We implemented a custom NumberedCanvas subclass "
            "that saves page states in showPage() on pass 1, then computes total pages and prints running footers in save() on pass 2."
        ),
        (
            "Q17. How is inference latency measured, and what function is used?",
            "We measure elapsed time around model.predict() using time.perf_counter(). It provides high-resolution monotonic time (in milliseconds) "
            "that cannot go backward due to system clock synchronization."
        ),
        (
            "Q18. What is the difference between test accuracy (71.84%) and prediction confidence?",
            "Prediction confidence (e.g. 88.4%) is the single-image maximum softmax output. 71.84% Test Accuracy and 66.31% Macro F1 "
            "are benchmark evaluation metrics calculated across all 419 images in the held-out test split."
        ),
        (
            "Q19. How are uploaded photos stored on disk?",
            "Photos are assigned a UUIDv4 filename (e.g. storage/uploads/[uuid].jpg) and saved asynchronously. "
            "The relative path is stored in SQLite and served statically through FastAPI's StaticFiles mount."
        ),
        (
            "Q20. How many automated tests do you have, and how do you run them?",
            "We have 59 automated tests across 8 test modules in backend/tests/. They run via 'python -m pytest -v' "
            "and achieve 100% pass rate in ~32 seconds, verifying endpoints, SQLite CRUD, cost formulas, and Keras inference."
        ),
    ]

    for q, a in viva_q11_20:
        elements.append(Paragraph(q, q_style))
        elements.append(Paragraph(a, a_style))

    elements.append(Spacer(1, 4))
    elements.append(Paragraph("14. One-Page Pre-Viva Quick Cheat Sheet (10-Minute Revision)", h1_style))

    cheat_sheet_points = [
        "<b>Core Architecture:</b> FastAPI (ASGI) + Uvicorn + SQLAlchemy ORM + SQLite (vehicle_damage.db) + MobileNetV2 (.keras).",
        "<b>Input Image Spec:</b> 224 x 224 x 3 RGB float32 tensor in range [0.0, 255.0] (no double-normalization!).",
        "<b>4 Severity Classes:</b> 0 = undamaged, 1 = minor, 2 = moderate, 3 = severe.",
        "<b>Model Benchmark Stats:</b> 71.84% Test Accuracy | 66.31% Macro F1 | 419 held-out test samples | 14.2 MB .keras file.",
        "<b>Vehicle Multipliers:</b> Hatchback (1.00x) &bull; Sedan (1.25x) &bull; SUV (1.55x) &bull; Luxury (2.80x).",
        "<b>Worked Math Example:</b> Moderate damage on Sedan (1.25x) = Authorized: ₹38,750 vs Local: ₹19,750 (Savings = ₹19,000 / 49.03%).",
        "<b>Undamaged Rule:</b> Parts = ₹0, Labor = ₹0. Only inspection assessment fee is charged.",
        "<b>Top Key Files to Mention:</b> main.py (entry), model_service.py (ML), cost_service.py (math), report_service.py (PDF), session.py (DB).",
        "<b>Dependency Injection:</b> db: Session = Depends(get_db) creates session, yields it, and closes in finally block.",
        "<b>PDF Numbering:</b> NumberedCanvas two-pass canvas intercepts showPage() to stamp 'Page X of Y' dynamically.",
        "<b>Test Suite:</b> 59 Pytest tests running in ~32s via 'python -m pytest -v' with 100% pass rate.",
    ]

    cheat_box_data = [[
        Paragraph("<br/>".join([f"• {pt}" for pt in cheat_sheet_points]), callout_style)
    ]]
    t_cheat = Table(cheat_box_data, colWidths=[523])
    t_cheat.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
            ("BOX", (0, 0), (-1, -1), 1.25, colors.HexColor("#2563EB")),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ])
    )
    elements.append(t_cheat)

    # Build document
    doc.build(elements, canvasmaker=NumberedCanvas)
    return output_path


if __name__ == "__main__":
    out_file = build_study_guide_pdf(OUTPUT_PDF_PATH)
    print(f"SUCCESS: Generated Backend Study Guide at: {out_file}")
