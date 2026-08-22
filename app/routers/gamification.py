"""
app/routers/gamification.py

Gamification Engine Endpoints:
- Daily streaks, XP, level progression, and milestone badges status
- Activity recording & XP award triggers
- Platform-wide student leaderboard
- Platform badges registry
"""

import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app import models, database, auth_utils
from app.schemas_gamification import (
    GamificationStatusResponse,
    ActivityRecordRequest,
    ActivityRecordResponse,
    LeaderboardResponse,
    LeaderboardEntry,
    GamificationBadgeInfo,
)
from app.services.gamification_service import (
    calculate_level,
    update_streak,
    award_xp,
    get_all_badges_for_user,
    PLATFORM_BADGES,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/gamification", tags=["Gamification Engine"])


@router.get(
    "/status",
    response_model=GamificationStatusResponse,
    summary="Get current student's gamification stats, streak, and level",
)
def get_my_gamification_status(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Retrieves current student's XP, level progress, streak status, and badge showcase."""
    # Ensure streak check is up-to-date
    update_streak(current_user)
    db.commit()
    db.refresh(current_user)

    lvl, title, xp_in_lvl, xp_for_next, progress_pct = calculate_level(current_user.xp or 0)
    badges = get_all_badges_for_user(current_user)

    # Check if active today
    today_str = datetime.now(timezone.utc).date().isoformat()
    is_active_today = current_user.last_active_date == today_str

    # Fetch recent XP transactions
    recent_txs = (
        db.query(models.XPTransaction)
        .filter(models.XPTransaction.user_id == current_user.id)
        .order_by(models.XPTransaction.created_at.desc())
        .limit(5)
        .all()
    )
    recent_events = [
        {
            "id": tx.id,
            "activity_type": tx.activity_type,
            "xp_awarded": tx.xp_awarded,
            "description": tx.description,
            "created_at": tx.created_at.isoformat() if tx.created_at else None,
        }
        for tx in recent_txs
    ]

    return GamificationStatusResponse(
        user_id=current_user.id,
        username=current_user.username,
        full_name=getattr(current_user, "full_name", None) or current_user.username,
        xp=current_user.xp or 0,
        level=lvl,
        level_title=title,
        xp_in_current_level=xp_in_lvl,
        xp_for_next_level=xp_for_next,
        level_progress_percent=progress_pct,
        streak_days=current_user.streak_days or 0,
        is_streak_active_today=is_active_today,
        total_tasks_completed=current_user.total_tasks_completed or 0,
        badges=badges,
        recent_xp_events=recent_events,
    )


@router.post(
    "/activity",
    response_model=ActivityRecordResponse,
    summary="Record a vocational activity and award XP / update streak",
)
def record_activity(
    payload: ActivityRecordRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Records a learning task completion (e.g. chapter watched, quiz passed, sandbox diagram designed) and computes streak + XP."""
    xp_awarded, new_total_xp, level_up, new_badges = award_xp(
        db=db,
        user=current_user,
        activity_type=payload.activity_type,
        custom_xp=payload.custom_xp,
        description=f"Completed {payload.activity_type.replace('_', ' ').title()}",
    )

    unlocked_badge_infos = [
        GamificationBadgeInfo(
            id=b["id"],
            name=b["name"],
            description=b["description"],
            icon=b["icon"],
            category=b["category"],
            is_unlocked=True,
            unlocked_at=datetime.now(timezone.utc),
        )
        for b in new_badges
    ]

    msg = f"+{xp_awarded} XP awarded for {payload.activity_type.replace('_', ' ')}."
    if level_up:
        lvl, title, _, _, _ = calculate_level(new_total_xp)
        msg += f" Level Up! You are now a Level {lvl} {title}!"

    return ActivityRecordResponse(
        success=True,
        xp_awarded=xp_awarded,
        new_total_xp=new_total_xp,
        new_level=current_user.level or 1,
        level_up=level_up,
        new_streak_days=current_user.streak_days or 1,
        new_badges_unlocked=unlocked_badge_infos,
        message=msg,
    )


@router.get(
    "/leaderboard",
    response_model=LeaderboardResponse,
    summary="Platform vocational leaderboard",
)
def get_leaderboard(
    limit: int = Query(25, ge=1, le=100),
    current_user: Optional[models.User] = Depends(auth_utils.get_current_user_optional),
    db: Session = Depends(database.get_db),
):
    """Returns top ranked students across the platform sorted by XP."""
    top_users = (
        db.query(models.User)
        .order_by(models.User.xp.desc(), models.User.id.asc())
        .limit(limit)
        .all()
    )

    total_participants = db.query(models.User).filter(models.User.xp > 0).count()
    if total_participants == 0:
        total_participants = len(top_users)

    entries: List[LeaderboardEntry] = []
    for rank_idx, u in enumerate(top_users, start=1):
        full_name = getattr(u, "full_name", None) or u.username
        initials = full_name[:2].upper()
        lvl, title, _, _, _ = calculate_level(u.xp or 0)
        badge_count = len(u.gamification_badges or [])

        # Check primary track from certificate or talent profile
        primary_track = None
        cert = db.query(models.Certificate).filter(models.Certificate.user_id == u.id).first()
        if cert:
            primary_track = cert.course_name

        entries.append(
            LeaderboardEntry(
                rank=rank_idx,
                user_id=u.id,
                username=u.username,
                full_name=full_name,
                avatar_initials=initials,
                xp=u.xp or 0,
                level=lvl,
                level_title=title,
                streak_days=u.streak_days or 0,
                badges_count=badge_count,
                primary_track=primary_track,
            )
        )

    user_rank = None
    if current_user:
        for e in entries:
            if e.user_id == current_user.id:
                user_rank = e.rank
                break
        if user_rank is None and current_user.xp:
            higher_count = db.query(models.User).filter(models.User.xp > current_user.xp).count()
            user_rank = higher_count + 1

    return LeaderboardResponse(
        timeframe="all_time",
        total_participants=total_participants,
        leaderboard=entries,
        current_user_rank=user_rank,
    )


@router.get(
    "/badges",
    response_model=List[GamificationBadgeInfo],
    summary="List all platform milestone badges",
)
def get_all_badges(
    current_user: Optional[models.User] = Depends(auth_utils.get_current_user_optional),
):
    """Returns all badges in the platform with criteria and unlock status for the logged-in student."""
    user_badges = set(current_user.gamification_badges or []) if current_user else set()

    return [
        GamificationBadgeInfo(
            id=b["id"],
            name=b["name"],
            description=b["description"],
            icon=b["icon"],
            category=b["category"],
            is_unlocked=b["id"] in user_badges,
            unlocked_at=datetime.now(timezone.utc) if b["id"] in user_badges else None,
        )
        for b in PLATFORM_BADGES
    ]
