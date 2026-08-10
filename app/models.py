import enum

from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Text, DateTime, Float, BigInteger, UniqueConstraint, Enum, JSON
from sqlalchemy.sql import expression, func
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_admin = Column(Boolean, default=False)
    role = Column(String(50), default="student")
    
    # Audit Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    # Added server_default here so Azure has a starting value
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    video_submissions = relationship("VideoSubmission", back_populates="user", cascade="all, delete-orphan")
    transactions = relationship("Transaction", back_populates="user", cascade="all, delete-orphan")
    skill_accesses = relationship("UserSkillAccess", back_populates="user", cascade="all, delete-orphan")
    broadcast_read_statuses = relationship("BroadcastReadStatus", back_populates="user", cascade="all, delete-orphan")
    analytics_events = relationship("StudentAnalytics", back_populates="user", cascade="all, delete-orphan")

class Skill(Base):
    __tablename__ = "skills"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255))
    is_free = Column(Boolean, default=True)
    price_ngn = Column(Float, default=0.0)
    price_usd = Column(Float, default=0.0)
    is_featured = Column(Boolean, default=False)
    
    lessons = relationship("Lesson", back_populates="skill", cascade="all, delete-orphan")
    video_submissions = relationship("VideoSubmission", back_populates="skill", cascade="all, delete-orphan")
    transactions = relationship("Transaction", back_populates="skill", cascade="all, delete-orphan")
    skill_accesses = relationship("UserSkillAccess", back_populates="skill", cascade="all, delete-orphan")
    # NEW: Allows you to see all students in a skill (e.g., skill.enrolled_students)
    enrolled_students = relationship("Student", back_populates="skill")
    # NEW: Instructor broadcasts for this skill
    broadcasts = relationship("InstructorBroadcast", back_populates="skill", cascade="all, delete-orphan")

class Lesson(Base):
    __tablename__ = "lessons"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    video_url = Column(String(255), nullable=True) 
    order_index = Column(Integer, default=0) 
    
    skill_id = Column(Integer, ForeignKey("skills.id"))
    skill = relationship("Skill", back_populates="lessons")
    video_submissions = relationship("VideoSubmission", back_populates="lesson", cascade="all, delete-orphan")

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    enrollment_id = Column(String(50), unique=True, nullable=False)
    is_active = Column(Boolean, default=True)
    
    ai_approved = Column(Boolean, default=False)
    ai_feedback = Column(Text, nullable=True) 
    needs_correction = Column(Boolean, default=False) 
    
    skill_id = Column(Integer, ForeignKey("skills.id"))
    # UPDATED: Link back to the Skill model's new relationship
    skill = relationship("Skill", back_populates="enrolled_students")

    submissions = relationship("Submission", back_populates="student")

