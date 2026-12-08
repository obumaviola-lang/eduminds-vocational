"""
app/services/lifecycle_archive.py

3-Stage Soft-Delete -> Trash (30-Day Retention) -> Cold Archive Service:
- Stage 1: Soft-delete sets deleted_at = NOW() and status = 'deleted' (protects Owner accounts).
- Stage 2: Trash holding window (configurable 30 or 60 days) with Restore and Archive Now actions.
- Stage 3: Cold Archive moves expired/manual records into lightweight `archived_records` (JSONB)
           and purges them from active `users` / `visitor_logs` tables to keep live queries fast.
"""

import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from app import auth, models

logger = logging.getLogger(__name__)

DEFAULT_ARCHIVE_RETENTION_DAYS = max(1, int(os.getenv("ARCHIVE_RETENTION_DAYS", "30")))


def get_retention_days(override: Optional[int] = None) -> int:
    """Return effective retention window in days (defaults to 30; configurable e.g. 30 or 60)."""
    if override is not None and 1 <= int(override) <= 365:
        return int(override)
    return DEFAULT_ARCHIVE_RETENTION_DAYS


def _as_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Normalize naive (SQLite) or aware (PostgreSQL) datetimes to UTC."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _iso_or_none(dt: Optional[datetime]) -> Optional[str]:
    norm = _as_utc(dt)
    return norm.isoformat() if norm else None


def _parse_iso_dt(value: Any) -> Optional[datetime]:
    if not value:
        return None
    if isinstance(value, datetime):
        return _as_utc(value)
    try:
        raw = str(value).strip().replace("Z", "+00:00")
        return _as_utc(datetime.fromisoformat(raw))
    except Exception:
        return None


