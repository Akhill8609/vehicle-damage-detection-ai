from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import PROJECT_ROOT, settings
from app.db.session import init_db
from app.api.health import router as health_router
from app.api.inference import router as inference_router
from app.api.assessments import router as assessments_router


# Ensure database tables exist immediately on load
init_db()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database schema is ready
    init_db()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Deep Learning-based Vehicle Damage Detection (MobileNetV2) and Comparative Repair Cost Estimation API.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for managed uploads and extracted walkaround keyframes
uploads_dir = (PROJECT_ROOT / "storage" / "uploads").resolve()
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/storage/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

frames_dir = (PROJECT_ROOT / "storage" / "temp_frames").resolve()
frames_dir.mkdir(parents=True, exist_ok=True)
app.mount("/storage/temp_frames", StaticFiles(directory=str(frames_dir)), name="temp_frames")

# Mount API Routers
app.include_router(health_router, prefix=settings.API_V1_PREFIX)
app.include_router(inference_router, prefix=settings.API_V1_PREFIX)
app.include_router(assessments_router, prefix=settings.API_V1_PREFIX)


@app.get("/")
def root():
    return {
        "message": f"Welcome to {settings.PROJECT_NAME} API",
        "health_check": f"{settings.API_V1_PREFIX}/health",
        "predict_endpoint": f"{settings.API_V1_PREFIX}/predict",
        "assessments_endpoint": f"{settings.API_V1_PREFIX}/assessments",
        "documentation": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
