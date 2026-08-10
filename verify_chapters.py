#!/usr/bin/env python3
"""Verify VideoChapter rows seeded for the modern-grooming (barbing) track."""
import sys, os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.database import SessionLocal, get_engine
from app.models import VocationalSkill, VideoChapter

get_engine()  # bind SessionLocal to the configured DB engine
db = SessionLocal()
try:
    skill = db.query(VocationalSkill).filter(VocationalSkill.title.ilike("%barb%")).first()
    if not skill:
        print("No barbing skill found")
        sys.exit(1)
    print("skill:", skill.id, skill.title)
    chapters = (
        db.query(VideoChapter)
        .filter(VideoChapter.vocational_skill_id == skill.id)
        .order_by(VideoChapter.week_number, VideoChapter.start_time)
        .all()
    )
    print("total chapters:", len(chapters))
    for c in chapters:
        print(
            "  W%d | %-45s | t=%s | url=%s | reading=%s | checks=%d"
            % (
                c.week_number,
                c.title[:45],
                c.start_time,
                bool(c.video_url),
                bool(c.reading_material),
                len(c.checklist_items),
            )
        )
finally:
    db.close()
