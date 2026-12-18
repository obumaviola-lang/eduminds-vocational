"""
app/services/credentials_service.py

2-Milestone Credential System for EduMinds Vocational (reusable across all 8-week tracks):
  1. Mid-Track Milestone Badge (`milestone_badge`): automatically unlocked at 100% Week 4 (50% of track)
  2. Final Completion Certificate (`final_certificate`): automatically unlocked at 100% Week 8 (100% of track)

Global Learner Wording Rule:
- Achievement headlines and body text are globally welcoming and location-neutral.
- "Yenagoa, Bayelsa State, Nigeria" appears cleanly ONLY as the issuing organization's
  registered Head Office address in the issuer/footer block.
"""

from __future__ import annotations

import logging
import secrets
import string
from datetime import datetime, timezone
from typing import Dict, List, Optional, Sequence, Tuple

from sqlalchemy.orm import Session

from app import models, schemas
from app.services.lifecycle_archive import active_user_conditions

logger = logging.getLogger(__name__)

OFFICIAL_WEBSITE_URL = "https://learneduminds.com"
ISSUER_PRODUCT_NAME = "EduMinds Vocational"
ISSUER_LEGAL_ENTITY = "EduMinds Vocational Venture"
ISSUER_HEAD_OFFICE = "Yenagoa, Bayelsa State, Nigeria"

TRACK_TITLES_BY_SLUG: Dict[str, str] = {
    "modern-grooming": "Barbing & Modern Grooming",
    "tailoring": "Fashion Design & Tailoring",
    "catering": "Catering & Culinary Arts",
    "hairdressing": "Hairdressing & Cosmetology",
    "solar": "Solar Energy Installation",
    "marine-engine": "Marine Engine Maintenance",
    "aquaculture": "Aquaculture & Fish Farming",
    "welding": "Welding & Fabrication",
    "plumbing": "Plumbing & Pipefitting",
}


def normalize_credential_track_slug(raw: Optional[str]) -> str:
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


def get_track_display_title(track_slug: str) -> str:
    canonical = normalize_credential_track_slug(track_slug)
    return TRACK_TITLES_BY_SLUG.get(canonical, canonical.replace("-", " ").title())


def _generate_unique_credential_code(db: Session, credential_type: str) -> str:
    prefix = "EDM-MB" if credential_type == "milestone_badge" else "EDM-FC"
    alphabet = string.ascii_uppercase + string.digits
    for _ in range(25):
        suffix = "".join(secrets.choice(alphabet) for _ in range(6))
        code = f"{prefix}-{suffix}"
        exists = (
            db.query(models.StudentCredential.id)
            .filter(models.StudentCredential.credential_id == code)
            .first()
        )
        if not exists:
            return code
    return f"{prefix}-{secrets.token_hex(4).upper()}"


def serialize_credential(
    row: models.StudentCredential,
    student_name: str,
) -> schemas.StudentCredentialOut:
    return schemas.StudentCredentialOut(
        id=row.id,
        user_id=row.user_id,
        student_name=student_name,
        track_slug=row.track_slug,
        track_title=row.track_title,
        credential_type=row.credential_type,
        credential_id=row.credential_id,
        title=row.title,
        milestone_week=row.milestone_week,
        issued_at=row.issued_at,
        verification_url=f"{OFFICIAL_WEBSITE_URL}/verify/{row.credential_id}",
        is_earned=True,
    )


def ensure_milestone_credential(
    db: Session,
    user: models.User,
    track_slug: str,
    credential_type: str,
) -> Tuple[models.StudentCredential, bool]:
    """Idempotently issue either `milestone_badge` (Week 4) or `final_certificate` (Week 8)."""
    canonical_slug = normalize_credential_track_slug(track_slug)
    existing = (
        db.query(models.StudentCredential)
        .filter(
            models.StudentCredential.user_id == user.id,
            models.StudentCredential.track_slug == canonical_slug,
            models.StudentCredential.credential_type == credential_type,
        )
        .first()
    )
    if existing:
        return existing, False

    track_title = get_track_display_title(canonical_slug)
    is_badge = credential_type == "milestone_badge"
    milestone_week = 4 if is_badge else 8
    cred_title = (
        f"{track_title} Foundations — Verified"
        if is_badge
        else f"{track_title} — Certificate of Completion"
    )
    cred_code = _generate_unique_credential_code(db, credential_type)
    now = datetime.now(timezone.utc)

    record = models.StudentCredential(
        user_id=user.id,
        track_slug=canonical_slug,
        track_title=track_title,
        credential_type=credential_type,
        credential_id=cred_code,
        title=cred_title,
        milestone_week=milestone_week,
        issued_at=now,
    )
    db.add(record)
    db.flush()

    logger.info(
        "[CREDENTIALS] Issued %s (%s) to user=%s (%s) for track=%s",
        credential_type,
        cred_code,
        user.id,
        user.username,
        canonical_slug,
    )
    return record, True


