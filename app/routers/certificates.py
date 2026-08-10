"""
Certificate management endpoints for EduMinds.

Provides:
- POST /api/v1/certificates/issue  — Generate and issue a certificate PDF
- GET  /api/v1/certificates/verify/{cert_id} — Verify a certificate by its ID
"""

import logging
import secrets
import string
from datetime import datetime, timezone
from typing import Dict, Optional

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.services.certificate_service import generate_certificate_pdf

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/certificates", tags=["Certificates"])

# ── In-memory "mock DB" for certificate metadata ─────────────────────────────
# In production this would be persisted to PostgreSQL.
_certificate_store: Dict[str, dict] = {}


def _generate_cert_id() -> str:
    """Generate a unique certificate ID in the format ``EDM-XXXXXX``."""
    suffix = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
    return f"EDM-{suffix}"


# ── Pydantic models ──────────────────────────────────────────────────────────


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


class CertificateMetadata(BaseModel):
    """Public metadata for a verified certificate."""

    cert_id: str
    student_name: str
    course_name: str
    issue_date: datetime
    is_valid: bool = True


class CertificateVerifyResponse(BaseModel):
    """Response returned by the verification endpoint."""

    found: bool
    certificate: Optional[CertificateMetadata] = None


# ── Endpoints ────────────────────────────────────────────────────────────────


@router.post(
    "/issue",
    status_code=status.HTTP_200_OK,
    summary="Issue a new certificate",
    description=(
        "Generates a unique certificate ID (EDM-XXXXXX), stores the "
        "certificate metadata in the database, and returns the PDF as a "
        "downloadable file with appropriate Content-Disposition headers."
    ),
)
async def issue_certificate(payload: CertificateIssueRequest):
    """Issue a certificate for a student completing a course.

    Returns the raw PDF bytes with ``application/pdf`` content type and a
    ``Content-Disposition`` header that triggers a browser download.
    """
    # 1. Generate unique certificate ID
    cert_id = _generate_cert_id()

    # 2. Ensure no collision (extremely unlikely but defensive)
    while cert_id in _certificate_store:
        cert_id = _generate_cert_id()

    # 3. Generate the PDF
    issue_date = datetime.now(timezone.utc)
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

    # 4. Store metadata in mock DB
    _certificate_store[cert_id] = {
        "cert_id": cert_id,
        "student_name": payload.student_name,
        "course_name": payload.course_name,
        "issue_date": issue_date,
    }

    logger.info(
        "Certificate issued: cert_id=%s student=%s course=%s",
        cert_id,
        payload.student_name,
        payload.course_name,
    )

    # 5. Return PDF with download headers
    safe_filename = f"EduMinds_Certificate_{cert_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_filename}"',
            "Content-Length": str(len(pdf_bytes)),
        },
    )


@router.get(
    "/verify/{cert_id}",
    response_model=CertificateVerifyResponse,
    summary="Verify a certificate by its ID",
    description=(
        "Looks up a certificate by its unique ID (e.g. EDM-A1B2C3) and "
        "returns the stored metadata if found, or a 404 response if not."
    ),
)
async def verify_certificate(cert_id: str):
    """Verify a certificate by its unique identifier.

    Returns the certificate metadata (student name, course, issue date) if
    the certificate exists, or a 404 with ``found: false``.
    """
    # Normalise input
    cert_id_upper = cert_id.strip().upper()

    metadata = _certificate_store.get(cert_id_upper)
    if metadata is None:
        logger.info("Certificate verification failed: cert_id=%s not found", cert_id_upper)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Certificate with ID '{cert_id_upper}' was not found.",
        )

    logger.info(
        "Certificate verified: cert_id=%s student=%s course=%s",
        cert_id_upper,
        metadata["student_name"],
        metadata["course_name"],
    )

    return CertificateVerifyResponse(
        found=True,
        certificate=CertificateMetadata(
            cert_id=metadata["cert_id"],
            student_name=metadata["student_name"],
            course_name=metadata["course_name"],
            issue_date=metadata["issue_date"],
            is_valid=True,
        ),
    )
