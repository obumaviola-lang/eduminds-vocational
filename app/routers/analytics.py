"""Analytics router — student progress time-series.

GET /api/v1/analytics/progress
  Returns a chronological list of AI-scored events for the current user drawn
  from all grading sources: UserSkillAccess (video assignments), BarbingSubmission,
  CateringSubmission, and TailoringSubmission.
"""

import logging
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/analytics", tags=["Analytics"])


@router.get(
    "/progress",
    response_model=schemas.ProgressResponse,
    summary="Student progress time-series",
)
def get_progress(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return a chronological list of AI-scored events for the authenticated student.

    Each data point carries: ``skill``, ``score`` (1-10 or 0-100 normalised to 0-10),
    ``graded_at`` timestamp, and ``source`` (barbing | catering | tailoring | video).

    Designed to be lightweight — only graded records are returned.
    """
    uid = current_user.id
    points: List[schemas.ProgressDataPoint] = []

    # ── Barbing submissions ──────────────────────────────────────────────────
    barbing_rows = (
        db.query(models.BarbingSubmission)
        .filter(
            models.BarbingSubmission.user_id == uid,
            models.BarbingSubmission.ai_score.isnot(None),
        )
        .order_by(models.BarbingSubmission.created_at.asc())
        .all()
    )
    for row in barbing_rows:
        points.append(
            schemas.ProgressDataPoint(
                skill="Barbing",
                score=row.ai_score,
                graded_at=row.created_at,
                source="barbing",
            )
        )

    # ── Catering submissions ─────────────────────────────────────────────────
    catering_rows = (
        db.query(models.CateringSubmission)
        .filter(
            models.CateringSubmission.user_id == uid,
            models.CateringSubmission.ai_score.isnot(None),
        )
        .order_by(models.CateringSubmission.created_at.asc())
        .all()
    )
    for row in catering_rows:
        points.append(
            schemas.ProgressDataPoint(
                skill="Catering",
                score=row.ai_score,
                graded_at=row.created_at,
                source="catering",
            )
        )

    # ── Tailoring submissions ────────────────────────────────────────────────
    tailoring_rows = (
        db.query(models.TailoringSubmission)
        .filter(
            models.TailoringSubmission.user_id == uid,
            models.TailoringSubmission.ai_score.isnot(None),
        )
        .order_by(models.TailoringSubmission.created_at.asc())
        .all()
    )
    for row in tailoring_rows:
        points.append(
            schemas.ProgressDataPoint(
                skill="Tailoring",
                score=row.ai_score,
                graded_at=row.created_at,
                source="tailoring",
            )
        )

    # ── Video assignment grades ──────────────────────────────────────────────
    video_rows = (
        db.query(models.UserSkillAccess)
        .join(models.Skill, models.UserSkillAccess.skill_id == models.Skill.id)
        .filter(
            models.UserSkillAccess.user_id == uid,
            models.UserSkillAccess.ai_score.isnot(None),
            models.UserSkillAccess.graded_at.isnot(None),
        )
        .order_by(models.UserSkillAccess.graded_at.asc())
        .all()
    )
    # Normalise 0-100 video score to 0-10 scale for consistency with other tracks.
    # Video assignment scores are stored 0-100 (AI percentage), while barbing/catering/
    # tailoring scores are 1-10 from Gemini's structured output.
    _VIDEO_SCORE_SCALE = 10
    for row in video_rows:
        normalised = round((row.ai_score / _VIDEO_SCORE_SCALE), 1) if row.ai_score > _VIDEO_SCORE_SCALE else row.ai_score
        points.append(
            schemas.ProgressDataPoint(
                skill=row.skill.name if row.skill else "Video Assignment",
                score=normalised,
                graded_at=row.graded_at,
                source="video",
            )
        )

    # Sort all points chronologically
    points.sort(key=lambda p: p.graded_at)

    return schemas.ProgressResponse(data=points)
