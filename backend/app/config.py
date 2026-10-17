import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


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
    MODEL_WEIGHTS_PATH: str = "../ml/saved_models/mobilenetv2_damage_severity.keras"
    SEVERITY_CLASSES: str = "undamaged,minor,moderate,severe"
    
    VIDEO_SAMPLE_INTERVAL_SEC: float = 1.0
    MAX_VIDEO_FRAMES_SAMPLE: int = 20
    MAX_UPLOAD_SIZE_MB: int = 50

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def severity_classes_list(self) -> List[str]:
        return [cls.strip() for cls in self.SEVERITY_CLASSES.split(",") if cls.strip()]


settings = Settings()

# Ensure storage directories exist
for path in [settings.STORAGE_DIR, settings.UPLOAD_DIR, settings.FRAME_DIR, settings.REPORT_DIR]:
    os.makedirs(path, exist_ok=True)
