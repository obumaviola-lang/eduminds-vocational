"""
chapters.py — CRUD endpoints for VideoChapter and ChecklistItem.
Admins manage chapters; students read them.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app import auth, database, models, schemas

router = APIRouter(prefix="/api/v1/chapters", tags=["chapters"])


@router.get("/{skill_id}", response_model=List[schemas.VideoChapterOut])
def list_chapters(
    skill_id: int,
    db: Session = Depends(database.get_db),
):
    """Return all chapters for a vocational skill, ordered by order_index."""
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")
    return (
        db.query(models.VideoChapter)
        .filter(models.VideoChapter.vocational_skill_id == skill_id)
        .order_by(models.VideoChapter.order_index)
        .all()
    )


@router.post("/", response_model=schemas.VideoChapterOut, status_code=201)
def create_chapter(
    payload: schemas.VideoChapterCreate,
    admin: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Create a new chapter with optional checklist items. Admin only."""
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == payload.vocational_skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")

    chapter = models.VideoChapter(
        vocational_skill_id=payload.vocational_skill_id,
        title=payload.title,
        week_number=payload.week_number,
        video_url=payload.video_url,
        reading_material=payload.reading_material,
        start_time=payload.start_time,
        order_index=payload.order_index,
    )
    db.add(chapter)
    # db.flush() writes the chapter INSERT to the database transaction without
    # committing, which populates chapter.id so it can be used as a FK when
    # creating the child ChecklistItem rows in the same transaction.
    db.flush()

    for item in payload.checklist_items:
        db.add(models.ChecklistItem(chapter_id=chapter.id, text=item.text, order_index=item.order_index))

    db.commit()
    db.refresh(chapter)
    return chapter


@router.put("/{chapter_id}", response_model=schemas.VideoChapterOut)
def update_chapter(
    chapter_id: int,
    payload: schemas.VideoChapterUpdate,
    admin: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Update chapter metadata. Admin only."""
    chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    if payload.title is not None:
        chapter.title = payload.title
    if payload.week_number is not None:
        chapter.week_number = payload.week_number
    if payload.video_url is not None:
        chapter.video_url = payload.video_url
    if payload.reading_material is not None:
        chapter.reading_material = payload.reading_material
    if payload.start_time is not None:
        chapter.start_time = payload.start_time
    if payload.order_index is not None:
        chapter.order_index = payload.order_index

    db.commit()
    db.refresh(chapter)
    return chapter


@router.delete("/{chapter_id}", status_code=204)
def delete_chapter(
    chapter_id: int,
    admin: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Delete a chapter and its checklist items. Admin only."""
    chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")
    db.delete(chapter)
    db.commit()
