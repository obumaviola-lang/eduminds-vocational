"""Progress router — track roadmap stage completion, quiz scores, and overall progress.

Endpoints:
  GET  /api/v1/progress/{roadmap_id}              — list all stage states for a roadmap
  PUT  /api/v1/progress/{id}                      — toggle the is_completed flag for one stage
  POST /api/v1/progress/quiz-submit               — record a quiz score for a student
  GET  /api/v1/progress/{student_id}/{course_id}  — retrieve progress for a student in a course
  POST /api/v1/progress/sync                      — ingest a batch of offline progress telemetry
"""

import hashlib
import json
import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user, get_current_user_optional
from app.database import get_db
from app.services.curriculum_progress import (
    assert_week_unlocked,
    build_track_progress_state,
    complete_section_with_lock_check,
    resolve_track_slug_for_skill,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/progress", tags=["Progress"])

# ── Offline batch sync: supported track keys (mirror the frontend sync layer) ─
SyncTrackKey = Literal[
    "marine-engine",
    "aquaculture",
    "welding",
    "plumbing",
    "carpentry",
    "solar",
    "fashion",
    "modern-grooming",
]

# ── Offline batch sync: supported progress event types ───────────────────────
SyncEventType = Literal[
    "WEEK_COMPLETE",
    "QUIZ_SUBMIT",
    "CHECKLIST_ITEM",
    "CHAPTER_COMPLETE",
    "VIDEO_MILESTONE",
]

# ── In-memory "mock DB" for quiz submissions and progress tracking ──────────
# In production these would be persisted to PostgreSQL.
# Structure:
#   _quiz_store[student_id][course_id] = list of quiz results
#   _chapter_store[student_id][course_id] = set of completed chapter IDs
_quiz_store: Dict[int, Dict[int, List[dict]]] = {}
_chapter_store: Dict[int, Dict[int, set]] = {}


# ── Pydantic models ──────────────────────────────────────────────────────────


class QuizSubmitRequest(BaseModel):
    """Request body for submitting a quiz score."""

    student_id: int = Field(..., description="The student's user ID.")
    course_id: int = Field(..., description="The course / skill ID.")
    chapter_id: int = Field(..., description="The chapter / lesson ID for this quiz.")
    quiz_score: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="Quiz score as a percentage (0–100).",
    )


class QuizSubmitResponse(BaseModel):
    """Response after a quiz submission is recorded."""

    message: str = "Quiz score recorded successfully."
    quiz_score: float
    overall_progress_percent: float
    completed_chapters_count: int
    total_chapters: int


class QuizResultItem(BaseModel):
    """A single quiz result entry."""

    chapter_id: int
    quiz_score: float
    submitted_at: datetime


class ChapterProgressItem(BaseModel):
    """Completion status for a single chapter."""

    chapter_id: int
    chapter_title: Optional[str] = None
    is_completed: bool
    quiz_score: Optional[float] = None


class StudentProgressResponse(BaseModel):
    """Full progress response for a student in a course."""

    student_id: int
    course_id: int
    overall_progress_percent: float
    completed_chapters: List[ChapterProgressItem]
    quiz_results: List[QuizResultItem]
    total_chapters: int


# ── Sequential Progress Tracker & Strict Module/Week Locking Endpoints ───────


