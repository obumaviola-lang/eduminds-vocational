"""
app/routers/recruiter.py

Global Employer & Recruiter Portal Endpoints for EduMinds Vocational:
- Filterable directory of certified vocational graduates
- Secure employer certificate verification
- Direct recruiter outreach & candidate inquiry
- Student talent profile management
- Platform-wide talent & workforce statistics
"""

import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, or_

from app import models, database, auth_utils
from app.schemas_recruiter import (
    TalentCardOut,
    TalentCertificateSummary,
    TalentDirectoryResponse,
    RecruiterContactRequest,
    RecruiterContactResponse,
    RecruiterVerificationResponse,
    TalentProfileUpsertRequest,
    TalentProfileOut,
    RecruiterStatsResponse,
)
from app.services.certificate_service import VERIFY_BASE_URL

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/recruiter", tags=["Employer & Recruiter Portal"])


def _generate_default_badges(user: models.User, certs: List[models.Certificate], profile: Optional[models.TalentProfile]) -> List[str]:
    """Derive smart badges based on certification history, score thresholds, and profile."""
    badges = set(profile.badges if profile and profile.badges else [])

    if certs:
        badges.add("Verified Graduate")
        highest = max((c.score or 100.0) for c in certs)
        if highest >= 95.0:
            badges.add("Top 5% Practical Score")
        elif highest >= 90.0:
            badges.add("Distinction")

        if len(certs) >= 2:
            badges.add("Multi-Track Certified")

    # Trade-specific badges
    for c in certs:
        cname = (c.course_name or "").lower()
        if "marine" in cname or "outboard" in cname:
            badges.add("Marine Powerhead Certified")
        if "solar" in cname or "inverter" in cname:
            badges.add("Solar PV & High Voltage Safety")
        if "weld" in cname:
            badges.add("SMAW/GMAW Structural Welder")
        if "barb" in cname or "groom" in cname:
            badges.add("Master Groomer & Sanitation")
        if "tailor" in cname or "fashion" in cname:
            badges.add("Master Pattern Maker")
        if "plumb" in cname or "pipe" in cname:
            badges.add("PPR Fusion Certified")

    # Local workforce badge
    loc = (profile.location if profile else "") or "Bayelsa"
    if "bayelsa" in loc.lower() or (profile and profile.state and "bayelsa" in profile.state.lower()):
        badges.add("Bayelsa Delta Specialist")

    return sorted(list(badges))


