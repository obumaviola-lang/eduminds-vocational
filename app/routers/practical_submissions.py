"""
app/routers/practical_submissions.py

Reusable Practical Assessment API across all EduMinds vocational courses
(starting at week_number >= 2).

Endpoints (mounted at both /api/practical-submissions and /api/v1/practical-submissions):
  GET    /config                 — Resolve task_title, task_instructions, proof_guidance for (course_slug, week_number)
  GET    /config/all             — List all explicitly configured track/week practical tasks
  POST   ""                      — Submit a learner practical assessment (JSON or multipart file upload)
  GET    /me                     — List the authenticated learner's practical submissions
  GET    ""                      — List learner's submissions (or all when scope=all for Founder/Admin)
  GET    /review-queue           — Founder/Admin review queue with course_slug, week_number, task_title, learner details, proof_url, status, trainer_feedback
  PATCH  /{submission_id}/review — Founder/Admin updates status and trainer_feedback
  POST   /{submission_id}/review — Alias for PATCH /{submission_id}/review
"""

from __future__ import annotations

import logging
import os
from datetime import datetime, timezone
from typing import List, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import case
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db
from app.services.curriculum_progress import assert_week_unlocked, normalize_track_slug
from app.services.practical_tasks import (
    MIN_PRACTICAL_WEEK,
    format_course_title,
    get_practical_task_config,
    list_all_practical_task_configs,
    normalize_course_slug,
)
from app.services.storage_service import LOCAL_UPLOADS_DIR

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Practical Assessments"])

VALID_REVIEW_STATUSES = {"pending", "approved", "needs_revision"}
_ALLOWED_PROOF_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".heic",
    ".pdf",
    ".mp4",
    ".mov",
    ".webm",
}
_MAX_PROOF_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB


def _serialize_submission(row: models.PracticalSubmission, db: Session) -> schemas.PracticalSubmissionOut:
    learner = row.learner
    if learner is None:
        learner = db.query(models.User).filter(models.User.id == row.user_id).first()

    canonical_slug = normalize_course_slug(row.course_slug)
    week_num = max(MIN_PRACTICAL_WEEK, int(row.week_number or MIN_PRACTICAL_WEEK))
    task_cfg = get_practical_task_config(canonical_slug, week_num)

    return schemas.PracticalSubmissionOut(
        id=row.id,
        user_id=row.user_id,
        learner_id=row.user_id,
        learner_username=(learner.username if learner and learner.username else f"learner-{row.user_id}"),
        learner_email=(learner.email if learner and learner.email else ""),
        course_slug=canonical_slug,
        course_title=format_course_title(canonical_slug),
        week_number=row.week_number,
        task_title=row.task_title or task_cfg["task_title"],
        task_instructions=task_cfg["task_instructions"],
        proof_guidance=task_cfg["proof_guidance"],
        proof_url=row.proof_url,
        learner_notes=row.learner_notes,
        status=row.status or "pending",
        trainer_feedback=row.trainer_feedback,
        reviewed_by_id=row.reviewed_by_id,
        reviewed_at=row.reviewed_at,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def _is_founder_or_admin(user: models.User) -> bool:
    role = (user.role or "").strip().lower()
    return bool(user.is_admin or role in {"admin", "owner", "founder", "executive", "mentor", "instructor"})


@router.get(
    "/config",
    response_model=schemas.PracticalTaskConfigOut,
    summary="Get practical assessment task configuration for a course slug and week (>= 2)",
)
def get_task_config(
    course_slug: str = Query(..., min_length=1, description="Course slug or track identifier"),
    week_number: int = Query(2, ge=2, description="Curriculum week number (starting at 2)"),
):
    try:
        return get_practical_task_config(course_slug, week_number)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))


@router.get(
    "/config/all",
    response_model=List[schemas.PracticalTaskConfigOut],
    summary="List all configured track/week practical assessments",
)
def get_all_task_configs():
    return list_all_practical_task_configs()


