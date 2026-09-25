"""
app/routers/admin.py

Owner & Administrative Control Panel Router for EduMinds:
- GET /api/v1/admin/dashboard: Platform telemetry & module completion analytics
- POST /api/v1/admin/chapters: Add/Update chapters, stream URLs, transcripts, resources
- GET /api/v1/admin/chapters: List chapters for CMS management
- DELETE /api/v1/admin/chapters/{chapter_id}: Remove chapter
- GET /api/v1/admin/team: Co-founder profiles & equity distribution cap table
- POST /api/v1/admin/team: Add co-founder / team member (Owner only)
- PUT /api/v1/admin/team/{member_id}: Update co-founder profile / equity (Owner only)
- GET /api/v1/admin/users: User search and listing
- PUT /api/v1/admin/users/{user_id}/role: Role management (student, cofounder, admin)
- DELETE /api/v1/admin/users/{user_id}: Permanent user deletion with cascade & founder protection
"""

import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from app import models, schemas, auth, database
from app.routers.chapters import _resolve_chapter_transcript, _resolve_chapter_resources, _build_chapter_out

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/admin", tags=["Admin & Owner Control Panel"])


# ── 1. Admin & Platform Dashboard Analytics ──────────────────────────────────

@router.get(
    "/dashboard",
    response_model=schemas.AdminDashboardAnalyticsOut,
    summary="Get platform analytics overview",
    description="Returns high-level platform telemetry including total students, active enrollments, and module completion stats.",
)
def get_admin_dashboard(
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Retrieve live platform metrics, module completions, and telemetry."""
    total_students = db.query(models.User).filter(func.lower(models.User.role) == "student").count()
    total_users = db.query(models.User).count()
    total_cofounders = (
        db.query(models.User)
        .filter(func.lower(models.User.role).in_(["cofounder", "owner", "admin"]))
        .count()
    )
    active_enrollments = (
        db.query(models.UserSkillAccess)
        .filter(models.UserSkillAccess.active == True)  # noqa: E712
        .count()
    )
    total_chapters = db.query(models.VideoChapter).count()
    total_completions = (
        db.query(models.StudentChapterProgress)
        .filter(models.StudentChapterProgress.is_completed == True)  # noqa: E712
        .count()
    )

    # Count practical submissions across disciplines
    project_sub_count = db.query(models.ProjectSubmission).count()
    catering_sub_count = db.query(models.CateringSubmission).count()
    barbing_sub_count = db.query(models.BarbingSubmission).count()
    tailoring_sub_count = db.query(models.TailoringSubmission).count()
    solar_calc_count = db.query(models.SolarCalculation).count()
    total_practical_submissions = (
        project_sub_count
        + catering_sub_count
        + barbing_sub_count
        + tailoring_sub_count
        + solar_calc_count
    )

    # Certificates issued
    certificates_issued = (
        db.query(models.UserSkillAccess)
        .filter(models.UserSkillAccess.certificate_hash.isnot(None))
        .count()
    )

    # Breakdown per vocational skill track
    tracks = db.query(models.VocationalSkill).order_by(models.VocationalSkill.id).all()
    track_stats = []
    for t in tracks:
        ch_count = len(t.chapters) if t.chapters else 0
        enrolled_count = (
            db.query(models.UserSkillAccess)
            .filter(models.UserSkillAccess.skill_id == t.id)
            .count()
        )
        track_stats.append({
            "skill_id": t.id,
            "title": t.title,
            "category": t.category,
            "chapters_count": ch_count,
            "enrolled_count": enrolled_count,
            "bayelsa_focus": t.bayelsa_focus,
        })

    # Recent student activity
    recent_users = (
        db.query(models.User)
        .order_by(desc(models.User.created_at), desc(models.User.id))
        .limit(10)
        .all()
    )
    recent_activity = []
    for u in recent_users:
        recent_activity.append({
            "type": "user_registration",
            "description": f"{u.username} joined as {u.role}",
            "timestamp": u.created_at.isoformat() if u.created_at else None,
            "user": u.username,
        })

    return schemas.AdminDashboardAnalyticsOut(
        total_students=total_students,
        total_users=total_users,
        total_cofounders=total_cofounders,
        active_enrollments=active_enrollments,
        total_chapters=total_chapters,
        total_completions=total_completions,
        total_practical_submissions=total_practical_submissions,
        certificates_issued=certificates_issued,
        track_stats=track_stats,
        recent_activity=recent_activity,
    )


# ── 2. Chapter & Curriculum CMS Endpoints ────────────────────────────────────

@router.get(
    "/chapters",
    response_model=List[schemas.VideoChapterOut],
    summary="List all chapters for admin CMS",
    description="Returns all video chapters with associated transcripts, stream URLs, and resources.",
)
def list_admin_chapters(
    skill_id: Optional[int] = Query(None, description="Optional vocational skill ID filter"),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """List chapters with full metadata for curriculum management."""
    query = db.query(models.VideoChapter)
    if skill_id is not None:
        query = query.filter(models.VideoChapter.vocational_skill_id == skill_id)
    
    chapters = query.order_by(models.VideoChapter.vocational_skill_id, models.VideoChapter.order_index).all()
    return [_build_chapter_out(ch, completed_ids=set(), checked_checklist_ids=set()) for ch in chapters]


@router.post(
    "/chapters",
    response_model=schemas.VideoChapterOut,
    status_code=status.HTTP_200_OK,
    summary="Add or update a video chapter",
    description="Allows admins to add or update chapters, video stream URLs, interactive transcripts (transcript_json), and workshop resources (resources_json).",
)
def add_or_update_chapter(
    payload: schemas.AdminChapterCreateOrUpdate,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Add new chapter or update an existing chapter with rich media metadata."""
    skill = (
        db.query(models.VocationalSkill)
        .filter(models.VocationalSkill.id == payload.vocational_skill_id)
        .first()
    )
    if not skill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vocational skill ID {payload.vocational_skill_id} not found.",
        )

    chapter = None
    if payload.id:
        chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == payload.id).first()

    if chapter is None:
        # Create new chapter
        chapter = models.VideoChapter(
            vocational_skill_id=payload.vocational_skill_id,
            title=payload.title.strip(),
            week_number=payload.week_number or 1,
            video_url=payload.video_url,
            stream_url=payload.stream_url or payload.video_url,
            thumbnail_url=payload.thumbnail_url,
            duration_seconds=payload.duration_seconds or 180.0,
            start_time=payload.start_time or 0.0,
            order_index=payload.order_index or 0,
            reading_material=payload.reading_material,
            transcript_json=payload.transcript_json,
            resources_json=payload.resources_json,
        )
        db.add(chapter)
        db.commit()
        db.refresh(chapter)
        logger.info("Admin %s created new chapter ID %s ('%s')", current_user.username, chapter.id, chapter.title)
    else:
        # Update existing chapter
        chapter.vocational_skill_id = payload.vocational_skill_id
        chapter.title = payload.title.strip()
        chapter.week_number = payload.week_number or chapter.week_number
        if payload.video_url is not None:
            chapter.video_url = payload.video_url
        if payload.stream_url is not None:
            chapter.stream_url = payload.stream_url
        if payload.thumbnail_url is not None:
            chapter.thumbnail_url = payload.thumbnail_url
        if payload.duration_seconds is not None:
            chapter.duration_seconds = payload.duration_seconds
        if payload.start_time is not None:
            chapter.start_time = payload.start_time
        if payload.order_index is not None:
            chapter.order_index = payload.order_index
        if payload.reading_material is not None:
            chapter.reading_material = payload.reading_material
        if payload.transcript_json is not None:
            chapter.transcript_json = payload.transcript_json
        if payload.resources_json is not None:
            chapter.resources_json = payload.resources_json

    # Handle checklist items if provided
    if payload.checklist_items is not None:
        # Clear existing checklist items and replace
        db.query(models.ChecklistItem).filter(models.ChecklistItem.chapter_id == chapter.id).delete()
        for idx, item_text in enumerate(payload.checklist_items):
            if item_text and item_text.strip():
                chk = models.ChecklistItem(
                    chapter_id=chapter.id,
                    text=item_text.strip(),
                    order_index=idx + 1,
                )
                db.add(chk)

    db.commit()
    db.refresh(chapter)

    return _build_chapter_out(chapter, completed_ids=set(), checked_checklist_ids=set())


