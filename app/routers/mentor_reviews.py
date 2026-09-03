"""Mentor Reviews router — Mentorship Bridge.

Endpoints:
  POST /api/v1/mentor-reviews              — mentor/admin submits a review
  GET  /api/v1/mentor-reviews/admin/all    — admin lists all interactions
  GET  /api/v1/mentor-reviews/{submission_type}/{submission_id}
                                           — fetch reviews for one submission
"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/mentor-reviews", tags=["Mentorship"])

_ALLOWED_SUBMISSION_TYPES = {
    "barbing",
    "catering",
    "tailoring",
    "video",
    "project",
    "hairdressing",
    "solar",
}


@router.post(
    "",
    response_model=schemas.MentorReviewOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a mentor review on a graded submission",
)
def create_mentor_review(
    payload: schemas.MentorReviewCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Only users with role ``mentor`` or ``admin`` may submit reviews.

    The ``submission_type`` identifies which table the ``submission_id`` refers to:
      barbing → barbing_submissions, catering → catering_submissions,
      tailoring → tailoring_submissions, video → user_skill_access.
    """
    if current_user.role not in ("mentor", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only mentors and admins may submit reviews.",
        )

    if payload.submission_type not in _ALLOWED_SUBMISSION_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"submission_type must be one of: {', '.join(sorted(_ALLOWED_SUBMISSION_TYPES))}",
        )

    review = models.MentorReview(
        submission_id=payload.submission_id,
        submission_type=payload.submission_type,
        reviewer_id=current_user.id,
        comment=payload.comment,
        voice_note_url=payload.voice_note_url,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    logger.info(
        "Mentor review #%d created by user %d for %s #%d",
        review.id,
        current_user.id,
        payload.submission_type,
        payload.submission_id,
    )
    return review


@router.get(
    "/admin/all",
    response_model=List[schemas.MentorReviewOut],
    summary="Admin view of all mentor-student interactions",
)
def list_all_reviews(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 100,
):
    """Return all mentor reviews across all students and skills.

    Restricted to admin users (the "Learning Architect").
    """
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )

    reviews = (
        db.query(models.MentorReview)
        .order_by(models.MentorReview.created_at.desc())
        .limit(limit)
        .all()
    )
    return reviews


@router.get(
    "/{submission_type}/{submission_id}",
    response_model=List[schemas.MentorReviewOut],
    summary="Fetch mentor reviews for a specific submission",
)
def get_reviews_for_submission(
    submission_type: str,
    submission_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all mentor reviews for the given submission.

    Any authenticated user may read reviews — students see feedback on their own
    graded work; mentors/admins can view any record.
    """
    if submission_type not in _ALLOWED_SUBMISSION_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"submission_type must be one of: {', '.join(sorted(_ALLOWED_SUBMISSION_TYPES))}",
        )

    reviews = (
        db.query(models.MentorReview)
        .filter(
            models.MentorReview.submission_type == submission_type,
            models.MentorReview.submission_id == submission_id,
        )
        .order_by(models.MentorReview.created_at.asc())
        .all()
    )
    return reviews
