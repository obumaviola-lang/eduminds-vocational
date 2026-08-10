"""
Track-slug handbook endpoints for EduMinds.

Provides `GET /api/v1/tracks/{track_slug}/handbook.pdf` which returns a
downloadable, offline-friendly PDF practical handbook for a vocational track.

The track slug is resolved against the `VocationalSkill` table (falling back to
the static 12-week roadmap JSON when no DB row exists yet) so the endpoint
works even before the background seeder has populated the curriculum matrices.
"""

import json
import logging
import os
from typing import Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app import models
from app.database import get_db
from app.services.pdf_generator import build_track_handbook_pdf

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/tracks", tags=["Handbooks"])

# ── Static route map: slug → (title, category) ───────────────────────────────
# Used as a fallback when the DB has not yet been seeded, and to normalise the
# human-readable title/category for each slug.
TRACK_META: Dict[str, Dict[str, str]] = {
    "marine-engine": {"title": "Marine Engine Repair", "category": "Technical"},
    "aquaculture": {"title": "Sustainable Aquaculture", "category": "Agriculture"},
    "welding": {"title": "Welding", "category": "Technical"},
    "modern-grooming": {"title": "Modern Grooming & Professional Barber Arts", "category": "Personal Services"},
    "general": {"title": "General Vocational Skills", "category": "General"},
}

# ── Online field-guide content (also embedded in the mobile app for offline use)
# Each card is a compact, actionable checklist a student can consult on the job.
TRACK_FIELD_GUIDES: Dict[str, Dict[str, object]] = {
    "marine-engine": {
        "id": "marine-field",
        "title": "Field Reference Card: Pre-Start Inspection",
        "description": "Pocket checklist for battery, fuel, oil, and cooling checks.",
        "steps": [
            "Battery: confirm charge and secure terminals; disconnect negative before work.",
            "Fuel: check tank level, shut-off valve closed, and lines free of leaks.",
            "Oil: verify level with dipstick; top up 2-stroke mix if required.",
            "Cooling: confirm water intake is clear and tell-tale streams.",
            "Belts & fittings: inspect throttle cable and drive belt tension.",
        ],
    },
    "aquaculture": {
        "id": "aqua-field",
        "title": "Water Quality Field Card",
        "description": "pH, DO, ammonia, and temperature ranges for catfish & tilapia.",
        "steps": [
            "Temperature: 25–30 °C for optimal catfish growth.",
            "pH: maintain 6.5–8.0; test twice daily.",
            "Dissolved oxygen: keep above 5 mg/L with aeration.",
            "Ammonia (NH₃): keep below 0.02 mg/L — do partial water changes.",
            "Turbidity: keep below 30 NTU to avoid stressing fish.",
        ],
    },
    "welding": {
        "id": "welding-field",
        "title": "Welding Safety Field Card",
        "description": "PPE and workspace safety checklist for reliable execution.",
        "steps": [
            "Helmet: auto-darkening shade 9–13 for SMAW.",
            "Gloves: flame-resistant leather, no synthetic fibres.",
            "Protection: FR apron/coverall, steel-toed boots, ear protection.",
            "Ventilation: confirm at least 10 ACH before starting.",
            "Housekeeping: clear flammables, secure earth clamp near weld zone.",
        ],
    },
    "modern-grooming": {
        "id": "grooming-field",
        "title": "Client Consultation Field Card",
        "description": "Pocket checklist for scalp prep, sanitation, and finishing.",
        "steps": [
            "Consultation: confirm cut style, fade height, and aftercare budget.",
            "Sanitation: sanitise tools and workspace; wash hands before touching hair.",
            "Prep: section hair, apply holding agent, and confirm clipper guard.",
            "Execution: work centre-out for symmetry; check both sides as you go.",
            "Finish: toner, balm, and a final mirror check with the client.",
        ],
    },
    "general": {
        "id": "general-field",
        "title": "Start-a-Business Field Card",
        "description": "Pocket checklist for pricing, budgeting, and client records.",
        "steps": [
            "Pricing: research local rates and set a profitable daily price.",
            "Budget: track startup costs, tools, materials, and savings.",
            "Brand: define your service name, logo, and phone/WhatsApp line.",
            "Records: keep a simple ledger of clients, jobs, and payments.",
            "Growth: reinvest a share of profit into better tools and training.",
        ],
    },
}

