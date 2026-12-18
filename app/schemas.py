from pydantic import BaseModel, EmailStr, ConfigDict, Field
from typing import Optional, List, Dict, Any, Union
from datetime import datetime
from app.models import StudentEventType


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    surname: Optional[str] = None
    other_names: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None
    course_id: Optional[int] = None
    course_name: Optional[str] = None
    selected_course_id: Optional[int] = None
    selected_course_name: Optional[str] = None
    model_config = ConfigDict(extra="ignore")

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    surname: Optional[str] = None
    other_names: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None
    is_admin: bool
    is_verified: bool = False
    role: str
    selected_course_id: Optional[int] = None
    selected_course_name: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)

class UserRegisterResponse(BaseModel):
    id: int
    username: str
    email: str
    role: str = "student"
    is_verified: bool
    verification_token: str
    message: str
    course_id: Optional[int] = None
    course_name: Optional[str] = None
    selected_course_id: Optional[int] = None
    selected_course_name: Optional[str] = None

class VerifyEmailResponse(BaseModel):
    message: str
    email: str
    is_verified: bool

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ForgotPasswordResponse(BaseModel):
    message: str
    reset_token: str

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class ResetPasswordResponse(BaseModel):
    message: str

class LearningTrackOut(BaseModel):
    id: int
    title: str
    category: str
    bayelsa_focus: bool
    total_chapters: int
    total_weeks: int
    model_config = ConfigDict(from_attributes=True)

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    username: Optional[str] = None
    surname: Optional[str] = None
    other_names: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    role: Optional[str] = None
    is_admin: Optional[bool] = None
    username: Optional[str] = None
    email: Optional[str] = None
    tier: Optional[str] = None

class AuthTierResponse(BaseModel):
    tier: str
    role: str
    is_admin: bool
    is_verified: bool
    username: str
    email: str
    permissions: Dict[str, bool]

class UploadURLRequest(BaseModel):
    skill_id: int
    file_name: str

class UploadURLResponse(BaseModel):
    skill_id: int
    blob_name: str
    upload_url: str
    container_name: str

class VideoSubmissionCreate(BaseModel):
    skill_id: int
    lesson_id: int
    blob_name: str
    video_url: str
    preferred_language: Optional[str] = "en"

class VideoSubmissionOut(BaseModel):
    id: int
    user_id: int
    skill_id: int
    lesson_id: int
    blob_name: str
    video_url: str
    preferred_language: Optional[str] = "en"
    status: str
    ai_score: Optional[float] = None
    ai_feedback: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class VideoSubmissionStatusUpdate(BaseModel):
    status: str


class TransactionCreate(BaseModel):
    amount: float
    currency: str
    skill_id: int


class TransactionOut(BaseModel):
    id: int
    user_id: int
    skill_id: int
    amount: float
    currency: str
    reference: str
    status: str
    provider: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaymentInitializeResponse(BaseModel):
    checkout_url: str
    reference_id: str
    transaction_id: int
    message: str = None


class InstructorBroadcastCreate(BaseModel):
    skill_id: int
    title: str
    content: str
    video_url: Optional[str] = None


class InstructorBroadcastOut(BaseModel):
    id: int
    skill_id: int
    title: str
    content: str
    video_url: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class LessonProgress(BaseModel):
    lesson_id: int
    lesson_title: str
    total_submissions: int
    approved: int
    pending: int
    rejected: int

class SkillProgress(BaseModel):
    skill_id: int
    skill_name: str
    lessons: List[LessonProgress]


class AssignmentUploadRequest(BaseModel):
    """Request to upload and grade a vocational assignment video."""
    user_skill_id: int
    

class AssignmentGradeResponse(BaseModel):
    id: int
    skill_id: int
    skill_name: str
    status: str
    ai_score: Optional[float] = None
    ai_feedback: Optional[str] = None
    assignment_video_url: Optional[str] = None
    graded_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class SkillRoadmapRequest(BaseModel):
    """Request body for the AI skill roadmap generator."""

    skill_name: str


class SkillRoadmapResponse(BaseModel):
    """Response from the AI skill roadmap generator.

    Includes the database record ``id`` and ``created_at`` timestamp alongside
    the structured roadmap produced by Gemini (or the built-in simulation).
    """

    id: int
    skill_name: str
    roadmap: dict
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WeatherResponse(BaseModel):
    """Current weather for Yenagoa/Bayelsa with an AI vocational tip."""

    location: str
    condition: str
    description: str
    temperature_c: float
    humidity_percent: int
    vocational_advice: str
    source: str


class VocationalSkillCreate(BaseModel):
    """Input schema for creating a new vocational track."""

    title: str
    category: str
    bayelsa_focus: bool = False
    description: Optional[str] = None


