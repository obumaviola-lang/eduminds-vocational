import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)
azure_environment = "WEBSITE_HOSTNAME" in os.environ
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable must be set. SQLite fallback is disabled.")
if azure_environment and DATABASE_URL.startswith("sqlite"):
    raise RuntimeError("Azure runtime requires DATABASE_URL to point to Azure SQL. SQLite URLs are not allowed.")


def _describe_database_target(db_url: str) -> str:
    try:
        url = make_url(db_url)
        return f"{url.drivername}://{url.host or 'local'}/{url.database or '<default>'}"
    except Exception:
        return "<unparseable DATABASE_URL>"


def _create_engine(db_url: str):
    engine_kwargs = {
        "pool_pre_ping": True,
        "pool_recycle": 3600,
    }
    if db_url.startswith("sqlite"):
        engine_kwargs["connect_args"] = {"check_same_thread": False}

    logger.info("Initializing database engine for %s", _describe_database_target(db_url))
    engine_instance = create_engine(db_url, **engine_kwargs)
    max_retries = 3
    for attempt in range(max_retries):
        try:
            with engine_instance.connect():
                logger.info("Database connection test passed for %s", _describe_database_target(db_url))
            return engine_instance
        except Exception as exc:
            logger.warning(
                "Database connection attempt %s/%s failed for %s: %s",
                attempt + 1,
                max_retries,
                _describe_database_target(db_url),
                exc,
            )
            if attempt < max_retries - 1:
                import time
                time.sleep(2 ** attempt)  # Exponential backoff
                continue
            logger.exception("Final connection attempt failed for %s", db_url)
            raise


engine = _create_engine(DATABASE_URL)
logger.info("Database path initialized: %s", _describe_database_target(DATABASE_URL))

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