@router.get(
    "/track/{track_slug}/state",
    response_model=schemas.TrackProgressStateOut,
    summary="Get persisted section/module progress and sequential unlock state for a track",
)
def get_track_progress_state(
    track_slug: str,
    request: Request,
    total_weeks: int = Query(8, ge=1, le=52),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return every completed section ID, quiz pass status, and unlocked week for the authenticated learner."""
    return build_track_progress_state(
        db=db,
        user=current_user,
        track_slug=track_slug,
        total_weeks=total_weeks,
        request=request,
    )


@router.post(
    "/track/{track_slug}/section/complete",
    response_model=schemas.TrackProgressStateOut,
    summary="Mark a section/video/quiz complete with strict sequential lock enforcement",
)
def complete_track_section(
    track_slug: str,
    payload: schemas.SectionCompleteRequest,
    request: Request,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Persist section completion in PostgreSQL, enforce sequential section/week locks, and auto-unlock next week at 100%."""
    return complete_section_with_lock_check(
        db=db,
        user=current_user,
        track_slug=track_slug,
        payload=payload,
        request=request,
    )


@router.get("/{roadmap_id}", response_model=List[schemas.UserProgressOut])
def get_roadmap_progress(
    roadmap_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all persisted stage-completion rows for the given roadmap and the current user."""
    roadmap = db.query(models.SkillRoadmap).filter(models.SkillRoadmap.id == roadmap_id).first()
    if not roadmap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap not found")

    rows = (
        db.query(models.UserProgress)
        .filter(
            models.UserProgress.user_id == current_user.id,
            models.UserProgress.roadmap_id == roadmap_id,
        )
        .order_by(models.UserProgress.stage_index.asc())
        .all()
    )
    return rows


@router.put("/{id}", response_model=schemas.UserProgressOut)
def toggle_stage_completion(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Toggle the is_completed flag for the UserProgress row identified by *id*.

    Only the owning user may update their own progress records.
    """
    row = db.query(models.UserProgress).filter(models.UserProgress.id == id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Progress record not found")
    if row.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your progress record")

    row.is_completed = not row.is_completed
    db.commit()
    db.refresh(row)
    return row


@router.post(
    "/update",
    response_model=schemas.ProgressUpdateResponse,
    summary="Update student progress for chapters and checklists",
    description="Records completion state for video chapters and practical checklists for the authenticated student.",
)
def update_student_progress(
    payload: schemas.ProgressUpdateRequest,
    request: Request,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    skill_id = payload.skill_id
    updated_chapter_id = None
    is_chapter_completed = None
    updated_checklist_item_id = None
    is_checklist_checked = None

    now = datetime.now(timezone.utc)

    # 1. Update Chapter Progress
    if payload.chapter_id is not None:
        chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == payload.chapter_id).first()
        if not chapter:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Chapter {payload.chapter_id} not found")

        if skill_id is None:
            skill_id = chapter.vocational_skill_id

        # Enforce sequential week lock for Student View (Founder/Admin preview bypasses)
        if chapter.week_number and int(chapter.week_number) >= 2:
            resolved_slug = resolve_track_slug_for_skill(db, skill_id)
            assert_week_unlocked(db, current_user, resolved_slug, int(chapter.week_number), request=request)

        comp_state = True if payload.chapter_completed is None else bool(payload.chapter_completed)
        
        ch_prog = (
            db.query(models.StudentChapterProgress)
            .filter(
                models.StudentChapterProgress.user_id == current_user.id,
                models.StudentChapterProgress.chapter_id == payload.chapter_id,
            )
            .first()
        )
        if not ch_prog:
            ch_prog = models.StudentChapterProgress(
                user_id=current_user.id,
                chapter_id=payload.chapter_id,
                is_completed=comp_state,
                completed_at=now if comp_state else None,
            )
            db.add(ch_prog)
        else:
            ch_prog.is_completed = comp_state
            ch_prog.completed_at = now if comp_state else None

        updated_chapter_id = payload.chapter_id
        is_chapter_completed = comp_state

    # 2. Update Single Checklist Item Progress
    if payload.checklist_item_id is not None:
        item = db.query(models.ChecklistItem).filter(models.ChecklistItem.id == payload.checklist_item_id).first()
        if not item:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Checklist item {payload.checklist_item_id} not found")

        if skill_id is None:
            skill_id = item.chapter.vocational_skill_id

        chk_state = True if payload.checklist_checked is None else bool(payload.checklist_checked)
        
        cl_prog = (
            db.query(models.StudentChecklistProgress)
            .filter(
                models.StudentChecklistProgress.user_id == current_user.id,
                models.StudentChecklistProgress.checklist_item_id == payload.checklist_item_id,
            )
            .first()
        )
        if not cl_prog:
            cl_prog = models.StudentChecklistProgress(
                user_id=current_user.id,
                checklist_item_id=payload.checklist_item_id,
                is_checked=chk_state,
                checked_at=now if chk_state else None,
            )
            db.add(cl_prog)
        else:
            cl_prog.is_checked = chk_state
            cl_prog.checked_at = now if chk_state else None

        updated_checklist_item_id = payload.checklist_item_id
        is_checklist_checked = chk_state

    # 3. Batch Checklist Updates
    if payload.checklist_updates:
        for upd in payload.checklist_updates:
            item = db.query(models.ChecklistItem).filter(models.ChecklistItem.id == upd.checklist_item_id).first()
            if item:
                if skill_id is None:
                    skill_id = item.chapter.vocational_skill_id
                cl_prog = (
                    db.query(models.StudentChecklistProgress)
                    .filter(
                        models.StudentChecklistProgress.user_id == current_user.id,
                        models.StudentChecklistProgress.checklist_item_id == upd.checklist_item_id,
                    )
                    .first()
                )
                if not cl_prog:
                    cl_prog = models.StudentChecklistProgress(
                        user_id=current_user.id,
                        checklist_item_id=upd.checklist_item_id,
                        is_checked=upd.is_checked,
                        checked_at=now if upd.is_checked else None,
                    )
                    db.add(cl_prog)
                else:
                    cl_prog.is_checked = upd.is_checked
                    cl_prog.checked_at = now if upd.is_checked else None

    db.commit()

    # 4. Compute Counts & Percentage
    if skill_id is not None:
        total_ch_query = db.query(models.VideoChapter).filter(models.VideoChapter.vocational_skill_id == skill_id)
        total_chapters = total_ch_query.count()
        chapter_ids = [c.id for c in total_ch_query.all()]
        
        completed_chapters = (
            db.query(models.StudentChapterProgress)
            .filter(
                models.StudentChapterProgress.user_id == current_user.id,
                models.StudentChapterProgress.chapter_id.in_(chapter_ids),
                models.StudentChapterProgress.is_completed == True,
            )
            .count()
            if chapter_ids
            else 0
        )

        total_checklists = (
            db.query(models.ChecklistItem)
            .filter(models.ChecklistItem.chapter_id.in_(chapter_ids))
            .count()
            if chapter_ids
            else 0
        )
        
        item_ids = [
            it.id
            for it in db.query(models.ChecklistItem.id)
            .filter(models.ChecklistItem.chapter_id.in_(chapter_ids))
            .all()
        ]
        
        completed_checklists = (
            db.query(models.StudentChecklistProgress)
            .filter(
                models.StudentChecklistProgress.user_id == current_user.id,
                models.StudentChecklistProgress.checklist_item_id.in_(item_ids),
                models.StudentChecklistProgress.is_checked == True,
            )
            .count()
            if item_ids
            else 0
        )
    else:
        total_chapters = db.query(models.VideoChapter).count()
        completed_chapters = (
            db.query(models.StudentChapterProgress)
            .filter(
                models.StudentChapterProgress.user_id == current_user.id,
                models.StudentChapterProgress.is_completed == True,
            )
            .count()
        )
        total_checklists = db.query(models.ChecklistItem).count()
        completed_checklists = (
            db.query(models.StudentChecklistProgress)
            .filter(
                models.StudentChecklistProgress.user_id == current_user.id,
                models.StudentChecklistProgress.is_checked == True,
            )
            .count()
        )

    progress_percentage = (
        round((completed_chapters / total_chapters) * 100, 1)
        if total_chapters > 0
        else 0.0
    )

    is_track_completed = (completed_chapters >= total_chapters) if total_chapters > 0 else False
    certificate_issued = False
    certificate_id = None
    certificate_url = None

    if is_track_completed and skill_id is not None:
        cert = (
            db.query(models.Certificate)
            .filter(
                models.Certificate.user_id == current_user.id,
                models.Certificate.skill_id == skill_id,
            )
            .first()
        )
        if not cert:
            import secrets
            import string
            suffix = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
            cert_id = f"EDM-{suffix}"
            skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
            student_name = getattr(current_user, "full_name", None) or current_user.username or "EduMinds Student"
            course_name = getattr(skill, "title", None) or getattr(skill, "name", "Vocational Track") if skill else "Vocational Track"
            verification_url = f"https://eduminds.app/verify/{cert_id}"

            cert = models.Certificate(
                cert_id=cert_id,
                user_id=current_user.id,
                skill_id=skill_id,
                student_name=student_name,
                course_name=course_name,
                score=100.0,
                issue_date=now,
                is_valid=True,
                verification_url=verification_url,
            )
            db.add(cert)
            db.commit()
            db.refresh(cert)
            certificate_issued = True
            certificate_id = cert.cert_id
            certificate_url = f"/api/v1/certificates/download/{cert.cert_id}"
        else:
            certificate_issued = True
            certificate_id = cert.cert_id
            certificate_url = f"/api/v1/certificates/download/{cert.cert_id}"

    return schemas.ProgressUpdateResponse(
        message="Progress updated successfully",
        user_id=current_user.id,
        skill_id=skill_id,
        chapter_id=updated_chapter_id,
        is_chapter_completed=is_chapter_completed,
        checklist_item_id=updated_checklist_item_id,
        is_checklist_checked=is_checklist_checked,
        completed_chapters_count=completed_chapters,
        total_chapters_count=total_chapters,
        completed_checklists_count=completed_checklists,
        total_checklists_count=total_checklists,
        progress_percentage=progress_percentage,
        is_track_completed=is_track_completed,
        certificate_issued=certificate_issued,
        certificate_id=certificate_id,
        certificate_url=certificate_url,
    )


# ── Quiz Submission ──────────────────────────────────────────────────────────


@router.post(
    "/quiz-submit",
    response_model=QuizSubmitResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record a quiz score for a student",
    description=(
        "Records a student's quiz score for a given chapter, updates the "
        "list of completed chapters, and computes the overall progress "
        "percentage for the course. Uses an in-memory store for now."
    ),
)
def submit_quiz(
    payload: QuizSubmitRequest,
    request: Request,
    current_user: Optional[models.User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    """Record a student's quiz score, enforce sequential week locking, and persist to PostgreSQL."""
    student_id = current_user.id if current_user else payload.student_id
    course_id = payload.course_id
    chapter_id = payload.chapter_id
    quiz_score = payload.quiz_score

    # Enforce strict sequential week lock & persist quiz pass in PostgreSQL when authenticated
    if current_user is not None:
        resolved_slug = resolve_track_slug_for_skill(db, course_id)
        if chapter_id >= 2:
            assert_week_unlocked(db, current_user, resolved_slug, chapter_id, request=request)
        try:
            complete_section_with_lock_check(
                db=db,
                user=current_user,
                track_slug=resolved_slug,
                payload=schemas.SectionCompleteRequest(
                    skill_id=course_id,
                    week_number=max(1, chapter_id),
                    section_id="quiz",
                    section_type="quiz",
                    score=quiz_score,
                    passed=(quiz_score >= 75.0),
                ),
                request=request,
            )
        except HTTPException:
            raise
        except Exception as persist_exc:
            logger.warning("Non-fatal: failed persisting quiz to StudentSectionProgress: %s", persist_exc)

    # ── Initialise nested dicts if needed ──────────────────────────────────
    if student_id not in _quiz_store:
        _quiz_store[student_id] = {}
    if course_id not in _quiz_store[student_id]:
        _quiz_store[student_id][course_id] = []

    if student_id not in _chapter_store:
        _chapter_store[student_id] = {}
    if course_id not in _chapter_store[student_id]:
        _chapter_store[student_id][course_id] = set()

    # ── Record the quiz result ─────────────────────────────────────────────
    _quiz_store[student_id][course_id].append({
        "chapter_id": chapter_id,
        "quiz_score": quiz_score,
        "submitted_at": datetime.now(timezone.utc),
    })

    # ── Mark chapter as completed (a quiz submission implies completion) ───
    _chapter_store[student_id][course_id].add(chapter_id)

    # ── Compute overall progress ───────────────────────────────────────────
    completed_count = len(_chapter_store[student_id][course_id])
    # Estimate total chapters from the highest chapter_id seen so far,
    # with a minimum of 1 to avoid division by zero.
    all_chapter_ids = {
        item["chapter_id"]
        for item in _quiz_store[student_id][course_id]
    }
    total_chapters = max(all_chapter_ids, default=0)
    # If we only have partial data, estimate at least as many as completed
    total_chapters = max(total_chapters, completed_count)

    overall_progress = (
        round((completed_count / total_chapters) * 100, 1)
        if total_chapters > 0
        else 0.0
    )

    logger.info(
        "Quiz submitted: student=%d course=%d chapter=%d score=%.1f progress=%.1f%%",
        student_id, course_id, chapter_id, quiz_score, overall_progress,
    )

    return QuizSubmitResponse(
        quiz_score=quiz_score,
        overall_progress_percent=overall_progress,
        completed_chapters_count=completed_count,
        total_chapters=total_chapters,
    )


# ── Student Progress Retrieval ───────────────────────────────────────────────


@router.get(
    "/{student_id}/{course_id}",
    response_model=StudentProgressResponse,
    summary="Retrieve student progress for a course",
    description=(
        "Returns the student's overall progress, completed chapters, "
        "and quiz results for the specified course."
    ),
)
def get_student_progress(
    student_id: int,
    course_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve a student's progress data and assessment results.

    Only the owning student or an admin can view this data.
    """
    if current_user.id != student_id and not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view this student's progress.",
        )

    # ── Gather quiz results from mock store ────────────────────────────────
    student_quizzes = _quiz_store.get(student_id, {}).get(course_id, [])
    quiz_results = [
        QuizResultItem(
            chapter_id=q["chapter_id"],
            quiz_score=q["quiz_score"],
            submitted_at=q["submitted_at"],
        )
        for q in student_quizzes
    ]

    # ── Gather completed chapters from mock store ──────────────────────────
    completed_chapter_ids = _chapter_store.get(student_id, {}).get(course_id, set())
    completed_chapters = [
        ChapterProgressItem(
            chapter_id=cid,
            is_completed=True,
            # Find the latest quiz score for this chapter, if any
            quiz_score=next(
                (q["quiz_score"] for q in reversed(student_quizzes) if q["chapter_id"] == cid),
                None,
            ),
        )
        for cid in sorted(completed_chapter_ids)
    ]

    # ── Compute overall progress ───────────────────────────────────────────
    all_chapter_ids = {
        q["chapter_id"] for q in student_quizzes
    } | completed_chapter_ids
    total_chapters = max(all_chapter_ids, default=0)
    total_chapters = max(total_chapters, len(completed_chapters))
    completed_count = len(completed_chapters)

    overall_progress = (
        round((completed_count / total_chapters) * 100, 1)
        if total_chapters > 0
        else 0.0
    )

    logger.info(
        "Progress retrieved: student=%d course=%d progress=%.1f%% chapters=%d/%d",
        student_id, course_id, overall_progress, completed_count, total_chapters,
    )

    return StudentProgressResponse(
        student_id=student_id,
        course_id=course_id,
        overall_progress_percent=overall_progress,
        completed_chapters=completed_chapters,
        quiz_results=quiz_results,
        total_chapters=total_chapters,
    )


@router.post("/", response_model=schemas.UserProgressOut, status_code=status.HTTP_201_CREATED)
def upsert_stage_progress(
    payload: schemas.UserProgressToggle,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create or toggle the completion state of a roadmap stage.

    If no record exists for (user, roadmap, stage_index) it is created with
    is_completed=True.  If it already exists the flag is toggled.  This
    idempotent upsert means the frontend can call this endpoint without
    maintaining its own local state.
    """
    roadmap = db.query(models.SkillRoadmap).filter(models.SkillRoadmap.id == payload.roadmap_id).first()
    if not roadmap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap not found")

    row = (
        db.query(models.UserProgress)
        .filter(
            models.UserProgress.user_id == current_user.id,
            models.UserProgress.roadmap_id == payload.roadmap_id,
            models.UserProgress.stage_index == payload.stage_index,
        )
        .first()
    )

    if row is None:
        row = models.UserProgress(
            user_id=current_user.id,
            roadmap_id=payload.roadmap_id,
            stage_index=payload.stage_index,
            is_completed=True,
        )
        db.add(row)
    else:
        row.is_completed = not row.is_completed

    db.commit()
    db.refresh(row)
    return row


# ── Offline Batch Sync ────────────────────────────────────────────────────────
# The frontend buffers learner progress (completed weeks, checklist items, quiz
# scores, video watch milestones) in IndexedDB while offline and flushes them as
# a single batch when connectivity returns.  This endpoint ingests and persists
# those payloads idempotently so re-transmission never produces duplicates.


class SyncProgressEvent(BaseModel):
    """A single offline progress event emitted by the client sync layer.

    ``timestamp`` is the epoch-milliseconds value recorded on the client when
    the event occurred. ``metadata`` carries event-specific detail (e.g.
    ``progressPercent`` for a week completion, ``quizScore`` for a quiz submit,
    ``checklistText`` for a checklist check, ``positionSec`` for a video
    watch milestone).
    """

    userId: Optional[str] = Field(None, description="User id (may be None when anonymous).")
    trackKey: SyncTrackKey = Field(..., description="Which vocational track the update relates to.")
    eventType: SyncEventType = Field(..., description="The kind of progress the learner made.")
    weekNumber: Optional[int] = Field(None, ge=1, le=60, description="Week number (1-60).")
    quizScore: Optional[float] = Field(None, ge=0.0, le=100.0, description="Quiz score 0-100.")
    checklistItem: Optional[str] = Field(None, max_length=400, description="Checklist item text.")
    chapterId: Optional[int] = Field(None, description="Optional chapter/skill id.")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Free-form payload.")
    timestamp: int = Field(..., description="Epoch milliseconds when the event occurred.")

    @field_validator("timestamp")
    @classmethod
    def _validate_timestamp(cls, value: int) -> int:
        """Reject implausible client timestamps (must be epoch milliseconds)."""
        if value < 1577836800000 or value > 4102444800000:
            raise ValueError(
                "timestamp must be epoch milliseconds in the range "
                "1577836800000..4102444800000 (2020..2100)"
            )
        return value


class SyncProgressBatchRequest(BaseModel):
    """A batch of offline progress events delivered by the sync dispatcher."""

    batchId: str = Field(..., min_length=1, max_length=128, description="Client-generated batch id.")
    clientId: Optional[str] = Field(None, max_length=128, description="Optional device/session id.")
    clientSentAt: int = Field(..., description="Epoch ms when the client flushed the batch.")
    events: List[SyncProgressEvent] = Field(
        ...,
        min_length=1,
        max_length=500,
        description="Progress events to record (capped at 500 per batch).",
    )

    @field_validator("clientSentAt")
    @classmethod
    def _validate_client_sent_at(cls, value: int) -> int:
        if value < 1577836800000 or value > 4102444800000:
            raise ValueError(
                "clientSentAt must be epoch milliseconds in the range "
                "1577836800000..4102444800000 (2020..2100)"
            )
        return value


class SyncProgressResponse(BaseModel):
    """Acknowledgement returned to the offline sync dispatcher.

    ``accepted`` counts newly persisted events, ``duplicates`` counts events
    already present (idempotent replay), and ``rejected`` counts events that
    failed validation. ``serverTimestamp`` is the epoch-ms server time.
    """

    batchId: str
    accepted: int
    duplicates: int = 0
    rejected: int = 0
    serverTimestamp: int
    status: str = "ok"


def _sync_dedup_key(
    client_id: Optional[str],
    event: SyncProgressEvent,
) -> str:
    """Build a stable SHA-256 dedup key for a progress event.

    Derived from the event's identity fields plus a canonical serialisation of
    its metadata. Two identical events transmitted in separate retries produce
    the same key so the unique constraint on ``dedup_key`` prevents duplicates.
    """
    canonical_metadata = json.dumps(
        event.metadata,
        sort_keys=True,
        separators=(",", ":"),
        default=str,
    )
    raw = "|".join(
        [
            client_id or "",
            event.userId or "",
            event.trackKey,
            event.eventType,
            str(event.weekNumber or ""),
            str(event.quizScore or ""),
            event.checklistItem or "",
            str(event.chapterId or ""),
            str(event.timestamp),
            canonical_metadata,
        ]
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


@router.post(
    "/sync",
    response_model=SyncProgressResponse,
    status_code=200,
    summary="Ingest a batch of offline progress telemetry",
    description=(
        "Accepts a batch of learner progress events buffered by the client-side "
        "offline sync layer (completed weeks, checklist items, quiz scores, and "
        "video watch milestones) and persists them idempotently. Returns counts "
        "of accepted, duplicate, and rejected events so the client can remove "
        "only the acknowledged records from its local queue."
    ),
)
def sync_progress_batch(
    payload: SyncProgressBatchRequest,
    db: Session = Depends(get_db),
) -> SyncProgressResponse:
    """
    Receive, validate, and idempotently persist a batch of offline progress events.

    Each event is assigned a deterministic SHA-256 dedup key and written to the
    ``telemetry_event_log`` table. A unique constraint on ``dedup_key`` makes
    re-transmission safe.
    """
    accepted = 0
    duplicates = 0
    rejected = 0

    dedup_keys = [
        _sync_dedup_key(payload.clientId, event) for event in payload.events
    ]
    existing_keys: set = set()
    if dedup_keys:
        existing_rows = (
            db.query(models.TelemetryEventLog.dedup_key)
            .filter(models.TelemetryEventLog.dedup_key.in_(dedup_keys))
            .all()
        )
        existing_keys = {row[0] for row in existing_rows}

    server_now = datetime.now(timezone.utc)

    for event, dedup_key in zip(payload.events, dedup_keys):
        # Defensive re-validation (list-level validation already ran).
        try:
            SyncProgressEvent.model_validate(event.model_dump(), strict=True)
        except Exception as exc:  # pragma: no cover - defensive
            rejected += 1
            logger.warning(
                "PROGRESS-SYNC | batch=%s rejected event: %s (event=%s)",
                payload.batchId,
                exc,
                event.eventType,
            )
            continue

        if dedup_key in existing_keys:
            duplicates += 1
            logger.info(
                "PROGRESS-SYNC | batch=%s duplicate event (dedup_key=%s) — skipping",
                payload.batchId,
                dedup_key,
            )
            continue

        row = models.TelemetryEventLog(
            dedup_key=dedup_key,
            client_id=payload.clientId,
            user_id=event.userId,
            track_key=event.trackKey,
            event_type=event.eventType,
            client_timestamp=event.timestamp,
            metadata_json={
                **event.metadata,
                "week_number": event.weekNumber,
                "quiz_score": event.quizScore,
                "checklist_item": event.checklistItem,
                "chapter_id": event.chapterId,
            },
            batch_id=payload.batchId,
        )
        db.add(row)
        try:
            db.flush()
        except IntegrityError:
            # Race-safe: another concurrent request inserted the same key.
            db.rollback()
            duplicates += 1
            continue

        existing_keys.add(dedup_key)
        accepted += 1

        logger.info(
            "PROGRESS-SYNC | batch=%s clientId=%s userId=%s trackKey=%s "
            "eventType=%s week=%s quizScore=%s checklist=%s timestamp=%d",
            payload.batchId,
            payload.clientId or "anonymous",
            event.userId or "anonymous",
            event.trackKey,
            event.eventType,
            event.weekNumber,
            event.quizScore,
            event.checklistItem,
            event.timestamp,
        )

    db.commit()

    logger.info(
        "PROGRESS-SYNC | batch=%s complete accepted=%d duplicates=%d rejected=%d",
        payload.batchId,
        accepted,
        duplicates,
        rejected,
    )

    return SyncProgressResponse(
        batchId=payload.batchId,
        accepted=accepted,
        duplicates=duplicates,
        rejected=rejected,
        serverTimestamp=int(server_now.timestamp() * 1000),
        status="ok",
    )
