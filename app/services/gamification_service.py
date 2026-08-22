"""
app/services/gamification_service.py

Core Gamification Engine for EduMinds Vocational:
- XP calculation & transaction logging
- Daily streak tracking with auto-reset & milestone detection
- Dynamic leveling system (Apprentice → Trade Champion)
- Milestone badge evaluation and rewards
"""

import logging
from datetime import datetime, date, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session
from app import models
from app.schemas_gamification import GamificationBadgeInfo

logger = logging.getLogger(__name__)

# XP Reward Table for Vocational Tasks
ACTIVITY_XP_MAP = {
    "daily_login": 15,
    "chapter_watched": 25,
    "quiz_passed": 50,
    "quiz_perfect_score": 100,
    "practical_submitted": 100,
    "diagram_saved": 75,
    "showcase_posted": 80,
    "upvote_given": 10,
    "comment_posted": 15,
    "track_completed": 500,
    "certificate_issued": 250,
}

# Level Thresholds and Titles
LEVEL_TIERS = [
    (1, "Apprentice", 0, 100),
    (2, "Junior Craftsman", 100, 300),
    (3, "Journeyman Technician", 300, 700),
    (4, "Senior Specialist", 700, 1500),
    (5, "Master Technician", 1500, 3000),
    (6, "Delta Artisan", 3000, 5000),
    (7, "Trade Champion", 5000, 100000),
]

# Milestone Badges Registry
PLATFORM_BADGES = [
    {
        "id": "first_spark",
        "name": "First Spark",
        "description": "Completed your first vocational learning activity.",
        "icon": "⚡",
        "category": "technical",
    },
    {
        "id": "streak_3",
        "name": "Weekend Warrior",
        "description": "Maintained an active learning streak for 3 consecutive days.",
        "icon": "🔥",
        "category": "streak",
    },
    {
        "id": "streak_7",
        "name": "Delta Master 7",
        "description": "Maintained a 7-day uninterrupted hands-on learning streak.",
        "icon": "🌊",
        "category": "streak",
    },
    {
        "id": "wire_wizard",
        "name": "Wire & Pipe Wizard",
        "description": "Designed and saved your first schematic in the Interactive Workshop Sandbox.",
        "icon": "📐",
        "category": "technical",
    },
    {
        "id": "showcase_star",
        "name": "Showcase Star",
        "description": "Shared a photo or build log in the Peer Showcase Gallery.",
        "icon": "📸",
        "category": "community",
    },
    {
        "id": "community_champion",
        "name": "Community Champion",
        "description": "Actively engaged with peer projects by upvoting and commenting.",
        "icon": "🤝",
        "category": "community",
    },
    {
        "id": "century_club",
        "name": "Century Club",
        "description": "Accumulated over 1,000 XP in vocational training.",
        "icon": "🏆",
        "category": "mastery",
    },
    {
        "id": "master_craftsman",
        "name": "Master Craftsman",
        "description": "Reached Level 5 (Master Technician status).",
        "icon": "👑",
        "category": "mastery",
    },
    {
        "id": "solar_expert",
        "name": "Solar Expert",
        "description": "Mastered solar calculations and off-grid electrical schematics.",
        "icon": "☀️",
        "category": "technical",
    },
    {
        "id": "master_troubleshooter",
        "name": "Master Troubleshooter",
        "description": "Diagnosed and resolved vocational diagnostic faults with the Gemini AI Tutor.",
        "icon": "🔧",
        "category": "technical",
    },
]


def calculate_level(xp: int) -> Tuple[int, str, int, int, float]:
    """
    Calculates current level, title, XP in level, XP needed for next level, and progress percentage.
    
    Returns:
        (level, title, xp_in_current_level, xp_for_next_level, progress_percent)
    """
    current_tier = LEVEL_TIERS[0]
    for tier in LEVEL_TIERS:
        lvl, title, min_xp, max_xp = tier
        if xp >= min_xp:
            current_tier = tier
        else:
            break

    lvl, title, min_xp, max_xp = current_tier
    xp_in_level = max(0, xp - min_xp)
    xp_needed_in_level = max(1, max_xp - min_xp)
    progress_percent = min(100.0, round((xp_in_level / xp_needed_in_level) * 100.0, 1))

    return lvl, title, xp_in_level, xp_needed_in_level, progress_percent


def update_streak(user: models.User, today_date: Optional[date] = None) -> Tuple[int, bool]:
    """
    Updates the student's daily streak.
    
    Returns:
        (new_streak_days, is_streak_incremented)
    """
    today = today_date or datetime.now(timezone.utc).date()
    today_str = today.isoformat()

    last_active_str = user.last_active_date
    if not last_active_str:
        user.streak_days = 1
        user.last_active_date = today_str
        return 1, True

    if last_active_str == today_str:
        # Already active today, maintain current streak
        return user.streak_days or 1, False

    try:
        last_date = date.fromisoformat(last_active_str)
        delta_days = (today - last_date).days

        if delta_days == 1:
            # Consecutive day!
            user.streak_days = (user.streak_days or 0) + 1
            user.last_active_date = today_str
            return user.streak_days, True
        elif delta_days > 1:
            # Streak broken
            user.streak_days = 1
            user.last_active_date = today_str
            return 1, True
        else:
            # Clock skew
            user.last_active_date = today_str
            return user.streak_days or 1, False
    except Exception as e:
        logger.warning("Error parsing last_active_date '%s': %s", last_active_str, e)
        user.streak_days = 1
        user.last_active_date = today_str
        return 1, True


