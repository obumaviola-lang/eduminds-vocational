from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models import StudentEventType

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    is_admin: bool
    role: str
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    username: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str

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


class VocationalSkillOut(BaseModel):
    """Lightweight schema for VocationalSkill — optimised for high-latency mobile connections in Bayelsa."""

    id: int
    title: str
    category: str
    bayelsa_focus: bool

    model_config = ConfigDict(from_attributes=True)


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
    id: int
    chapter_id: int
    text: str
    order_index: int
    model_config = ConfigDict(from_attributes=True)

class ChecklistItemCreate(BaseModel):
    text: str
    order_index: int = 0

class VideoChapterOut(BaseModel):
    id: int
    vocational_skill_id: int
    title: str
    week_number: Optional[int] = None
    video_url: Optional[str] = None
    reading_material: Optional[str] = None
    start_time: float
    order_index: int
    checklist_items: List[ChecklistItemOut] = []
    model_config = ConfigDict(from_attributes=True)

class VideoChapterCreate(BaseModel):
    vocational_skill_id: int
    title: str
    week_number: Optional[int] = None
    video_url: Optional[str] = None
    reading_material: Optional[str] = None
    start_time: float = 0.0
    order_index: int = 0
    checklist_items: List[ChecklistItemCreate] = []

class VideoChapterUpdate(BaseModel):
    title: Optional[str] = None
    week_number: Optional[int] = None
    video_url: Optional[str] = None
    reading_material: Optional[str] = None
    start_time: Optional[float] = None
    order_index: Optional[int] = None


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
