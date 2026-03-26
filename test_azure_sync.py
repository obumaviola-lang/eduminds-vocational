import os
import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import Column, Integer, String
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

# 1. Load your Azure Credentials
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

# 2. Setup the Engine with a longer timeout to prevent 'HYT00' errors
# connect_args={"timeout": 30} tells the driver to wait 30 seconds for Azure
engine = create_engine(
    DATABASE_URL, 
    connect_args={"timeout": 30},
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# 3. Define the User model for the test
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100))
    email = Column(String(150), unique=True)

def run_sync_test():
    logger.info("🚀 Starting Azure SQL Sync Test...")
    db = SessionLocal()
    try:
        # STEP 1: Test Connection
        db.execute(text("SELECT 1"))
        logger.info("✅ Connection Linked: Azure SQL is reachable.")

        # STEP 2: Find a user to update
        user = db.query(User).first()
        if not user:
            logger.error("❌ No users found. Go to /docs and register a user first!")
            return

        logger.info(f"Current User in DB: {user.username} ({user.email})")

        # STEP 3: Perform the "Settings" Update
        new_name = "EduMinds_Admin_Verified"
        logger.info(f"🔄 Syncing '{new_name}' to Azure...")
        
        user.username = new_name
        db.commit()
        db.refresh(user)

        # STEP 4: Final Check
        if user.username == new_name:
            logger.info(f"🎉 SUCCESS! Azure SQL has been updated and synced.")
        else:
            logger.warning("⚠️ Logic Error: Data did not save correctly.")

    except Exception as e:
        logger.error(f"❌ Connection Failed: {e}")
        logger.info("\n💡 TIP: Check your Azure Firewall. Ensure 'Allow Azure Services' is ON.")
    finally:
        db.close()

if __name__ == "__main__":
    run_sync_test()