def evaluate_and_issue_track_credentials(
    db: Session,
    user: models.User,
    track_slug: str,
    completed_weeks: Sequence[int],
) -> List[schemas.StudentCredentialOut]:
    """Auto-issue Week 4 Milestone Badge (at 100% Week 4) and Week 8 Final Certificate (at 100% Week 8)."""
    done_set = {int(w) for w in completed_weeks}
    student_name = user.username or user.email or f"Learner #{user.id}"
    newly_issued: List[schemas.StudentCredentialOut] = []

    # Milestone 1: Week 4 hits 100% (50% of 8-week track)
    if 4 in done_set or len(done_set) >= 4:
        badge_row, created = ensure_milestone_credential(db, user, track_slug, "milestone_badge")
        if created:
            newly_issued.append(serialize_credential(badge_row, student_name))

    # Milestone 2: Week 8 hits 100% (100% of 8-week track)
    if 8 in done_set or len(done_set) >= 8:
        cert_row, created = ensure_milestone_credential(db, user, track_slug, "final_certificate")
        if created:
            newly_issued.append(serialize_credential(cert_row, student_name))

    if newly_issued:
        db.commit()

    return newly_issued


def _compute_user_completed_weeks_by_track(db: Session, user_id: int) -> Dict[str, List[int]]:
    """Aggregate completed week numbers per canonical track slug from StudentSectionProgress + StudentChapterProgress."""
    weeks_map: Dict[str, set] = {}

    sec_rows = (
        db.query(models.StudentSectionProgress)
        .filter(models.StudentSectionProgress.user_id == user_id)
        .all()
    )
    for row in sec_rows:
        slug = normalize_credential_track_slug(row.track_slug)
        is_wk_done = bool(
            (row.section_id == "week-complete" and row.is_completed)
            or ((row.section_type == "quiz" or row.section_id == "quiz") and (row.passed or (row.score is not None and row.score >= 75.0)))
        )
        if is_wk_done:
            weeks_map.setdefault(slug, set()).add(int(row.week_number))
        else:
            weeks_map.setdefault(slug, set())

    # Legacy StudentChapterProgress fallback
    legacy_rows = (
        db.query(models.StudentChapterProgress, models.VideoChapter, models.VocationalSkill)
        .join(models.VideoChapter, models.StudentChapterProgress.chapter_id == models.VideoChapter.id)
        .join(models.VocationalSkill, models.VideoChapter.vocational_skill_id == models.VocationalSkill.id)
        .filter(
            models.StudentChapterProgress.user_id == user_id,
            models.StudentChapterProgress.is_completed == True,  # noqa: E712
        )
        .all()
    )
    for _prog, ch, skill in legacy_rows:
        if ch.week_number:
            slug = normalize_credential_track_slug(skill.title)
            weeks_map.setdefault(slug, set()).add(int(ch.week_number))

    return {slug: sorted(list(wks)) for slug, wks in weeks_map.items()}