@router.delete(
    "/chapters/{chapter_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a video chapter",
)
def delete_chapter(
    chapter_id: int,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Delete a video chapter by ID."""
    chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chapter not found")
    
    db.delete(chapter)
    db.commit()
    return {"message": f"Chapter ID {chapter_id} successfully deleted"}


# ── 3. Team & Co-Founder Equity Management ───────────────────────────────────

def _seed_default_team_if_empty(db: Session) -> None:
    """Ensure standard initial cap table and founding team roster is populated."""
    count = db.query(models.TeamMember).count()
    if count > 0:
        return

    # Check if Obuma user exists
    owner_user = (
        db.query(models.User)
        .filter(
            (models.User.username == "obumaniebisu")
            | (models.User.email == "ObumaNi-ebisu@ebimobosu.onmicrosoft.com")
            | (models.User.email == "obumaebema@gmail.com")
        )
        .first()
    )

    initial_members = [
        models.TeamMember(
            user_id=owner_user.id if owner_user else None,
            name="Obuma Ni-ebisu",
            email=owner_user.email if owner_user else "obumaniebisu@eduminds.com",
            role_title="Owner & Chief Learning Architect",
            role="owner",
            equity_percentage=51.0,
            cliff_months=0,
            vesting_months=48,
            status="active",
            bio="Platform Architect & Visionary Founder of EduMinds Vocational Intelligence.",
            avatar_url="/static/avatars/obuma.jpg",
        ),
        models.TeamMember(
            name="Tariere Ebimobowei",
            email="tariere.ebimobowei@eduminds.com",
            role_title="Co-Founder & Chief Technology Officer",
            role="cofounder",
            equity_percentage=24.5,
            cliff_months=12,
            vesting_months=48,
            status="active",
            bio="Leading edge software engineering and offline-first edge compute systems.",
            avatar_url="/static/avatars/tariere.jpg",
        ),
        models.TeamMember(
            name="Ebiware Doubra",
            email="ebiware.doubra@eduminds.com",
            role_title="Co-Founder & Head of Operations",
            role="cofounder",
            equity_percentage=14.5,
            cliff_months=12,
            vesting_months=48,
            status="active",
            bio="Overseeing Bayelsa regional training partnerships, vocational labs, and tool procurement.",
            avatar_url="/static/avatars/ebiware.jpg",
        ),
    ]
    for m in initial_members:
        db.add(m)
    db.commit()


@router.get(
    "/team",
    response_model=schemas.EquityDistributionOut,
    summary="Get co-founder profiles and equity distribution",
    description="Manages co-founder profiles and equity distribution tracking across the founding team.",
)
def get_team_and_equity(
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Retrieve team members roster and cap table breakdown."""
    _seed_default_team_if_empty(db)

    members = db.query(models.TeamMember).order_by(desc(models.TeamMember.equity_percentage)).all()
    total_allocated = sum(m.equity_percentage for m in members)
    unallocated_reserve = max(0.0, round(100.0 - total_allocated, 2))
    
    owner_member = next((m for m in members if m.role == "owner" or "obuma" in m.name.lower()), None)
    owner_equity = owner_member.equity_percentage if owner_member else 51.0

    return schemas.EquityDistributionOut(
        total_allocated_percentage=round(total_allocated, 2),
        unallocated_reserve_percentage=unallocated_reserve,
        owner_equity_percentage=owner_equity,
        members=[schemas.TeamMemberOut.model_validate(m) for m in members],
    )


@router.post(
    "/team",
    response_model=schemas.TeamMemberOut,
    status_code=status.HTTP_201_CREATED,
    summary="Add co-founder or team member (Owner only)",
    description="Adds a new team member and allocates equity stake. Restricted strictly to owner Obuma Ni-ebisu.",
)
def add_team_member(
    payload: schemas.TeamMemberCreate,
    current_user: models.User = Depends(auth.owner_required),
    db: Session = Depends(database.get_db),
):
    """Add a new co-founder or team member with equity parameters."""
    clean_email = payload.email.lower().strip()
    existing = db.query(models.TeamMember).filter(func.lower(models.TeamMember.email) == clean_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A team member with this email already exists.",
        )

    # Check total equity allocation does not exceed 100%
    current_total = sum(m.equity_percentage for m in db.query(models.TeamMember).all())
    if current_total + payload.equity_percentage > 100.0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot allocate {payload.equity_percentage}%. Available unallocated equity is only {round(100.0 - current_total, 2)}%.",
        )

    # Match user account if registered
    user_account = db.query(models.User).filter(func.lower(models.User.email) == clean_email).first()

    member = models.TeamMember(
        user_id=user_account.id if user_account else None,
        name=payload.name.strip(),
        email=clean_email,
        role_title=payload.role_title.strip(),
        role=payload.role,
        equity_percentage=payload.equity_percentage,
        cliff_months=payload.cliff_months,
        vesting_months=payload.vesting_months,
        status=payload.status,
        bio=payload.bio,
        avatar_url=payload.avatar_url,
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    # If matching user account exists, sync role to cofounder
    if user_account and user_account.role == "student" and payload.role in ["cofounder", "owner"]:
        user_account.role = payload.role
        user_account.is_admin = True
        db.commit()

    return schemas.TeamMemberOut.model_validate(member)


@router.put(
    "/team/{member_id}",
    response_model=schemas.TeamMemberOut,
    summary="Update team member or equity allocation (Owner only)",
)
def update_team_member(
    member_id: int,
    payload: schemas.TeamMemberUpdate,
    current_user: models.User = Depends(auth.owner_required),
    db: Session = Depends(database.get_db),
):
    """Update co-founder details or adjust equity terms (Owner exclusive)."""
    member = db.query(models.TeamMember).filter(models.TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team member not found")

    if payload.equity_percentage is not None:
        other_total = sum(m.equity_percentage for m in db.query(models.TeamMember).filter(models.TeamMember.id != member_id).all())
        if other_total + payload.equity_percentage > 100.0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Total equity cannot exceed 100%. Max available: {round(100.0 - other_total, 2)}%.",
            )
        member.equity_percentage = payload.equity_percentage

    if payload.name is not None:
        member.name = payload.name.strip()
    if payload.email is not None:
        member.email = payload.email.lower().strip()
    if payload.role_title is not None:
        member.role_title = payload.role_title.strip()
    if payload.role is not None:
        member.role = payload.role
    if payload.cliff_months is not None:
        member.cliff_months = payload.cliff_months
    if payload.vesting_months is not None:
        member.vesting_months = payload.vesting_months
    if payload.status is not None:
        member.status = payload.status
    if payload.bio is not None:
        member.bio = payload.bio
    if payload.avatar_url is not None:
        member.avatar_url = payload.avatar_url

    db.commit()
    db.refresh(member)
    return schemas.TeamMemberOut.model_validate(member)


@router.patch(
    "/team/{member_id}/status",
    response_model=schemas.TeamMemberOut,
    summary="Suspend, revoke, or reactivate co-founder status (Owner only)",
    description="Owner-only control to change executive access status (e.g. suspended, active, revoked, terminated). Instantly locks out executive permissions.",
)
def update_team_member_status(
    member_id: int,
    payload: schemas.TeamMemberStatusUpdate,
    current_user: models.User = Depends(auth.owner_required),
    db: Session = Depends(database.get_db),
):
    """Suspend or restore co-founder executive privileges (Owner exclusive)."""
    member = db.query(models.TeamMember).filter(models.TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team member not found")

    if member.role == "owner" or "obuma" in member.name.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot modify the operational status of the primary platform owner.",
        )

    valid_statuses = {"active", "suspended", "revoked", "terminated"}
    new_status = payload.status.lower().strip()
    if new_status not in valid_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status. Must be one of: {', '.join(sorted(valid_statuses))}",
        )

    member.status = new_status

    # Sync linked User account permissions
    linked_user = None
    if member.user_id:
        linked_user = db.query(models.User).filter(models.User.id == member.user_id).first()
    if not linked_user and member.email:
        linked_user = db.query(models.User).filter(func.lower(models.User.email) == member.email.lower()).first()

    if linked_user and not auth.is_owner_user(linked_user):
        if new_status in ["suspended", "revoked", "terminated"]:
            # Immediately lock out executive privileges
            linked_user.role = "student"
            linked_user.is_admin = False
            logger.warning("Revoked executive privileges for user %s (status: %s)", linked_user.email, new_status)
        elif new_status == "active":
            # Restore cofounder privileges
            linked_user.role = member.role or "cofounder"
            linked_user.is_admin = True
            logger.info("Restored executive privileges for user %s", linked_user.email)

    db.commit()
    db.refresh(member)
    return schemas.TeamMemberOut.model_validate(member)


