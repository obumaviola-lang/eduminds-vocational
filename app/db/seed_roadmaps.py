#!/usr/bin/env python3
"""
app/db/seed_roadmaps.py

Idempotent seeder for EduMinds 12-week vocational curriculum roadmaps.

This module reads the static ``app/data/twelve_week_roadmaps.json`` payloads and
upserts their 12-week curriculum into the DB-backed tables:

    VocationalSkill       -> the track row (Bayelsa-focused)
    CurriculumMatrix      -> one matrix per (skill, roadmap_key)
    CurriculumMatrixWeek  -> 12 weekly module rows
    CurriculumInsight     -> localized Bayelsa industry insights
    VideoChapter          -> per-week video markers + reading material
    ChecklistItem         -> chapter checklist items

It is safe to run repeatedly (UPSERT semantics): existing rows are updated in
place and new rows are created only when missing.

Usage:
    python -m app.db.seed_roadmaps
"""

import json
import os
import sys

# Allow running both as ``python -m app.db.seed_roadmaps`` and as a script.
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from app.database import SessionLocal, get_engine  # noqa: E402
from app.models import (  # noqa: E402
    ChecklistItem,
    CurriculumInsight,
    CurriculumMatrix,
    CurriculumMatrixWeek,
    VideoChapter,
    VocationalSkill,
)

# Path to the static 12-week roadmap payload (source of truth).
_ROADMAPS_PATH = os.path.join(
    os.path.dirname(__file__),
    "..",
    "data",
    "twelve_week_roadmaps.json",
)


def _load_roadmaps() -> dict:
    """Load the static 12-week roadmap JSON into a dict keyed by roadmap_key."""
    with open(_ROADMAPS_PATH, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, dict):
        raise RuntimeError("twelve_week_roadmaps.json must contain a JSON object")
    return data


def _normalise_title(title: str) -> str:
    """Return a lowercased, whitespace-normalised title for matching."""
    return " ".join(title.lower().split())


def _resolve_skill(db, config: dict) -> VocationalSkill:
    """Return or create the VocationalSkill row for a track config.

    ``config`` is a dict with ``title``, ``category``, and optional ``keywords``.
    We match by exact title first, then by any supplied keyword substring.
    """
    title = config["title"]
    exact = db.query(VocationalSkill).filter(VocationalSkill.title == title).first()
    if exact:
        exact.category = config.get("category", exact.category)
        exact.bayelsa_focus = True
        return exact

    for keyword in config.get("keywords", []):
        partial = (
            db.query(VocationalSkill)
            .filter(VocationalSkill.title.ilike("%{}%".format(keyword)))
            .first()
        )
        if partial:
            partial.category = config.get("category", partial.category)
            partial.bayelsa_focus = True
            return partial

    created = VocationalSkill(
        title=title,
        category=config.get("category", "General"),
        bayelsa_focus=True,
    )
    db.add(created)
    db.flush()
    print("+ Created track: '{}'".format(created.title))
    return created


def _upsert_matrix(db, skill: VocationalSkill, roadmap_key: str, payload: dict) -> None:
    """Upsert a CurriculumMatrix and its weekly rows + insights for a track."""
    weeks_data = payload.get("weeks", [])
    insights_data = payload.get("bayelsa_insights", [])

    matrix = (
        db.query(CurriculumMatrix)
        .filter(
            CurriculumMatrix.vocational_skill_id == skill.id,
            CurriculumMatrix.roadmap_key == roadmap_key,
        )
        .first()
    )

    if not matrix:
        matrix = CurriculumMatrix(
            vocational_skill_id=skill.id,
            roadmap_key=roadmap_key,
            track_title=skill.title,
            total_weeks=len(weeks_data),
            localized_region="Bayelsa",
        )
        db.add(matrix)
        db.flush()
        print("+ Created curriculum matrix: '{}' ({})".format(skill.title, roadmap_key))
    else:
        matrix.track_title = skill.title
        matrix.total_weeks = len(weeks_data)
        print("~ Updated curriculum matrix: '{}' ({})".format(skill.title, roadmap_key))

    existing_weeks = {w.week_number: w for w in matrix.weeks}
    created_weeks = 0
    updated_weeks = 0

    for entry in weeks_data:
        week_number = int(entry["week"])
        row = existing_weeks.get(week_number)
        if not row:
            row = CurriculumMatrixWeek(matrix_id=matrix.id, week_number=week_number)
            db.add(row)
            created_weeks += 1
        else:
            updated_weeks += 1

        row.title = str(entry.get("title", "Week {}".format(week_number)))
        row.objectives_json = json.dumps(entry.get("objectives", []), ensure_ascii=False)
        row.activities_json = json.dumps(entry.get("activities", []), ensure_ascii=False)
        row.resource = str(entry.get("resource", ""))
        row.bayelsa_insight = entry.get("bayelsa_insight")

    print("   weeks: {} inserted, {} updated".format(created_weeks, updated_weeks))

    # Upsert VideoChapter + ChecklistItem rows derived from each week's
    # video_url, reading_material, and chapter_markers. This wires the
    # Classroom video player, interactive chapter jump markers, and reading
    # module directly to the DB-backed /api/v1/chapters endpoint.
    _upsert_chapters(db, skill.id, weeks_data)

    # Keep insight ordering stable for deterministic API responses.
    matrix.insights.clear()
    db.flush()
    for index, insight in enumerate(insights_data):
        matrix.insights.append(
            CurriculumInsight(
                matrix_id=matrix.id, order_index=index, insight=str(insight)
            )
        )


