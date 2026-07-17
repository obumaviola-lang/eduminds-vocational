#!/usr/bin/env python3
"""
Database Migration Script for Freemium Model
Adds price_ngn, price_usd, and is_featured columns to the skills table
"""

import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from app.database import SessionLocal

def migrate_database():
    """Apply freemium schema changes to the database"""
    db = SessionLocal()
    
    try:
        print("🔄 Starting database migration for Freemium model...")
        
        # Check if columns already exist
        try:
            db.execute(text("""
                SELECT price_ngn FROM skills LIMIT 1
            """))
            print("✓ Columns already exist. Migration not needed.")
            return True
        except Exception:
            # Columns don't exist, proceed with migration
            pass
        
        # Add new columns to skills table
        migration_sql = [
            """
            ALTER TABLE skills
            ADD price_ngn FLOAT DEFAULT 0.0
            """,
            """
            ALTER TABLE skills
            ADD price_usd FLOAT DEFAULT 0.0
            """,
            """
            ALTER TABLE skills
            ADD is_featured BIT DEFAULT 0
            """
        ]
        
        for sql in migration_sql:
            try:
                db.execute(text(sql))
                print(f"✓ Executed: {sql.strip()[:50]}...")
            except Exception as e:
                print(f"⚠️  Column might already exist: {str(e)[:100]}")
        
        db.commit()
        print("✓ Database migration completed successfully!")
        return True
        
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    success = migrate_database()
    sys.exit(0 if success else 1)