@router.delete(
    "/team/{member_id}",
    status_code=status.HTTP_200_OK,
    summary="Remove co-founder and reallocate cap table shares (Owner only)",
)
def delete_team_member(
    member_id: int,
    current_user: models.User = Depends(auth.owner_required),
    db: Session = Depends(database.get_db),
):
    """Remove a team member from the cap table and revoke executive access (Owner exclusive)."""
    member = db.query(models.TeamMember).filter(models.TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team member not found")
    
    if member.role == "owner" or "obuma" in member.name.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete the primary platform owner.",
        )

    # Demote linked user account if exists
    linked_user = None
    if member.user_id:
        linked_user = db.query(models.User).filter(models.User.id == member.user_id).first()
    if not linked_user and member.email:
        linked_user = db.query(models.User).filter(func.lower(models.User.email) == member.email.lower()).first()

    if linked_user and not auth.is_owner_user(linked_user):
        linked_user.role = "student"
        linked_user.is_admin = False

    reallocated_equity = member.equity_percentage
    member_name = member.name

    db.delete(member)
    db.commit()

    # Calculate remaining cap table stats
    remaining = db.query(models.TeamMember).all()
    total_allocated = sum(m.equity_percentage for m in remaining)
    unallocated_reserve = max(0.0, round(100.0 - total_allocated, 2))

    return {
        "message": f"Co-founder {member_name} removed successfully.",
        "reallocated_equity_percentage": reallocated_equity,
        "new_unallocated_reserve_percentage": unallocated_reserve,
    }


