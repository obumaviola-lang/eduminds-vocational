"""
app/schemas_gamification.py

Pydantic schemas for the Gamification Engine:
- Daily streaks, XP calculation, level progression, and milestone badges
- Activity reporting and Leaderboard
"""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class GamificationBadgeInfo(BaseModel):
    id: str
    name: str
    description: str
    icon: str
    category: str  # streak, mastery, community, technical
    unlocked_at: Optional[datetime] = None
    is_unlocked: bool = False


class GamificationStatusResponse(BaseModel):
    user_id: int
    username: str
    full_name: Optional[str] = None
    xp: int
    level: int
    level_title: str
    xp_in_current_level: int
    xp_for_next_level: int
    level_progress_percent: float
    streak_days: int
    is_streak_active_today: bool
    total_tasks_completed: int
    badges: List[GamificationBadgeInfo]
    recent_xp_events: List[Dict[str, Any]] = Field(default_factory=list)


class ActivityRecordRequest(BaseModel):
    activity_type: str = Field(..., description="e.g. chapter_watched, quiz_passed, diagram_saved, showcase_posted, upvote_given")
    reference_id: Optional[str] = None
    custom_xp: Optional[int] = None
    metadata: Optional[Dict[str, Any]] = None


class ActivityRecordResponse(BaseModel):
    success: bool
    xp_awarded: int
    new_total_xp: int
    new_level: int
    level_up: bool
    new_streak_days: int
    new_badges_unlocked: List[GamificationBadgeInfo]
    message: str


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    username: str
    full_name: Optional[str] = None
    avatar_initials: str
    xp: int
    level: int
    level_title: str
    streak_days: int
    badges_count: int
    primary_track: Optional[str] = None


class LeaderboardResponse(BaseModel):
    timeframe: str = "all_time"  # all_time, weekly, monthly
    total_participants: int
    leaderboard: List[LeaderboardEntry]
    current_user_rank: Optional[int] = None