def build_student_credentials_summary(
    db: Session,
    user: models.User,
) -> schemas.StudentCredentialsSummaryOut:
    """List the current student's earned and locked Milestone Badges & Final Certificates."""
    student_name = user.username or user.email or f"Learner #{user.id}"
    weeks_by_track = _compute_user_completed_weeks_by_track(db, user.id)

    # Include the student's chosen signup course even if 0% started yet
    chosen_course_name = getattr(user, "selected_course_name", None)
    if chosen_course_name:
        chosen_slug = normalize_credential_track_slug(chosen_course_name)
        weeks_by_track.setdefault(chosen_slug, [])

    if not weeks_by_track:
        weeks_by_track["modern-grooming"] = []

    # Auto-issue any earned credentials that were reached prior to this check
    for slug, done_weeks in weeks_by_track.items():
        if done_weeks:
            evaluate_and_issue_track_credentials(db, user, slug, done_weeks)

    cred_rows = (
        db.query(models.StudentCredential)
        .filter(models.StudentCredential.user_id == user.id)
        .order_by(models.StudentCredential.issued_at.desc())
        .all()
    )

    cred_by_track: Dict[str, Dict[str, schemas.StudentCredentialOut]] = {}
    all_creds_out: List[schemas.StudentCredentialOut] = []
    for row in cred_rows:
        serialized = serialize_credential(row, student_name)
        all_creds_out.append(serialized)
        cred_by_track.setdefault(row.track_slug, {})[row.credential_type] = serialized
        weeks_by_track.setdefault(row.track_slug, [])

    tracks_out: List[schemas.TrackCredentialsStatusOut] = []
    for slug in sorted(weeks_by_track.keys()):
        done_weeks = weeks_by_track[slug]
        completed_count = len(done_weeks)
        total_weeks = 8
        pct = min(100, int(round((completed_count / total_weeks) * 100)))
        badge = cred_by_track.get(slug, {}).get("milestone_badge")
        cert = cred_by_track.get(slug, {}).get("final_certificate")

        tracks_out.append(
            schemas.TrackCredentialsStatusOut(
                track_slug=slug,
                track_title=get_track_display_title(slug),
                completed_weeks_count=completed_count,
                total_weeks=total_weeks,
                progress_percent=pct,
                milestone_badge_earned=badge is not None,
                milestone_badge=badge,
                final_certificate_earned=cert is not None,
                final_certificate=cert,
            )
        )

    total_badges = sum(1 for c in all_creds_out if c.credential_type == "milestone_badge")
    total_certs = sum(1 for c in all_creds_out if c.credential_type == "final_certificate")

    return schemas.StudentCredentialsSummaryOut(
        user_id=user.id,
        student_name=student_name,
        total_earned_badges=total_badges,
        total_earned_certificates=total_certs,
        tracks=tracks_out,
        credentials=all_creds_out,
    )