def compute_days_remaining(deleted_at: Optional[datetime], retention_days: int) -> int:
    """Calculate whole days remaining before a trashed record moves to Cold Archive."""
    norm_deleted = _as_utc(deleted_at)
    if norm_deleted is None:
        return retention_days
    now = datetime.now(timezone.utc)
    expires_at = norm_deleted + timedelta(days=retention_days)
    remaining_seconds = (expires_at - now).total_seconds()
    if remaining_seconds <= 0:
        return 0
    # Round up partial days so a freshly deleted record shows 30 days remaining
    return max(0, int((remaining_seconds + 86399) // 86400))


def is_protected_owner(user: models.User) -> bool:
    """Return True if the account is a Platform Owner and must be protected from deletion/archival."""
    return bool(
        (user.role or "").strip().lower() == "owner"
        or auth.is_owner_user(user)
        or (user.email and auth.is_owner_identity(user.email))
        or (user.username and auth.is_owner_identity(user.username))
    )


def active_user_conditions():
    """SQLAlchemy filter clauses excluding soft-deleted users."""
    return (
        models.User.deleted_at.is_(None),
        func.lower(func.coalesce(models.User.status, "active")) != "deleted",
    )


def trashed_user_condition():
    """SQLAlchemy filter clause matching soft-deleted users in Trash."""
    return (models.User.deleted_at.isnot(None)) | (
        func.lower(func.coalesce(models.User.status, "active")) == "deleted"
    )


def active_visitor_conditions():
    """SQLAlchemy filter clauses excluding soft-deleted visitor logs."""
    return (
        models.VisitorLog.deleted_at.is_(None),
        func.lower(func.coalesce(models.VisitorLog.status, "active")) != "deleted",
    )


def trashed_visitor_condition():
    """SQLAlchemy filter clause matching soft-deleted visitor logs in Trash."""
    return (models.VisitorLog.deleted_at.isnot(None)) | (
        func.lower(func.coalesce(models.VisitorLog.status, "active")) == "deleted"
    )


def serialize_learner_snapshot(
    user: models.User,
    course_name: str = "No Course Selected",
) -> Dict[str, Any]:
    """Create a lightweight JSONB-ready snapshot of a learner prior to purging from `users`."""
    enrolled_count = len(user.skill_accesses) if getattr(user, "skill_accesses", None) else 0
    certs_count = len(user.certificates) if getattr(user, "certificates", None) else 0
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "hashed_password": user.hashed_password,
        "role": user.role or "student",
        "is_admin": bool(user.is_admin),
        "is_verified": bool(user.is_verified),
        "selected_course_id": getattr(user, "selected_course_id", None),
        "selected_course_name": getattr(user, "selected_course_name", None),
        "course_name": course_name,
        "xp": user.xp or 0,
        "level": user.level or 1,
        "streak_days": user.streak_days or 0,
        "total_tasks_completed": user.total_tasks_completed or 0,
        "last_active_date": user.last_active_date,
        "gamification_badges": user.gamification_badges if isinstance(user.gamification_badges, list) else [],
        "enrolled_skills_count": enrolled_count,
        "certificates_count": certs_count,
        "created_at": _iso_or_none(user.created_at),
        "deleted_at": _iso_or_none(getattr(user, "deleted_at", None)),
    }


def serialize_visitor_log_snapshot(
    log: models.VisitorLog,
    username: Optional[str] = None,
) -> Dict[str, Any]:
    """Create a lightweight JSONB-ready snapshot of a visitor log prior to purging from `visitor_logs`."""
    return {
        "id": log.id,
        "user_id": log.user_id,
        "username": username,
        "visitor_fingerprint": getattr(log, "visitor_fingerprint", None),
        "ip_hash": getattr(log, "ip_hash", None),
        "is_authenticated": bool(getattr(log, "is_authenticated", False) or log.user_id is not None),
        "ip_address": log.ip_address,
        "user_agent": log.user_agent,
        "path": log.path or "/",
        "referrer": log.referrer,
        "visited_at": _iso_or_none(log.visited_at),
        "deleted_at": _iso_or_none(getattr(log, "deleted_at", None)),
    }


def purge_user_from_live_tables(target_user: models.User, db: Session) -> None:
    """Safely cascade-purge a learner from active operational tables inside the caller's transaction."""
    user_id = target_user.id
    email = (target_user.email or "").lower()

    db.query(models.Message).filter(
        (models.Message.sender_id == user_id) | (models.Message.receiver_id == user_id)
    ).delete(synchronize_session=False)

    db.query(models.MessageQueue).filter(
        (models.MessageQueue.sender_id == user_id) | (models.MessageQueue.receiver_id == user_id)
    ).delete(synchronize_session=False)

    db.query(models.CateringSubmission).filter(models.CateringSubmission.user_id == user_id).delete(synchronize_session=False)
    db.query(models.BarbingSubmission).filter(models.BarbingSubmission.user_id == user_id).delete(synchronize_session=False)
    db.query(models.TailoringSubmission).filter(models.TailoringSubmission.user_id == user_id).delete(synchronize_session=False)
    db.query(models.SolarCalculation).filter(models.SolarCalculation.user_id == user_id).delete(synchronize_session=False)
    db.query(models.ProjectSubmission).filter(models.ProjectSubmission.user_id == user_id).delete(synchronize_session=False)
    db.query(models.MentorReview).filter(models.MentorReview.reviewer_id == user_id).delete(synchronize_session=False)

    db.query(models.PracticalSubmission).filter(models.PracticalSubmission.user_id == user_id).delete(synchronize_session=False)
    db.query(models.PracticalSubmission).filter(models.PracticalSubmission.reviewed_by_id == user_id).update(
        {models.PracticalSubmission.reviewed_by_id: None},
        synchronize_session=False,
    )

    db.query(models.UserProgress).filter(models.UserProgress.user_id == user_id).delete(synchronize_session=False)
    db.query(models.StudentChapterProgress).filter(models.StudentChapterProgress.user_id == user_id).delete(synchronize_session=False)
    db.query(models.StudentChecklistProgress).filter(models.StudentChecklistProgress.user_id == user_id).delete(synchronize_session=False)
    db.query(models.StudentAnalytics).filter(models.StudentAnalytics.user_id == user_id).delete(synchronize_session=False)

    db.query(models.ShowcaseUpvote).filter(models.ShowcaseUpvote.user_id == user_id).delete(synchronize_session=False)
    db.query(models.ShowcaseComment).filter(models.ShowcaseComment.user_id == user_id).delete(synchronize_session=False)
    user_posts = db.query(models.ShowcasePost).filter(models.ShowcasePost.user_id == user_id).all()
    for post in user_posts:
        db.delete(post)

    db.query(models.TeamMember).filter(
        (models.TeamMember.user_id == user_id) | (func.lower(models.TeamMember.email) == email)
    ).delete(synchronize_session=False)

    student_records = db.query(models.Student).filter(func.lower(models.Student.email) == email).all()
    for student_rec in student_records:
        db.query(models.Submission).filter(models.Submission.student_id == student_rec.id).delete(synchronize_session=False)
        db.delete(student_rec)

    db.query(models.VisitorLog).filter(models.VisitorLog.user_id == user_id).update(
        {models.VisitorLog.user_id: None},
        synchronize_session=False,
    )

    db.delete(target_user)


def archive_learner_to_cold_storage(
    target_user: models.User,
    db: Session,
    course_name: str = "No Course Selected",
) -> models.ArchivedRecord:
    """Move a learner into `archived_records` and purge them from `users` (caller commits)."""
    if is_protected_owner(target_user):
        raise ValueError("Platform Owner accounts cannot be archived or deleted.")

    now = datetime.now(timezone.utc)
    snapshot = serialize_learner_snapshot(target_user, course_name=course_name)
    archived = models.ArchivedRecord(
        record_type="learner",
        original_id=target_user.id,
        email_or_identifier=(target_user.email or target_user.username or f"learner-{target_user.id}")[:255],
        payload=snapshot,
        deleted_at=_as_utc(getattr(target_user, "deleted_at", None)) or now,
        archived_at=now,
    )
    db.add(archived)
    db.flush()
    purge_user_from_live_tables(target_user, db)
    return archived


def archive_visitor_log_to_cold_storage(
    log: models.VisitorLog,
    db: Session,
    username: Optional[str] = None,
) -> models.ArchivedRecord:
    """Move a visitor log into `archived_records` and purge it from `visitor_logs` (caller commits)."""
    now = datetime.now(timezone.utc)
    snapshot = serialize_visitor_log_snapshot(log, username=username)
    identifier = (
        getattr(log, "visitor_fingerprint", None)
        or getattr(log, "ip_hash", None)
        or (f"user:{log.user_id}" if log.user_id else None)
        or (log.path or "/")
    )
    archived = models.ArchivedRecord(
        record_type="visitor_log",
        original_id=log.id,
        email_or_identifier=str(identifier)[:255],
        payload=snapshot,
        deleted_at=_as_utc(getattr(log, "deleted_at", None)) or now,
        archived_at=now,
    )
    db.add(archived)
    db.flush()
    db.delete(log)
    return archived


def run_expired_trash_archive_cleanup(
    db: Session,
    retention_days: Optional[int] = None,
) -> Dict[str, Any]:
    """Move all Trash records older than `retention_days` into `archived_records` and purge from live tables."""
    effective_days = get_retention_days(retention_days)
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=effective_days)

    archived_learners_count = 0
    archived_visitors_count = 0

    # 1. Expired trashed learners
    trashed_users = (
        db.query(models.User)
        .filter(models.User.deleted_at.isnot(None))
        .all()
    )
    for user in trashed_users:
        if is_protected_owner(user):
            continue
        del_ts = _as_utc(user.deleted_at)
        if del_ts is not None and del_ts <= cutoff:
            course_name = (getattr(user, "selected_course_name", None) or "").strip() or "No Course Selected"
            archive_learner_to_cold_storage(user, db, course_name=course_name)
            archived_learners_count += 1

    # 2. Expired trashed visitor logs
    trashed_logs = (
        db.query(models.VisitorLog)
        .filter(models.VisitorLog.deleted_at.isnot(None))
        .all()
    )
    for log in trashed_logs:
        del_ts = _as_utc(log.deleted_at)
        if del_ts is not None and del_ts <= cutoff:
            archive_visitor_log_to_cold_storage(log, db)
            archived_visitors_count += 1

    if archived_learners_count > 0 or archived_visitors_count > 0:
        db.commit()

    total_archived = archived_learners_count + archived_visitors_count
    logger.info(
        "[COLD-ARCHIVE-CLEANUP] Retention=%dd cutoff=%s archived=%d (learners=%d, visitors=%d)",
        effective_days,
        cutoff.isoformat(),
        total_archived,
        archived_learners_count,
        archived_visitors_count,
    )
    return {
        "retention_days": effective_days,
        "cutoff_timestamp": cutoff,
        "archived_learners_count": archived_learners_count,
        "archived_visitors_count": archived_visitors_count,
        "total_archived_count": total_archived,
    }


