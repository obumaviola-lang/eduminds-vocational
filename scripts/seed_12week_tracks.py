#!/usr/bin/env python3
"""
seed_12week_tracks.py

Ensure the 5 featured vocational tracks exist in the vocational_skills table.
These are the tracks that have 12-week roadmaps and Bayelsa Industry Insights.

Usage:
    python scripts/seed_12week_tracks.py
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import SessionLocal
from app.models import VocationalSkill

FEATURED_TRACKS = [
    {"title": "Marine Engine Repair", "category": "Technical"},
    {"title": "Sustainable Aquaculture & Fish Farming", "category": "Agriculture"},
    {"title": "Welding & Industrial Fabrications", "category": "Technical"},
    {"title": "Plumbing & Irrigation Systems", "category": "Technical"},
    {"title": "Modern Carpentry & Furniture Joinery", "category": "Vocational"},
]

def seed():
    db = SessionLocal()
    try:
        created = 0
        skipped = 0
        for track in FEATURED_TRACKS:
            existing = db.query(VocationalSkill).filter(
                VocationalSkill.title == track["title"]
            ).first()
            if existing:
                print(f"⚠️  Already exists: '{track['title']}'")
                skipped += 1
            else:
                skill = VocationalSkill(
                    title=track["title"],
                    category=track["category"],
                    bayelsa_focus=True,
                )
                db.add(skill)
                print(f"✓ Created: '{track['title']}'")
                created += 1
        db.commit()
        print(f"\nDone — {created} created, {skipped} skipped.")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
