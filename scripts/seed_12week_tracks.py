#!/usr/bin/env python3
"""
seed_12week_tracks.py

Seeds core vocational tracks and injects their 12-week curriculum matrices into
DB-backed tables with localized Bayelsa insights.

Usage:
    python scripts/seed_12week_tracks.py
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import SessionLocal
from app.models import (  # noqa: E402
    CurriculumInsight,
    CurriculumMatrix,
    CurriculumMatrixWeek,
    VocationalSkill,
)

ROADMAP_PATH = Path(__file__).parent.parent / 'app' / 'data' / 'twelve_week_roadmaps.json'

FEATURED_ROADMAPS = {
    'marine': {'title': 'Marine Engine Repair', 'category': 'Technical', 'keywords': ['marine', 'engine']},
    'aquaculture': {'title': 'Sustainable Aquaculture', 'category': 'Agriculture', 'keywords': ['aquaculture', 'fish']},
    'welding': {'title': 'Welding', 'category': 'Technical', 'keywords': ['weld']},
}


def load_roadmaps() -> dict:
    with open(ROADMAP_PATH, 'r', encoding='utf-8') as roadmap_file:
        payload = json.load(roadmap_file)
    if not isinstance(payload, dict):
        raise RuntimeError('Expected twelve_week_roadmaps.json to contain a JSON object')
    return payload


def resolve_skill(db, roadmap_key: str, config: dict) -> VocationalSkill:
    exact = db.query(VocationalSkill).filter(VocationalSkill.title == config['title']).first()
    if exact:
        exact.category = config['category']
        exact.bayelsa_focus = True
        return exact

    for keyword in config['keywords']:
        partial = (
            db.query(VocationalSkill)
            .filter(VocationalSkill.title.ilike(f'%{keyword}%'))
            .first()
        )
        if partial:
            partial.category = config['category']
            partial.bayelsa_focus = True
            return partial

    created = VocationalSkill(
        title=config['title'],
        category=config['category'],
        bayelsa_focus=True,
    )
    db.add(created)
    db.flush()
    print(f"+ Created track for '{roadmap_key}': {created.title}")
    return created


def upsert_matrix(db, skill: VocationalSkill, roadmap_key: str, roadmap_data: dict) -> None:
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
            total_weeks=len(roadmap_data.get('weeks', [])) or 12,
            localized_region='Bayelsa',
        )
        db.add(matrix)
        db.flush()
        print(f"+ Created curriculum matrix: {skill.title} ({roadmap_key})")
    else:
        matrix.track_title = skill.title
        matrix.total_weeks = len(roadmap_data.get('weeks', [])) or 12

    existing_weeks = {week.week_number: week for week in matrix.weeks}
    created_weeks = 0
    updated_weeks = 0

    for week_payload in roadmap_data.get('weeks', []):
        week_number = int(week_payload['week'])
        row = existing_weeks.get(week_number)
        if not row:
            row = CurriculumMatrixWeek(matrix_id=matrix.id, week_number=week_number)
            db.add(row)
            created_weeks += 1
        else:
            updated_weeks += 1

        row.title = str(week_payload.get('title', f'Week {week_number}'))
        row.objectives_json = json.dumps(week_payload.get('objectives', []), ensure_ascii=True)
        row.activities_json = json.dumps(week_payload.get('activities', []), ensure_ascii=True)
        row.resource = str(week_payload.get('resource', ''))
        row.bayelsa_insight = week_payload.get('bayelsa_insight')

    matrix.insights.clear()
    db.flush()
    for index, insight in enumerate(roadmap_data.get('bayelsa_insights', [])):
        matrix.insights.append(CurriculumInsight(order_index=index, insight=str(insight)))

    print(
        f"  - Weeks seeded for '{skill.title}': created={created_weeks}, updated={updated_weeks}, "
        f"insights={len(roadmap_data.get('bayelsa_insights', []))}"
    )


def seed() -> None:
    roadmaps = load_roadmaps()
    db = SessionLocal()

    try:
        for roadmap_key, config in FEATURED_ROADMAPS.items():
            roadmap_data = roadmaps.get(roadmap_key)
            if not roadmap_data:
                print(f"! Skipping '{roadmap_key}' (not found in JSON)")
                continue

            skill = resolve_skill(db, roadmap_key, config)
            upsert_matrix(db, skill, roadmap_key, roadmap_data)

        db.commit()
        print('\nDone: featured 12-week curriculum matrices fully injected.')
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == '__main__':
    seed()
