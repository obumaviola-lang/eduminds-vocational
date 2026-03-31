import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)
azure_environment = "WEBSITE_HOSTNAME" in os.environ
if azure_environment:
    DATABASE_URL = "sqlite:////home/eduminds.db"
else:
    DATABASE_URL = "sqlite:///./eduminds.db"
print(f"DEBUG: Using database URL: {DATABASE_URL}")


def _ensure_sqlite_directory(db_url: str):
    db_path = db_url.replace("sqlite:////", "/", 1) if db_url.startswith("sqlite:////") else db_url.replace("sqlite:///", "", 1)
    os.makedirs(os.path.dirname(db_path), exist_ok=True)


def _create_sqlite_engine(db_url: str):
    _ensure_sqlite_directory(db_url)
    print(f"[DB-DEBUG] Attempting to connect to database at: {db_url}")
    engine_instance = create_engine(
        db_url,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True,
        pool_recycle=3600,
    )
    # Force an early connection so sqlite file/permission issues surface at startup.
    try:
        with engine_instance.connect():
            pass
    except Exception as exc:
        print(f"[DB-ERROR] engine.connect() failed for {db_url}: {exc}")
        logger.exception("engine.connect() failed for %s", db_url)
        raise
    return engine_instance


try:
    engine = _create_sqlite_engine(DATABASE_URL)
except Exception as exc:
    print(f"Database initialization failed for {DATABASE_URL}: {exc}")
    logger.exception("Database initialization failed for %s", DATABASE_URL)
    fallback_url = "sqlite:////tmp/eduminds.db"
    print(f"Falling back database path to {fallback_url}")
    logger.warning("Falling back database path to %s", fallback_url)
    engine = _create_sqlite_engine(fallback_url)
    DATABASE_URL = fallback_url

print(f"Database path initialized: {DATABASE_URL}")
logger.info(f"Database path initialized: {DATABASE_URL}")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Ensure declarative models are imported so SQLAlchemy registers all table definitions.
try:
    import app.models  # noqa: F401
except ImportError:
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()