# Map slug → roadmap key in the static JSON file (when present).
_SLUG_TO_ROADMAP_KEY: Dict[str, str] = {
    "marine-engine": "marine",
    "aquaculture": "aquaculture",
    "welding": "welding",
    "modern-grooming": "barbing",
}

_ROADMAPS_PATH = os.path.join(
    os.path.dirname(__file__), "..", "data", "twelve_week_roadmaps.json"
)


def _load_static_roadmap(slug: str) -> Optional[dict]:
    """Load the static 12-week roadmap payload for a slug (if any)."""
    key = _SLUG_TO_ROADMAP_KEY.get(slug)
    if not key:
        return None
    try:
        with open(_ROADMAPS_PATH, "r", encoding="utf-8") as fh:
            data = json.load(fh)
    except (OSError, json.JSONDecodeError) as exc:
        logger.warning("Failed to load static roadmaps: %s", exc)
        return None
    return data.get(key)


def _resolve_track(db: Session, slug: str) -> Optional[models.VocationalSkill]:
    """Find a VocationalSkill row by matching the slug against its title."""
    meta = TRACK_META.get(slug)
    if not meta:
        return None
    # Try an exact title match first, then a lenient keyword match.
    title = meta["title"]
    skill = (
        db.query(models.VocationalSkill)
        .filter(models.VocationalSkill.title == title)
        .first()
    )
    if skill:
        return skill
    first_word = title.lower().split()[0]
    return (
        db.query(models.VocationalSkill)
        .filter(models.VocationalSkill.title.ilike(f"%{first_word}%"))
        .first()
    )


def _roadmap_payload_for_slug(db: Session, slug: str) -> dict:
    """Return roadmap data (weeks + insights) for a slug.

    Prefers the DB-backed CurriculumMatrix when available, otherwise falls back
    to the static 12-week roadmap JSON so the endpoint always returns content.
    """
    skill = _resolve_track(db, slug)
    if skill:
        matrix = (
            db.query(models.CurriculumMatrix)
            .filter(models.CurriculumMatrix.vocational_skill_id == skill.id)
            .order_by(models.CurriculumMatrix.updated_at.desc(), models.CurriculumMatrix.id.desc())
            .first()
        )
        if matrix and matrix.weeks:
            weeks = []
            for week_row in sorted(matrix.weeks, key=lambda r: r.week_number):
                def _parse_list(value: str) -> list:
                    try:
                        loaded = json.loads(value)
                        return loaded if isinstance(loaded, list) else []
                    except (json.JSONDecodeError, TypeError):
                        return []

                weeks.append(
                    {
                        "week": week_row.week_number,
                        "title": week_row.title,
                        "objectives": _parse_list(week_row.objectives_json),
                        "activities": _parse_list(week_row.activities_json),
                        "resource": week_row.resource,
                        "bayelsa_insight": week_row.bayelsa_insight,
                    }
                )
            insights = [
                row.insight
                for row in sorted(matrix.insights, key=lambda r: r.order_index)
            ]
            return {"weeks": weeks, "bayelsa_insights": insights}

    static = _load_static_roadmap(slug)
    if static:
        return static

    # Last-resort fallback: build a minimal single-week handbook so the
    # endpoint never 500s for a valid slug.
    return {
        "weeks": [
            {
                "week": 1,
                "title": "Foundations & Safety",
                "objectives": [
                    "Understand the core concepts of this trade.",
                    "Identify key tools and safety requirements.",
                ],
                "activities": [
                    "Complete the safety orientation.",
                    "Practise the foundational techniques.",
                ],
                "resource": "EduMinds Starter Guide",
                "bayelsa_insight": "Bayelsa's vocational economy rewards hands-on, reliable practitioners.",
            }
        ],
        "bayelsa_insights": [
            "Practical skills and consistency unlock steady income across Bayelsa.",
        ],
    }


