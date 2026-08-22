"""
Certificate management endpoints for EduMinds.

Provides:
- POST /api/v1/certificates/issue             — Generate, persist, and issue a certificate PDF
- GET  /api/v1/certificates/verify/{cert_id}  — Verify a certificate by its unique ID
- GET  /api/v1/certificates/my-certificates   — List all certificates issued to current user
- GET  /api/v1/certificates/track/{skill_id}  — Retrieve or auto-issue certificate for a track
- GET  /api/v1/certificates/download/{cert_id} — Stream certificate PDF directly
"""

import logging
import secrets
import string
from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app import models, database, auth_utils
from app.schemas_certificates import (
    CertificateIssueRequest,
    CertificateMetadata,
    CertificateVerifyResponse,
    CertificateListResponse,
)
from app.services.certificate_service import generate_certificate_pdf, VERIFY_BASE_URL

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/certificates", tags=["Certificates"])

# In-memory fallback mirror to support offline/isolated unit tests
_certificate_store: Dict[str, dict] = {}


def _generate_cert_id() -> str:
    """Generate a unique certificate ID in the format ``EDM-XXXXXX``."""
    suffix = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
    return f"EDM-{suffix}"


@router.post(
    "/issue",
    status_code=status.HTTP_200_OK,
    summary="Issue a new certificate",
    description=(
        "Generates a unique certificate ID (EDM-XXXXXX), stores the "
        "certificate in the database, and returns the PDF as a "
        "downloadable file."
    ),
)
def issue_certificate(
    payload: CertificateIssueRequest,
    current_user: Optional[models.User] = Depends(auth_utils.get_current_user_optional),
    db: Session = Depends(database.get_db),
):
    """Issue a certificate for a student completing a course."""
    # 1. Generate unique certificate ID
    cert_id = _generate_cert_id()
    while db.query(models.Certificate).filter(models.Certificate.cert_id == cert_id).first() or cert_id in _certificate_store:
        cert_id = _generate_cert_id()

    issue_date = datetime.now(timezone.utc)
    user_id = current_user.id if current_user else None

    # Check if student already has a certificate for this skill
    if user_id and payload.skill_id:
        existing = (
            db.query(models.Certificate)
            .filter(
                models.Certificate.user_id == user_id,
                models.Certificate.skill_id == payload.skill_id,
            )
            .first()
        )
        if existing:
            cert_id = existing.cert_id
            issue_date = existing.issue_date or issue_date

    verification_url = f"{VERIFY_BASE_URL}/{cert_id}"

    # 2. Generate PDF
    try:
        pdf_bytes = generate_certificate_pdf(
            student_name=payload.student_name,
            course_name=payload.course_name,
            cert_id=cert_id,
            issue_date=issue_date,
        )
    except Exception as exc:
        logger.exception("Failed to generate certificate PDF for %s", payload.student_name)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Certificate generation failed. Please try again later.",
        ) from exc

    # 3. Persist to database if not existing
    existing_db = db.query(models.Certificate).filter(models.Certificate.cert_id == cert_id).first()
    if not existing_db:
        cert_record = models.Certificate(
            cert_id=cert_id,
            user_id=user_id,
            skill_id=payload.skill_id,
            student_name=payload.student_name,
            course_name=payload.course_name,
            score=payload.score or 100.0,
            issue_date=issue_date,
            is_valid=True,
            verification_url=verification_url,
        )
        db.add(cert_record)
        db.commit()
        db.refresh(cert_record)

    # Also mirror in memory store
    _certificate_store[cert_id] = {
        "cert_id": cert_id,
        "student_name": payload.student_name,
        "course_name": payload.course_name,
        "issue_date": issue_date,
        "skill_id": payload.skill_id,
        "user_id": user_id,
        "score": payload.score or 100.0,
        "verification_url": verification_url,
    }

    logger.info(
        "Certificate issued: cert_id=%s student=%s course=%s",
        cert_id,
        payload.student_name,
        payload.course_name,
    )

    safe_filename = f"EduMinds_Certificate_{cert_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_filename}"',
            "Content-Length": str(len(pdf_bytes)),
            "X-Certificate-ID": cert_id,
        },
    )


@router.get(
    "/verify/{cert_id}",
    response_model=CertificateVerifyResponse,
    summary="Verify a certificate by its ID",
    description="Looks up a certificate by its unique ID (e.g. EDM-A1B2C3) and returns stored metadata.",
)
def verify_certificate(cert_id: str, db: Session = Depends(database.get_db)):
    """Verify a certificate by its unique identifier."""
    cert_id_upper = cert_id.strip().upper()

    # Query database first
    cert = db.query(models.Certificate).filter(models.Certificate.cert_id == cert_id_upper).first()
    if cert:
        return CertificateVerifyResponse(
            found=True,
            certificate=CertificateMetadata(
                cert_id=cert.cert_id,
                student_name=cert.student_name,
                course_name=cert.course_name,
                issue_date=cert.issue_date,
                is_valid=cert.is_valid,
                score=cert.score,
                skill_id=cert.skill_id,
                user_id=cert.user_id,
                verification_url=cert.verification_url or f"{VERIFY_BASE_URL}/{cert.cert_id}",
                download_url=f"/api/v1/certificates/download/{cert.cert_id}",
            ),
        )

    # Fallback to in-memory store
    metadata = _certificate_store.get(cert_id_upper)
    if metadata is None:
        logger.info("Certificate verification failed: cert_id=%s not found", cert_id_upper)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Certificate with ID '{cert_id_upper}' was not found.",
        )

    return CertificateVerifyResponse(
        found=True,
        certificate=CertificateMetadata(
            cert_id=metadata["cert_id"],
            student_name=metadata["student_name"],
            course_name=metadata["course_name"],
            issue_date=metadata["issue_date"],
            is_valid=True,
            score=metadata.get("score", 100.0),
            skill_id=metadata.get("skill_id"),
            user_id=metadata.get("user_id"),
            verification_url=metadata.get("verification_url") or f"{VERIFY_BASE_URL}/{metadata['cert_id']}",
            download_url=f"/api/v1/certificates/download/{metadata['cert_id']}",
        ),
    )