class InstructorBroadcast(Base):
    __tablename__ = "instructor_broadcasts"

    id = Column(Integer, primary_key=True, index=True)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    title = Column(String(150), nullable=False)
    content = Column(Text, nullable=False)
    video_url = Column(String(1000), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    skill = relationship("Skill", back_populates="broadcasts")
    read_statuses = relationship("BroadcastReadStatus", back_populates="broadcast", cascade="all, delete-orphan")


class BroadcastReadStatus(Base):
    __tablename__ = "broadcast_read_status"

    id = Column(Integer, primary_key=True, index=True)
    broadcast_id = Column(Integer, ForeignKey("instructor_broadcasts.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    read_at = Column(DateTime(timezone=True), server_default=func.now())

    broadcast = relationship("InstructorBroadcast", back_populates="read_statuses")
    user = relationship("User", back_populates="broadcast_read_statuses")


class VideoSubmission(Base):
    __tablename__ = "video_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    lesson_id = Column(Integer, ForeignKey("lessons.id"), nullable=False)
    blob_name = Column(String(255), nullable=False)
    video_url = Column(String(1000), nullable=True)
    status = Column(String(50), default="pending")
    preferred_language = Column(String(10), default="en")
    ai_score = Column(Float, nullable=True)
    ai_feedback = Column(String(1000), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship("User", back_populates="video_submissions")
    skill = relationship("Skill", back_populates="video_submissions")
    lesson = relationship("Lesson", back_populates="video_submissions")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), nullable=False)
    reference = Column(String(255), unique=True, index=True, nullable=False)
    status = Column(String(50), default="pending")
    provider = Column(String(50), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="transactions")
    skill = relationship("Skill", back_populates="transactions")


class UserSkillAccess(Base):
    __tablename__ = "user_skill_access"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # AI Assignment Grading Fields
    assignment_video_url = Column(String(1000), nullable=True)
    assignment_blob_name = Column(String(255), nullable=True)
    status = Column(String(50), default="not_started")  # not_started, Awaiting AI Grade, graded, needs_revision
    ai_score = Column(Float, nullable=True)
    ai_feedback = Column(Text, nullable=True)
    graded_at = Column(DateTime(timezone=True), nullable=True)
    certificate_hash = Column(String(255), nullable=True, unique=True)

    user = relationship("User", back_populates="skill_accesses")
    skill = relationship("Skill")


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    video_url = Column(String(1000)) # Increased length for long SAS URLs
    blob_name = Column(String(255)) 
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    student = relationship("Student", back_populates="submissions")


class SkillRoadmap(Base):
    __tablename__ = "skill_roadmaps"

    id = Column(Integer, primary_key=True, index=True)
    skill_name = Column(String(100), nullable=False, index=True)
    roadmap = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class CurriculumMatrix(Base):
    __tablename__ = "curriculum_matrices"

    id = Column(Integer, primary_key=True, index=True)
    vocational_skill_id = Column(Integer, ForeignKey("vocational_skills.id"), nullable=False, index=True)
    roadmap_key = Column(String(50), nullable=False, index=True)
    track_title = Column(String(160), nullable=False)
    total_weeks = Column(Integer, nullable=False, default=12, server_default="12")
    localized_region = Column(String(120), nullable=False, default="Bayelsa", server_default="Bayelsa")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    skill = relationship("VocationalSkill", back_populates="curriculum_matrices")
    weeks = relationship("CurriculumMatrixWeek", back_populates="matrix", cascade="all, delete-orphan")
    insights = relationship("CurriculumInsight", back_populates="matrix", cascade="all, delete-orphan")


class CurriculumMatrixWeek(Base):
    __tablename__ = "curriculum_matrix_weeks"
    __table_args__ = (
        UniqueConstraint("matrix_id", "week_number", name="uq_curriculum_matrix_week"),
    )

    id = Column(Integer, primary_key=True, index=True)
    matrix_id = Column(Integer, ForeignKey("curriculum_matrices.id"), nullable=False, index=True)
    week_number = Column(Integer, nullable=False)
    title = Column(String(220), nullable=False)
    objectives_json = Column(Text, nullable=False)
    activities_json = Column(Text, nullable=False)
    resource = Column(String(255), nullable=False)
    bayelsa_insight = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    matrix = relationship("CurriculumMatrix", back_populates="weeks")


class CurriculumInsight(Base):
    __tablename__ = "curriculum_insights"
    __table_args__ = (
        UniqueConstraint("matrix_id", "order_index", name="uq_curriculum_insight_order"),
    )

    id = Column(Integer, primary_key=True, index=True)
    matrix_id = Column(Integer, ForeignKey("curriculum_matrices.id"), nullable=False, index=True)
    order_index = Column(Integer, nullable=False, default=0)
    insight = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    matrix = relationship("CurriculumMatrix", back_populates="insights")


class VocationalSkill(Base):
    __tablename__ = "vocational_skills"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False, index=True)
    category = Column(String(100), nullable=False, index=True)
    bayelsa_focus = Column(Boolean, default=False, server_default="false", nullable=False)

    chapters = relationship("VideoChapter", back_populates="skill", cascade="all, delete-orphan")
    curriculum_matrices = relationship("CurriculumMatrix", back_populates="skill", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    receiver_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    is_read = Column(Boolean, default=False, server_default=expression.false(), nullable=False)

    sender = relationship("User", foreign_keys=[sender_id])
    receiver = relationship("User", foreign_keys=[receiver_id])


class Mentor(Base):
    __tablename__ = "mentors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    expertise = Column(String(100), nullable=False, index=True)
    location = Column(String(100), nullable=False, server_default="Bayelsa")
    bio = Column(Text, nullable=True)
    rate_ngn = Column(Integer, nullable=True)
    is_active = Column(Boolean, default=True, server_default="true", nullable=False)
    auth_id = Column(String(255), nullable=True, unique=True, index=True)
    profile_image = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class UserProgress(Base):
    """Tracks per-user completion of individual roadmap stages."""

    __tablename__ = "user_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "roadmap_id", "stage_index", name="uq_user_progress_stage"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    roadmap_id = Column(Integer, ForeignKey("skill_roadmaps.id"), nullable=False, index=True)
    stage_index = Column(Integer, nullable=False)
    is_completed = Column(Boolean, default=False, server_default=expression.false(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship("User")
    roadmap = relationship("SkillRoadmap")


class StudentEventType(str, enum.Enum):
    VIDEO_CHAPTER = "video_chapter"
    QUIZ_COMPLETION = "quiz_completion"
    HANDBOOK_DOWNLOAD = "handbook_download"


class StudentAnalytics(Base):
    __tablename__ = "student_analytics"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    # The existing schema stores learning tracks in the `skills` table.
    track_id = Column(Integer, ForeignKey("skills.id"), nullable=False, index=True)
    week_number = Column(Integer, nullable=False)
    event_type = Column(Enum(StudentEventType, name="student_event_type"), nullable=False)
    metric_value = Column(Float, nullable=True)
    metadata_json = Column(JSON, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)

    user = relationship("User", back_populates="analytics_events")
    track = relationship("Skill")


class CateringSubmission(Base):
    """Stores a student's dish photo submission and the AI Chef's Eye feedback."""

    __tablename__ = "catering_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    image_filename = Column(String(255), nullable=False)
    # 1-10 score from the Gemini Master Chef
    ai_score = Column(Float, nullable=True)
    # JSON-serialised list of three improvement tips
    ai_tips = Column(Text, nullable=True)
    # Raw one-liner summary returned by the AI
    ai_summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class BarbingSubmission(Base):
    """Stores a student's haircut photo submission and the AI Barber's Eye feedback."""

    __tablename__ = "barbing_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    image_filename = Column(String(255), nullable=False)
    # 1-10 score from the Gemini Barber Vision
    ai_score = Column(Float, nullable=True)
    # JSON-serialised list of three improvement tips
    ai_tips = Column(Text, nullable=True)
    # Raw one-liner summary returned by the AI
    ai_summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class TailoringSubmission(Base):
    """Stores a student's seam photo submission and the AI Tailor's analysis."""

    __tablename__ = "tailoring_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    image_filename = Column(String(255), nullable=False)
    # 1-10 score from the Gemini Tailor Vision
    ai_score = Column(Float, nullable=True)
    # JSON-serialised list of three improvement tips
    ai_tips = Column(Text, nullable=True)
    # Raw one-liner summary returned by the AI
    ai_summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class SolarCalculation(Base):
    """Stores a student's solar panel/battery calculation result."""

    __tablename__ = "solar_calculations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    # Input parameters
    daily_kwh = Column(Float, nullable=False)
    autonomy_days = Column(Float, nullable=False)
    # Calculated outputs
    panel_watts = Column(Float, nullable=False)
    panel_count = Column(Integer, nullable=False)
    battery_kwh = Column(Float, nullable=False)
    battery_count = Column(Integer, nullable=False)
    # Bayelsa-specific peak sun hours used for the calculation
    peak_sun_hours = Column(Float, nullable=False)
    # Brief AI-generated summary
    ai_summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class MentorReview(Base):
    """Stores a Master Mentor's text/voice-note review alongside an AI grade.

    Uses a polymorphic (no FK constraint) design: ``submission_id`` holds the
    primary key from whichever table ``submission_type`` identifies:
      - barbing   → barbing_submissions.id
      - catering  → catering_submissions.id
      - tailoring → tailoring_submissions.id
      - video     → user_skill_access.id
    """

    __tablename__ = "mentor_reviews"

    id = Column(Integer, primary_key=True, index=True)
    # Polymorphic submission reference — no FK constraint by design
    submission_id = Column(Integer, nullable=False, index=True)
    # Which track this review belongs to: barbing | catering | tailoring | video
    submission_type = Column(String(20), nullable=False)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    comment = Column(Text, nullable=False)
    voice_note_url = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    reviewer = relationship("User", foreign_keys=[reviewer_id])


class MessageQueue(Base):
    """Stores outgoing messages that could not be delivered to the database
    immediately (e.g. due to high latency on Bayelsa network connections).
    The frontend writes here first; a background sync flushes rows into the
    canonical ``messages`` table once connectivity is stable."""

    __tablename__ = "message_queue"

    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    receiver_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    # Client-generated ISO timestamp so messages are ordered correctly even
    # after the network comes back.
    client_timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    # Tracks delivery state: "pending" → "synced" | "failed"
    status = Column(String(20), default="pending", nullable=False)
    queued_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    synced_at = Column(DateTime(timezone=True), nullable=True)

    sender = relationship("User", foreign_keys=[sender_id])
    receiver = relationship("User", foreign_keys=[receiver_id])

class VideoChapter(Base):
    """A chapter marker for a vocational skill's video content."""
    __tablename__ = "video_chapters"

    id = Column(Integer, primary_key=True, index=True)
    vocational_skill_id = Column(Integer, ForeignKey("vocational_skills.id"), nullable=False)
    title = Column(String(150), nullable=False)
    week_number = Column(Integer, nullable=True)
    video_url = Column(String(1000), nullable=True)
    reading_material = Column(Text, nullable=True)
    start_time = Column(Float, default=0.0, nullable=False)
    order_index = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    skill = relationship("VocationalSkill", back_populates="chapters")
    checklist_items = relationship("ChecklistItem", back_populates="chapter", cascade="all, delete-orphan")


class ChecklistItem(Base):
    """A single checklist item associated with a video chapter."""
    __tablename__ = "checklist_items"

    id = Column(Integer, primary_key=True, index=True)
    chapter_id = Column(Integer, ForeignKey("video_chapters.id"), nullable=False)
    text = Column(String(300), nullable=False)
    order_index = Column(Integer, default=0, nullable=False)

    chapter = relationship("VideoChapter", back_populates="checklist_items")


class ProjectSubmission(Base):
    """A student's hands-on practical project submission (photo or notes).

    Stores the student's work for instructor and AI evaluation. Status flows:
    ``pending`` → ``ai_evaluated`` → ``instructor_approved`` (or ``needs_revision``).
    """

    __tablename__ = "project_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    # Vocational track the project belongs to (id from vocational_skills).
    track_id = Column(Integer, nullable=False, index=True)
    week_number = Column(Integer, nullable=False, default=1)
    # 'image' | 'notes'
    project_type = Column(String(20), nullable=False, default="notes")
    # Local filename when project_type == 'image'.
    image_filename = Column(String(255), nullable=True)
    # Free-form notes / work log when project_type == 'notes' (or alongside image).
    notes = Column(Text, nullable=True)
    # Optional client metadata (e.g. offline queue id, device info).
    metadata_json = Column(JSON, nullable=True)
    # pending | ai_evaluated | instructor_approved | needs_revision
    status = Column(String(30), nullable=False, default="pending", server_default="pending")
    ai_score = Column(Float, nullable=True)
    ai_feedback = Column(Text, nullable=True)
    instructor_feedback = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship("User")


class TelemetryEventLog(Base):
    """Persisted telemetry event with an idempotency-safe deduplication key.

    The ``dedup_key`` is a SHA-256 hash of
    ``client_id | user_id | track_key | event_type | client_timestamp`` so that
    re-transmitting the same event (due to intermittent network retries) is
    detected and ignored at the database level via the unique constraint.
    """

    __tablename__ = "telemetry_event_log"
    __table_args__ = (
        UniqueConstraint("dedup_key", name="uq_telemetry_event_dedup"),
    )

    id = Column(Integer, primary_key=True, index=True)
    dedup_key = Column(String(64), unique=True, nullable=False, index=True)
    client_id = Column(String(128), nullable=True, index=True)
    user_id = Column(String(128), nullable=True, index=True)
    track_key = Column(String(50), nullable=False, index=True)
    event_type = Column(String(50), nullable=False, index=True)
    client_timestamp = Column(BigInteger, nullable=False, index=True)
    metadata_json = Column(JSON, nullable=True)
    batch_id = Column(String(128), nullable=True, index=True)
    server_received_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
