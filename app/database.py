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


def _normalize_sqlite_url(url: str) -> str:
    """Normalize relative SQLite URL to an absolute path rooted at the project directory."""
    if url.startswith("sqlite:///") and url != "sqlite:///:memory:":
        raw_path = url[len("sqlite:///"):]
        # Check if already an absolute Windows path (e.g. C:/...) or absolute Unix path (/...)
        if not (len(raw_path) > 2 and raw_path[1] == ":") and not raw_path.startswith("/"):
            project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
            abs_path = os.path.abspath(os.path.join(project_root, raw_path))
            return f"sqlite:///{abs_path.replace(os.sep, '/')}"
    return url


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

    return _normalize_sqlite_url(database_url)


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
            try:
                upgrade_database_schema(_engine)
            except Exception as _mig_exc:
                logger.warning("Initial schema auto-migration deferred: %s", _mig_exc)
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
                try:
                    upgrade_database_schema(_engine)
                except Exception as _mig_fallback_exc:
                    logger.warning("Fallback schema auto-migration deferred: %s", _mig_fallback_exc)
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


def upgrade_database_schema(engine_instance=None) -> None:
    """Inspect and automatically migrate missing tables and columns in the target database.
    
    Ensures that existing local database files (such as sql_app.db, fallback SQLite, or PostgreSQL)
    are smoothly upgraded when new fields are added to SQLAlchemy models (such as users.xp, users.level,
    users.streak_days, users.gamification_badges, users.is_verified, etc.) without throwing
    OperationalErrors or requiring manual database resets.
    """
    from sqlalchemy import inspect, text

    if engine_instance is None:
        engine_instance = get_engine()

    try:
        # 1. Create any brand new tables that don't exist yet
        Base.metadata.create_all(bind=engine_instance)

        # 2. Inspect existing tables and dynamically add missing columns
        inspector = inspect(engine_instance)
        existing_table_names = set(inspector.get_table_names())

        with engine_instance.connect() as conn:
            for table_name, table in Base.metadata.tables.items():
                if table_name not in existing_table_names:
                    continue

                try:
                    existing_columns = {c["name"].lower() for c in inspector.get_columns(table_name)}
                except Exception as insp_exc:
                    logger.debug("Failed to inspect columns for table '%s': %s", table_name, insp_exc)
                    continue

                for col in table.columns:
                    col_name = col.name
                    if col_name.lower() in existing_columns:
                        continue

                    # Compile SQL column type
                    try:
                        col_type_str = str(col.type.compile(dialect=engine_instance.dialect))
                    except Exception:
                        col_type_str = "TEXT"

                    # Determine safe default clause
                    default_clause = ""
                    if col.server_default is not None:
                        arg_val = getattr(col.server_default, "arg", None)
                        raw_default = arg_val.text if hasattr(arg_val, "text") else arg_val
                        if raw_default is not None:
                            raw_str = str(raw_default).strip()
                            upper_raw = raw_str.upper()
                            is_sql_literal = (
                                (raw_str.startswith("'") and raw_str.endswith("'"))
                                or upper_raw in {"TRUE", "FALSE", "NULL", "CURRENT_TIMESTAMP", "NOW()"}
                                or raw_str.endswith("()")
                                or raw_str.replace(".", "", 1).lstrip("-").isdigit()
                            )
                            if is_sql_literal:
                                default_clause = f" DEFAULT {raw_str}"
                            else:
                                escaped = raw_str.replace("'", "''")
                                default_clause = f" DEFAULT '{escaped}'"
                    elif col.default is not None and getattr(col.default, "is_scalar", False):
                        val = col.default.arg
                        if isinstance(val, bool):
                            default_clause = " DEFAULT 1" if val else " DEFAULT 0"
                        elif isinstance(val, (int, float)):
                            default_clause = f" DEFAULT {val}"
                        elif isinstance(val, str):
                            default_clause = f" DEFAULT '{val}'"
                    elif not col.nullable:
                        upper_type = col_type_str.upper()
                        if "INT" in upper_type:
                            default_clause = " DEFAULT 0"
                        elif "BOOL" in upper_type:
                            default_clause = " DEFAULT 0"
                        elif "FLOAT" in upper_type or "REAL" in upper_type or "NUMERIC" in upper_type:
                            default_clause = " DEFAULT 0.0"
                        else:
                            default_clause = " DEFAULT ''"

                    alter_stmt = f'ALTER TABLE "{table_name}" ADD COLUMN "{col_name}" {col_type_str}{default_clause}'
                    logger.info("[SCHEMA-AUTO-MIGRATE] Adding missing column: %s", alter_stmt)
                    try:
                        conn.execute(text(alter_stmt))
                        conn.commit()
                        logger.info("[SCHEMA-AUTO-MIGRATE] Successfully added column '%s.%s'", table_name, col_name)
                    except Exception as col_add_exc:
                        conn.rollback()
                        logger.warning("[SCHEMA-AUTO-MIGRATE] Could not add column '%s.%s': %s", table_name, col_name, col_add_exc)

        # Automatically sanitize any legacy stored VideoChapter titles, Naira pricing sentences, and raw Markdown tokens
        try:
            from app.routers.chapters import sanitize_stored_database_chapters
            sanitize_stored_database_chapters()
        except Exception as clean_exc:
            logger.debug("[SCHEMA-AUTO-MIGRATE] Chapter text cleanup skipped: %s", clean_exc)

    except Exception as exc:
        logger.warning("[SCHEMA-AUTO-MIGRATE] Schema auto-upgrade encountered a non-fatal error: %s", exc)