def _reading_by_week(db: Session, slug: str) -> Dict[int, str]:
    """Fetch per-week reading material from VideoChapter rows (if any)."""
    skill = _resolve_track(db, slug)
    if not skill:
        return {}
    chapters = (
        db.query(models.VideoChapter)
        .filter(models.VideoChapter.vocational_skill_id == skill.id)
        .all()
    )
    return {
        ch.week_number: ch.reading_material
        for ch in chapters
        if ch.week_number is not None and ch.reading_material
    }


@router.get(
    "/{track_slug}/handbook.pdf",
    summary="Download a practical handbook PDF for a track",
    description=(
        "Returns a compact, offline-friendly PDF practical handbook for the "
        "given vocational track slug. Handbooks contain week-by-week learning "
        "objectives, hands-on activities with checklists, field reading "
        "material, and Bayelsa industry insights — designed for low-bandwidth "
        "downloads on laptops and mobile devices."
    ),
)
def download_track_handbook(
    track_slug: str,
    db: Session = Depends(get_db),
) -> StreamingResponse:
    """Generate and stream a track handbook PDF."""
    meta = TRACK_META.get(track_slug)
    if not meta:
        raise HTTPException(
            status_code=404,
            detail=(
                f"Unknown track slug '{track_slug}'. "
                "Valid slugs: marine-engine, aquaculture, welding, modern-grooming, general."
            ),
        )

    roadmap_data = _roadmap_payload_for_slug(db, track_slug)
    reading_by_week = _reading_by_week(db, track_slug)

    try:
        buffer, filename = build_track_handbook_pdf(
            track_slug=track_slug,
            track_title=meta["title"],
            category=meta["category"],
            roadmap_data=roadmap_data,
            reading_by_week=reading_by_week,
        )
    except Exception as exc:  # pragma: no cover - defensive
        logger.exception("Failed to generate handbook for track '%s'", track_slug)
        raise HTTPException(
            status_code=500,
            detail="Handbook generation failed. Please try again later.",
        ) from exc

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get(
    "/field-guides",
    summary="List all online field-guide cards",
    description=(
        "Returns the lightweight field-guide cards for every vocational track. "
        "The web Resource Hub uses this to render compact, printable checklists "
        "when online; the mobile app additionally bundles the same content "
        "offline for low-connectivity fieldwork."
    ),
)
def list_field_guides() -> dict:
    """Return every field guide (id + metadata) without the full step lists."""
    return {
        "guides": [
            {
                "track_slug": slug,
                "id": data.get("id"),
                "title": data.get("title"),
                "description": data.get("description"),
                "available": True,
            }
            for slug, data in TRACK_FIELD_GUIDES.items()
        ]
    }


@router.get(
    "/{track_slug}/field-guide",
    summary="Get the online field guide for a track",
    description=(
        "Returns the full field-guide card (title, description, and step "
        "checklist) for a given vocational track slug. The web Resource Hub "
        "fetches this when online; the mobile app uses the same content from "
        "its local bundle for offline fieldwork."
    ),
)
def get_field_guide(track_slug: str) -> dict:
    """Return the full field-guide card for a single track slug."""
    if track_slug not in TRACK_META:
        raise HTTPException(
            status_code=404,
            detail=(
                f"Unknown track slug '{track_slug}'. "
                "Valid slugs: marine-engine, aquaculture, welding, modern-grooming, general."
            ),
        )
    guide = TRACK_FIELD_GUIDES.get(track_slug)
    if guide is None:
        raise HTTPException(
            status_code=404,
            detail=f"No field guide available for track '{track_slug}'.",
        )
    return {"track_slug": track_slug, **guide, "available": True}
