"""
app/routers/credentials.py

2-Milestone Credential System API for EduMinds Vocational:
  GET /api/v1/credentials/me             — Current student's earned & locked badges/certificates
  GET /api/v1/credentials/admin/overview — Founder/Admin table of all students' progress, badge & certificate status
  GET /api/v1/credentials/preview        — Founder/Admin sample Milestone Badge & Final Certificate preview
  GET /api/v1/credentials/verify/{code}  — Public credential verification lookup
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db
from app.services.credentials_service import (
    ISSUER_HEAD_OFFICE,
    ISSUER_LEGAL_ENTITY,
    ISSUER_PRODUCT_NAME,
    OFFICIAL_WEBSITE_URL,
    build_admin_credentials_overview,
    build_sample_credentials_preview,
    build_student_credentials_summary,
    serialize_credential,
)

router = APIRouter(prefix="/api/v1/credentials", tags=["Credentials & Milestones"])


@router.get(
    "/me",
    response_model=schemas.StudentCredentialsSummaryOut,
    summary="List the current student's earned and locked Milestone Badges and Final Certificates",
)
def get_my_credentials(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    return build_student_credentials_summary(db=db, user=current_user)


@router.get(
    "/admin/overview",
    response_model=schemas.AdminCredentialsOverviewOut,
    summary="Founder/Admin table of all students' track progress, Milestone Badge status, and Final Certificate status",
)
def get_admin_credentials_overview(
    track: Optional[str] = Query(None, description="Optional track slug filter (e.g. modern-grooming, solar)"),
    current_user: models.User = Depends(auth.executive_or_owner_required),
    db: Session = Depends(get_db),
):
    return build_admin_credentials_overview(db=db, track_filter=track)


@router.get(
    "/preview",
    response_model=schemas.CredentialPreviewOut,
    summary="Preview sample Mid-Track Milestone Badge and Final Completion Certificate (Founder/Admin)",
)
def get_sample_credentials_preview(
    track: str = Query("modern-grooming", description="Track slug to preview (e.g. modern-grooming, solar, catering, tailoring)"),
    student_name: Optional[str] = Query(None, description="Optional sample student name"),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    fallback_name = (student_name or "").strip() or current_user.username or "Obuma Ni-ebisu"
    return build_sample_credentials_preview(track_slug=track, student_name=fallback_name)


@router.get(
    "/verify/{credential_id}",
    summary="Verify a Milestone Badge or Final Completion Certificate by unique verification code",
)
def verify_student_credential(
    credential_id: str,
    db: Session = Depends(get_db),
):
    code = credential_id.strip().upper()
    row = (
        db.query(models.StudentCredential)
        .filter(models.StudentCredential.credential_id == code)
        .first()
    )
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Credential '{code}' was not found.",
        )

    user = db.query(models.User).filter(models.User.id == row.user_id).first()
    student_name = (user.username if user and user.username else f"Learner #{row.user_id}")
    return {
        "valid": True,
        "credential": serialize_credential(row, student_name),
        "issuer": f"{ISSUER_PRODUCT_NAME}, a product of {ISSUER_LEGAL_ENTITY}",
        "head_office": ISSUER_HEAD_OFFICE,
        "official_url": OFFICIAL_WEBSITE_URL,
    }