@router.get(
    "/talents",
    response_model=TalentDirectoryResponse,
    summary="Search & filter certified vocational talent",
    description="Returns a filterable directory of certified graduates and apprentices for global recruiters.",
)
def get_talent_directory(
    skill_id: Optional[int] = Query(None, description="Filter by vocational skill track ID"),
    min_score: Optional[float] = Query(None, ge=0, le=100, description="Minimum verified certification score"),
    location: Optional[str] = Query(None, description="Filter by state or city (e.g. Bayelsa, Yenagoa)"),
    work_preference: Optional[str] = Query(None, description="remote, onsite, hybrid, or both"),
    q: Optional[str] = Query(None, description="Search keyword matching name, headline, bio, or trade"),
    is_available_only: bool = Query(True, description="Only show candidates actively open for hire"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(database.get_db),
):
    """Filterable directory of certified candidates."""
    # Find all users who either have a TalentProfile or have at least 1 verified certificate
    query = db.query(models.User).join(models.Certificate, models.Certificate.user_id == models.User.id)

    if skill_id is not None:
        query = query.filter(models.Certificate.skill_id == skill_id)

    if min_score is not None:
        query = query.filter(models.Certificate.score >= min_score)

    # Distinct users
    users = query.distinct().all()

    # Now load and filter talent items
    talent_cards: List[TalentCardOut] = []

    for user in users:
        profile = db.query(models.TalentProfile).filter(models.TalentProfile.user_id == user.id).first()

        # Availability filter
        if is_available_only and profile and not profile.is_available_for_hire:
            continue

        # Visibility filter
        if profile and not profile.is_public:
            continue

        # Work preference filter
        if work_preference and profile:
            pref = profile.work_preference.lower()
            if work_preference.lower() not in [pref, "both", "all"]:
                continue

        # Location filter
        if location:
            loc_str = (profile.location if profile else "") + " " + (profile.state if profile else "")
            if location.lower() not in loc_str.lower():
                continue

        # Certificates for this user
        certs = (
            db.query(models.Certificate)
            .filter(models.Certificate.user_id == user.id, models.Certificate.is_valid == True)
            .order_by(models.Certificate.score.desc())
            .all()
        )

        if not certs:
            continue

        highest_score = max((c.score or 100.0) for c in certs)
        if min_score is not None and highest_score < min_score:
            continue

        full_name = getattr(user, "full_name", None) or user.username or "Certified Graduate"
        primary_track = certs[0].course_name if certs else "Vocational Specialist"
        primary_skill_id = certs[0].skill_id if certs else None

        headline = profile.headline if profile and profile.headline else f"Certified {primary_track} Specialist"
        bio = profile.bio if profile else None
        user_loc = profile.location if profile and profile.location else "Bayelsa, Nigeria"
        badges = _generate_default_badges(user, certs, profile)

        # Keyword search filter (q)
        if q:
            search_corpus = f"{full_name} {user.username} {headline} {bio or ''} {primary_track} {' '.join(badges)}".lower()
            if q.lower() not in search_corpus:
                continue

        cert_summaries = [
            TalentCertificateSummary(
                cert_id=c.cert_id,
                course_name=c.course_name,
                score=c.score or 100.0,
                issue_date=c.issue_date,
                is_valid=c.is_valid,
                verification_url=c.verification_url or f"{VERIFY_BASE_URL}/{c.cert_id}",
            )
            for c in certs
        ]

        talent_cards.append(
            TalentCardOut(
                user_id=user.id,
                full_name=full_name,
                username=user.username,
                headline=headline,
                bio=bio,
                location=user_loc,
                state=profile.state if profile else "Bayelsa",
                country=profile.country if profile else "Nigeria",
                work_preference=profile.work_preference if profile else "both",
                years_of_experience=profile.years_of_experience if profile else 1,
                is_available_for_hire=profile.is_available_for_hire if profile else True,
                badges=badges,
                primary_track=primary_track,
                primary_skill_id=primary_skill_id,
                certificates_count=len(certs),
                highest_score=highest_score,
                certificates=cert_summaries,
                portfolio_url=profile.portfolio_url if profile else f"/portfolio/{user.id}",
                linkedin_url=profile.linkedin_url if profile else None,
                github_url=profile.github_url if profile else None,
            )
        )

    # Sort candidates by highest score and cert count descending
    talent_cards.sort(key=lambda t: (t.highest_score, t.certificates_count), reverse=True)

    # Paginate
    total = len(talent_cards)
    start_idx = (page - 1) * limit
    paged_items = talent_cards[start_idx : start_idx + limit]

    return TalentDirectoryResponse(
        total=total,
        page=page,
        limit=limit,
        talents=paged_items,
    )


@router.get(
    "/verify/{cert_id}",
    response_model=RecruiterVerificationResponse,
    summary="Secure employer certificate verification check",
    description="Verifies a certificate ID and returns candidate profile, score, and course validity.",
)
def verify_certificate_for_recruiter(cert_id: str, db: Session = Depends(database.get_db)):
    """Employer certificate lookup and verification check."""
    cert_id_clean = cert_id.strip().upper()
    cert = db.query(models.Certificate).filter(models.Certificate.cert_id == cert_id_clean).first()

    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Certificate '{cert_id_clean}' not found in official registry.",
        )

    profile = None
    if cert.user_id:
        profile = db.query(models.TalentProfile).filter(models.TalentProfile.user_id == cert.user_id).first()

    user = db.query(models.User).filter(models.User.id == cert.user_id).first() if cert.user_id else None
    badges = _generate_default_badges(user, [cert], profile) if user else ["Verified Graduate"]

    return RecruiterVerificationResponse(
        verified=cert.is_valid,
        cert_id=cert.cert_id,
        student_name=cert.student_name,
        course_name=cert.course_name,
        score=cert.score or 100.0,
        issue_date=cert.issue_date,
        is_valid=cert.is_valid,
        verification_url=cert.verification_url or f"{VERIFY_BASE_URL}/{cert.cert_id}",
        talent_user_id=cert.user_id,
        talent_headline=profile.headline if profile else f"Certified {cert.course_name} Specialist",
        talent_location=profile.location if profile else "Bayelsa, Nigeria",
        talent_badges=badges,
        portfolio_url=profile.portfolio_url if profile else (f"/portfolio/{cert.user_id}" if cert.user_id else None),
    )


