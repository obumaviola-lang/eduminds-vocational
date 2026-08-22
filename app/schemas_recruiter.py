"""
app/schemas_recruiter.py

Pydantic models for the Global Employer & Recruiter Portal:
- Candidate Talent Directory
- Certificate Employer Verification
- Recruiter Job Outreach & Inquiry
- Talent Profile Management
- Platform-wide Talent Statistics
"""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field


class TalentCertificateSummary(BaseModel):
    cert_id: str
    course_name: str
    score: float = 100.0
    issue_date: datetime
    is_valid: bool = True
    verification_url: Optional[str] = None


class TalentCardOut(BaseModel):
    user_id: int
    full_name: str
    username: str
    headline: Optional[str] = None
    bio: Optional[str] = None
    location: str = "Bayelsa, Nigeria"
    state: Optional[str] = "Bayelsa"
    country: Optional[str] = "Nigeria"
    work_preference: str = "both"  # remote, onsite, hybrid, both
    years_of_experience: int = 1
    is_available_for_hire: bool = True
    badges: List[str] = Field(default_factory=list)
    primary_track: Optional[str] = None
    primary_skill_id: Optional[int] = None
    certificates_count: int = 0
    highest_score: float = 100.0
    certificates: List[TalentCertificateSummary] = Field(default_factory=list)
    portfolio_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None


class TalentDirectoryResponse(BaseModel):
    total: int
    page: int
    limit: int
    talents: List[TalentCardOut]


class RecruiterContactRequest(BaseModel):
    talent_user_id: int = Field(..., description="ID of the candidate being contacted")
    recruiter_name: str = Field(..., min_length=2, max_length=150)
    recruiter_email: EmailStr = Field(..., description="Corporate/work email of the recruiter")
    company_name: str = Field(..., min_length=2, max_length=200)
    job_title: str = Field(..., min_length=2, max_length=200)
    job_location: Optional[str] = Field(None, max_length=150)
    job_type: Optional[str] = Field("Full-time", max_length=50)  # Full-time, Contract, Apprenticeship, Internship
    salary_range: Optional[str] = Field(None, max_length=100)
    message: str = Field(..., min_length=10, max_length=5000)


class RecruiterContactResponse(BaseModel):
    success: bool
    message: str
    inquiry_id: int
    candidate_name: str
    candidate_email: str


class RecruiterVerificationResponse(BaseModel):
    verified: bool
    cert_id: str
    student_name: str
    course_name: str
    score: float = 100.0
    issue_date: datetime
    is_valid: bool = True
    verification_url: Optional[str] = None
    talent_user_id: Optional[int] = None
    talent_headline: Optional[str] = None
    talent_location: Optional[str] = None
    talent_badges: List[str] = Field(default_factory=list)
    portfolio_url: Optional[str] = None


class TalentProfileUpsertRequest(BaseModel):
    headline: Optional[str] = Field(None, max_length=200)
    bio: Optional[str] = None
    location: Optional[str] = Field(None, max_length=150)
    state: Optional[str] = Field(None, max_length=50)
    country: Optional[str] = Field(None, max_length=50)
    work_preference: Optional[str] = Field("both", max_length=50)
    years_of_experience: Optional[int] = Field(1, ge=0, le=50)
    phone: Optional[str] = Field(None, max_length=50)
    whatsapp: Optional[str] = Field(None, max_length=50)
    linkedin_url: Optional[str] = Field(None, max_length=255)
    portfolio_url: Optional[str] = Field(None, max_length=255)
    github_url: Optional[str] = Field(None, max_length=255)
    is_public: Optional[bool] = True
    is_available_for_hire: Optional[bool] = True
    badges: Optional[List[str]] = None
    primary_skill_id: Optional[int] = None


class TalentProfileOut(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    headline: Optional[str] = None
    bio: Optional[str] = None
    location: str
    state: Optional[str] = None
    country: Optional[str] = None
    work_preference: str
    years_of_experience: int
    phone: Optional[str] = None
    whatsapp: Optional[str] = None
    linkedin_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    github_url: Optional[str] = None
    is_public: bool
    is_available_for_hire: bool
    badges: List[str] = Field(default_factory=list)
    primary_skill_id: Optional[int] = None
    primary_track_title: Optional[str] = None
    certificates: List[TalentCertificateSummary] = Field(default_factory=list)


class RecruiterStatsResponse(BaseModel):
    total_talents: int
    total_certificates: int
    average_score: float
    top_tracks: List[Dict[str, Any]]
    bayelsa_workforce_count: int