class VocationalSkillOut(BaseModel):
    """Lightweight schema for VocationalSkill — optimised for high-latency mobile connections in Bayelsa."""

    id: int
    title: str
    category: str
    bayelsa_focus: bool

    model_config = ConfigDict(from_attributes=True)


class AdminCourseCreate(BaseModel):
    """Input schema for creating a vocational course via Admin CMS."""

    title: str
    category: str = "Vocational"
    bayelsa_focus: bool = True
    description: Optional[str] = None


class AdminCourseOut(BaseModel):
    """Output schema for a vocational course in Admin CMS."""

    id: int
    title: str
    category: str
    bayelsa_focus: bool
    total_chapters: int = 0

    model_config = ConfigDict(from_attributes=True)


class AdminCourseModuleCreate(BaseModel):
    """Input schema for adding or editing a course module via Admin CMS."""

    week_number: int = Field(1, ge=1, le=52)
    title: str = "Weekly Practical Module"
    description: Optional[str] = None
    video_url: Optional[str] = None
    duration_seconds: Optional[float] = 600.0
    checklist_items: Optional[Any] = None
    model_config = ConfigDict(extra="ignore", from_attributes=True)


class CurriculumWeek(BaseModel):
    """A single week in a 4-week vocational curriculum."""

    week: int
    title: str
    objectives: List[str]
    activities: List[str]
    resource: str


class BayelsaWorkshop(BaseModel):
    """A local Bayelsa workshop or resource centre."""

    name: str
    type: str
    location: str


class BayelsaSection(BaseModel):
    """Bayelsa-specific resources and tips attached to a curriculum."""

    headline: str
    description: str
    workshops: List[BayelsaWorkshop]
    tip: str


# Valid values for CurriculumResponse.generated_by
CURRICULUM_SOURCES = frozenset({"gemini", "simulation"})


class CurriculumResponse(BaseModel):
    """4-week curriculum for a vocational skill, with Bayelsa localisation."""

    skill_id: int
    skill_title: str
    category: str
    bayelsa_focus: bool
    total_weeks: int
    weeks: List[CurriculumWeek]
    bayelsa_section: BayelsaSection
    generated_by: str = "gemini"


class MentorCreate(BaseModel):
    """Input schema for registering a new mentor."""

    name: str
    expertise: str
    location: str = "Bayelsa"
    bio: Optional[str] = None
    rate_ngn: Optional[int] = None


class MentorUpdate(BaseModel):
    """Fields a mentor can self-update."""

    bio: Optional[str] = None
    rate_ngn: Optional[int] = None
    profile_image: Optional[str] = None


class MentorOut(BaseModel):
    """Lightweight mentor representation optimised for mobile bandwidth."""

    id: int
    name: str
    expertise: str
    location: str
    bio: Optional[str] = None
    rate_ngn: Optional[int] = None
    auth_id: Optional[str] = None
    profile_image: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class MessageCreate(BaseModel):
    """Payload for sending a message to a mentor or peer."""

    receiver_id: int
    content: str


class MessageOut(BaseModel):
    """Outbound representation of a single message."""

    id: int
    sender_id: int
    receiver_id: int
    content: str
    timestamp: datetime
    is_read: bool

    model_config = ConfigDict(from_attributes=True)


class MessageSendResponse(BaseModel):
    """Response returned after attempting to send a message."""

    status: str  # "sent" | "queued_locally"
    message: Optional[MessageOut] = None
    detail: Optional[str] = None


class MessageQueueCreate(BaseModel):
    """Payload submitted by the frontend to enqueue a message locally."""

    receiver_id: int
    content: str
    client_timestamp: Optional[datetime] = None


class MessageQueueOut(BaseModel):
    """Outbound representation of a single queued message."""

    id: int
    sender_id: int
    receiver_id: int
    content: str
    client_timestamp: datetime
    status: str
    queued_at: datetime
    synced_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class MessageSyncResponse(BaseModel):
    """Result returned after flushing the server-side message queue."""

    synced: int
    failed: int
    messages: List[MessageOut]


class UserProgressOut(BaseModel):
    """Completion state for one stage of a roadmap."""

    id: int
    user_id: int
    roadmap_id: int
    stage_index: int
    is_completed: bool
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserProgressToggle(BaseModel):
    """Request body for toggling a roadmap stage (creates or flips the record)."""

    roadmap_id: int
    stage_index: int


