import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)
azure_environment = "WEBSITE_HOSTNAME" in os.environ
_DEFAULT_FALLBACK_DB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "eduminds_fallback.db")
)
_DEFAULT_FALLBACK_DB_URL = f"sqlite:///{_DEFAULT_FALLBACK_DB_PATH}"
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()

if not DATABASE_URL:
    if azure_environment:
        raise RuntimeError("DATABASE_URL environment variable must be set in Azure.")
    logger.warning("DATABASE_URL not set; falling back to local SQLite database.")
    DATABASE_URL = _DEFAULT_FALLBACK_DB_URL

if azure_environment and DATABASE_URL.startswith("sqlite"):
    raise RuntimeError("Azure runtime requires DATABASE_URL to target PostgreSQL; SQLite is not allowed.")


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
    elif db_url.startswith("postgresql"):
        # Azure PostgreSQL (Basic1 tier) requires SSL on all connections.
        # connect_timeout ensures a slow/unreachable DB fails fast instead of
        # hanging the container past Azure's health-probe window.
        engine_kwargs["connect_args"] = {"sslmode": "require", "connect_timeout": 10}

    logger.info("Initializing database engine for %s", _describe_database_target(db_url))
    engine_instance = create_engine(db_url, **engine_kwargs)
    return engine_instance


try:
    engine = _create_engine(DATABASE_URL)
    logger.info("Database path initialized: %s", _describe_database_target(DATABASE_URL))
except Exception as _engine_exc:  # pragma: no cover
    if azure_environment:
        logger.error(
            "Primary database engine creation failed in Azure for %s; refusing SQLite fallback. "
            "Check DATABASE_URL configuration and Azure PostgreSQL connectivity. Error: %s",
            _describe_database_target(DATABASE_URL),
            _engine_exc,
        )
        raise
    try:
        logger.warning(
            "Primary database engine creation failed for %s. Falling back to local SQLite; "
            "database-dependent routes may fail until the primary connection is restored. Error: %s",
            _describe_database_target(DATABASE_URL),
            _engine_exc,
        )
        engine = _create_engine(_DEFAULT_FALLBACK_DB_URL)
        logger.warning("Using fallback database engine at %s", _describe_database_target(_DEFAULT_FALLBACK_DB_URL))
    except Exception as _fallback_exc:  # pragma: no cover
        logger.error("Fallback SQLite engine creation failed: %s", _fallback_exc)
        raise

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