def build_admin_credentials_overview(
    db: Session,
    track_filter: Optional[str] = None,
) -> schemas.AdminCredentialsOverviewOut:
    """Founder/Admin table of all active students' progress, Milestone Badge status, and Final Certificate status."""
    users = (
        db.query(models.User)
        .filter(*active_user_conditions())
        .order_by(models.User.created_at.desc().nullslast(), models.User.id.desc())
        .all()
    )

    all_creds = db.query(models.StudentCredential).all()
    creds_by_user_track: Dict[Tuple[int, str], Dict[str, models.StudentCredential]] = {}
    for c in all_creds:
        creds_by_user_track.setdefault((c.user_id, c.track_slug), {})[c.credential_type] = c

    canonical_filter = normalize_credential_track_slug(track_filter) if (track_filter and track_filter.strip().lower() not in ("", "all")) else None

    rows: List[schemas.AdminStudentCredentialRowOut] = []
    badges_earned_count = 0
    certificates_issued_count = 0

    for u in users:
        weeks_by_track = _compute_user_completed_weeks_by_track(db, u.id)
        chosen_name = getattr(u, "selected_course_name", None)
        if chosen_name:
            weeks_by_track.setdefault(normalize_credential_track_slug(chosen_name), [])

        # Also include any track where this user already holds a credential
        for (uid, slug) in creds_by_user_track.keys():
            if uid == u.id:
                weeks_by_track.setdefault(slug, [])

        # If a registered user has no track activity or selection yet, still show them cleanly
        if not weeks_by_track:
            weeks_by_track["modern-grooming"] = []

        for slug, done_weeks in weeks_by_track.items():
            if canonical_filter and slug != canonical_filter:
                continue

            # Ensure credentials are up to date if student already completed week 4 or 8
            if done_weeks:
                evaluate_and_issue_track_credentials(db, u, slug, done_weeks)
                # Refresh map entry for newly issued rows
                refreshed = (
                    db.query(models.StudentCredential)
                    .filter(
                        models.StudentCredential.user_id == u.id,
                        models.StudentCredential.track_slug == slug,
                    )
                    .all()
                )
                for rc in refreshed:
                    creds_by_user_track.setdefault((u.id, slug), {})[rc.credential_type] = rc

            total_weeks = 8
            completed_count = len(done_weeks)
            pct = min(100, int(round((completed_count / total_weeks) * 100)))
            current_wk = min(total_weeks, max(done_weeks) if done_weeks else 1)
            progress_label = f"Week {current_wk} — {pct}%"

            pair = creds_by_user_track.get((u.id, slug), {})
            badge_row = pair.get("milestone_badge")
            cert_row = pair.get("final_certificate")

            if badge_row:
                badges_earned_count += 1
            if cert_row:
                certificates_issued_count += 1

            rows.append(
                schemas.AdminStudentCredentialRowOut(
                    user_id=u.id,
                    student_name=u.username or u.email,
                    student_email=u.email,
                    track_slug=slug,
                    track_title=get_track_display_title(slug),
                    completed_weeks_count=completed_count,
                    current_week=current_wk,
                    total_weeks=total_weeks,
                    progress_percent=pct,
                    progress_label=progress_label,
                    milestone_badge_status="Earned" if badge_row else "Pending",
                    milestone_badge_issued_at=badge_row.issued_at if badge_row else None,
                    milestone_badge_code=badge_row.credential_id if badge_row else None,
                    final_certificate_status="Issued" if cert_row else "Pending",
                    final_certificate_issued_at=cert_row.issued_at if cert_row else None,
                    final_certificate_code=cert_row.credential_id if cert_row else None,
                )
            )

    # Sort highest progress & earned credentials first
    rows.sort(
        key=lambda r: (
            r.final_certificate_status == "Issued",
            r.milestone_badge_status == "Earned",
            r.progress_percent,
            r.user_id,
        ),
        reverse=True,
    )

    return schemas.AdminCredentialsOverviewOut(
        total_students=len({r.user_id for r in rows}),
        badges_earned_count=badges_earned_count,
        certificates_issued_count=certificates_issued_count,
        rows=rows,
    )


def build_sample_credentials_preview(
    track_slug: str = "modern-grooming",
    student_name: Optional[str] = None,
) -> schemas.CredentialPreviewOut:
    """Return Founder/Admin sample Milestone Badge & Final Certificate preview data (location-neutral learner framing)."""
    canonical = normalize_credential_track_slug(track_slug)
    track_title = get_track_display_title(canonical)
    display_name = (student_name or "").strip() or "Obuma Ni-ebisu"
    now = datetime.now(timezone.utc)
    slug_tag = canonical.replace("-", "")[:4].upper()

    badge_code = f"EDM-MB-{slug_tag}04"
    cert_code = f"EDM-FC-{slug_tag}08"

    return schemas.CredentialPreviewOut(
        student_name=display_name,
        track_slug=canonical,
        track_title=track_title,
        issuer_name=ISSUER_PRODUCT_NAME,
        issuer_entity=ISSUER_LEGAL_ENTITY,
        head_office=ISSUER_HEAD_OFFICE,
        official_url=OFFICIAL_WEBSITE_URL,
        milestone_badge=schemas.StudentCredentialOut(
            id=0,
            user_id=0,
            student_name=display_name,
            track_slug=canonical,
            track_title=track_title,
            credential_type="milestone_badge",
            credential_id=badge_code,
            title=f"{track_title} Foundations — Verified",
            milestone_week=4,
            issued_at=now,
            verification_url=f"{OFFICIAL_WEBSITE_URL}/verify/{badge_code}",
            is_earned=True,
        ),
        final_certificate=schemas.StudentCredentialOut(
            id=0,
            user_id=0,
            student_name=display_name,
            track_slug=canonical,
            track_title=track_title,
            credential_type="final_certificate",
            credential_id=cert_code,
            title=f"{track_title} — Certificate of Completion",
            milestone_week=8,
            issued_at=now,
            verification_url=f"{OFFICIAL_WEBSITE_URL}/verify/{cert_code}",
            is_earned=True,
        ),
    )
