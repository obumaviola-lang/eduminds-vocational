"""Portfolio router — One-Click Professional Portfolio.

Endpoints:
  GET  /api/v1/portfolio/{user_id}        — public; returns best submission per skill
  GET  /api/v1/portfolio/me/certificate   — authenticated; streams a PDF certificate
"""

import logging
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.certificates import generate_student_certificate
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/portfolio", tags=["Portfolio"])


def _mastery_label(avg_score: float) -> str:
    """Map an average 0-10 score to a human-readable mastery level."""
    if avg_score >= 8.5:
        return "Master"
    if avg_score >= 7.0:
        return "Proficient"
    if avg_score >= 5.0:
        return "Developing"
    return "Beginner"


def _build_portfolio(user: models.User, db: Session) -> schemas.PortfolioResponse:
    """Aggregate the highest AI score per skill for *user*."""
    entries: List[schemas.PortfolioEntry] = []

    # Highest graded UserSkillAccess per skill
    graded_accesses = (
        db.query(models.UserSkillAccess)
        .join(models.Skill, models.UserSkillAccess.skill_id == models.Skill.id)
        .filter(
            models.UserSkillAccess.user_id == user.id,
            models.UserSkillAccess.ai_score.isnot(None),
        )
        .order_by(models.UserSkillAccess.ai_score.desc())
        .all()
    )

    # Group by skill — keep only the best score per skill
    seen_skills: dict[int, bool] = {}
    for access in graded_accesses:
        if access.skill_id in seen_skills:
            continue
        seen_skills[access.skill_id] = True
        # Normalise to 0-10 if the stored score is on 0-100 scale
        top_score = access.ai_score
        if top_score and top_score > 10:
            top_score = round(top_score / 10.0, 1)
        entries.append(
            schemas.PortfolioEntry(
                skill_id=access.skill_id,
                skill_name=access.skill.name if access.skill else "Unknown",
                top_score=top_score or 0.0,
                graded_at=access.graded_at,
            )
        )

    # Sort by score descending so best skills appear first
    entries.sort(key=lambda e: e.top_score, reverse=True)

    avg = (sum(e.top_score for e in entries) / len(entries)) if entries else 0.0
    mastery = _mastery_label(avg)

    return schemas.PortfolioResponse(
        user_id=user.id,
        username=user.username,
        entries=entries,
        mastery_level=mastery,
    )


@router.get(
    "/me/certificate",
    summary="Download a PDF mastery certificate for the current user",
    response_class=StreamingResponse,
)
def download_my_certificate(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate and stream a personalised PDF certificate.

    The certificate shows the student's name, mastery level, best skills, and
    an AI-verified score, with a QR code for credential verification.
    """
    portfolio = _build_portfolio(current_user, db)

    if not portfolio.entries:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No graded submissions found. Complete at least one AI-graded practical to earn a certificate.",
        )

    best_skill = portfolio.entries[0].skill_name
    best_score_pct = portfolio.entries[0].top_score * 10  # convert 0-10 → 0-100

    pdf_buffer = generate_student_certificate(
        user_name=current_user.username,
        skill_name=best_skill,
        score=best_score_pct,
        date=datetime.now(tz=timezone.utc),
    )

    filename = f"eduminds_certificate_{current_user.username}.pdf"
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get(
    "/me",
    response_model=schemas.PortfolioResponse,
    summary="Current user's own portfolio (authenticated)",
)
def get_my_portfolio(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the authenticated user's professional portfolio."""
    return _build_portfolio(current_user, db)


@router.get(
    "/{user_id}",
    response_model=schemas.PortfolioResponse,
    summary="Public portfolio for a student",
)
def get_public_portfolio(
    user_id: int,
    db: Session = Depends(get_db),
):
    """Return a student's public professional portfolio — no authentication required.

    Aggregates the highest AI score per skill from ``user_skill_access``.
    """
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    return _build_portfolio(user, db)