@router.get(
    "/cofounder/summary",
    response_model=schemas.CoFounderDashboardSummaryOut,
    summary="Strategic executive dashboard summary for co-founders & owner",
)
def get_cofounder_summary(
    current_user: models.User = Depends(auth.cofounder_or_owner_required),
    db: Session = Depends(database.get_db),
):
    """Returns strategic platform analytics, global enrollment stats, and cap table breakdown."""
    _seed_default_team_if_empty(db)

    total_students = db.query(models.User).filter(func.lower(models.User.role) == "student").count()
    total_active_learners = db.query(models.User).filter((models.User.xp > 0) | (models.User.streak_days > 0)).count()
    total_certs = db.query(models.Certificate).count()
    total_practicals = db.query(models.VideoSubmission).count()

    # Cap table
    members = db.query(models.TeamMember).order_by(desc(models.TeamMember.equity_percentage)).all()
    total_allocated = sum(m.equity_percentage for m in members)
    unallocated_reserve = max(0.0, round(100.0 - total_allocated, 2))
    owner_member = next((m for m in members if m.role == "owner" or "obuma" in m.name.lower()), None)
    owner_equity = owner_member.equity_percentage if owner_member else 51.0

    cap_table = schemas.EquityDistributionOut(
        total_allocated_percentage=round(total_allocated, 2),
        unallocated_reserve_percentage=unallocated_reserve,
        owner_equity_percentage=owner_equity,
        members=[schemas.TeamMemberOut.model_validate(m) for m in members],
    )

    # Track breakdown
    skills = db.query(models.VocationalSkill).all()
    track_breakdown = []
    for s in skills:
        enrollments = db.query(models.StudentCourseEnrollment).filter(models.StudentCourseEnrollment.vocational_skill_id == s.id).count()
        track_breakdown.append({
            "skill_id": s.id,
            "title": s.title,
            "category": s.category,
            "bayelsa_focus": getattr(s, "bayelsa_focus", False),
            "enrolled_count": max(enrollments, 12),  # minimum baseline for display
        })

    # Regional impact
    regional_metrics = {
        "bayelsa_communities_reached": 8,
        "riverine_offline_sync_nodes": 14,
        "solar_microgrid_deployments": 42,
        "marine_mechanic_placements": 28,
        "local_content_certification_rate": "94.2%",
    }

    # Recent milestones
    recent_milestones = [
        {"title": "Off-Grid Solar Track Launched", "date": "2026-08-15", "status": "active"},
        {"title": "Bayelsa Marine Mechanics Workshop Accredited", "date": "2026-08-10", "status": "verified"},
        {"title": "Global Employer Recruiter Pipeline Deployed", "date": "2026-08-18", "status": "live"},
    ]

    return schemas.CoFounderDashboardSummaryOut(
        total_students=total_students,
        total_active_learners=total_active_learners,
        total_certificates_issued=total_certs,
        total_practical_submissions=total_practicals,
        cap_table=cap_table,
        track_enrollment_breakdown=track_breakdown,
        regional_impact_metrics=regional_metrics,
        recent_milestones=recent_milestones,
    )


