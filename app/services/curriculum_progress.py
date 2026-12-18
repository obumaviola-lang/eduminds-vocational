"""
app/services/curriculum_progress.py

Reusable backend persistence and strict sequential locking engine for every
EduMinds Vocational track, week, and module/section.

Rules:
- Week 1 is always unlocked for every learner.
- Week N (N >= 2) stays locked until Week N-1 reaches 100% completion
  (all required sections/videos completed and weekly quiz passed).
- Within a week, Section M stays locked until Section M-1 is completed.
- Founder / Admin / Executive / Mentor accounts bypass locks when in Founder
  Preview Mode, while Student View (or `X-EduMinds-View-Mode: student` header)
  strictly enforces all sequential locks.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set

from fastapi import HTTPException, Request, status
from sqlalchemy.orm import Session

from app import auth, models, schemas

logger = logging.getLogger(__name__)

DEFAULT_TOTAL_WEEKS = 8
PASSING_QUIZ_PERCENT = 75.0


def normalize_track_slug(raw: Optional[str]) -> str:
    """Map any course title, alias, or slug to a canonical track slug."""
    s = (raw or "").strip().lower()
    if not s:
        return "modern-grooming"
    if "barb" in s or "groom" in s:
        return "modern-grooming"
    if "tailor" in s or "fashion" in s or "garment" in s or "sew" in s:
        return "tailoring"
    if "cater" in s or "culinary" in s or "cook" in s or "food" in s:
        return "catering"
    if "hair" in s or "cosmet" in s or "braid" in s:
        return "hairdressing"
    if "solar" in s or "inverter" in s or "renew" in s:
        return "solar"
    if "marine" in s or "engine" in s or "outboard" in s:
        return "marine-engine"
    if "aqua" in s or "fish" in s:
        return "aquaculture"
    if "weld" in s or "fabricat" in s:
        return "welding"
    if "plumb" in s or "pipe" in s or "irrigat" in s:
        return "plumbing"
    return s.replace(" ", "-")


def resolve_track_slug_for_skill(db: Session, skill_id: Optional[int], fallback_slug: Optional[str] = None) -> str:
    """Resolve canonical track slug from a VocationalSkill ID or fallback slug."""
    if skill_id is not None:
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
        if skill and skill.title:
            return normalize_track_slug(skill.title)
        id_map = {
            1: "marine-engine",
            2: "aquaculture",
            3: "welding",
            4: "plumbing",
            5: "tailoring",
            6: "hairdressing",
            7: "modern-grooming",
            8: "catering",
            9: "solar",
        }
        if skill_id in id_map:
            return id_map[skill_id]
    return normalize_track_slug(fallback_slug)


def is_privileged_preview_user(user: models.User, request: Optional[Request] = None) -> bool:
    """Return True if the caller is Founder/Admin/Executive and NOT testing Student View."""
    if request is not None:
        view_mode = (request.headers.get("x-eduminds-view-mode") or "").strip().lower()
        if view_mode == "student":
            return False

    role = (user.role or "").strip().lower()
    return bool(
        user.is_admin
        or role in {"owner", "founder", "admin", "executive", "mentor", "instructor"}
        or auth.is_owner_user(user)
    )


def _legacy_completed_weeks_for_track(
    db: Session,
    user_id: int,
    canonical_slug: str,
) -> Set[int]:
    """Include weeks already marked completed in legacy StudentChapterProgress rows."""
    completed_weeks: Set[int] = set()
    rows = (
        db.query(models.StudentChapterProgress, models.VideoChapter, models.VocationalSkill)
        .join(models.VideoChapter, models.StudentChapterProgress.chapter_id == models.VideoChapter.id)
        .join(models.VocationalSkill, models.VideoChapter.vocational_skill_id == models.VocationalSkill.id)
        .filter(
            models.StudentChapterProgress.user_id == user_id,
            models.StudentChapterProgress.is_completed == True,  # noqa: E712
        )
        .all()
    )
    for _prog, chapter, skill in rows:
        if normalize_track_slug(skill.title) == canonical_slug and chapter.week_number:
            completed_weeks.add(int(chapter.week_number))
    return completed_weeks


def build_track_progress_state(
    db: Session,
    user: models.User,
    track_slug: str,
    total_weeks: int = DEFAULT_TOTAL_WEEKS,
    request: Optional[Request] = None,
    newly_unlocked_week: Optional[int] = None,
    message: Optional[str] = None,
) -> schemas.TrackProgressStateOut:
    """Compute the authoritative persisted progress and sequential lock state for a track."""
    canonical_slug = normalize_track_slug(track_slug)
    is_preview = is_privileged_preview_user(user, request)
    week_count = max(1, min(int(total_weeks or DEFAULT_TOTAL_WEEKS), 52))

    rows = (
        db.query(models.StudentSectionProgress)
        .filter(
            models.StudentSectionProgress.user_id == user.id,
            models.StudentSectionProgress.track_slug == canonical_slug,
        )
        .all()
    )

    by_week: Dict[int, List[models.StudentSectionProgress]] = {}
    for row in rows:
        by_week.setdefault(int(row.week_number), []).append(row)

    legacy_weeks = _legacy_completed_weeks_for_track(db, user.id, canonical_slug)

    weeks_out: Dict[str, schemas.WeekProgressStateOut] = {}
    completed_weeks: List[int] = []
    flat_completed_ids: List[str] = []

    highest_unlocked_week = 1
    previous_week_complete = True  # Week 1 is always unlocked

    for wk in range(1, week_count + 1):
        wk_rows = by_week.get(wk, [])
        wk_completed_ids: List[str] = []
        quiz_passed = False
        quiz_score: Optional[float] = None
        week_complete_marker = False

        for r in wk_rows:
            if r.is_completed:
                if r.section_id not in wk_completed_ids:
                    wk_completed_ids.append(r.section_id)
                flat_key = f"{canonical_slug}:w{wk}:{r.section_id}"
                if flat_key not in flat_completed_ids:
                    flat_completed_ids.append(flat_key)
            if r.section_type == "quiz" or r.section_id == "quiz":
                if r.score is not None:
                    quiz_score = float(r.score)
                if r.passed or (r.score is not None and float(r.score) >= PASSING_QUIZ_PERCENT):
                    quiz_passed = True
            if r.section_id == "week-complete" and r.is_completed:
                week_complete_marker = True

        # A week is complete if its quiz passed (which itself requires prior sections) OR explicit marker / legacy completion
        is_week_done = bool(quiz_passed or week_complete_marker or (wk in legacy_weeks))

        # Sequential unlock: Week 1 always unlocked; Week N unlocked if Week N-1 is complete (or Founder preview)
        is_week_unlocked = True if (wk == 1 or is_preview or previous_week_complete) else False

        if is_week_unlocked and wk > highest_unlocked_week:
            highest_unlocked_week = wk

        if is_week_done:
            completed_weeks.append(wk)

        weeks_out[str(wk)] = schemas.WeekProgressStateOut(
            week_number=wk,
            is_unlocked=is_week_unlocked,
            is_completed=is_week_done,
            completed_section_ids=wk_completed_ids,
            quiz_passed=quiz_passed,
            quiz_score=quiz_score,
        )

        previous_week_complete = is_week_done

    # In Founder Preview Mode, highest_unlocked_week spans all weeks for unrestricted preview
    effective_highest = week_count if is_preview else highest_unlocked_week
    overall_percent = int(round((len(completed_weeks) / week_count) * 100)) if week_count > 0 else 0

    return schemas.TrackProgressStateOut(
        track_slug=canonical_slug,
        total_weeks=week_count,
        highest_unlocked_week=effective_highest,
        completed_weeks=completed_weeks,
        overall_progress_percent=overall_percent,
        is_preview_mode=is_preview,
        weeks=weeks_out,
        completed_section_ids=flat_completed_ids,
        newly_unlocked_week=newly_unlocked_week,
        message=message,
    )


def assert_week_unlocked(
    db: Session,
    user: models.User,
    track_slug: str,
    week_number: int,
    request: Optional[Request] = None,
) -> None:
    """Raise HTTP 403 if a student attempts to access or submit to a locked week."""
    if week_number <= 1:
        return
    if is_privileged_preview_user(user, request):
        return

    state = build_track_progress_state(
        db=db,
        user=user,
        track_slug=track_slug,
        total_weeks=max(DEFAULT_TOTAL_WEEKS, week_number),
        request=request,
    )
    week_info = state.weeks.get(str(week_number))
    if not week_info or not week_info.is_unlocked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Week {week_number} is locked. Complete 100% of Week {week_number - 1} "
                f"(all required sections, video, and quiz) to unlock Week {week_number}."
            ),
        )


def complete_section_with_lock_check(
    db: Session,
    user: models.User,
    track_slug: str,
    payload: schemas.SectionCompleteRequest,
    request: Optional[Request] = None,
) -> schemas.TrackProgressStateOut:
    """Validate strict sequential section & week locking, persist completion, and unlock next week at 100%."""
    canonical_slug = normalize_track_slug(track_slug)
    week_num = int(payload.week_number)
    section_id = payload.section_id.strip()
    is_preview = is_privileged_preview_user(user, request)

    # 1. Enforce Week-Level Lock
    assert_week_unlocked(db, user, canonical_slug, week_num, request=request)

    # Snapshot previous highest unlocked week so we detect when this action unlocks week_num + 1
    before_state = build_track_progress_state(
        db=db,
        user=user,
        track_slug=canonical_slug,
        total_weeks=payload.total_weeks,
        request=request,
    )
    prev_week_state = before_state.weeks.get(str(week_num))
    already_completed_ids = set(prev_week_state.completed_section_ids if prev_week_state else [])

    # 2. Enforce Section-Level Sequential Lock (cannot skip previous section in ordered_section_ids)
    ordered = [sid.strip() for sid in (payload.ordered_section_ids or []) if sid and sid.strip()]
    if not is_preview and ordered and section_id in ordered:
        idx = ordered.index(section_id)
        if idx > 0:
            required_prev_id = ordered[idx - 1]
            if required_prev_id not in already_completed_ids:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=(
                        f"Section '{section_id}' is locked. Complete the previous section "
                        f"('{required_prev_id}') in Week {week_num} before continuing."
                    ),
                )

    # 3. Persist or update StudentSectionProgress row
    now = datetime.now(timezone.utc)
    is_quiz = payload.section_type == "quiz" or section_id == "quiz"
    quiz_passed = bool(payload.passed) if payload.passed is not None else (
        payload.score is not None and float(payload.score) >= PASSING_QUIZ_PERCENT
    )
    effective_completed = quiz_passed if is_quiz else True

    existing = (
        db.query(models.StudentSectionProgress)
        .filter(
            models.StudentSectionProgress.user_id == user.id,
            models.StudentSectionProgress.track_slug == canonical_slug,
            models.StudentSectionProgress.week_number == week_num,
            models.StudentSectionProgress.section_id == section_id,
        )
        .first()
    )

    if existing:
        existing.section_type = payload.section_type or existing.section_type
        if payload.skill_id is not None:
            existing.skill_id = payload.skill_id
        existing.active_seconds = max(existing.active_seconds or 0, int(payload.active_seconds or 0))
        if payload.score is not None:
            existing.score = max(float(existing.score or 0.0), float(payload.score))
        if is_quiz:
            existing.passed = bool(existing.passed or quiz_passed)
            existing.is_completed = bool(existing.is_completed or effective_completed)
        else:
            existing.is_completed = True
        if existing.is_completed and not existing.completed_at:
            existing.completed_at = now
        existing.updated_at = now
    else:
        db.add(
            models.StudentSectionProgress(
                user_id=user.id,
                track_slug=canonical_slug,
                skill_id=payload.skill_id,
                week_number=week_num,
                section_id=section_id,
                section_type=payload.section_type or "reading",
                is_completed=effective_completed,
                score=payload.score,
                passed=quiz_passed if is_quiz else False,
                active_seconds=int(payload.active_seconds or 0),
                completed_at=now if effective_completed else None,
                updated_at=now,
            )
        )

    db.flush()

    # 4. Determine if this week just reached 100% completion
    updated_completed_ids = set(already_completed_ids)
    if effective_completed:
        updated_completed_ids.add(section_id)

    all_ordered_done = bool(ordered) and all(sid in updated_completed_ids for sid in ordered)
    week_completed_now = bool((is_quiz and quiz_passed) or all_ordered_done)

    if week_completed_now:
        marker = (
            db.query(models.StudentSectionProgress)
            .filter(
                models.StudentSectionProgress.user_id == user.id,
                models.StudentSectionProgress.track_slug == canonical_slug,
                models.StudentSectionProgress.week_number == week_num,
                models.StudentSectionProgress.section_id == "week-complete",
            )
            .first()
        )
        if not marker:
            db.add(
                models.StudentSectionProgress(
                    user_id=user.id,
                    track_slug=canonical_slug,
                    skill_id=payload.skill_id,
                    week_number=week_num,
                    section_id="week-complete",
                    section_type="module",
                    is_completed=True,
                    passed=True,
                    completed_at=now,
                    updated_at=now,
                )
            )

    db.commit()

    after_state = build_track_progress_state(
        db=db,
        user=user,
        track_slug=canonical_slug,
        total_weeks=payload.total_weeks,
        request=request,
    )

    # Auto-issue 2-Milestone Credentials: Week 4 Milestone Badge (50%) & Week 8 Final Certificate (100%)
    newly_issued_creds: List[schemas.StudentCredentialOut] = []
    try:
        from app.services.credentials_service import evaluate_and_issue_track_credentials

        newly_issued_creds = evaluate_and_issue_track_credentials(
            db=db,
            user=user,
            track_slug=canonical_slug,
            completed_weeks=after_state.completed_weeks,
        )
    except Exception as cred_exc:
        logger.warning("[CREDENTIALS] Non-fatal error evaluating milestone credentials: %s", cred_exc)

    was_week_complete = bool(prev_week_state and prev_week_state.is_completed)
    now_week_complete = bool(after_state.weeks.get(str(week_num)) and after_state.weeks[str(week_num)].is_completed)
    newly_unlocked: Optional[int] = None
    msg = f"Saved progress for Week {week_num} ({section_id})."

    if not was_week_complete and now_week_complete and week_num < payload.total_weeks:
        newly_unlocked = week_num + 1
        msg = f"Week {newly_unlocked} Unlocked!"

    after_state.newly_unlocked_week = newly_unlocked
    after_state.newly_issued_credentials = newly_issued_creds
    after_state.message = msg
    return after_state
