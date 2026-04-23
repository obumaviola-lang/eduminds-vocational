#!/usr/bin/env python3
"""
Seed EduMinds database with Bayelsa-focused vocational skill tracks.
Uses get-or-create logic to avoid duplicate entries.
"""

import sys
from pathlib import Path

# Add project root to path so app modules resolve correctly
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import SessionLocal
from app.models import VocationalSkill
from sqlalchemy.orm import Session


VOCATIONAL_TRACKS = [
    {"title": "Solar Power Installation & Maintenance", "category": "Energy"},
    {"title": "Industrial Sewing & Fashion Design", "category": "Vocational"},
    {"title": "Professional Catering & Hospitality", "category": "Services"},
    {"title": "Sustainable Aquaculture & Fish Farming", "category": "Agriculture"},
    {"title": "Marine Engine Repair", "category": "Technical"},
    {"title": "Automated Palm Oil Processing", "category": "Agro-Processing"},
    {"title": "Welding & Industrial Fabrications", "category": "Technical"},
    {"title": "Modern Carpentry & Furniture Joinery", "category": "Vocational"},
    {"title": "Plumbing & Irrigation Systems", "category": "Technical"},
    {"title": "Cosmetology & Hair Design", "category": "Vocational"},
]


def seed_vocational_data(db: Session) -> None:
    """Seed the database with Bayelsa vocational skill tracks."""
    created = 0
    skipped = 0

    for track in VOCATIONAL_TRACKS:
        existing = (
            db.query(VocationalSkill)
            .filter(VocationalSkill.title == track["title"])
            .first()
        )

        if existing:
            print(f"⚠️  Already exists, skipping: '{track['title']}'")
            skipped += 1
        else:
            skill = VocationalSkill(
                title=track["title"],
                category=track["category"],
                bayelsa_focus=True,
            )
            db.add(skill)
            print(f"✓ Created: '{track['title']}' [{track['category']}]")
            created += 1

    db.commit()

    print(f"\n{'='*50}")
    print(f"Seeding complete — {created} created, {skipped} skipped.")
    print(f"Total vocational tracks in DB: {db.query(VocationalSkill).count()}")


if __name__ == "__main__":
    db = SessionLocal()
    try:
        seed_vocational_data(db)
    finally:
        db.close()