def get_db():
    db = get_session()
    try:
        yield db
    finally:
        db.close()


def ensure_owner_user(session=None):
    """Ensure platform owner account (email 'obumaebema@gmail.com' or username 'obumaniebisu')
    exists with role='owner' and is_admin=True.

    If no matching owner user exists, seeds the account with password 'Obuma123@@@%'.
    """
    from app import models, auth
    from sqlalchemy import func

    close_session = False
    if session is None:
        session = get_session()
        close_session = True

    try:
        # Guarantee schema is upgraded before attempting User queries
        try:
            upgrade_database_schema(session.bind)
        except Exception:
            pass

        from app.auth_utils import OWNER_USERNAMES, OWNER_EMAILS
        owner_password = "Obuma123@@@%"

        users = (
            session.query(models.User)
            .filter(
                func.lower(models.User.username).in_([u.lower() for u in OWNER_USERNAMES])
                | func.lower(models.User.email).in_([e.lower() for e in OWNER_EMAILS])
                | (models.User.role == "owner")
            )
            .all()
        )

        if not users:
            logger.info("[DATABASE-INIT] Seeding owner user 'obumaniebisu' (obumaebema@gmail.com)...")
            hashed_pwd = auth.get_password_hash(owner_password)
            user = models.User(
                username="obumaniebisu",
                email="obumaebema@gmail.com",
                hashed_password=hashed_pwd,
                surname="Obuma",
                other_names="Ni-ebisu",
                full_name="Obuma Ni-ebisu",
                role="owner",
                is_admin=True,
                is_verified=True,
            )
            session.add(user)
            session.commit()
            session.refresh(user)
            logger.info(
                "[DATABASE-INIT] Owner user '%s' (%s) seeded successfully with role='owner', is_admin=True",
                user.username,
                user.email,
            )
            return user
        else:
            primary_user = None
            for user in users:
                updated = False
                if user.role != "owner":
                    user.role = "owner"
                    updated = True
                if not user.is_admin:
                    user.is_admin = True
                    updated = True
                if not user.is_verified:
                    user.is_verified = True
                    updated = True
                if (user.username or "").strip().lower() == "obumaniebisu":
                    if not (user.surname or "").strip():
                        user.surname = "Obuma"
                        updated = True
                    if not (user.other_names or "").strip():
                        user.other_names = "Ni-ebisu"
                        updated = True
                    if not (user.full_name or "").strip():
                        user.full_name = "Obuma Ni-ebisu"
                        updated = True
                if updated:
                    session.commit()
                    session.refresh(user)
                    logger.info(
                        "[DATABASE-INIT] Owner user '%s' (%s) updated: role='owner', is_admin=True, is_verified=True",
                        user.username,
                        user.email,
                    )
                else:
                    logger.info(
                        "[DATABASE-INIT] Owner user '%s' (%s) is up to date (role='owner', is_admin=True)",
                        user.username,
                        user.email,
                    )
                # Prioritize obumaebema@gmail.com or obumaniebisu as the primary return object
                if user.email and user.email.lower() == "obumaebema@gmail.com":
                    primary_user = user
                elif not primary_user:
                    primary_user = user
            return primary_user
    except Exception as exc:
        session.rollback()
        logger.exception("[DATABASE-INIT] Error ensuring owner user: %s", exc)
        raise
    finally:
        if close_session:
            session.close()

