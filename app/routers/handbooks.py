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
    "modern-grooming": {"title": "Professional Barbing & Modern Grooming", "category": "Personal Services"},
    "catering": {"title": "Professional Catering & Culinary Arts", "category": "Hospitality"},
    "fashion": {"title": "Tailoring & Fashion Design", "category": "Creative"},
    "solar": {"title": "Solar Power Installation & Maintenance", "category": "Energy"},
    "plumbing": {"title": "Plumbing & Irrigation Systems", "category": "Technical"},
    "general": {"title": "General Vocational Skills", "category": "General"},
}

SLUG_ALIASES: Dict[str, str] = {
    "barbing": "modern-grooming",
    "grooming": "modern-grooming",
    "barbering": "modern-grooming",
    "modern-grooming": "modern-grooming",
    "marine": "marine-engine",
    "marine-engine": "marine-engine",
    "aquaculture": "aquaculture",
    "fish-farming": "aquaculture",
    "welding": "welding",
    "fabrication": "welding",
    "catering": "catering",
    "culinary": "catering",
    "cooking": "catering",
    "sewing": "fashion",
    "tailoring": "fashion",
    "fashion": "fashion",
    "fashion-design": "fashion",
    "solar": "solar",
    "solar-installation": "solar",
    "plumbing": "plumbing",
    "general": "general",
}

# ── Online field-guide content (also embedded in the mobile app for offline use)
# Each card is a compact, actionable checklist a student can consult on the job.
TRACK_FIELD_GUIDES: Dict[str, Dict[str, object]] = {
    "marine-engine": {
        "id": "marine-field",
        "title": "Field Reference Card: Marine Outboard & Pre-Start Inspection",
        "description": "Pocket checklist for battery, fuel, 2-stroke oil mix, cooling stream, and lower unit checks.",
        "steps": [
            "Battery: confirm charge and secure terminals; disconnect negative before work.",
            "Fuel: check tank level, shut-off valve closed, and lines free of leaks.",
            "Oil: verify level with dipstick; top up 50:1 2-stroke TC-W3 mix if required.",
            "Cooling: confirm water intake is clear and tell-tale stream flows strongly.",
            "Belts & fittings: inspect throttle cable and drive belt tension.",
        ],
    },
    "aquaculture": {
        "id": "aqua-field",
        "title": "Field Reference Card: Water Quality & Fish Health Card",
        "description": "pH, DO, ammonia, and temperature ranges for catfish & tilapia culture.",
        "steps": [
            "Temperature: maintain 25–30 °C for optimal catfish growth.",
            "pH: maintain 6.5–8.0; test twice daily before first feeding.",
            "Dissolved oxygen: keep above 5 mg/L with active aeration or paddlewheels.",
            "Ammonia (NH₃): keep below 0.02 mg/L — perform partial water changes if elevated.",
            "Turbidity: keep Secchi disk visibility around 30 cm to avoid stressing fingerlings.",
        ],
    },
    "welding": {
        "id": "welding-field",
        "title": "Field Reference Card: Welding & Hot Work Safety Card",
        "description": "PPE, arc polarity, ground clamp, and workspace ventilation checklist.",
        "steps": [
            "Helmet: auto-darkening shade DIN 10–12 for SMAW stick welding.",
            "Gloves: flame-resistant heavy leather, no synthetic fibres.",
            "Protection: leather apron, steel-toed boots, and ear plugs.",
            "Ground clamp: attach directly to clean bare metal within 2m of weld joint.",
            "Ventilation: ensure adequate air exchange and keep ABC fire extinguisher within reach.",
        ],
    },
    "modern-grooming": {
        "id": "grooming-field",
        "title": "Field Reference Card: Professional Barbing & Sanitation Card",
        "description": "Hospital-grade sterilization, blade alignment, fade guidelines, and straight razor safety.",
        "steps": [
            "Sanitation: 10-minute bactericidal immersion for clippers, shears, and guards between clients.",
            "Lubrication: 5-point clipper blade oiling (1 drop each rail, 3 drops cutting teeth).",
            "Consultation: drape client, evaluate scalp anatomy and growth whorls before cutting.",
            "Fading & Tapering: use scooping wrist motion with proper guard progression (No. 0 to 4).",
            "Razor & Sharps: stretch skin taut with non-dominant hand; dispose of single-use blade immediately in sharps box.",
        ],
    },
    "catering": {
        "id": "catering-field",
        "title": "Field Reference Card: Culinary Sanitation & Food Safety Card",
        "description": "HACCP temperature logs, cross-contamination prevention, knife safety, and plating rules.",
        "steps": [
            "Hand Hygiene: 20-second warm soapy handwash before handling raw or cooked foods.",
            "Cross-Contamination: use separate colour-coded cutting boards (red for meat, green for produce).",
            "Temperature Control: keep cold food below 4°C and hot held foods above 60°C.",
            "Knife Safety: maintain claw grip on food item and hone chef knife angle at 20 degrees.",
            "Plating: wipe all plate rims clean with sanitized single-use cloth before dining room service.",
        ],
    },
    "fashion": {
        "id": "fashion-field",
        "title": "Field Reference Card: Industrial Garment Construction Card",
        "description": "Machine threading, tension balancing, accurate body measurements, and seam allowances.",
        "steps": [
            "Machine Check: verify needle size (Size 14/90 for cotton, Size 16 for denim) and sharp tip.",
            "Tension Calibration: sew scrap fabric swatch to verify balanced upper and lower lockstitch.",
            "Measurement Protocol: keep measuring tape snug without pulling tight over apex, waist, and hips.",
            "Grainline Alignment: align pattern pieces parallel to fabric selvage before cutting.",
            "Ironing & Pressing: press every seam open immediately after stitching before cross-seam assembly.",
        ],
    },
    "solar": {
        "id": "solar-field",
        "title": "Field Reference Card: Solar PV & Inverter Installation Card",
        "description": "DC disconnect safety, battery polarity, MPPT configuration, and grounding protocols.",
        "steps": [
            "Isolation: turn DC isolator switch OFF before connecting or disconnecting PV strings.",
            "Polarity Check: verify positive and negative terminal voltages with calibrated multimeter.",
            "Battery Safety: torque lithium/gel battery lug connections to manufacturer spec.",
            "Inverter Setup: configure charging voltage profiles and battery cutoff thresholds.",
            "Grounding: verify earth rod resistance is below 5 ohms for lightning protection.",
        ],
    },
    "plumbing": {
        "id": "plumbing-field",
        "title": "Field Reference Card: Pipe Fusion & Pressure Testing Card",
        "description": "PPR heat fusion times, solvent cement joints, and hydrostatic testing.",
        "steps": [
            "PPR Fusion: heat welding die to 260°C; adhere strictly to insertion depth and hold times.",
            "Deburring: ream inside pipe edges to remove burrs and prevent turbulence/sediment buildup.",
            "Slope & Fall: maintain 1:50 (2cm per meter) slope on all gravity drainage pipes.",
            "Pressure Test: cap system and test to 10 bar for 30 minutes to check for joint leaks.",
            "Support Brackets: space pipe hangers every 1.0m horizontally and 1.5m vertically.",
        ],
    },
    "general": {
        "id": "general-field",
        "title": "Field Reference Card: SME Vocational Business Starter Card",
        "description": "Pocket checklist for pricing, budgeting, client recordkeeping, and growth.",
        "steps": [
            "Pricing: research local Yenagoa rates and set a transparent, profitable service price.",
            "Budget: track daily material overhead, tool amortisation, and net daily income.",
            "Client Record: maintain simple client cards with contact, preferences, and service history.",
            "Quality Assurance: inspect finished work with the customer before concluding service.",
            "Reinvestment: allocate 15% of profits toward professional tool upgrades and training.",
        ],
    },
}

