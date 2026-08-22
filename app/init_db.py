"""
app/init_db.py

Database initialization and startup routine for EduMinds:
- Initializes database schema using SQLAlchemy Base metadata.
- Finds any user with email 'obumaebema@gmail.com' (or username 'obumaniebisu')
  and ensures their role is set to 'owner' and is_admin is set to True.
- Automatically seeds the owner account if not found.
"""

import logging
from sqlalchemy.orm import Session
from app import database, models

logger = logging.getLogger(__name__)


def init_db(session: Session = None):
    """Ensure database schema is created, migrated, and owner user privileges are set."""
    engine = database.get_engine()
    database.upgrade_database_schema(engine)
    return database.ensure_owner_user(session=session)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    logger.info("Initializing EduMinds database tables and owner account...")
    init_db()
    logger.info("Database initialization completed successfully.")
