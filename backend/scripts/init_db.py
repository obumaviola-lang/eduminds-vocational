"""
Database initialisation script.

Usage (from repository root):
    python backend/scripts/init_db.py

Environment variables:
    DATABASE_URL        - required; SQLAlchemy-compatible connection string
    SECRET_KEY          - required; used by the auth module
    DEV_USER_PASSWORD   - required to seed the development user; if absent the
                          seed step is skipped with an informational log message
"""

import logging
import os
import sys

# Allow imports from the project root regardless of working directory.
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from app.auth import get_password_hash
from app.database import SessionLocal, engine
from app import models

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


def create_tables() -> None:
    """Create all SQLAlchemy-managed tables if they do not already exist."""
    logger.info("Creating database tables...")
    models.Base.metadata.create_all(bind=engine)
    logger.info("Database tables are up to date.")


def seed_dev_user() -> None:
    """
    Ensure the development user obuma@eduminds.com exists.

    The plain-text password is read from the DEV_USER_PASSWORD environment
    variable so that it is never embedded in source code or printed in logs.
    If the variable is not set the function logs a warning and returns without
    making any changes.
    """
    dev_email = "obuma@eduminds.com"
    dev_username = "obuma"

    password = os.getenv("DEV_USER_PASSWORD")
    if not password:
        logger.warning(
            "DEV_USER_PASSWORD is not set; skipping dev-user seed for %s.",
            dev_email,
        )
        return

    db = SessionLocal()
    try:
        existing = db.query(models.User).filter(models.User.email == dev_email).first()
        if existing:
            logger.info("Dev user %s already exists; no changes made.", dev_email)
            return

        user = models.User(
            username=dev_username,
            email=dev_email,
            hashed_password=get_password_hash(password),
            is_admin=True,
            role="admin",
        )
        db.add(user)
        db.commit()
        logger.info("Dev user %s created successfully.", dev_email)
    except Exception:
        db.rollback()
        logger.exception("Failed to seed dev user %s.", dev_email)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    create_tables()
    seed_dev_user()
