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
    """Initializes database schema tables, importing models to register them with Base."""
    import app.db.models  # noqa: F401
    Base.metadata.create_all(bind=engine)