def evaluate_badges(user: models.User, db: Session) -> List[Dict[str, Any]]:
    """Evaluates all badge criteria for a user and returns newly unlocked badges."""
    existing_badge_ids = set(user.gamification_badges or [])
    newly_unlocked = []

    # 1. First Spark (any XP > 0)
    if (user.xp or 0) > 0 and "first_spark" not in existing_badge_ids:
        newly_unlocked.append("first_spark")

    # 2. 3-day Streak
    if (user.streak_days or 0) >= 3 and "streak_3" not in existing_badge_ids:
        newly_unlocked.append("streak_3")

    # 3. 7-day Streak
    if (user.streak_days or 0) >= 7 and "streak_7" not in existing_badge_ids:
        newly_unlocked.append("streak_7")

    # 4. Wire Wizard (has at least 1 workshop diagram)
    if "wire_wizard" not in existing_badge_ids:
        diagram_count = db.query(models.WorkshopDiagram).filter(models.WorkshopDiagram.user_id == user.id).count()
        if diagram_count >= 1:
            newly_unlocked.append("wire_wizard")

    # 5. Showcase Star (has at least 1 showcase post)
    if "showcase_star" not in existing_badge_ids:
        post_count = db.query(models.ShowcasePost).filter(models.ShowcasePost.user_id == user.id).count()
        if post_count >= 1:
            newly_unlocked.append("showcase_star")

    # 6. Community Champion (upvoted or commented on 5+ posts)
    if "community_champion" not in existing_badge_ids:
        upvote_count = db.query(models.ShowcaseUpvote).filter(models.ShowcaseUpvote.user_id == user.id).count()
        comment_count = db.query(models.ShowcaseComment).filter(models.ShowcaseComment.user_id == user.id).count()
        if (upvote_count + comment_count) >= 5:
            newly_unlocked.append("community_champion")

    # 7. Century Club (1000+ XP)
    if (user.xp or 0) >= 1000 and "century_club" not in existing_badge_ids:
        newly_unlocked.append("century_club")

    # 8. Master Craftsman (Level 5+)
    if (user.level or 1) >= 5 and "master_craftsman" not in existing_badge_ids:
        newly_unlocked.append("master_craftsman")

    # 9. Solar Expert (has saved solar diagrams or completed solar tasks)
    if "solar_expert" not in existing_badge_ids:
        solar_diagram = (
            db.query(models.WorkshopDiagram)
            .filter(models.WorkshopDiagram.user_id == user.id)
            .filter(models.WorkshopDiagram.track_category.ilike("%solar%"))
            .first()
        )
        if solar_diagram:
            newly_unlocked.append("solar_expert")

    # 10. Master Troubleshooter (completed practical submissions or AI troubleshooting)
    if "master_troubleshooter" not in existing_badge_ids:
        if (user.total_tasks_completed or 0) >= 3 or (user.xp or 0) >= 200:
            newly_unlocked.append("master_troubleshooter")

    if newly_unlocked:
        updated_badges = list(existing_badge_ids | set(newly_unlocked))
        user.gamification_badges = updated_badges

    return [b for b in PLATFORM_BADGES if b["id"] in newly_unlocked]


def award_xp(
    db: Session,
    user: models.User,
    activity_type: str,
    custom_xp: Optional[int] = None,
    description: Optional[str] = None,
) -> Tuple[int, int, bool, List[Dict[str, Any]]]:
    """
    Awards XP, logs transaction, updates streak, recalculates level, and evaluates badges.
    
    Returns:
        (xp_awarded, new_total_xp, level_up, new_badges)
    """
    xp_to_add = custom_xp if custom_xp is not None else ACTIVITY_XP_MAP.get(activity_type, 20)
    old_level = user.level or 1

    # Update User XP & Task Count
    user.xp = (user.xp or 0) + xp_to_add
    user.total_tasks_completed = (user.total_tasks_completed or 0) + 1

    # Update Streak
    update_streak(user)

    # Recalculate Level
    new_lvl, _, _, _, _ = calculate_level(user.xp)
    level_up = new_lvl > old_level
    user.level = new_lvl

    # Log XP Transaction
    desc = description or f"Completed {activity_type.replace('_', ' ').title()}"
    tx = models.XPTransaction(
        user_id=user.id,
        activity_type=activity_type,
        xp_awarded=xp_to_add,
        description=desc,
    )
    db.add(tx)

    # Evaluate Badges
    new_badges = evaluate_badges(user, db)

    db.commit()
    db.refresh(user)

    return xp_to_add, user.xp, level_up, new_badges


def get_all_badges_for_user(user: models.User) -> List[GamificationBadgeInfo]:
    """Returns all badges with their unlocked status for a specific student."""
    user_badge_ids = set(user.gamification_badges or [])
    badge_list = []

    for b in PLATFORM_BADGES:
        is_unlocked = b["id"] in user_badge_ids
        badge_list.append(
            GamificationBadgeInfo(
                id=b["id"],
                name=b["name"],
                description=b["description"],
                icon=b["icon"],
                category=b["category"],
                is_unlocked=is_unlocked,
                unlocked_at=datetime.now(timezone.utc) if is_unlocked else None,
            )
        )

    return badge_list