class CateringSubmissionOut(BaseModel):
    """Response returned after the AI Chef's Eye grades a catering dish photo."""

    id: int
    user_id: int
    image_filename: str
    ai_score: Optional[float]
    ai_tips: Optional[List[str]]
    ai_summary: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BarbingSubmissionOut(BaseModel):
    """Response returned after the AI Barber's Eye grades a haircut photo."""

    id: int
    user_id: int
    image_filename: str
    ai_score: Optional[float]
    ai_tips: Optional[List[str]]
    ai_summary: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TailoringSubmissionOut(BaseModel):
    """Response returned after the AI Tailor analyses a seam photo."""

    id: int
    user_id: int
    image_filename: str
    ai_score: Optional[float]
    ai_tips: Optional[List[str]]
    ai_summary: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SolarCalculationRequest(BaseModel):
    """Input parameters for the Bayelsa Solar Calculator."""

    daily_kwh: float
    autonomy_days: float = 1.0


class SolarCalculationOut(BaseModel):
    """Response returned after a solar panel/battery calculation."""

    id: int
    user_id: int
    daily_kwh: float
    autonomy_days: float
    panel_watts: float
    panel_count: int
    battery_kwh: float
    battery_count: int
    peak_sun_hours: float
    ai_summary: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ── Mentor Review schemas ────────────────────────────────────────────────────

class MentorReviewCreate(BaseModel):
    """Payload for a mentor submitting a review on a graded submission."""

    submission_id: int
    submission_type: str  # barbing | catering | tailoring | video
    comment: str
    voice_note_url: Optional[str] = None


class MentorReviewOut(BaseModel):
    """Outbound representation of a single mentor review."""

    id: int
    submission_id: int
    submission_type: str
    reviewer_id: int
    comment: str
    voice_note_url: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ── Project Submission schemas ───────────────────────────────────────────────

class ProjectSubmissionCreate(BaseModel):
    """Payload for a student's hands-on practical project submission.

    ``project_type`` is ``image`` or ``notes``. When ``image``, the binary is
    uploaded as multipart alongside this JSON metadata; ``notes`` carries the
    written work log.
    """

    track_id: int
    week_number: int = 1
    project_type: str = "notes"
    notes: Optional[str] = None
    metadata: Optional[dict] = None


class ProjectSubmissionOut(BaseModel):
    """Outbound representation of a single project submission."""

    id: int
    user_id: int
    track_id: int
    track_title: Optional[str] = None
    week_number: int
    project_type: str
    image_filename: Optional[str] = None
    notes: Optional[str] = None
    metadata: Optional[dict] = None
    status: str
    ai_score: Optional[float] = None
    ai_feedback: Optional[str] = None
    instructor_feedback: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ── Analytics schemas ────────────────────────────────────────────────────────

class ProgressDataPoint(BaseModel):
    """One AI-scored event in a student's score history."""

    skill: str
    score: float
    graded_at: datetime
    source: str  # barbing | catering | tailoring | video


class ProgressResponse(BaseModel):
    """Full progress history for the current user."""

    data: List[ProgressDataPoint]


class StudentAnalyticsCreate(BaseModel):
    track_id: int
    week_number: int
    event_type: StudentEventType
    metric_value: Optional[float] = None
    metadata_json: Optional[dict] = None


class StudentAnalyticsOut(BaseModel):
    id: int
    user_id: int
    track_id: int
    week_number: int
    event_type: StudentEventType
    metric_value: Optional[float] = None
    metadata_json: Optional[dict] = None
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)


class AnalyticsOverviewOut(BaseModel):
    completion_percentage: float
    total_quizzes_passed: int
    handbook_download_tally: int


# ── Portfolio schemas ────────────────────────────────────────────────────────

class PortfolioEntry(BaseModel):
    """Best submission for one skill in a student's public portfolio."""

    skill_id: int
    skill_name: str
    top_score: float
    graded_at: Optional[datetime] = None


class PortfolioResponse(BaseModel):
    """Public portfolio for a student."""

    user_id: int
    username: str
    entries: List[PortfolioEntry]
    mastery_level: str  # Beginner | Developing | Proficient | Master

# ── Video Chapters & Checklist ────────────────────────────────────────────────

class ChecklistItemOut(BaseModel):
    id: Optional[int] = 0
    chapter_id: Optional[int] = None
    text: str = ""
    order_index: Optional[int] = 1
    is_checked: bool = False
    model_config = ConfigDict(from_attributes=True, extra="ignore")

class ChecklistItemCreate(BaseModel):
    text: str = ""
    order_index: Optional[int] = 0
    model_config = ConfigDict(from_attributes=True, extra="ignore")

class TranscriptSegmentOut(BaseModel):
    id: Optional[str] = "seg-1"
    startSec: Optional[float] = 0.0
    endSec: Optional[float] = 30.0
    text: Optional[str] = ""
    model_config = ConfigDict(from_attributes=True, extra="ignore")

