import os
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine
from app import models, auth
from dotenv import load_dotenv

load_dotenv()

def test_user_update():
    db = SessionLocal()
    try:
        # 1. Find a test user (make sure you've registered one first!)
        test_email = "test@example.com" # Change this to an email you registered
        user = db.query(models.User).filter(models.User.email == test_email).first()

        if not user:
            print(f"❌ User {test_email} not found. Register a user in Swagger first!")
            return

        print(f"Found User: {user.username} | Email: {user.email}")

        # 2. Simulate a "Settings" update
        old_name = user.username
        new_name = "EduMinds_Tester_2026"
        
        print(f"🔄 Updating username from '{old_name}' to '{new_name}'...")
        user.username = new_name
        
        # 3. Commit to Azure SQL
        db.commit()
        db.refresh(user)

        # 4. Final Verification
        if user.username == new_name:
            print(f"✅ SUCCESS: Azure SQL updated! Current username in DB: {user.username}")
        else:
            print("❌ FAILURE: Database did not update.")

    except Exception as e:
        print(f"⚠️ Error during sync test: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    test_user_update()