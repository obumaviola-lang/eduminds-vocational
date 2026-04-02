import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)
azure_environment = "WEBSITE_HOSTNAME" in os.environ
if azure_environment:
    DATABASE_URL = "sqlite:////tmp/eduminds.db"
else:
    DATABASE_URL = "sqlite:///./eduminds.db"
print(f"DEBUG: WEBSITE_HOSTNAME present: {azure_environment}")
print(f"DEBUG: Resolved DATABASE_URL: {DATABASE_URL}")


def _ensure_sqlite_directory(db_url: str):
    if db_url.startswith("sqlite:////tmp/"):
        print("[DB-DEBUG] Ensuring /tmp directory exists for SQLite")
        os.makedirs("/tmp", exist_ok=True)
    db_path = db_url.replace("sqlite:////", "/", 1) if db_url.startswith("sqlite:////") else db_url.replace("sqlite:///", "", 1)
    print(f"[DB-DEBUG] Ensuring sqlite directory exists for path: {db_path}")
    os.makedirs(os.path.dirname(db_path), exist_ok=True)


def _create_sqlite_engine(db_url: str):
    _ensure_sqlite_directory(db_url)
    print(f"[DB-DEBUG] Attempting to connect to database at: {db_url}")
    engine_instance = create_engine(
        db_url,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True,
        pool_recycle=3600,
        echo_pool=True,
    )
    # Force an early connection so sqlite file/permission issues surface at startup.
    print("[DB-DEBUG] Testing initial database connection...")
    max_retries = 3
    for attempt in range(max_retries):
        try:
            with engine_instance.connect():
                print("[DB-DEBUG] Database connection test passed")
            return engine_instance
        except Exception as exc:
            print(f"[DB-ERROR] Connection attempt {attempt+1}/{max_retries} failed: {exc}")
            if attempt < max_retries - 1:
                import time
                time.sleep(2 ** attempt)  # Exponential backoff
                continue
            logger.exception("Final connection attempt failed for %s", db_url)
            raise


try:
    engine = _create_sqlite_engine(DATABASE_URL)
except Exception as exc:
    print(f"Database initialization failed for {DATABASE_URL}: {exc}")
    logger.exception("Database initialization failed for %s", DATABASE_URL)
    fallback_candidates = []
    if azure_environment:
        fallback_candidates.append("sqlite:////home/eduminds.db")
    fallback_candidates.append("sqlite:////tmp/eduminds.db")

    last_exception = exc
    for fallback_url in fallback_candidates:
        print(f"Falling back database path to {fallback_url}")
        logger.warning("Falling back database path to %s", fallback_url)
        try:
            engine = _create_sqlite_engine(fallback_url)
            DATABASE_URL = fallback_url
            break
        except Exception as fallback_exc:
            last_exception = fallback_exc
            print(f"Fallback database initialization failed for {fallback_url}: {fallback_exc}")
            logger.exception("Fallback database initialization failed for %s", fallback_url)
    else:
        raise last_exception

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