class MediaResourceOut(BaseModel):
    title: Optional[str] = "Practical Resource Guide"
    url: Optional[str] = ""
    type: Optional[str] = "guide"  # "pdf" | "video" | "diagram" | "guide"
    size_kb: Optional[int] = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")

class VideoChapterOut(BaseModel):
    id: int
    vocational_skill_id: int
    title: str
    week_number: Optional[int] = None
    video_url: Optional[str] = None
    stream_url: Optional[str] = None
    youtube_url: Optional[str] = None
    embed_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[float] = 0.0
    reading_material: Optional[str] = None
    sop: Optional[str] = None
    diagram_url: Optional[str] = None
    quiz_json: Optional[Any] = None
    quiz_questions: Optional[Any] = None
    start_time: Optional[float] = 0.0
    order_index: Optional[int] = 0
    is_completed: bool = False
    checklist_items: List[ChecklistItemOut] = []
    transcript: List[TranscriptSegmentOut] = []
    resources: List[MediaResourceOut] = []
    model_config = ConfigDict(from_attributes=True, extra="ignore")

class VideoChapterCreate(BaseModel):
    vocational_skill_id: Optional[int] = None
    course_id: Optional[int] = None
    skill_id: Optional[int] = None
    title: str = "Practical Workshop Module"
    week_number: Optional[int] = 1
    video_url: Optional[str] = None
    stream_url: Optional[str] = None
    youtube_url: Optional[str] = None
    embed_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[float] = 0.0
    reading_material: Optional[str] = None
    sop: Optional[str] = None
    diagram_url: Optional[str] = None
    quiz_json: Optional[Any] = None
    quiz_questions: Optional[Any] = None
    start_time: Optional[float] = 0.0
    order_index: Optional[int] = 0
    checklist_items: Optional[Any] = []
    transcript_json: Optional[Any] = None
    resources_json: Optional[Any] = None
    model_config = ConfigDict(extra="ignore", from_attributes=True)

class VideoChapterUpdate(BaseModel):
    title: Optional[str] = None
    week_number: Optional[int] = None
    video_url: Optional[str] = None
    stream_url: Optional[str] = None
    youtube_url: Optional[str] = None
    embed_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[float] = None
    reading_material: Optional[str] = None
    sop: Optional[str] = None
    diagram_url: Optional[str] = None
    quiz_json: Optional[Any] = None
    quiz_questions: Optional[Any] = None
    start_time: Optional[float] = None
    order_index: Optional[int] = None
    checklist_items: Optional[Any] = None
    transcript_json: Optional[Any] = None
    resources_json: Optional[Any] = None
    model_config = ConfigDict(extra="ignore", from_attributes=True)

class UpdateChapterVideoRequest(BaseModel):
    week_number: int
    video_url: str
    course_id: Optional[int] = None
    skill_id: Optional[int] = None
    course_slug: Optional[str] = None
    course_name: Optional[str] = None
    title: Optional[str] = None
    model_config = ConfigDict(extra="ignore", from_attributes=True)

class UpdateChapterVideoResponse(BaseModel):
    status: str
    message: str
    chapter_id: int
    week_number: int
    skill_id: int
    skill_title: str
    video_url: str
    embed_url: str
    youtube_url: Optional[str] = None
    duration_seconds: Optional[float] = None
    model_config = ConfigDict(extra="ignore", from_attributes=True)


# ── Interactive Progress & AI Tutor ──────────────────────────────────────────

class ChecklistUpdateItem(BaseModel):
    checklist_item_id: int
    is_checked: bool = True

class ProgressUpdateRequest(BaseModel):
    skill_id: Optional[int] = None
    chapter_id: Optional[int] = None
    chapter_completed: Optional[bool] = None
    checklist_item_id: Optional[int] = None
    checklist_checked: Optional[bool] = None
    checklist_updates: Optional[List[ChecklistUpdateItem]] = None

class ProgressUpdateResponse(BaseModel):
    message: str
    user_id: int
    skill_id: Optional[int] = None
    chapter_id: Optional[int] = None
    is_chapter_completed: Optional[bool] = None
    checklist_item_id: Optional[int] = None
    is_checklist_checked: Optional[bool] = None
    completed_chapters_count: int
    total_chapters_count: int
    completed_checklists_count: int
    total_checklists_count: int
    progress_percentage: float
    is_track_completed: Optional[bool] = False
    certificate_issued: Optional[bool] = False
    certificate_id: Optional[str] = None
    certificate_url: Optional[str] = None

class AITutorRequest(BaseModel):
    question: str
    skill_id: Optional[int] = None
    chapter_id: Optional[int] = None
    week_number: Optional[int] = None
    topic: Optional[str] = None
    mode: Optional[str] = "general"  # "general" | "troubleshoot"
    trade_category: Optional[str] = None