@router.post(
    "",
    response_model=schemas.PracticalSubmissionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit practical assessment proof for the active course_slug and week_number (>= 2)",
)
async def create_practical_submission(
    request: Request,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    """Accepts either JSON (`course_slug`, `week_number`, `proof_url`, optional `learner_notes`, `task_title`)
    or `multipart/form-data` with a `file` upload and/or `proof_url`.
    """
    content_type = (request.headers.get("content-type") or "").lower()

    raw_course_slug: Optional[str] = None
    raw_week_number: Optional[int] = None
    proof_url: Optional[str] = None
    learner_notes: Optional[str] = None
    custom_task_title: Optional[str] = None

    if "multipart/form-data" in content_type or "application/x-www-form-urlencoded" in content_type:
        form = await request.form()
        raw_course_slug = str(form.get("course_slug") or "").strip()
        week_val = form.get("week_number")
        if week_val is not None and str(week_val).strip() != "":
            try:
                raw_week_number = int(str(week_val).strip())
            except ValueError:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="week_number must be an integer >= 2.",
                )
        proof_url = str(form.get("proof_url") or "").strip() or None
        learner_notes = str(form.get("learner_notes") or "").strip() or None
        custom_task_title = str(form.get("task_title") or "").strip() or None

        uploaded_file = form.get("file")
        if uploaded_file is not None and hasattr(uploaded_file, "filename") and getattr(uploaded_file, "filename", ""):
            orig_name = str(uploaded_file.filename)
            ext = os.path.splitext(orig_name)[1].lower()
            if ext not in _ALLOWED_PROOF_EXTENSIONS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Unsupported proof file type '{ext}'. Allowed: {', '.join(sorted(_ALLOWED_PROOF_EXTENSIONS))}",
                )
            file_bytes = await uploaded_file.read()
            if not file_bytes:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded proof file is empty.")
            if len(file_bytes) > _MAX_PROOF_UPLOAD_BYTES:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"Proof file exceeds the {_MAX_PROOF_UPLOAD_BYTES // (1024 * 1024)} MB limit.",
                )

            if not raw_course_slug:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="course_slug is required.",
                )
            if raw_week_number is None or raw_week_number < MIN_PRACTICAL_WEEK:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"week_number must be >= {MIN_PRACTICAL_WEEK}.",
                )

            canonical_for_path = normalize_course_slug(raw_course_slug)
            rel_dir = os.path.join("practical-submissions", canonical_for_path, f"week-{raw_week_number}")
            dest_dir = os.path.join(LOCAL_UPLOADS_DIR, rel_dir)
            os.makedirs(dest_dir, exist_ok=True)
            filename = f"{uuid4().hex}{ext}"
            dest_path = os.path.join(dest_dir, filename)
            with open(dest_path, "wb") as fh:
                fh.write(file_bytes)
            proof_url = f"/uploads/practical-submissions/{canonical_for_path}/week-{raw_week_number}/{filename}"
    else:
        try:
            body = await request.json()
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Request body must be valid JSON or multipart/form-data.",
            )
        if not isinstance(body, dict):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="JSON object expected.")
        raw_course_slug = str(body.get("course_slug") or "").strip()
        week_val = body.get("week_number")
        if week_val is not None and str(week_val).strip() != "":
            try:
                raw_week_number = int(week_val)
            except (TypeError, ValueError):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="week_number must be an integer >= 2.",
                )
        proof_url = str(body.get("proof_url") or "").strip() or None
        learner_notes = str(body.get("learner_notes") or "").strip() or None
        custom_task_title = str(body.get("task_title") or "").strip() or None

    if not raw_course_slug:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="course_slug is required.",
        )
    if raw_week_number is None or raw_week_number < MIN_PRACTICAL_WEEK:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Practical assessments require week_number >= {MIN_PRACTICAL_WEEK}.",
        )
    if not proof_url:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Either proof_url or an uploaded proof file is required.",
        )

    # Enforce sequential week lock on practical submission (Founder/Admin preview bypasses)
    assert_week_unlocked(
        db=db,
        user=current_user,
        track_slug=normalize_track_slug(raw_course_slug),
        week_number=raw_week_number,
        request=request,
    )

    canonical_slug = normalize_course_slug(raw_course_slug)
    task_cfg = get_practical_task_config(canonical_slug, raw_week_number)
    resolved_task_title = custom_task_title or task_cfg["task_title"]

    row = models.PracticalSubmission(
        user_id=current_user.id,
        course_slug=canonical_slug,
        week_number=raw_week_number,
        task_title=resolved_task_title,
        proof_url=proof_url,
        learner_notes=learner_notes,
        status="pending",
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    logger.info(
        "PracticalSubmission created: id=%s user=%s course_slug=%s week=%s",
        row.id,
        current_user.id,
        canonical_slug,
        raw_week_number,
    )
    return _serialize_submission(row, db)


@router.get(
    "/me",
    response_model=List[schemas.PracticalSubmissionOut],
    summary="List the authenticated learner's practical submissions",
)
def list_my_practical_submissions(
    course_slug: Optional[str] = Query(None),
    week_number: Optional[int] = Query(None, ge=2),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(models.PracticalSubmission).filter(
        models.PracticalSubmission.user_id == current_user.id
    )
    if course_slug:
        query = query.filter(
            models.PracticalSubmission.course_slug == normalize_course_slug(course_slug)
        )
    if week_number is not None:
        query = query.filter(models.PracticalSubmission.week_number == week_number)

    rows = query.order_by(
        models.PracticalSubmission.created_at.desc(),
        models.PracticalSubmission.id.desc(),
    ).all()
    return [_serialize_submission(row, db) for row in rows]


@router.get(
    "/review-queue",
    response_model=List[schemas.PracticalSubmissionOut],
    summary="Founder/Admin review queue for all practical submissions across all tracks and weeks",
)
def list_founder_review_queue(
    course_slug: Optional[str] = Query(None, description="Filter by course_slug"),
    week_number: Optional[int] = Query(None, ge=2, description="Filter by week_number (>= 2)"),
    status_filter: Optional[str] = Query(None, alias="status", description="pending | approved | needs_revision"),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(get_db),
):
    query = db.query(models.PracticalSubmission)
    if course_slug and course_slug.strip().lower() not in {"all", "*"}:
        query = query.filter(
            models.PracticalSubmission.course_slug == normalize_course_slug(course_slug)
        )
    if week_number is not None:
        query = query.filter(models.PracticalSubmission.week_number == week_number)
    if status_filter and status_filter.strip().lower() not in {"all", "*"}:
        norm_status = status_filter.strip().lower()
        if norm_status not in VALID_REVIEW_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid status '{status_filter}'. Allowed: {', '.join(sorted(VALID_REVIEW_STATUSES))}",
            )
        query = query.filter(models.PracticalSubmission.status == norm_status)

    pending_first = case(
        (models.PracticalSubmission.status == "pending", 0),
        (models.PracticalSubmission.status == "needs_revision", 1),
        else_=2,
    )
    rows = query.order_by(
        pending_first.asc(),
        models.PracticalSubmission.created_at.desc(),
        models.PracticalSubmission.id.desc(),
    ).all()
    return [_serialize_submission(row, db) for row in rows]


@router.get(
    "",
    response_model=List[schemas.PracticalSubmissionOut],
    summary="List practical submissions (learner's own, or full queue when scope=all for Founder/Admin)",
)
def list_practical_submissions(
    course_slug: Optional[str] = Query(None),
    week_number: Optional[int] = Query(None, ge=2),
    status_filter: Optional[str] = Query(None, alias="status"),
    scope: Optional[str] = Query(None, description="Use 'all' as Founder/Admin to view review queue"),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    if (scope or "").strip().lower() == "all":
        if not _is_founder_or_admin(current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Founder or admin access is required to view all practical submissions.",
            )
        return list_founder_review_queue(
            course_slug=course_slug,
            week_number=week_number,
            status_filter=status_filter,
            current_user=current_user,
            db=db,
        )

    query = db.query(models.PracticalSubmission).filter(
        models.PracticalSubmission.user_id == current_user.id
    )
    if course_slug:
        query = query.filter(
            models.PracticalSubmission.course_slug == normalize_course_slug(course_slug)
        )
    if week_number is not None:
        query = query.filter(models.PracticalSubmission.week_number == week_number)
    if status_filter and status_filter.strip().lower() in VALID_REVIEW_STATUSES:
        query = query.filter(models.PracticalSubmission.status == status_filter.strip().lower())

    rows = query.order_by(
        models.PracticalSubmission.created_at.desc(),
        models.PracticalSubmission.id.desc(),
    ).all()
    return [_serialize_submission(row, db) for row in rows]


@router.patch(
    "/{submission_id}/review",
    response_model=schemas.PracticalSubmissionOut,
    summary="Founder/Admin review decision and trainer_feedback for a practical submission",
)
@router.post(
    "/{submission_id}/review",
    response_model=schemas.PracticalSubmissionOut,
    summary="Founder/Admin review decision and trainer_feedback (POST alias)",
)
def review_practical_submission(
    submission_id: int,
    payload: schemas.PracticalSubmissionReviewUpdate,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(get_db),
):
    norm_status = (payload.status or "").strip().lower()
    if norm_status not in VALID_REVIEW_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"status must be one of: {', '.join(sorted(VALID_REVIEW_STATUSES))}",
        )

    row = (
        db.query(models.PracticalSubmission)
        .filter(models.PracticalSubmission.id == submission_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Practical submission not found.")

    row.status = norm_status
    if payload.trainer_feedback is not None:
        row.trainer_feedback = payload.trainer_feedback.strip()
    row.reviewed_by_id = current_user.id
    row.reviewed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(row)

    logger.info(
        "PracticalSubmission reviewed: id=%s status=%s reviewer=%s",
        row.id,
        row.status,
        current_user.id,
    )
    return _serialize_submission(row, db)
