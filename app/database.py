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
    logger.warning(
        "Database engine creation failed — container will start without a DB connection. "
        "DB-dependent routes will error until connectivity is restored. Error: %s",
        _engine_exc,
    )
    # Create a minimal engine so imports succeed; actual connections will fail at request time.
    from sqlalchemy import create_engine as _ce
    engine = _ce(DATABASE_URL, pool_pre_ping=True)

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