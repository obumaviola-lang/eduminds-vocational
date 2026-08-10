import os
import logging
import threading
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# Detect the hosting environment. Aiven/PostgreSQL connections are mandatory on
# Render and Azure; local development may use SQLite as a convenient fallback.
azure_environment = "WEBSITE_HOSTNAME" in os.environ
render_environment = bool(
    os.getenv("RENDER", "").strip().lower() in {"1", "true", "yes", "on"}
    or os.getenv("RENDER_SERVICE_ID")
)

_DEFAULT_FALLBACK_DB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "eduminds_fallback.db")
)
_DEFAULT_FALLBACK_DB_URL = f"sqlite:///{_DEFAULT_FALLBACK_DB_PATH}"
_engine = None
# Deprecated public alias kept for legacy scripts/tests that still import
# `engine` directly; prefer get_engine() in new code.
engine = None
_engine_lock = threading.Lock()
SessionLocal = sessionmaker(autocommit=False, autoflush=False)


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
        # Aiven PostgreSQL (and Azure PostgreSQL Basic1 tier) require SSL on
        # every connection. We enforce `sslmode=require` both in the URL and in
        # connect_args so idle pooled connections never drop to plaintext.
        #
        # `connect_timeout` makes a slow/unreachable DB fail fast instead of
        # hanging the container past the health-probe window.
        #
        # `pool_size`/`max_overflow` keep the connection count modest so the
        # free-tier Aiven service (which allows a limited number of
        # connections) is never exhausted.
        engine_kwargs["pool_size"] = int(os.getenv("DB_POOL_SIZE", "5"))
        engine_kwargs["max_overflow"] = int(os.getenv("DB_MAX_OVERFLOW", "5"))
        engine_kwargs["connect_args"] = {
            "sslmode": "require",
            "connect_timeout": int(os.getenv("DB_CONNECT_TIMEOUT", "10")),
        }

    logger.info("Initializing database engine for %s", _describe_database_target(db_url))
    engine_instance = create_engine(db_url, **engine_kwargs)
    return engine_instance


def _resolve_database_url() -> str:
    database_url = os.getenv("DATABASE_URL", "").strip()
    if not database_url:
        database_url = os.getenv("AIVEN_DATABASE_URL", "").strip()

    if not database_url:
        if azure_environment or render_environment:
            raise RuntimeError(
                "DATABASE_URL environment variable must be set (Aiven/PostgreSQL) "
                "in this environment."
            )
        logger.warning("DATABASE_URL not set; falling back to local SQLite database.")
        return _DEFAULT_FALLBACK_DB_URL

    if (azure_environment or render_environment) and database_url.startswith("sqlite"):
        raise RuntimeError(
            "This runtime requires DATABASE_URL to target PostgreSQL; SQLite is not allowed."
        )

    return database_url


def get_engine():
    global _engine, engine
    with _engine_lock:
        if _engine is not None:
            engine = _engine
            return _engine

        database_url = _resolve_database_url()
        try:
            _engine = _create_engine(database_url)
            engine = _engine
            SessionLocal.configure(bind=_engine)
            logger.info("Database path initialized: %s", _describe_database_target(database_url))
            return _engine
        except Exception as _engine_exc:  # pragma: no cover
            if azure_environment or render_environment:
                logger.error(
                    "Primary database engine creation failed in %s for %s; refusing SQLite fallback. "
                    "Check DATABASE_URL configuration and PostgreSQL connectivity. Error: %s",
                    "Render" if render_environment else "Azure",
                    _describe_database_target(database_url),
                    _engine_exc,
                )
                raise
            try:
                logger.warning(
                    "Primary database engine creation failed for %s. Falling back to local SQLite; "
                    "database-dependent routes may fail until the primary connection is restored. Error: %s",
                    _describe_database_target(database_url),
                    _engine_exc,
                )
                _engine = _create_engine(_DEFAULT_FALLBACK_DB_URL)
                engine = _engine
                SessionLocal.configure(bind=_engine)
                logger.warning("Using fallback database engine at %s", _describe_database_target(_DEFAULT_FALLBACK_DB_URL))
                return _engine
            except Exception as _fallback_exc:  # pragma: no cover
                logger.error("Fallback SQLite engine creation failed: %s", _fallback_exc)
                raise


def _get_session_factory() -> sessionmaker:
    if SessionLocal.kw.get("bind") is None:
        SessionLocal.configure(bind=get_engine())
    return SessionLocal


def get_session():
    return _get_session_factory()()


Base = declarative_base()

# Ensure declarative models are imported so SQLAlchemy registers all table definitions.
try:
    import app.models  # noqa: F401
except ImportError:
    pass


def get_db():
    db = get_session()
    try:
        yield db
    finally:
        db.close()
