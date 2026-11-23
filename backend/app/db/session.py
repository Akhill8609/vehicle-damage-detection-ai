from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import PROJECT_ROOT, settings


def get_sqlite_url() -> str:
    """Ensures SQLite database path is resolved consistently to PROJECT_ROOT."""
    url = settings.DATABASE_URL
    if url.startswith("sqlite:///./"):
        filename = url.replace("sqlite:///./", "")
        db_file = (PROJECT_ROOT / filename).resolve()
        return f"sqlite:///{db_file}"
    return url


SQLALCHEMY_DATABASE_URL = get_sqlite_url()

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in SQLALCHEMY_DATABASE_URL else {},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency for database session lifecycle."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Initializes database schema tables, importing models to register them with Base, and safely migrates columns."""
    import app.db.models  # noqa: F401
    Base.metadata.create_all(bind=engine)

    # Safe SQLite schema migration for existing databases
    if "sqlite" in SQLALCHEMY_DATABASE_URL:
        try:
            with engine.connect() as conn:
                res = conn.exec_driver_sql("PRAGMA table_info(assessments)")
                existing_cols = {row[1] for row in res.fetchall()}

                new_columns = [
                    ("detected_brand", "VARCHAR(64)"),
                    ("detected_model", "VARCHAR(64)"),
                    ("detected_segment", "VARCHAR(32)"),
                    ("vehicle_confidence", "FLOAT"),
                    ("detected_registration", "VARCHAR(32)"),
                    ("identification_source", "VARCHAR(64) DEFAULT 'local_fallback'"),
                    ("matched_catalog_vehicle", "VARCHAR(128)"),
                    ("pricing_engine", "VARCHAR(64) DEFAULT 'trained_indian_car_ml_model'"),
                    ("damage_probability", "FLOAT"),
                    ("decision_rule", "VARCHAR(64) DEFAULT 'direct_argmax'"),
                    ("damaged_panels_json", "JSON"),
                    ("damage_observations", "VARCHAR(512)"),
                    ("visual_severity", "VARCHAR(32)"),
                    ("decision_source", "VARCHAR(64) DEFAULT 'hybrid_cnn_vlm_ensemble'"),
                    ("gradcam_path", "VARCHAR(512)"),
                    ("video_duration_sec", "FLOAT"),
                    ("frames_analyzed", "INTEGER"),
                    ("keyframes_json", "JSON"),
                ]

                for col_name, col_type in new_columns:
                    if col_name not in existing_cols:
                        conn.exec_driver_sql(f"ALTER TABLE assessments ADD COLUMN {col_name} {col_type}")
                conn.commit()
        except Exception:
            pass
