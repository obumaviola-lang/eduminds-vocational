"""
Database initialisation script.

Usage (from repository root):
    python backend/scripts/init_db.py

Environment variables:
    DATABASE_URL        - required; SQLAlchemy-compatible connection string
    SECRET_KEY          - required; used by the auth module
    ADMIN_EMAIL         - email for the admin user to seed (default: obuma@eduminds.com)
    ADMIN_USERNAME      - username for the admin user to seed (default: obuma)
    ADMIN_PASSWORD      - password for the admin user; if absent the seed step is
                          skipped with a warning (DEV_USER_PASSWORD accepted as alias)
"""

import logging
import os
import sys

# Allow imports from the project root regardless of working directory.
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from app.auth import get_password_hash
from app.database import SessionLocal, get_engine
from app import models

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


def create_tables() -> None:
    """Create all SQLAlchemy-managed tables if they do not already exist."""
    logger.info("Creating database tables...")
    models.Base.metadata.create_all(bind=get_engine())
    logger.info("Database tables are up to date.")


def seed_admin_user() -> None:
    """
    Ensure the admin user exists.

    Reads credentials from ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_USERNAME
    environment variables so that secrets are never embedded in source code.
    Falls back to DEV_USER_PASSWORD / obuma@eduminds.com for backwards
    compatibility with existing deployments.

    If none of the variables are set the function logs a warning and returns
    without making any changes.
    """
    admin_email = (os.getenv("ADMIN_EMAIL") or "obuma@eduminds.com").lower().strip()
    admin_username = (os.getenv("ADMIN_USERNAME") or "obuma").lower().strip()
    admin_password_env = os.getenv("ADMIN_PASSWORD")
    dev_password_env = os.getenv("DEV_USER_PASSWORD")
    password = admin_password_env if admin_password_env is not None else dev_password_env

    if not password:
        logger.warning(
            "ADMIN_PASSWORD (and DEV_USER_PASSWORD) are not set; "
            "skipping admin-user seed for %s.",
            admin_email,
        )
        return

    # Ensure SessionLocal has an active engine bind before opening a session.
    get_engine()
    db = SessionLocal()
    try:
        existing = (
            db.query(models.User).filter(models.User.email == admin_email).first()
            or db.query(models.User).filter(models.User.username == admin_username).first()
        )
        if existing:
            # Always sync the password hash so that rotating ADMIN_PASSWORD in
            # GitHub Secrets takes effect on the next deployment rather than
            # leaving a stale hash that causes "Invalid credentials".
            try:
                existing.hashed_password = get_password_hash(password)
                existing.is_admin = True
                existing.role = "admin"
                db.commit()
                logger.info("Admin user %s password and role synced.", existing.email)
            except Exception:
                db.rollback()
                logger.exception("Failed to sync admin user %s.", existing.email)
                raise
            return

        user = models.User(
            username=admin_username,
            email=admin_email,
            hashed_password=get_password_hash(password),
            is_admin=True,
            role="admin",
        )
        db.add(user)
        db.commit()
        logger.info("Admin user %s created successfully.", admin_email)
    except Exception:
        db.rollback()
        logger.exception("Failed to seed admin user %s.", admin_email)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    create_tables()
    seed_admin_user()
