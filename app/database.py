import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)
azure_storage_enabled = os.getenv("WEBSITES_ENABLE_APP_SERVICE_STORAGE", "").lower() in ("1", "true", "yes")
DATABASE_URL = "sqlite:////home/eduminds.db" if azure_storage_enabled else "sqlite:///./eduminds.db"

if DATABASE_URL.startswith("sqlite:////home/"):
    # Ensure Azure persistent volume mount point exists before DB initialization.
    os.makedirs("/home", exist_ok=True)


def _create_sqlite_engine(db_url: str):
    engine_instance = create_engine(
        db_url,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True,
        pool_recycle=3600,
    )
    # Force an early connection so sqlite file/permission issues surface at startup.
    with engine_instance.connect():
        pass
    return engine_instance


try:
    engine = _create_sqlite_engine(DATABASE_URL)
except Exception as exc:
    print(f"Database initialization failed for {DATABASE_URL}: {exc}")
    logger.exception("Database initialization failed for %s", DATABASE_URL)

    # If Azure blocks writes to /home, fallback to local app_data to keep API online.
    if DATABASE_URL.startswith("sqlite:////home/"):
        fallback_dir = "./app_data"
        fallback_url = f"sqlite:///{fallback_dir}/eduminds.db"
        os.makedirs(fallback_dir, exist_ok=True)
        print(f"Falling back database path to {fallback_url}")
        logger.warning("Falling back database path to %s", fallback_url)
        engine = _create_sqlite_engine(fallback_url)
        DATABASE_URL = fallback_url
    else:
        raise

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