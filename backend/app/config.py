import os
from pathlib import Path
from typing import List, Optional, Union
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent


def resolve_model_path(path_input: Union[str, Path, None] = None) -> Path:
    """
    Reliably resolves model weights path relative to project structure,
    supporting execution from repo root, backend folder, or custom paths.
    """
    if path_input is None:
        return (PROJECT_ROOT / "ml" / "saved_models" / "mobilenetv2_damage_severity.keras").resolve()

    p = Path(path_input)
    if p.is_absolute():
        return p.resolve()

    # Direct relative check
    if p.is_file():
        return p.resolve()

    # Candidate 1: relative to PROJECT_ROOT
    candidate = (PROJECT_ROOT / p).resolve()
    if candidate.is_file():
        return candidate

    # Candidate 2: relative to BASE_DIR (backend/)
    candidate = (BASE_DIR / p).resolve()
    if candidate.is_file():
        return candidate

    # Candidate 3: if path contained ml/saved_models or ../ml/saved_models
    norm = str(p).replace("\\", "/")
    if "saved_models" in norm:
        sub = norm.split("saved_models")[-1].lstrip("/")
        candidate = (PROJECT_ROOT / "ml" / "saved_models" / sub).resolve()
        if candidate.is_file():
            return candidate

    return (PROJECT_ROOT / p).resolve()


class Settings(BaseSettings):
    APP_ENV: str = "development"
    DEBUG: bool = True
    PROJECT_NAME: str = "Intelligent Vehicle Damage Detection & Comparative Cost Estimation"
    API_V1_PREFIX: str = "/api/v1"
    
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    
    # Comma-separated or list of allowed origins
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    
    DATABASE_URL: str = "sqlite:///./vehicle_damage.db"
    
    STORAGE_DIR: str = "./storage"
    UPLOAD_DIR: str = "./storage/uploads"
    FRAME_DIR: str = "./storage/temp_frames"
    REPORT_DIR: str = "./storage/reports"
    
    IMAGE_TARGET_SIZE: int = 224
    MODEL_WEIGHTS_PATH: str = str(resolve_model_path())
    SEVERITY_CLASSES: str = "undamaged,minor,moderate,severe"
    
    VIDEO_SAMPLE_INTERVAL_SEC: float = 1.0
    MAX_VIDEO_FRAMES_SAMPLE: int = 20
    MAX_UPLOAD_SIZE_MB: int = 50

    # Stage-1 Vehicle Verification Gate settings
    VEHICLE_GATE_ENABLED: bool = True
    VEHICLE_GATE_MIN_PROBABILITY: float = 0.10
    VEHICLE_GATE_TOP_MATCH_PROBABILITY: float = 0.06
    VEHICLE_GATE_TOP_N_MATCH: int = 5

    # Gemini API Settings (Stage-1 Vehicle ID)
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_FALLBACK_MODELS: str = "gemini-3.6-flash,gemini-3.8-flash"
    VISION_TIMEOUT_SECONDS: float = 15.0

    model_config = SettingsConfigDict(
        env_file=[str(BASE_DIR / ".env"), ".env"],
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def gemini_models_chain(self) -> List[str]:
        models = [self.GEMINI_MODEL.strip()]
        for m in self.GEMINI_FALLBACK_MODELS.split(","):
            cleaned = m.strip()
            if cleaned and cleaned not in models:
                models.append(cleaned)
        return models

    @property
    def severity_classes_list(self) -> List[str]:
        return [cls.strip() for cls in self.SEVERITY_CLASSES.split(",") if cls.strip()]


settings = Settings()

# Ensure storage directories exist
for path in [settings.STORAGE_DIR, settings.UPLOAD_DIR, settings.FRAME_DIR, settings.REPORT_DIR]:
    os.makedirs(path, exist_ok=True)
