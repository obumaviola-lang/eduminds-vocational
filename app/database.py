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

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    pool_pre_ping=True,
    pool_recycle=3600,
)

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