class AITutorResponse(BaseModel):
    answer: str
    skill_title: Optional[str] = None
    week_number: Optional[int] = None
    topic: Optional[str] = None
    practical_tips: List[str] = []
    safety_warning: Optional[str] = None
    diagnostic_steps: Optional[List[str]] = None
    tools_required: Optional[List[str]] = None
    root_cause: Optional[str] = None
    source: str = "gemini"


# ── 12-Week Roadmap ───────────────────────────────────────────────────────────

class RoadmapWeek(BaseModel):
    week: int
    title: str
    objectives: List[str]
    activities: List[str]
    resource: str
    bayelsa_insight: Optional[str] = None

class RoadmapResponse(BaseModel):
    skill_id: int
    skill_title: str
    category: str
    total_weeks: int
    weeks: List[RoadmapWeek]
    bayelsa_insights: List[str] = []


class DashboardCourseProgress(BaseModel):
    course_id: int
    course_title: str
    completed_weeks: int
    total_weeks: int
    progress_percentage: int
    next_lesson_title: Optional[str] = None


class DashboardResponse(BaseModel):
    user_id: int
    enrolled_courses: List[DashboardCourseProgress]


# ── Admin & Owner Control Panel Schemas ─────────────────────────────────────

class AdminDashboardAnalyticsOut(BaseModel):
    total_students: int
    total_users: int
    total_executives: int = 0
    active_enrollments: int
    total_chapters: int
    total_completions: int
    total_practical_submissions: int
    certificates_issued: int
    track_stats: List[Dict[str, Any]] = []
    recent_activity: List[Dict[str, Any]] = []


class AdminChapterCreateOrUpdate(BaseModel):
    id: Optional[int] = None
    vocational_skill_id: Optional[int] = None
    course_id: Optional[int] = None
    skill_id: Optional[int] = None
    title: Optional[str] = "Practical Workshop Module"
    week_number: Optional[int] = 1
    video_url: Optional[str] = None
    stream_url: Optional[str] = None
    youtube_url: Optional[str] = None
    embed_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[float] = 180.0
    start_time: Optional[float] = 0.0
    order_index: Optional[int] = 0
    reading_material: Optional[str] = None
    sop: Optional[str] = None
    transcript_json: Optional[Any] = None
    resources_json: Optional[Any] = None
    checklist_items: Optional[Any] = None
    model_config = ConfigDict(extra="ignore", from_attributes=True)


class TeamMemberCreate(BaseModel):
    name: str
    email: str
    role_title: str
    role: str = "executive"
    equity_percentage: float = Field(ge=0.0, le=100.0)
    cliff_months: int = 12
    vesting_months: int = 48
    status: str = "active"
    bio: Optional[str] = None
    avatar_url: Optional[str] = None


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role_title: Optional[str] = None
    role: Optional[str] = None
    equity_percentage: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    cliff_months: Optional[int] = None
    vesting_months: Optional[int] = None
    status: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None


class TeamMemberStatusUpdate(BaseModel):
    status: str = Field(..., description="Target status: active, suspended, revoked, terminated")
    reason: Optional[str] = None


class TeamMemberOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    name: str
    email: str
    role_title: str
    role: str
    equity_percentage: float
    cliff_months: int
    vesting_months: int
    status: str
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class EquityDistributionOut(BaseModel):
    total_allocated_percentage: float
    unallocated_reserve_percentage: float
    owner_equity_percentage: float
    members: List[TeamMemberOut]


class ExecutiveDashboardSummaryOut(BaseModel):
    total_students: int
    total_active_learners: int
    total_certificates_issued: int
    total_practical_submissions: int
    cap_table: EquityDistributionOut
    track_enrollment_breakdown: List[Dict[str, Any]] = []
    regional_impact_metrics: Dict[str, Any] = {}
    recent_milestones: List[Dict[str, Any]] = []


class UserRoleUpdate(BaseModel):
    role: str


class AdminUserOut(BaseModel):
    id: int
    username: str = ""
    email: str = ""
    role: str = "student"
    is_admin: bool = False
    is_verified: bool = False
    email_verified: bool = False
    status: str = "active"
    selected_course_id: Optional[int] = None
    selected_course_name: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class UserDeleteResponse(BaseModel):
    message: str
    deleted_user_id: int
    username: str
    role: str


class VisitorTrackRequest(BaseModel):
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    path: Optional[str] = None
    referrer: Optional[str] = None
    visitor_fingerprint: Optional[str] = None
    model_config = ConfigDict(extra="ignore")


class VisitorLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    username: Optional[str] = None
    course_name: Optional[str] = None
    visitor_fingerprint: Optional[str] = None
    ip_hash: Optional[str] = None
    is_authenticated: bool = False
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    path: Optional[str] = None
    referrer: Optional[str] = None
    visited_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class CourseDemandItem(BaseModel):
    course_id: Optional[int] = None
    course_name: str
    learner_count: int = 0
    percentage: float = 0.0


class AnonymousVisitorSessionOut(BaseModel):
    visitor_id: str
    ip_hash: Optional[str] = None
    first_visited_path: str = "/"
    last_visited_path: str = "/"
    visited_paths: List[str] = Field(default_factory=list)
    log_ids: List[int] = Field(default_factory=list)
    total_pageviews: int = 0
    referrer: Optional[str] = None
    user_agent: Optional[str] = None
    first_seen_at: Optional[datetime] = None
    last_seen_at: Optional[datetime] = None


class AuthenticatedLearnerSessionOut(BaseModel):
    user_id: int
    username: str
    email: str
    role: str = "student"
    course_id: Optional[int] = None
    course_name: str = "No Course Selected"
    pages_visited: List[str] = Field(default_factory=list)
    log_ids: List[int] = Field(default_factory=list)
    last_visited_path: str = "/dashboard"
    total_pageviews: int = 0
    first_active_at: Optional[datetime] = None
    last_active_at: Optional[datetime] = None


class LearnerItemOut(BaseModel):
    id: int
    username: str
    email: str
    role: str = "student"
    course_id: Optional[int] = None
    course_name: str = "No Course Selected"
    selected_course_id: Optional[int] = None
    selected_course_name: Optional[str] = None
    has_course_selected: bool = False
    created_at: Optional[datetime] = None
    is_verified: bool = False
    xp: int = 0
    level: int = 1
    streak_days: int = 0
    total_tasks_completed: int = 0
    last_active_date: Optional[str] = None
    enrolled_skills_count: int = 0
    completed_chapters_count: int = 0
    certificates_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class TopPathItem(BaseModel):
    path: str
    count: int


class DailyTrendItem(BaseModel):
    date: str
    visits: int
    unique_visitors: int
    anonymous_visits: int = 0
    authenticated_visits: int = 0


class VisitorStatsSummaryOut(BaseModel):
    total_pageviews: int = 0
    unique_visitors: int = 0
    anonymous_visitors_count: int = 0
    anonymous_pageviews_count: int = 0
    authenticated_sessions_count: int = 0
    authenticated_pageviews_count: int = 0
    today_visits: int = 0
    last_7_days_visits: int = 0
    top_paths: List[TopPathItem] = Field(default_factory=list)
    daily_trends: List[DailyTrendItem] = Field(default_factory=list)
    recent_visitors: List[VisitorLogOut] = Field(default_factory=list)
    anonymous_visitors: List[AnonymousVisitorSessionOut] = Field(default_factory=list)
    authenticated_sessions: List[AuthenticatedLearnerSessionOut] = Field(default_factory=list)
    conversion_rate_percentage: float = 0.0


class LearnersAndVisitorAnalyticsOut(BaseModel):
    total_learners_count: int = 0
    active_learners_count: int = 0
    learners_with_course_count: int = 0
    trashed_count: int = 0
    trashed_learners_count: int = 0
    trashed_visitors_count: int = 0
    archived_count: int = 0
    retention_days: int = 30
    course_demand_summary: List[CourseDemandItem] = Field(default_factory=list)
    learners: List[LearnerItemOut] = Field(default_factory=list)
    visitor_stats: VisitorStatsSummaryOut


# ── 3-Stage Soft-Delete, Trash (30-Day Retention) & Cold Archive Schemas ────

class SoftDeleteResponse(BaseModel):
    status: str = "trashed"
    message: str
    record_type: str  # "learner" | "visitor_log"
    deleted_count: int = 1
    retention_days: int = 30
    deleted_at: Optional[datetime] = None


class BulkVisitorDeleteRequest(BaseModel):
    visitor_log_ids: Optional[List[int]] = None
    visitor_fingerprints: Optional[List[str]] = None
    user_ids: Optional[List[int]] = None
    older_than_days: Optional[int] = Field(default=None, ge=1, le=3650)
    model_config = ConfigDict(extra="ignore")


class BulkTrashActionRequest(BaseModel):
    visitor_log_ids: List[int] = Field(default_factory=list)
    model_config = ConfigDict(extra="ignore")


class TrashedLearnerOut(BaseModel):
    id: int
    username: str
    email: str
    role: str = "student"
    course_name: str = "No Course Selected"
    is_verified: bool = False
    xp: int = 0
    level: int = 1
    total_tasks_completed: int = 0
    created_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None
    days_remaining: int = 30
    retention_days: int = 30


class TrashedVisitorLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    username: Optional[str] = None
    visitor_fingerprint: Optional[str] = None
    ip_hash: Optional[str] = None
    is_authenticated: bool = False
    path: Optional[str] = None
    referrer: Optional[str] = None
    visited_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None
    days_remaining: int = 30
    retention_days: int = 30


class TrashSummaryOut(BaseModel):
    retention_days: int = 30
    trashed_learners_count: int = 0
    trashed_visitors_count: int = 0
    total_trashed_count: int = 0
    learners: List[TrashedLearnerOut] = Field(default_factory=list)
    visitors: List[TrashedVisitorLogOut] = Field(default_factory=list)


class RestoreRecordResponse(BaseModel):
    status: str = "restored"
    message: str
    record_type: str
    restored_id: int
    email_or_identifier: str
    source: str = "trash"  # "trash" | "cold_archive"


class ArchiveNowResponse(BaseModel):
    status: str = "archived"
    message: str
    archived_id: int
    record_type: str
    original_id: int
    email_or_identifier: str
    archived_at: Optional[datetime] = None


class ArchivedRecordOut(BaseModel):
    id: int
    record_type: str
    original_id: int
    email_or_identifier: str
    payload: Dict[str, Any] = Field(default_factory=dict)
    deleted_at: Optional[datetime] = None
    archived_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ColdArchiveListOut(BaseModel):
    total_archived_count: int = 0
    archived_learners_count: int = 0
    archived_visitors_count: int = 0
    retention_days: int = 30
    records: List[ArchivedRecordOut] = Field(default_factory=list)


class ArchiveCleanupRequest(BaseModel):
    retention_days: Optional[int] = Field(default=None, ge=1, le=365)
    model_config = ConfigDict(extra="ignore")


class ArchiveCleanupResponse(BaseModel):
    status: str = "completed"
    retention_days: int = 30
    cutoff_timestamp: datetime
    archived_learners_count: int = 0
    archived_visitors_count: int = 0
    total_archived_count: int = 0
    message: str


# --- NKENNEAi Localized Translation Schemas ---
class TranslationRequest(BaseModel):
    text: str
    source_lang: str = "en"
    target_lang: str = "pcm"
    context: Optional[str] = None
    model_config = ConfigDict(extra="ignore")


class TranslationResponse(BaseModel):
    original: str
    translated: str
    source_lang: str
    target_lang: str
    provider: str
    cached: bool = False
    latency_ms: Optional[int] = None
    model_config = ConfigDict(extra="ignore")


class BatchTranslationRequest(BaseModel):
    texts: List[str]
    source_lang: str = "en"
    target_lang: str = "pcm"
    context: Optional[str] = None
    model_config = ConfigDict(extra="ignore")


class LessonTranslationRequest(BaseModel):
    title: Optional[str] = None
    subtitle: Optional[str] = None
    overview: Optional[str] = None
    keyTakeaways: Optional[List[str]] = None
    technicalSops: Optional[List[Dict[str, Any]]] = None
    reading_material: Optional[str] = None
    trackSlug: Optional[str] = None
    weekNumber: Optional[int] = None
    target_lang: str = "pcm"
    model_config = ConfigDict(extra="ignore")


class ChapterPreviewTranslationRequest(BaseModel):
    title: Optional[str] = None
    sop: Optional[str] = None
    reading_material: Optional[str] = None
    custom_text: Optional[str] = None
    target_lang: str = "pcm"
    model_config = ConfigDict(extra="ignore")


# --- Reusable Multi-Track Practical Assessment Schemas (Week >= 2) ---
class PracticalTaskConfigOut(BaseModel):
    course_slug: str
    course_title: str
    week_number: int
    task_title: str
    task_instructions: str
    proof_guidance: str
    is_fallback: bool = False


class PracticalSubmissionCreate(BaseModel):
    course_slug: str = Field(..., min_length=1, max_length=120)
    week_number: int = Field(..., ge=2)
    proof_url: str = Field(..., min_length=1)
    learner_notes: Optional[str] = None
    task_title: Optional[str] = None


class PracticalSubmissionReviewUpdate(BaseModel):
    status: str = Field(..., description="pending | approved | needs_revision")
    trainer_feedback: Optional[str] = None


class PracticalSubmissionOut(BaseModel):
    id: int
    user_id: int
    learner_id: int
    learner_username: str
    learner_email: str
    course_slug: str
    course_title: str
    week_number: int
    task_title: str
    task_instructions: str
    proof_guidance: str
    proof_url: str
    learner_notes: Optional[str] = None
    status: str
    trainer_feedback: Optional[str] = None
    reviewed_by_id: Optional[int] = None
    reviewed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# --- Sequential Progress Tracker & Strict Module/Week Locking Schemas ---

