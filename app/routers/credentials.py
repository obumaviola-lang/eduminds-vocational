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
    resolve_user_credential_name,
    serialize_credential,
    split_and_format_full_name,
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
    surname: Optional[str] = Query(None, description="Sample learner Surname"),
    other_names: Optional[str] = Query(None, description="Sample learner Other Name(s)"),
    student_name: Optional[str] = Query(None, description="Optional combined sample learner name"),
    current_user: models.User = Depends(auth.executive_or_owner_required),
    db: Session = Depends(get_db),
):
    if (surname or "").strip() or (other_names or "").strip():
        return build_sample_credentials_preview(
            track_slug=track,
            surname=surname,
            other_names=other_names,
        )
    if (student_name or "").strip():
        return build_sample_credentials_preview(
            track_slug=track,
            student_name=student_name,
        )
    default_display, default_sur, default_other = resolve_user_credential_name(current_user, db)
    return build_sample_credentials_preview(
        track_slug=track,
        student_name=default_display,
        surname=default_sur,
        other_names=default_other,
    )


@router.patch(
    "/me/name",
    summary="Update the current learner's structured Surname and Other Name(s) used on Badges and Certificates",
)
def update_my_credential_name(
    payload: schemas.LearnerNameUpdateRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    display_name, sur, oth = split_and_format_full_name(
        None, surname=payload.surname, other_names=payload.other_names
    )
    current_user.surname = sur
    current_user.other_names = oth
    current_user.full_name = display_name
    db.commit()
    db.refresh(current_user)
    return {
        "user_id": current_user.id,
        "student_name": display_name,
        "surname": sur,
        "other_names": oth,
    }


@router.patch(
    "/admin/students/{user_id}/name",
    summary="Founder/Admin update for a student's structured Surname and Other Name(s) on credentials",
)
def admin_update_student_credential_name(
    user_id: int,
    payload: schemas.LearnerNameUpdateRequest,
    current_user: models.User = Depends(auth.executive_or_owner_required),
    db: Session = Depends(get_db),
):
    target = db.query(models.User).filter(models.User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student user not found.")
    display_name, sur, oth = split_and_format_full_name(
        None, surname=payload.surname, other_names=payload.other_names
    )
    target.surname = sur
    target.other_names = oth
    target.full_name = display_name
    db.commit()
    db.refresh(target)
    return {
        "user_id": target.id,
        "student_name": display_name,
        "surname": sur,
        "other_names": oth,
    }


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
    student_name, sur, oth = resolve_user_credential_name(user, db)
    return {
        "valid": True,
        "credential": serialize_credential(row, student_name, sur, oth),
        "issuer": f"{ISSUER_PRODUCT_NAME}, a product of {ISSUER_LEGAL_ENTITY}",
        "head_office": ISSUER_HEAD_OFFICE,
        "official_url": OFFICIAL_WEBSITE_URL,
    }
