"""Catering track — AI Chef's Eye grading endpoint.

POST /api/v1/grade/catering
  Accepts a dish photo (multipart/form-data), sends it to Gemini Pro Vision,
  and returns a score (1-10) plus three improvement tips.  The result is
  persisted in ``catering_submissions`` so students can track their progress.
"""

import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db
from app.ai_service import grade_catering_dish

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/grade", tags=["Catering"])

# Max image size: 5 MB — keeps payloads lightweight for Bayelsa mobile networks
_MAX_IMAGE_BYTES = 5 * 1024 * 1024

_ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/heic",
    "image/heif",
    "image/webp",
}


@router.post(
    "/catering",
    response_model=schemas.CateringSubmissionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Grade a catering dish photo (AI Chef's Eye)",
)
async def grade_catering(
    image: UploadFile = File(..., description="Photo of the student's dish (JPEG/PNG/HEIC, max 5 MB)"),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Submit a dish photo for AI Chef's Eye grading.

    The image is forwarded to Gemini Pro Vision which acts as a Master Chef
    and returns:
    - **score**: 1–10
    - **summary**: one-sentence overall assessment
    - **tips**: three specific, encouraging improvement tips

    The submission and feedback are saved to the database so the student can
    view their progress history in their Profile.
    """
    # Validate MIME type
    content_type = (image.content_type or "").lower()
    if content_type not in _ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported image type '{content_type}'. Please upload a JPEG, PNG, HEIC, or WebP photo.",
        )

    # Read and validate size
    image_bytes = await image.read()
    if len(image_bytes) > _MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image exceeds the 5 MB limit. Please compress your photo and try again.",
        )
    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    # Use Gemini Pro Vision to grade the dish
    try:
        grade = grade_catering_dish(image_bytes, mime_type=content_type)
    except Exception as exc:
        logger.error("Unexpected error in grade_catering_dish: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI grading service is temporarily unavailable. Please try again shortly.",
        ) from exc

    # Persist submission and feedback
    submission = models.CateringSubmission(
        user_id=current_user.id,
        image_filename=image.filename or "dish.jpg",
        ai_score=float(grade["score"]),
        ai_tips=json.dumps(grade["tips"]),
        ai_summary=grade["summary"],
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)

    # Deserialise tips for the response
    out = schemas.CateringSubmissionOut(
        id=submission.id,
        user_id=submission.user_id,
        image_filename=submission.image_filename,
        ai_score=submission.ai_score,
        ai_tips=grade["tips"],
        ai_summary=submission.ai_summary,
        created_at=submission.created_at,
    )
    return out


@router.get(
    "/catering/history",
    response_model=list[schemas.CateringSubmissionOut],
    summary="Get the current user's catering submission history",
)
def catering_history(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: Optional[int] = 20,
):
    """Return the student's past dish submissions, most recent first."""
    rows = (
        db.query(models.CateringSubmission)
        .filter(models.CateringSubmission.user_id == current_user.id)
        .order_by(models.CateringSubmission.created_at.desc())
        .limit(limit)
        .all()
    )

    result = []
    for row in rows:
        tips: list[str] = []
        if row.ai_tips:
            try:
                tips = json.loads(row.ai_tips)
            except (json.JSONDecodeError, TypeError):
                tips = []
        result.append(
            schemas.CateringSubmissionOut(
                id=row.id,
                user_id=row.user_id,
                image_filename=row.image_filename,
                ai_score=row.ai_score,
                ai_tips=tips,
                ai_summary=row.ai_summary,
                created_at=row.created_at,
            )
        )
    return result
