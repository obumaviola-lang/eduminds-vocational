"""
scripts/seed_canonical_tracks.py

Seed all 9 canonical vocational tracks into the EduMinds database.
"""

import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import get_engine, SessionLocal
from app.models import Base, VocationalSkill
from app.crud import CANONICAL_VOCATIONAL_TRACKS, ensure_canonical_vocational_courses

def main():
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        courses = ensure_canonical_vocational_courses(db)
        print(f"[OK] Total vocational tracks registered in database: {len(courses)}")
        for c in courses:
            print(f"  - ID {c.id}: {c.title} [{c.category}]")
    finally:
        db.close()

if __name__ == "__main__":
    main()