@router.get(
    "/my-certificates",
    response_model=CertificateListResponse,
    summary="List current student's certificates",
    description="Returns all verified certificates issued to the authenticated student.",
)
def get_my_certificates(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Retrieve all certificates owned by the current authenticated user."""
    certs = (
        db.query(models.Certificate)
        .filter(models.Certificate.user_id == current_user.id)
        .order_by(models.Certificate.issue_date.desc())
        .all()
    )

    items = [
        CertificateMetadata(
            cert_id=c.cert_id,
            student_name=c.student_name,
            course_name=c.course_name,
            issue_date=c.issue_date,
            is_valid=c.is_valid,
            score=c.score,
            skill_id=c.skill_id,
            user_id=c.user_id,
            verification_url=c.verification_url or f"{VERIFY_BASE_URL}/{c.cert_id}",
            download_url=f"/api/v1/certificates/download/{c.cert_id}",
        )
        for c in certs
    ]

    return CertificateListResponse(total_certificates=len(items), certificates=items)


@router.get(
    "/track/{skill_id}",
    summary="Get or auto-issue certificate for track",
    description="Checks completion of the given vocational skill track for the current user and returns or issues a certificate.",
)
def get_track_certificate(
    skill_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Check track completion and return certificate if completed."""
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vocational track not found")

    # Check if certificate exists
    cert = (
        db.query(models.Certificate)
        .filter(
            models.Certificate.user_id == current_user.id,
            models.Certificate.skill_id == skill_id,
        )
        .first()
    )

    # Compute progress to see if 100% completed
    chapters = db.query(models.VideoChapter).filter(models.VideoChapter.vocational_skill_id == skill_id).all()
    chapter_ids = [c.id for c in chapters]
    total_chapters = len(chapter_ids)

    completed_count = (
        db.query(models.StudentChapterProgress)
        .filter(
            models.StudentChapterProgress.user_id == current_user.id,
            models.StudentChapterProgress.chapter_id.in_(chapter_ids),
            models.StudentChapterProgress.is_completed == True,
        )
        .count()
        if chapter_ids
        else 0
    )

    is_completed = (completed_count >= total_chapters) if total_chapters > 0 else False

    if not cert and is_completed:
        # Auto-issue certificate upon track completion
        cert_id = _generate_cert_id()
        student_name = getattr(current_user, "full_name", None) or current_user.username or "EduMinds Student"
        course_name = getattr(skill, "title", None) or getattr(skill, "name", "Vocational Track")
        issue_date = datetime.now(timezone.utc)
        verification_url = f"{VERIFY_BASE_URL}/{cert_id}"

        cert = models.Certificate(
            cert_id=cert_id,
            user_id=current_user.id,
            skill_id=skill_id,
            student_name=student_name,
            course_name=course_name,
            score=100.0,
            issue_date=issue_date,
            is_valid=True,
            verification_url=verification_url,
        )
        db.add(cert)
        db.commit()
        db.refresh(cert)

    if not cert:
        return {
            "completed": False,
            "completed_chapters": completed_count,
            "total_chapters": total_chapters,
            "progress_percentage": round((completed_count / total_chapters) * 100, 1) if total_chapters > 0 else 0.0,
            "certificate": None,
        }

    return {
        "completed": True,
        "completed_chapters": completed_count,
        "total_chapters": total_chapters,
        "progress_percentage": 100.0,
        "certificate": CertificateMetadata(
            cert_id=cert.cert_id,
            student_name=cert.student_name,
            course_name=cert.course_name,
            issue_date=cert.issue_date,
            is_valid=cert.is_valid,
            score=cert.score,
            skill_id=cert.skill_id,
            user_id=cert.user_id,
            verification_url=cert.verification_url or f"{VERIFY_BASE_URL}/{cert.cert_id}",
            download_url=f"/api/v1/certificates/download/{cert.cert_id}",
        ),
    }


@router.get(
    "/download/{cert_id}",
    summary="Download certificate PDF",
    description="Stream the generated PDF for an existing certificate.",
)
def download_certificate_pdf(cert_id: str, db: Session = Depends(database.get_db)):
    """Stream certificate PDF by ID."""
    cert_id_upper = cert_id.strip().upper()
    cert = db.query(models.Certificate).filter(models.Certificate.cert_id == cert_id_upper).first()

    student_name = cert.student_name if cert else _certificate_store.get(cert_id_upper, {}).get("student_name", "EduMinds Student")
    course_name = cert.course_name if cert else _certificate_store.get(cert_id_upper, {}).get("course_name", "Vocational Track")
    issue_date = (cert.issue_date if cert else _certificate_store.get(cert_id_upper, {}).get("issue_date")) or datetime.now(timezone.utc)

    try:
        pdf_bytes = generate_certificate_pdf(
            student_name=student_name,
            course_name=course_name,
            cert_id=cert_id_upper,
            issue_date=issue_date,
        )
    except Exception as exc:
        logger.exception("Failed to generate certificate PDF for %s", cert_id_upper)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate certificate PDF.",
        ) from exc

    safe_filename = f"EduMinds_Certificate_{cert_id_upper}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_filename}"',
            "Content-Length": str(len(pdf_bytes)),
        },
    )
