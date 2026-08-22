"""
Pydantic models for certificate and quiz/progress endpoints.

Separated from ``app/schemas.py`` to keep the module focused and avoid
circular imports.  These models are imported by the certificates and
progress routers.
"""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


# ═══════════════════════════════════════════════════════════════════════════════
# Certificate Models
# ═══════════════════════════════════════════════════════════════════════════════


class CertificateIssueRequest(BaseModel):
    """Request body for issuing a new certificate."""

    student_name: str = Field(
        ...,
        min_length=1,
        max_length=200,
        description="Full name of the student receiving the certificate.",
    )
    course_name: str = Field(
        ...,
        min_length=1,
        max_length=200,
        description="Name of the completed course / skill.",
    )
    skill_id: Optional[int] = Field(
        None,
        description="Optional vocational skill ID.",
    )
    score: Optional[float] = Field(
        100.0,
        ge=0.0,
        le=100.0,
        description="Verified score percentage.",
    )


class CertificateMetadata(BaseModel):
    """Public metadata for a verified certificate."""

    cert_id: str
    student_name: str
    course_name: str
    issue_date: datetime
    is_valid: bool = True
    score: Optional[float] = 100.0
    skill_id: Optional[int] = None
    user_id: Optional[int] = None
    verification_url: Optional[str] = None
    download_url: Optional[str] = None


class CertificateVerifyResponse(BaseModel):
    """Response returned by the verification endpoint."""

    found: bool
    certificate: Optional[CertificateMetadata] = None


class CertificateListResponse(BaseModel):
    """List of certificates issued to a student."""

    total_certificates: int
    certificates: List[CertificateMetadata]


# ═══════════════════════════════════════════════════════════════════════════════
# Quiz / Progress Models
# ═══════════════════════════════════════════════════════════════════════════════


class QuizSubmitRequest(BaseModel):
    """Request body for submitting a quiz score."""

    student_id: int = Field(..., description="The student's user ID.")
    course_id: int = Field(..., description="The course / skill ID.")
    chapter_id: int = Field(..., description="The chapter / lesson ID for this quiz.")
    quiz_score: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="Quiz score as a percentage (0–100).",
    )


class QuizResult(BaseModel):
    """A single quiz result entry."""

    chapter_id: int
    chapter_title: Optional[str] = None
    quiz_score: float
    submitted_at: datetime


class ChapterProgress(BaseModel):
    """Completion status for a single chapter."""

    chapter_id: int
    chapter_title: Optional[str] = None
    is_completed: bool
    quiz_score: Optional[float] = None


class ProgressResponse(BaseModel):
    """Full progress response for a student in a course."""

    student_id: int
    course_id: int
    overall_progress_percent: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="Overall course progress as a percentage.",
    )
    completed_chapters: List[ChapterProgress] = Field(
        default_factory=list,
        description="List of chapters and their completion status.",
    )
    quiz_results: List[QuizResult] = Field(
        default_factory=list,
        description="All quiz results submitted for this course.",
    )
    total_chapters: int = Field(
        default=0,
        description="Total number of chapters in the course.",
    )


class QuizSubmitResponse(BaseModel):
    """Response after a quiz submission is recorded."""

    message: str = "Quiz score recorded successfully."
    quiz_score: float
    overall_progress_percent: float
    completed_chapters_count: int
    total_chapters: int
