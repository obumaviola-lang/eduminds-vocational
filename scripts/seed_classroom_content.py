#!/usr/bin/env python3
"""
seed_classroom_content.py

Seeds the first 3 weeks of classroom content (VideoChapters with reading
material and safety checklists) for the three featured vocational tracks:

  - Welding & Industrial Fabrication
  - Marine Engine Repair
  - Sustainable Aquaculture

Run from the repository root:
  python scripts/seed_classroom_content.py

Uses upsert logic — safe to run multiple times.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

# Import the seed data and logic from main.py to keep a single source of truth
from app.database import SessionLocal
from app.main import _CLASSROOM_SEED
from app import models


def seed_classroom(db) -> None:
    results = []

    for track_seed in _CLASSROOM_SEED:
        keywords = track_seed["track_keywords"]
        skill = None
        for kw in keywords:
            skill = (
                db.query(models.VocationalSkill)
                .filter(models.VocationalSkill.title.ilike(f"%{kw}%"))
                .first()
            )
            if skill:
                break

        if not skill:
            print(f"⚠️  Skipped — no VocationalSkill found matching: {keywords}")
            continue

        for week_data in track_seed["weeks"]:
            week_num = week_data["week"]
            existing = (
                db.query(models.VideoChapter)
                .filter(
                    models.VideoChapter.vocational_skill_id == skill.id,
                    models.VideoChapter.week_number == week_num,
                )
                .first()
            )

            if existing:
                updated = False
                if not existing.reading_material:
                    existing.reading_material = week_data["reading_material"]
                    updated = True
                if not existing.video_url:
                    existing.video_url = week_data["video_url"]
                    updated = True
                db.flush()
                if not existing.checklist_items:
                    for ci in week_data["checklist_items"]:
                        db.add(models.ChecklistItem(
                            chapter_id=existing.id,
                            text=ci["text"],
                            order_index=ci["order_index"],
                        ))
                    updated = True
                status = "updated" if updated else "already complete"
                results.append((skill.title, week_num, status))
            else:
                chapter = models.VideoChapter(
                    vocational_skill_id=skill.id,
                    title=week_data["title"],
                    week_number=week_num,
                    video_url=week_data["video_url"],
                    reading_material=week_data["reading_material"],
                    start_time=0.0,
                    order_index=week_num - 1,
                )
                db.add(chapter)
                db.flush()
                for ci in week_data["checklist_items"]:
                    db.add(models.ChecklistItem(
                        chapter_id=chapter.id,
                        text=ci["text"],
                        order_index=ci["order_index"],
                    ))
                results.append((skill.title, week_num, "created"))

    db.commit()

    print(f"\n{'='*60}")
    print("Classroom content seed complete")
    print(f"{'='*60}")
    for track, week, status in results:
        icon = "✓" if status in ("created", "updated") else "⚠️ "
        print(f"  {icon}  {track} — Week {week}: {status}")
    print(f"{'='*60}\n")


if __name__ == "__main__":
    db = SessionLocal()
    try:
        seed_classroom(db)
    finally:
        db.close()