def _upsert_chapters(db, skill_id: int, weeks_data: list) -> None:
    """Upsert VideoChapter + ChecklistItem rows for a week's video content.

    Each top-level week entry may carry optional ``video_url`` and
    ``reading_material``. When ``chapter_markers`` is present, each marker
    becomes its own VideoChapter row (title, start_time, technical_segment,
    and checklist items). Otherwise a single chapter row is created for the
    week using the week title and a 0.0 start time.

    Idempotent: existing chapters (matched by week_number + title) are updated
    in place and new rows are created only when missing.
    """
    for entry in weeks_data:
        week_number = int(entry["week"])
        week_title = str(entry.get("title", "Week {}".format(week_number)))
        video_url = entry.get("video_url")
        reading_material = entry.get("reading_material")
        markers = entry.get("chapter_markers") or []

        # If the week has explicit markers, create one chapter per marker.
        source_rows = []
        if markers:
            for m in markers:
                source_rows.append(
                    {
                        "title": str(m.get("title", week_title)),
                        "start_time": float(m.get("start_time", 0.0)),
                        "technical_segment": m.get("technical_segment"),
                        "checklist": m.get("checklist_items", []),
                    }
                )
        else:
            source_rows.append(
                {
                    "title": week_title,
                    "start_time": 0.0,
                    "technical_segment": None,
                    "checklist": [],
                }
            )

        for idx, source in enumerate(source_rows):
            chapter = (
                db.query(VideoChapter)
                .filter(
                    VideoChapter.vocational_skill_id == skill_id,
                    VideoChapter.week_number == week_number,
                    VideoChapter.title == source["title"],
                )
                .first()
            )

            if not chapter:
                chapter = VideoChapter(
                    vocational_skill_id=skill_id,
                    title=source["title"],
                    week_number=week_number,
                    video_url=video_url,
                    reading_material=reading_material,
                    start_time=source["start_time"],
                    order_index=week_number * 100 + idx,
                )
                db.add(chapter)
                db.flush()
            else:
                chapter.video_url = video_url or chapter.video_url
                chapter.reading_material = reading_material or chapter.reading_material
                chapter.start_time = source["start_time"]

            # Sync checklist items (replace to keep ordering deterministic).
            existing_items = chapter.checklist_items
            if len(existing_items) != len(source["checklist"]):
                for item in existing_items:
                    db.delete(item)
                db.flush()
                for ci in source["checklist"]:
                    db.add(
                        ChecklistItem(
                            chapter_id=chapter.id,
                            text=str(ci.get("text", "")),
                            order_index=int(ci.get("order_index", 0)),
                        )
                    )


def seed() -> None:
    """Seed every 12-week curriculum roadmap in the static JSON file."""
    get_engine()  # bind SessionLocal to the configured DB engine
    roadmaps = _load_roadmaps()

    # Map roadmap_key -> (skill title, category, keywords) for resolution.
    # Any key not listed here still seeds using a derived title/category.
    track_meta = {
        "marine": {"title": "Marine Engine Repair", "category": "Technical", "keywords": ["marine", "engine"]},
        "aquaculture": {"title": "Sustainable Aquaculture", "category": "Agriculture", "keywords": ["aquaculture", "fish"]},
        "welding": {"title": "Welding & Fabrication", "category": "Technical", "keywords": ["weld"]},
        "plumbing": {"title": "Plumbing & Irrigation Systems", "category": "Technical", "keywords": ["plumb", "irrig"]},
        "carpentry": {"title": "Modern Carpentry & Furniture Joinery", "category": "Vocational", "keywords": ["carp", "furniture", "wood"]},
        "solar": {"title": "Solar Power Installation & Maintenance", "category": "Energy", "keywords": ["solar"]},
        "fashion": {"title": "Tailoring & Fashion Design", "category": "Vocational", "keywords": ["tailor", "garment", "fashion"]},
        "barbing": {"title": "Professional Barbing", "category": "Personal Services", "keywords": ["barb", "groom", "barber"]},
    }

    db = SessionLocal()
    try:
        for roadmap_key, payload in roadmaps.items():
            config = track_meta.get(
                roadmap_key,
                {
                    "title": roadmap_key.replace("-", " ").title(),
                    "category": "General",
                    "keywords": [roadmap_key.lower()],
                },
            )
            skill = _resolve_skill(db, config)
            _upsert_matrix(db, skill, roadmap_key, payload)

        db.commit()
        print("\nDone: 12-week curriculum roadmaps fully seeded into the database.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