@router.post(
    "/contact",
    response_model=RecruiterContactResponse,
    summary="Send recruitment inquiry to a certified candidate",
    description="Allows global employers to message or request an interview with a graduate.",
)
def contact_candidate(
    payload: RecruiterContactRequest,
    db: Session = Depends(database.get_db),
):
    """Submit a recruiter contact or job inquiry."""
    candidate = db.query(models.User).filter(models.User.id == payload.talent_user_id).first()
    if not candidate:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Candidate user record not found.",
        )

    contact_record = models.RecruiterContact(
        talent_user_id=payload.talent_user_id,
        recruiter_name=payload.recruiter_name,
        recruiter_email=payload.recruiter_email,
        company_name=payload.company_name,
        job_title=payload.job_title,
        job_location=payload.job_location,
        job_type=payload.job_type or "Full-time",
        salary_range=payload.salary_range,
        message=payload.message,
        status="pending",
    )
    db.add(contact_record)
    db.commit()
    db.refresh(contact_record)

    logger.info(
        "Recruiter inquiry sent: recruiter='%s' company='%s' candidate_id=%d job='%s'",
        payload.recruiter_name,
        payload.company_name,
        candidate.id,
        payload.job_title,
    )

    candidate_name = getattr(candidate, "full_name", None) or candidate.username or "Candidate"

    return RecruiterContactResponse(
        success=True,
        message=f"Your inquiry for '{payload.job_title}' has been delivered to {candidate_name}.",
        inquiry_id=contact_record.id,
        candidate_name=candidate_name,
        candidate_email=candidate.email,
    )