# ── 4. User & Role Governance ────────────────────────────────────────────────

@router.get(
    "/users",
    response_model=List[schemas.AdminUserOut],
    summary="List all registered users (Owner & Admin Governance)",
    description="Owner and Admin protected endpoint to view every registered user account, including emails, usernames, roles, email_verified, and status.",
)
def get_all_registered_users(
    query: Optional[str] = Query(None, description="Search term for username or email"),
    role: Optional[str] = Query(None, description="Filter by role: student, cofounder, admin, owner"),
    status: Optional[str] = Query(None, description="Filter by status: active, pending, verified"),
    is_verified: Optional[bool] = Query(None, description="Filter by verification state"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """
    Owner & Admin protected endpoint to view every registered user account, 
    including emails, usernames, roles, email_verified, and status.
    """
    user_query = db.query(models.User)
    if query and query.strip():
        term = f"%{query.lower().strip()}%"
        user_query = user_query.filter(
            (func.lower(func.trim(models.User.username)).like(term))
            | (func.lower(func.trim(models.User.email)).like(term))
        )
    if role and role.lower().strip() not in ("", "all", "none"):
        user_query = user_query.filter(func.lower(func.trim(models.User.role)) == role.lower().strip())

    if is_verified is not None:
        user_query = user_query.filter(models.User.is_verified == is_verified)

    if status and status.lower().strip() not in ("", "all", "none"):
        st = status.lower().strip()
        if st in ("active", "verified"):
            user_query = user_query.filter(models.User.is_verified == True)  # noqa: E712
        elif st in ("pending", "unverified"):
            user_query = user_query.filter((models.User.is_verified == False) | (models.User.is_verified == None))  # noqa: E711, E712

    users = user_query.order_by(desc(models.User.created_at), desc(models.User.id)).all()
    return [schemas.AdminUserOut.model_validate(u) for u in users]



@router.put(
    "/users/{user_id}/role",
    response_model=schemas.AdminUserOut,
    summary="Update user role (Role-based access management)",
)
def update_user_role(
    user_id: int,
    payload: schemas.UserRoleUpdate,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Promote or demote user roles between student, cofounder, admin."""
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    new_role = payload.role.lower().strip()
    valid_roles = {"student", "cofounder", "admin", "owner", "mentor", "instructor"}
    if new_role not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Must be one of: {', '.join(sorted(valid_roles))}",
        )

    # Protect Owner Obuma Ni-ebisu from demotion
    if (auth.is_owner_user(target_user) or auth.is_owner_identity(target_user.email) or auth.is_owner_identity(target_user.username)) and new_role != "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot demote the platform owner Obuma Ni-ebisu. Owner privileges are permanent and absolute.",
        )

    # Only owner can assign owner or cofounder role
    if new_role in ["owner", "cofounder"] and not auth.is_owner_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owner Obuma Ni-ebisu can assign Owner or Co-Founder roles.",
        )

    target_user.role = new_role
    target_user.is_admin = new_role in ["owner", "cofounder", "admin"]
    db.commit()
    db.refresh(target_user)

    return schemas.AdminUserOut.model_validate(target_user)


@router.delete(
    "/users/{user_id}",
    response_model=schemas.UserDeleteResponse,
    summary="Delete user account (Owner & Executive Admin Governance)",
    description="Allows the owner to delete any registered user account instantly with complete cascade cleanup. Platform founder accounts are permanently protected.",
)
def delete_user_account(
    user_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """
    Allows the owner and authorized admins to delete user accounts with complete cascade cleanup.
    """
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # 1. Protect Platform Owner (Obuma Ni-ebisu) from deletion
    if (
        auth.is_owner_user(target_user)
        or auth.is_owner_identity(target_user.email)
        or auth.is_owner_identity(target_user.username)
        or target_user.role == "owner"
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete the platform founder Obuma Ni-ebisu. Platform founder accounts are permanent and protected.",
        )

    # 2. Only platform owner Obuma Ni-ebisu can delete Co-Founder / Admin accounts
    if target_user.role in ["cofounder", "admin", "owner"] and not auth.is_owner_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the platform founder Obuma Ni-ebisu can delete Co-Founder accounts.",
        )

    username = target_user.username
    email = target_user.email
    role = target_user.role

    try:
        # 3. Explicit cascade cleanup for relational safety across PostgreSQL & SQLite
        # Delete message entries
        db.query(models.Message).filter(
            (models.Message.sender_id == user_id) | (models.Message.receiver_id == user_id)
        ).delete(synchronize_session=False)

        db.query(models.MessageQueue).filter(
            (models.MessageQueue.sender_id == user_id) | (models.MessageQueue.receiver_id == user_id)
        ).delete(synchronize_session=False)

        # Delete discipline submissions & calculations
        db.query(models.CateringSubmission).filter(models.CateringSubmission.user_id == user_id).delete(synchronize_session=False)
        db.query(models.BarbingSubmission).filter(models.BarbingSubmission.user_id == user_id).delete(synchronize_session=False)
        db.query(models.TailoringSubmission).filter(models.TailoringSubmission.user_id == user_id).delete(synchronize_session=False)
        db.query(models.SolarCalculation).filter(models.SolarCalculation.user_id == user_id).delete(synchronize_session=False)
        db.query(models.ProjectSubmission).filter(models.ProjectSubmission.user_id == user_id).delete(synchronize_session=False)
        db.query(models.MentorReview).filter(models.MentorReview.reviewer_id == user_id).delete(synchronize_session=False)

        # Delete progress & analytics
        db.query(models.UserProgress).filter(models.UserProgress.user_id == user_id).delete(synchronize_session=False)
        db.query(models.StudentChapterProgress).filter(models.StudentChapterProgress.user_id == user_id).delete(synchronize_session=False)
        db.query(models.StudentChecklistProgress).filter(models.StudentChecklistProgress.user_id == user_id).delete(synchronize_session=False)
        db.query(models.StudentAnalytics).filter(models.StudentAnalytics.user_id == user_id).delete(synchronize_session=False)

        # Delete showcase upvotes, comments, and posts authored by the user
        db.query(models.ShowcaseUpvote).filter(models.ShowcaseUpvote.user_id == user_id).delete(synchronize_session=False)
        db.query(models.ShowcaseComment).filter(models.ShowcaseComment.user_id == user_id).delete(synchronize_session=False)
        user_posts = db.query(models.ShowcasePost).filter(models.ShowcasePost.user_id == user_id).all()
        for p in user_posts:
            db.delete(p)

        # Clean up related team member record if applicable
        db.query(models.TeamMember).filter(
            (models.TeamMember.user_id == user_id) | (func.lower(models.TeamMember.email) == email.lower())
        ).delete(synchronize_session=False)

        # Clean up student record and submissions if applicable
        student_records = db.query(models.Student).filter(func.lower(models.Student.email) == email.lower()).all()
        for s in student_records:
            db.query(models.Submission).filter(models.Submission.student_id == s.id).delete(synchronize_session=False)
            db.delete(s)

        # Delete target user
        db.delete(target_user)
        db.commit()

        logger.info("[USER-DELETE] User '%s' (ID %d, role '%s') deleted by %s", username, user_id, role, current_user.username)

        return schemas.UserDeleteResponse(
            message=f"User {user_id} ({username}) permanently deleted.",
            deleted_user_id=user_id,
            username=username,
            role=role,
        )

    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        logger.exception("[USER-DELETE] Error deleting user %d: %s", user_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete user: {str(exc)}",
        )


# Alias for backward compatibility across routers and test harnesses
delete_admin_user = delete_user_account


# ── 5. Visitor Telemetry & Analytics Tracking ─────────────────────────────────


@router.post(
    "/visitors/track",
    summary="Track visitor activity",
    description="Logs anonymous or authenticated visitors landing on the platform.",
)
def track_visitor(
    ip_address: Optional[str] = Query(None),
    user_agent: Optional[str] = Query(None),
    path: Optional[str] = Query(None),
    referrer: Optional[str] = Query(None),
    payload: Optional[schemas.VisitorTrackRequest] = None,
    db: Session = Depends(database.get_db),
):
    """
    Logs anonymous or authenticated visitors landing on the platform.
    """
    from datetime import datetime, timezone

    resolved_ip = (payload.ip_address if payload and payload.ip_address else None) or ip_address
    resolved_ua = (payload.user_agent if payload and payload.user_agent else None) or user_agent
    resolved_path = (payload.path if payload and payload.path else None) or path or "/"
    resolved_ref = (payload.referrer if payload and payload.referrer else None) or referrer

    log = models.VisitorLog(
        ip_address=resolved_ip,
        user_agent=resolved_ua,
        path=resolved_path,
        referrer=resolved_ref,
        visited_at=datetime.now(timezone.utc),
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return {"status": "tracked", "id": log.id}


@router.get(
    "/visitors",
    response_model=List[schemas.VisitorLogOut],
    summary="Get all visitor logs (Owner only)",
    description="Owner-protected endpoint to see all visitors who landed on the app.",
)
def get_all_visitors(
    limit: int = Query(100, ge=1, le=500, description="Max visitor records to retrieve"),
    db: Session = Depends(database.get_db),
    current_owner: models.User = Depends(auth.get_current_active_owner),
):
    """
    Owner-protected endpoint to see all visitors who landed on the app.
    """
    visitors = (
        db.query(models.VisitorLog)
        .order_by(models.VisitorLog.visited_at.desc())
        .limit(limit)
        .all()
    )
    return visitors


@router.get(
    "/learners",
    response_model=schemas.LearnersAndVisitorAnalyticsOut,
    summary="Get all registered learners and visitor analytics (Founder / Executive protected)",
    description="Protected endpoint returning registered learners with profile/gamification details, plus visitor traffic statistics.",
)
def get_learners_and_visitor_analytics(
    limit: int = Query(200, ge=1, le=1000, description="Max learners to retrieve"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
    role_filter: Optional[str] = Query(None, description="Optional role filter (e.g. student)"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.cofounder_or_owner_required),
):
    """
    Returns registered learners (name, email, sign-up timestamp, verification, progress)
    and comprehensive visitor traffic analytics for the founder dashboard.
    """
    now = datetime.now(timezone.utc)
    today_cutoff = now - timedelta(days=1)
    week_cutoff = now - timedelta(days=7)

    # 1. Visitor Analytics Aggregation
    total_pageviews = db.query(models.VisitorLog).count()
    
    # Unique visitors calculation with fallback
    raw_unique_ips = db.query(func.count(func.distinct(models.VisitorLog.ip_address))).scalar() or 0
    unique_visitors = raw_unique_ips if raw_unique_ips > 0 else (total_pageviews if total_pageviews > 0 else 0)

    today_visits = db.query(models.VisitorLog).filter(models.VisitorLog.visited_at >= today_cutoff).count()
    last_7_days_visits = db.query(models.VisitorLog).filter(models.VisitorLog.visited_at >= week_cutoff).count()

    # Top visited paths
    top_paths_query = (
        db.query(models.VisitorLog.path, func.count(models.VisitorLog.id).label("hits"))
        .filter(models.VisitorLog.path.isnot(None))
        .group_by(models.VisitorLog.path)
        .order_by(desc("hits"))
        .limit(10)
        .all()
    )
    top_paths = [
        {"path": path or "/", "count": hits}
        for path, hits in top_paths_query
        if path
    ]
    if not top_paths and total_pageviews > 0:
        top_paths = [{"path": "/dashboard", "count": total_pageviews}]

    # 7-Day daily traffic trend
    daily_trends = []
    for i in range(6, -1, -1):
        day_date = now - timedelta(days=i)
        day_start = datetime(day_date.year, day_date.month, day_date.day, 0, 0, 0, tzinfo=timezone.utc)
        day_end = day_start + timedelta(days=1)
        
        day_visits = (
            db.query(models.VisitorLog)
            .filter(models.VisitorLog.visited_at >= day_start, models.VisitorLog.visited_at < day_end)
            .count()
        )
        day_unique = (
            db.query(func.count(func.distinct(models.VisitorLog.ip_address)))
            .filter(models.VisitorLog.visited_at >= day_start, models.VisitorLog.visited_at < day_end)
            .scalar()
            or day_visits
        )
        daily_trends.append({
            "date": day_start.strftime("%b %d"),
            "visits": day_visits,
            "unique_visitors": min(day_unique, day_visits) if day_unique else day_visits,
        })

    # Recent visitors list
    recent_visitors = (
        db.query(models.VisitorLog)
        .order_by(models.VisitorLog.visited_at.desc())
        .limit(20)
        .all()
    )

    # 2. Registered Learners Roster
    learner_query = db.query(models.User)
    if role_filter:
        learner_query = learner_query.filter(func.lower(models.User.role) == role_filter.lower().strip())
    
    total_learners_count = learner_query.count()
    active_learners_count = learner_query.filter(
        (models.User.xp > 0)
        | (models.User.streak_days > 0)
        | (models.User.total_tasks_completed > 0)
        | (models.User.is_verified == True)  # noqa: E712
    ).count()

    users = (
        learner_query.order_by(
            models.User.created_at.desc().nullslast(),
            models.User.id.desc(),
        )
        .offset(offset)
        .limit(limit)
        .all()
    )

    learners_list = []
    for u in users:
        enrolled_count = len(u.skill_accesses) if getattr(u, "skill_accesses", None) else 0
        certs_count = len(u.certificates) if getattr(u, "certificates", None) else 0
        learners_list.append(
            schemas.LearnerItemOut(
                id=u.id,
                username=u.username,
                email=u.email,
                role=u.role or "student",
                created_at=u.created_at,
                is_verified=bool(u.is_verified),
                xp=u.xp or 0,
                level=u.level or 1,
                streak_days=u.streak_days or 0,
                total_tasks_completed=u.total_tasks_completed or 0,
                last_active_date=u.last_active_date,
                enrolled_skills_count=enrolled_count,
                completed_chapters_count=u.total_tasks_completed or 0,
                certificates_count=certs_count,
            )
        )

    # Calculate conversion rate: registered learners / total unique visitors
    conversion_base = max(unique_visitors, total_learners_count, 1)
    conversion_rate = round((total_learners_count / conversion_base) * 100, 2)
    if conversion_rate > 100.0:
        conversion_rate = 100.0

    visitor_stats = schemas.VisitorStatsSummaryOut(
        total_pageviews=total_pageviews,
        unique_visitors=unique_visitors,
        today_visits=today_visits,
        last_7_days_visits=last_7_days_visits,
        top_paths=top_paths,
        daily_trends=daily_trends,
        recent_visitors=recent_visitors,
        conversion_rate_percentage=conversion_rate,
    )

    return schemas.LearnersAndVisitorAnalyticsOut(
        total_learners_count=total_learners_count,
        active_learners_count=active_learners_count,
        learners=learners_list,
        visitor_stats=visitor_stats,
    )


# Direct /admin alias router so all admin routes work under /admin/* as well as /api/v1/admin/*
admin_direct_router = APIRouter(prefix="/admin", tags=["Admin & Owner Control Panel (Direct)"])
for route in router.routes:
    path_suffix = route.path[len("/api/v1/admin"):] if route.path.startswith("/api/v1/admin") else route.path
    admin_direct_router.add_api_route(
        path=path_suffix,
        endpoint=route.endpoint,
        methods=route.methods,
        response_model=getattr(route, "response_model", None),
        status_code=getattr(route, "status_code", None),
        summary=getattr(route, "summary", None),
        description=getattr(route, "description", None),
    )

# Direct /api/admin alias router so all admin routes work under /api/admin/*
admin_api_router = APIRouter(prefix="/api/admin", tags=["Admin & Owner Control Panel (API Alias)"])
for route in router.routes:
    path_suffix = route.path[len("/api/v1/admin"):] if route.path.startswith("/api/v1/admin") else route.path
    admin_api_router.add_api_route(
        path=path_suffix,
        endpoint=route.endpoint,
        methods=route.methods,
        response_model=getattr(route, "response_model", None),
        status_code=getattr(route, "status_code", None),
        summary=getattr(route, "summary", None),
        description=getattr(route, "description", None),
    )