def restore_record_from_cold_archive(
    record: models.ArchivedRecord,
    db: Session,
) -> Dict[str, Any]:
    """Restore an archived learner or visitor log from `archived_records` back into active tables."""
    payload = record.payload if isinstance(record.payload, dict) else {}

    if record.record_type == "learner":
        email = str(payload.get("email") or record.email_or_identifier or "").strip().lower()
        username = str(payload.get("username") or email.split("@")[0] or f"restored_{record.original_id}").strip()

        if not email:
            raise ValueError("Archived learner payload is missing an email address.")

        conflict = (
            db.query(models.User)
            .filter(
                (func.lower(func.trim(models.User.email)) == email)
                | (func.lower(func.trim(models.User.username)) == username.lower())
            )
            .first()
        )
        if conflict:
            raise ValueError(
                f"Cannot restore learner '{email}': an existing account already uses this email or username."
            )

        selected_course_id = payload.get("selected_course_id")
        if selected_course_id is not None:
            exists_skill = (
                db.query(models.VocationalSkill)
                .filter(models.VocationalSkill.id == selected_course_id)
                .first()
            )
            if not exists_skill:
                selected_course_id = None

        restored_user = models.User(
            username=username[:100],
            email=email[:150],
            hashed_password=str(payload.get("hashed_password") or auth.get_password_hash("RestoredUser123!")),
            role=str(payload.get("role") or "student")[:50],
            is_admin=bool(payload.get("is_admin", False)),
            is_verified=bool(payload.get("is_verified", False)),
            selected_course_id=selected_course_id,
            selected_course_name=payload.get("selected_course_name") or (
                None if payload.get("course_name") in (None, "", "No Course Selected") else str(payload.get("course_name"))[:200]
            ),
            xp=int(payload.get("xp") or 0),
            level=int(payload.get("level") or 1),
            streak_days=int(payload.get("streak_days") or 0),
            total_tasks_completed=int(payload.get("total_tasks_completed") or 0),
            last_active_date=payload.get("last_active_date"),
            gamification_badges=payload.get("gamification_badges") if isinstance(payload.get("gamification_badges"), list) else [],
            created_at=_parse_iso_dt(payload.get("created_at")) or datetime.now(timezone.utc),
            status="active",
            deleted_at=None,
        )
        db.add(restored_user)
        db.flush()
        db.delete(record)
        db.commit()
        db.refresh(restored_user)
        return {
            "record_type": "learner",
            "restored_id": restored_user.id,
            "email_or_identifier": restored_user.email,
        }

    if record.record_type == "visitor_log":
        linked_user_id = payload.get("user_id")
        if linked_user_id is not None:
            user_exists = db.query(models.User).filter(models.User.id == linked_user_id).first()
            if not user_exists:
                linked_user_id = None

        restored_log = models.VisitorLog(
            user_id=linked_user_id,
            visitor_fingerprint=payload.get("visitor_fingerprint"),
            ip_hash=payload.get("ip_hash"),
            is_authenticated=bool(payload.get("is_authenticated", False) and linked_user_id is not None),
            ip_address=payload.get("ip_address"),
            user_agent=payload.get("user_agent"),
            path=payload.get("path") or "/",
            referrer=payload.get("referrer"),
            visited_at=_parse_iso_dt(payload.get("visited_at")) or datetime.now(timezone.utc),
            status="active",
            deleted_at=None,
        )
        db.add(restored_log)
        db.flush()
        db.delete(record)
        db.commit()
        db.refresh(restored_log)
        return {
            "record_type": "visitor_log",
            "restored_id": restored_log.id,
            "email_or_identifier": record.email_or_identifier,
        }

    raise ValueError(f"Unsupported archive record_type: {record.record_type}")