# Map slug → roadmap key in the static JSON file (when present).
_SLUG_TO_ROADMAP_KEY: Dict[str, str] = {
    "marine-engine": "marine",
    "marine": "marine",
    "aquaculture": "aquaculture",
    "welding": "welding",
    "modern-grooming": "barbing",
    "barbing": "barbing",
    "catering": "catering",
    "fashion": "fashion",
    "sewing": "fashion",
    "tailoring": "fashion",
    "solar": "solar",
    "plumbing": "plumbing",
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
    try:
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
    except Exception as exc:
        logger.warning("Could not resolve track '%s' from database: %s", slug, exc)
        return None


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
    try:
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
    except Exception:
        return {}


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
    normalized_slug = SLUG_ALIASES.get(track_slug.lower().strip(), track_slug.lower().strip())
    meta = TRACK_META.get(normalized_slug)
    if not meta:
        raise HTTPException(
            status_code=404,
            detail=(
                f"Unknown track slug '{track_slug}'. "
                f"Valid slugs: {', '.join(TRACK_META.keys())}."
            ),
        )

    roadmap_data = _roadmap_payload_for_slug(db, normalized_slug)
    reading_by_week = _reading_by_week(db, normalized_slug)

    try:
        buffer, filename = build_track_handbook_pdf(
            track_slug=normalized_slug,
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
    clean_slug = track_slug.lower().strip()
    normalized_slug = SLUG_ALIASES.get(clean_slug, clean_slug)
    
    # Check if direct match or normalized match in TRACK_FIELD_GUIDES
    guide = TRACK_FIELD_GUIDES.get(normalized_slug) or TRACK_FIELD_GUIDES.get(clean_slug)
    
    if guide is None:
        if normalized_slug in TRACK_META:
            meta = TRACK_META[normalized_slug]
            guide = {
                "id": f"{normalized_slug}-field",
                "title": f"Field Reference Card: {meta['title']}",
                "description": f"Standard operational checklist and safety guidelines for {meta['title']}.",
                "steps": [
                    "Sanitation & PPE: Inspect all equipment and verify personal protective gear.",
                    "Workspace Setup: Ensure clean, organized, well-ventilated work environment.",
                    "Standard Operation: Follow manufacturer specs and workshop tolerance parameters.",
                    "Quality Verification: Inspect finished task against professional standards.",
                    "Maintenance & Cleanup: Disinfect, lubricate tools, and record work in shop logbook.",
                ],
            }
        else:
            raise HTTPException(
                status_code=404,
                detail=(
                    f"Unknown track slug '{track_slug}'. "
                    f"Valid slugs: {', '.join(TRACK_META.keys())}."
                ),
            )
            
    return {"track_slug": normalized_slug, **guide, "available": True}


# ── Direct Router without /api/v1 prefix ─────────────────────────────────────
direct_router = APIRouter(prefix="/tracks", tags=["Handbooks Direct"])

direct_router.add_api_route(
    "/{track_slug}/handbook.pdf",
    download_track_handbook,
    methods=["GET"],
    summary="Download a practical handbook PDF for a track (direct)",
    include_in_schema=False,
)
direct_router.add_api_route(
    "/field-guides",
    list_field_guides,
    methods=["GET"],
    summary="List all online field-guide cards (direct)",
    include_in_schema=False,
)
direct_router.add_api_route(
    "/{track_slug}/field-guide",
    get_field_guide,
    methods=["GET"],
    summary="Get the online field guide for a track (direct)",
    include_in_schema=False,
)

