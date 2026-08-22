import sys
import os
import logging

# This ensures Python can see the 'app' folder
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import models, auth, database
from app.database import engine

logger = logging.getLogger(__name__)

def create_initial_admin():
    logger.info("Connecting to database...")
    models.Base.metadata.create_all(bind=engine)
    
    db = database.SessionLocal()
    try:
        database.ensure_owner_user(db)
        logger.info("✅ SUCCESS: Owner user 'obumaniebisu' ensured with role='owner' and is_admin=True")

        existing_admin = db.query(models.User).filter(models.User.username == "admin").first()
        
        if not existing_admin:
            logger.info("Creating admin user with email...")
            admin_user = models.User(
                username="admin",
                email="admin@eduminds.com",  # This line fixes the error!
                hashed_password=auth.get_password_hash("admin123"),
                role="admin",
                is_admin=True
            )
            db.add(admin_user)
            db.commit()
            logger.info("✅ SUCCESS: Admin user 'admin' created with password 'admin123'")
        else:
            logger.info("ℹ️ Admin already exists.")
            
    except Exception as e:
        logger.error(f"❌ ERROR: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    create_initial_admin()