@router.get(
    "/profile/me",
    response_model=TalentProfileOut,
    summary="Get current student's talent profile",
)
def get_my_talent_profile(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Retrieve talent profile for the authenticated student."""
    profile = db.query(models.TalentProfile).filter(models.TalentProfile.user_id == current_user.id).first()
    certs = (
        db.query(models.Certificate)
        .filter(models.Certificate.user_id == current_user.id, models.Certificate.is_valid == True)
        .all()
    )

    if not profile:
        # Create default profile if not exists
        full_name = getattr(current_user, "full_name", None) or current_user.username
        primary_track = certs[0].course_name if certs else "Vocational Apprentice"
        primary_skill_id = certs[0].skill_id if certs else None
        badges = _generate_default_badges(current_user, certs, None)

        profile = models.TalentProfile(
            user_id=current_user.id,
            headline=f"Certified {primary_track} Specialist",
            bio=f"Passionate hands-on technician certified in {primary_track}.",
            location="Bayelsa, Nigeria",
            state="Bayelsa",
            country="Nigeria",
            work_preference="both",
            years_of_experience=1,
            is_public=True,
            is_available_for_hire=True,
            badges=badges,
            primary_skill_id=primary_skill_id,
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)

    cert_summaries = [
        TalentCertificateSummary(
            cert_id=c.cert_id,
            course_name=c.course_name,
            score=c.score or 100.0,
            issue_date=c.issue_date,
            is_valid=c.is_valid,
            verification_url=c.verification_url or f"{VERIFY_BASE_URL}/{c.cert_id}",
        )
        for c in certs
    ]

    primary_skill = (
        db.query(models.VocationalSkill).filter(models.VocationalSkill.id == profile.primary_skill_id).first()
        if profile.primary_skill_id
        else None
    )

    return TalentProfileOut(
        id=profile.id,
        user_id=current_user.id,
        full_name=getattr(current_user, "full_name", None) or current_user.username,
        email=current_user.email,
        headline=profile.headline,
        bio=profile.bio,
        location=profile.location or "Bayelsa, Nigeria",
        state=profile.state,
        country=profile.country,
        work_preference=profile.work_preference,
        years_of_experience=profile.years_of_experience,
        phone=profile.phone,
        whatsapp=profile.whatsapp,
        linkedin_url=profile.linkedin_url,
        portfolio_url=profile.portfolio_url or f"/portfolio/{current_user.id}",
        github_url=profile.github_url,
        is_public=profile.is_public,
        is_available_for_hire=profile.is_available_for_hire,
        badges=profile.badges or _generate_default_badges(current_user, certs, profile),
        primary_skill_id=profile.primary_skill_id,
        primary_track_title=getattr(primary_skill, "title", None) or getattr(primary_skill, "name", None) if primary_skill else None,
        certificates=cert_summaries,
    )


@router.post(
    "/profile/me",
    response_model=TalentProfileOut,
    summary="Create or update student's talent profile",
)
def upsert_my_talent_profile(
    payload: TalentProfileUpsertRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Update talent profile settings and availability."""
    profile = db.query(models.TalentProfile).filter(models.TalentProfile.user_id == current_user.id).first()
    certs = (
        db.query(models.Certificate)
        .filter(models.Certificate.user_id == current_user.id, models.Certificate.is_valid == True)
        .all()
    )

    if not profile:
        profile = models.TalentProfile(user_id=current_user.id)
        db.add(profile)

    if payload.headline is not None:
        profile.headline = payload.headline
    if payload.bio is not None:
        profile.bio = payload.bio
    if payload.location is not None:
        profile.location = payload.location
    if payload.state is not None:
        profile.state = payload.state
    if payload.country is not None:
        profile.country = payload.country
    if payload.work_preference is not None:
        profile.work_preference = payload.work_preference
    if payload.years_of_experience is not None:
        profile.years_of_experience = payload.years_of_experience
    if payload.phone is not None:
        profile.phone = payload.phone
    if payload.whatsapp is not None:
        profile.whatsapp = payload.whatsapp
    if payload.linkedin_url is not None:
        profile.linkedin_url = payload.linkedin_url
    if payload.portfolio_url is not None:
        profile.portfolio_url = payload.portfolio_url
    if payload.github_url is not None:
        profile.github_url = payload.github_url
    if payload.is_public is not None:
        profile.is_public = payload.is_public
    if payload.is_available_for_hire is not None:
        profile.is_available_for_hire = payload.is_available_for_hire
    if payload.badges is not None:
        profile.badges = payload.badges
    if payload.primary_skill_id is not None:
        profile.primary_skill_id = payload.primary_skill_id

    db.commit()
    db.refresh(profile)

    cert_summaries = [
        TalentCertificateSummary(
            cert_id=c.cert_id,
            course_name=c.course_name,
            score=c.score or 100.0,
            issue_date=c.issue_date,
            is_valid=c.is_valid,
            verification_url=c.verification_url or f"{VERIFY_BASE_URL}/{c.cert_id}",
        )
        for c in certs
    ]

    primary_skill = (
        db.query(models.VocationalSkill).filter(models.VocationalSkill.id == profile.primary_skill_id).first()
        if profile.primary_skill_id
        else None
    )

    return TalentProfileOut(
        id=profile.id,
        user_id=current_user.id,
        full_name=getattr(current_user, "full_name", None) or current_user.username,
        email=current_user.email,
        headline=profile.headline,
        bio=profile.bio,
        location=profile.location or "Bayelsa, Nigeria",
        state=profile.state,
        country=profile.country,
        work_preference=profile.work_preference,
        years_of_experience=profile.years_of_experience,
        phone=profile.phone,
        whatsapp=profile.whatsapp,
        linkedin_url=profile.linkedin_url,
        portfolio_url=profile.portfolio_url or f"/portfolio/{current_user.id}",
        github_url=profile.github_url,
        is_public=profile.is_public,
        is_available_for_hire=profile.is_available_for_hire,
        badges=profile.badges or _generate_default_badges(current_user, certs, profile),
        primary_skill_id=profile.primary_skill_id,
        primary_track_title=getattr(primary_skill, "title", None) or getattr(primary_skill, "name", None) if primary_skill else None,
        certificates=cert_summaries,
    )


@router.get(
    "/stats",
    response_model=RecruiterStatsResponse,
    summary="Platform talent & certification statistics",
)
def get_recruiter_portal_stats(db: Session = Depends(database.get_db)):
    """Aggregate statistics for global recruiters."""
    total_talents = db.query(models.User).join(models.Certificate, models.Certificate.user_id == models.User.id).distinct().count()
    total_certificates = db.query(models.Certificate).filter(models.Certificate.is_valid == True).count()

    avg_score_row = db.query(func.avg(models.Certificate.score)).filter(models.Certificate.is_valid == True).first()
    avg_score = round(float(avg_score_row[0] or 95.0), 1)

    # Top certified tracks
    tracks_query = (
        db.query(
            models.Certificate.course_name,
            func.count(models.Certificate.id).label("count"),
        )
        .filter(models.Certificate.is_valid == True)
        .group_by(models.Certificate.course_name)
        .order_by(func.count(models.Certificate.id).desc())
        .limit(5)
        .all()
    )

    top_tracks = [{"course_name": r[0], "certified_count": r[1]} for r in tracks_query]

    # Bayelsa workforce count
    bayelsa_count = (
        db.query(models.TalentProfile)
        .filter(
            or_(
                func.lower(models.TalentProfile.location).contains("bayelsa"),
                func.lower(models.TalentProfile.state).contains("bayelsa"),
            )
        )
        .count()
    )
    if bayelsa_count == 0 and total_talents > 0:
        bayelsa_count = total_talents

    return RecruiterStatsResponse(
        total_talents=total_talents,
        total_certificates=total_certificates,
        average_score=avg_score,
        top_tracks=top_tracks,
        bayelsa_workforce_count=bayelsa_count,
    )
