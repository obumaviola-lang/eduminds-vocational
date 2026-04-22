"""Progress router — track roadmap stage completion per user.

Endpoints:
  GET  /api/v1/progress/{roadmap_id}  — list all stage states for a roadmap
  PUT  /api/v1/progress/{id}          — toggle the is_completed flag for one stage
"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/progress", tags=["Progress"])


@router.get("/{roadmap_id}", response_model=List[schemas.UserProgressOut])
def get_roadmap_progress(
    roadmap_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all persisted stage-completion rows for the given roadmap and the current user."""
    roadmap = db.query(models.SkillRoadmap).filter(models.SkillRoadmap.id == roadmap_id).first()
    if not roadmap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap not found")

    rows = (
        db.query(models.UserProgress)
        .filter(
            models.UserProgress.user_id == current_user.id,
            models.UserProgress.roadmap_id == roadmap_id,
        )
        .order_by(models.UserProgress.stage_index.asc())
        .all()
    )
    return rows


@router.put("/{id}", response_model=schemas.UserProgressOut)
def toggle_stage_completion(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Toggle the is_completed flag for the UserProgress row identified by *id*.

    Only the owning user may update their own progress records.
    """
    row = db.query(models.UserProgress).filter(models.UserProgress.id == id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Progress record not found")
    if row.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your progress record")

    row.is_completed = not row.is_completed
    db.commit()
    db.refresh(row)
    return row


@router.post("/", response_model=schemas.UserProgressOut, status_code=status.HTTP_201_CREATED)
def upsert_stage_progress(
    payload: schemas.UserProgressToggle,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create or toggle the completion state of a roadmap stage.

    If no record exists for (user, roadmap, stage_index) it is created with
    is_completed=True.  If it already exists the flag is toggled.  This
    idempotent upsert means the frontend can call this endpoint without
    maintaining its own local state.
    """
    roadmap = db.query(models.SkillRoadmap).filter(models.SkillRoadmap.id == payload.roadmap_id).first()
    if not roadmap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap not found")

    row = (
        db.query(models.UserProgress)
        .filter(
            models.UserProgress.user_id == current_user.id,
            models.UserProgress.roadmap_id == payload.roadmap_id,
            models.UserProgress.stage_index == payload.stage_index,
        )
        .first()
    )

    if row is None:
        row = models.UserProgress(
            user_id=current_user.id,
            roadmap_id=payload.roadmap_id,
            stage_index=payload.stage_index,
            is_completed=True,
        )
        db.add(row)
    else:
        row.is_completed = not row.is_completed

    db.commit()
    db.refresh(row)
    return row
