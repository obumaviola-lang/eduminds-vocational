import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, func
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/analytics", tags=["Analytics"])


@router.post(
    "/track-event",
    response_model=schemas.StudentAnalyticsOut,
    status_code=status.HTTP_201_CREATED,
    summary="Log a student analytics event",
)
def track_event(
    payload: schemas.StudentAnalyticsCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    track = db.query(models.Skill).filter(models.Skill.id == payload.track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Track not found")

    row = models.StudentAnalytics(
        user_id=current_user.id,
        track_id=payload.track_id,
        week_number=payload.week_number,
        event_type=payload.event_type,
        metric_value=payload.metric_value,
        metadata_json=payload.metadata_json,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get(
    "/overview",
    response_model=schemas.AnalyticsOverviewOut,
    summary="Get analytics overview for authenticated user",
)
def analytics_overview(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    uid = current_user.id

    total_video_events = (
        db.query(func.count(models.StudentAnalytics.id))
        .filter(
            and_(
                models.StudentAnalytics.user_id == uid,
                models.StudentAnalytics.event_type == models.StudentEventType.VIDEO_CHAPTER,
            )
        )
        .scalar()
    ) or 0

    completed_video_events = (
        db.query(func.count(models.StudentAnalytics.id))
        .filter(
            and_(
                models.StudentAnalytics.user_id == uid,
                models.StudentAnalytics.event_type == models.StudentEventType.VIDEO_CHAPTER,
                models.StudentAnalytics.metric_value.isnot(None),
                models.StudentAnalytics.metric_value > 0,
            )
        )
        .scalar()
    ) or 0

    total_quizzes_passed = (
        db.query(func.count(models.StudentAnalytics.id))
        .filter(
            and_(
                models.StudentAnalytics.user_id == uid,
                models.StudentAnalytics.event_type == models.StudentEventType.QUIZ_COMPLETION,
                models.StudentAnalytics.metric_value.isnot(None),
                models.StudentAnalytics.metric_value >= 70,
            )
        )
        .scalar()
    ) or 0

    handbook_download_tally = (
        db.query(func.count(models.StudentAnalytics.id))
        .filter(
            and_(
                models.StudentAnalytics.user_id == uid,
                models.StudentAnalytics.event_type == models.StudentEventType.HANDBOOK_DOWNLOAD,
            )
        )
        .scalar()
    ) or 0

    completion_percentage = (
        round((completed_video_events / total_video_events) * 100, 2)
        if total_video_events > 0
        else 0.0
    )

    return schemas.AnalyticsOverviewOut(
        completion_percentage=completion_percentage,
        total_quizzes_passed=total_quizzes_passed,
        handbook_download_tally=handbook_download_tally,
    )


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

    # ── Project / step submissions ───────────────────────────────────────────
    project_rows = (
        db.query(models.ProjectSubmission)
        .filter(
            models.ProjectSubmission.user_id == uid,
            models.ProjectSubmission.ai_score.isnot(None),
        )
        .order_by(models.ProjectSubmission.created_at.asc())
        .all()
    )
    for row in project_rows:
        skill_name = "Practical Project"
        if row.track_id:
            v_skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == row.track_id).first()
            if v_skill and v_skill.title:
                skill_name = v_skill.title
        normalised_score = round(row.ai_score / 10.0, 1) if row.ai_score > 10.0 else round(row.ai_score, 1)
        points.append(
            schemas.ProgressDataPoint(
                skill=skill_name,
                score=normalised_score,
                graded_at=row.created_at,
                source="project",
            )
        )

    # Sort all points chronologically
    points.sort(key=lambda p: p.graded_at)

    return schemas.ProgressResponse(data=points)
