#!/usr/bin/env python3
"""
seed_12week_tracks.py

Ensure featured vocational tracks exist and inject full static 12-week roadmap
datasets (including Bayelsa insights) for flagship tracks.

Usage:
    python scripts/seed_12week_tracks.py
"""
import sys
import json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import SessionLocal
from app.models import VocationalSkill, SkillRoadmap

FEATURED_TRACKS = [
    {"title": "Marine Engine Repair", "category": "Technical"},
    {"title": "Sustainable Aquaculture & Fish Farming", "category": "Agriculture"},
    {"title": "Welding & Industrial Fabrications", "category": "Technical"},
    {"title": "Plumbing & Irrigation Systems", "category": "Technical"},
    {"title": "Modern Carpentry & Furniture Joinery", "category": "Vocational"},
]

ROADMAP_DATASET_TARGETS = [
    {
        "slug": "marine",
        "skill_name": "Marine Engine Repair",
        "category": "Technical",
        "title_contains": ["marine", "engine"],
    },
    {
        "slug": "aquaculture",
        "skill_name": "Sustainable Aquaculture",
        "category": "Agriculture",
        "title_contains": ["aquaculture"],
    },
    {
        "slug": "welding",
        "skill_name": "Welding",
        "category": "Technical",
        "title_contains": ["welding"],
    },
]


def _load_twelve_week_data() -> dict:
    data_path = Path(__file__).parent.parent / "app" / "data" / "twelve_week_roadmaps.json"
    if not data_path.exists():
        raise FileNotFoundError(f"12-week dataset not found at {data_path}")
    with data_path.open("r", encoding="utf-8") as f:
        return json.load(f)


def _find_existing_skill(db, title_contains: list[str]):
    for skill in db.query(VocationalSkill).all():
        lowered = (skill.title or "").lower()
        if all(part in lowered for part in title_contains):
            return skill
    return None


def _upsert_roadmap_payload(db, *, skill_name: str, category: str, roadmap_data: dict):
    payload = {
        "skill_name": skill_name,
        "category": category,
        "total_weeks": len(roadmap_data.get("weeks", [])),
        "weeks": roadmap_data.get("weeks", []),
        "bayelsa_insights": roadmap_data.get("bayelsa_insights", []),
        "source": "static_12week_dataset",
    }

    existing = (
        db.query(SkillRoadmap)
        .filter(SkillRoadmap.skill_name == skill_name)
        .order_by(SkillRoadmap.id.desc())
        .first()
    )
    if existing:
        existing.roadmap = json.dumps(payload)
        return "updated"

    db.add(SkillRoadmap(skill_name=skill_name, roadmap=json.dumps(payload)))
    return "created"

def seed():
    roadmap_source = _load_twelve_week_data()
    db = SessionLocal()
    try:
        created = 0
        skipped = 0
        roadmap_created = 0
        roadmap_updated = 0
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

        for target in ROADMAP_DATASET_TARGETS:
            dataset = roadmap_source.get(target["slug"])
            if not dataset:
                print(f"⚠️  Missing dataset slug: '{target['slug']}'")
                continue

            skill = _find_existing_skill(db, target["title_contains"])
            if not skill:
                skill = VocationalSkill(
                    title=target["skill_name"],
                    category=target["category"],
                    bayelsa_focus=True,
                )
                db.add(skill)
                created += 1
                print(f"✓ Created fallback skill for roadmap: '{target['skill_name']}'")

            action = _upsert_roadmap_payload(
                db,
                skill_name=skill.title,
                category=skill.category,
                roadmap_data=dataset,
            )
            if action == "created":
                roadmap_created += 1
                print(f"✓ Roadmap created: '{skill.title}' ({len(dataset.get('weeks', []))} weeks)")
            else:
                roadmap_updated += 1
                print(f"↻ Roadmap updated: '{skill.title}' ({len(dataset.get('weeks', []))} weeks)")

        db.commit()
        print(
            f"\nDone — tracks: {created} created, {skipped} skipped | "
            f"roadmaps: {roadmap_created} created, {roadmap_updated} updated."
        )
    finally:
        db.close()

if __name__ == "__main__":
    seed()