class SectionCompleteRequest(BaseModel):
    skill_id: Optional[int] = None
    week_number: int = Field(..., ge=1, le=52)
    section_id: str = Field(..., min_length=1, max_length=120)
    section_type: str = Field(default="reading", description="reading | video | quiz | module")
    ordered_section_ids: List[str] = Field(
        default_factory=list,
        description="Ordered list of required section IDs in this week for strict sequential validation.",
    )
    active_seconds: int = Field(default=0, ge=0, le=86400)
    score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    passed: Optional[bool] = None
    total_weeks: int = Field(default=8, ge=1, le=52)
    model_config = ConfigDict(extra="ignore")


class WeekProgressStateOut(BaseModel):
    week_number: int
    is_unlocked: bool
    is_completed: bool
    completed_section_ids: List[str] = Field(default_factory=list)
    quiz_passed: bool = False
    quiz_score: Optional[float] = None


class StudentCredentialOut(BaseModel):
    id: Optional[int] = None
    user_id: Optional[int] = None
    student_name: str
    surname: Optional[str] = None
    other_names: Optional[str] = None
    track_slug: str
    track_title: str
    credential_type: str  # "milestone_badge" | "final_certificate"
    credential_id: str
    title: str
    milestone_week: int
    issued_at: Optional[datetime] = None
    verification_url: str = "https://learneduminds.com"
    is_earned: bool = True

    model_config = ConfigDict(from_attributes=True)


class TrackProgressStateOut(BaseModel):
    track_slug: str
    total_weeks: int = 8
    highest_unlocked_week: int = 1
    completed_weeks: List[int] = Field(default_factory=list)
    overall_progress_percent: int = 0
    is_preview_mode: bool = False
    weeks: Dict[str, WeekProgressStateOut] = Field(default_factory=dict)
    completed_section_ids: List[str] = Field(default_factory=list)
    newly_unlocked_week: Optional[int] = None
    newly_issued_credentials: List[StudentCredentialOut] = Field(default_factory=list)
    message: Optional[str] = None


class TrackCredentialsStatusOut(BaseModel):
    track_slug: str
    track_title: str
    completed_weeks_count: int = 0
    total_weeks: int = 8
    progress_percent: int = 0
    milestone_badge_earned: bool = False
    milestone_badge: Optional[StudentCredentialOut] = None
    final_certificate_earned: bool = False
    final_certificate: Optional[StudentCredentialOut] = None


class StudentCredentialsSummaryOut(BaseModel):
    user_id: int
    student_name: str
    total_earned_badges: int = 0
    total_earned_certificates: int = 0
    tracks: List[TrackCredentialsStatusOut] = Field(default_factory=list)
    credentials: List[StudentCredentialOut] = Field(default_factory=list)


class AdminStudentCredentialRowOut(BaseModel):
    user_id: int
    student_name: str
    surname: Optional[str] = None
    other_names: Optional[str] = None
    student_username: Optional[str] = None
    student_email: str
    track_slug: str
    track_title: str
    completed_weeks_count: int = 0
    current_week: int = 1
    total_weeks: int = 8
    progress_percent: int = 0
    progress_label: str = "Week 1 — 0%"
    milestone_badge_status: str = "Pending"  # "Earned" | "Pending"
    milestone_badge_issued_at: Optional[datetime] = None
    milestone_badge_code: Optional[str] = None
    final_certificate_status: str = "Pending"  # "Issued" | "Pending"
    final_certificate_issued_at: Optional[datetime] = None
    final_certificate_code: Optional[str] = None


class AdminCredentialsOverviewOut(BaseModel):
    total_students: int = 0
    badges_earned_count: int = 0
    certificates_issued_count: int = 0
    rows: List[AdminStudentCredentialRowOut] = Field(default_factory=list)


class CredentialPreviewOut(BaseModel):
    student_name: str
    surname: str = "Obuma"
    other_names: str = "Ni-ebisu"
    track_slug: str
    track_title: str
    issuer_name: str = "EduMinds Vocational"
    issuer_entity: str = "EduMinds Vocational Venture"
    head_office: str = "Yenagoa, Bayelsa State, Nigeria"
    official_url: str = "https://learneduminds.com"
    milestone_badge: StudentCredentialOut
    final_certificate: StudentCredentialOut


class LearnerNameUpdateRequest(BaseModel):
    surname: str = Field(min_length=1, max_length=100)
    other_names: str = Field(min_length=1, max_length=150)



