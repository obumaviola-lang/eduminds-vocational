"""
app/crud.py

CRUD operations for EduMinds Vocational CMS & Platform Administration:
- Course creation and retrieval (VocationalSkill)
- Weekly curriculum module creation and updates (VideoChapter)
- Video URL deployment and YouTube embed normalization
"""

from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app import models, schemas
from app.services.video_transcoder import normalize_youtube_embed_url


CANONICAL_VOCATIONAL_TRACKS: List[Dict[str, Any]] = [
    {"id": 1, "slug": "marine-engine", "title": "Marine Engine Maintenance", "category": "Technical", "bayelsa_focus": True},
    {"id": 2, "slug": "aquaculture", "title": "Aquaculture & Fish Farming", "category": "Agriculture", "bayelsa_focus": True},
    {"id": 3, "slug": "welding", "title": "Welding & Fabrication", "category": "Technical", "bayelsa_focus": True},
    {"id": 4, "slug": "plumbing", "title": "Plumbing & Pipefitting", "category": "Technical", "bayelsa_focus": True},
    {"id": 5, "slug": "tailoring", "title": "Fashion Design & Tailoring", "category": "Creative", "bayelsa_focus": True},
    {"id": 6, "slug": "hairdressing", "title": "Hairdressing & Cosmetology", "category": "Personal Services", "bayelsa_focus": True},
    {"id": 7, "slug": "barbing", "title": "Barbing & Modern Grooming", "category": "Personal Services", "bayelsa_focus": True},
    {"id": 8, "slug": "catering", "title": "Catering & Culinary Arts", "category": "Hospitality", "bayelsa_focus": True},
    {"id": 9, "slug": "solar", "title": "Solar Energy Installation", "category": "Energy", "bayelsa_focus": True},
]


def ensure_canonical_vocational_courses(db: Session) -> List[models.VocationalSkill]:
    """Ensure all 9 canonical vocational course tracks exist in the database."""
    for track in CANONICAL_VOCATIONAL_TRACKS:
        existing = (
            db.query(models.VocationalSkill)
            .filter(
                (func.lower(models.VocationalSkill.title) == track["title"].lower())
                | (models.VocationalSkill.id == track["id"])
            )
            .first()
        )
        if not existing:
            skill = models.VocationalSkill(
                id=track["id"],
                title=track["title"],
                category=track["category"],
                bayelsa_focus=track["bayelsa_focus"],
            )
            db.add(skill)
            try:
                db.commit()
            except Exception:
                db.rollback()
                # If ID conflict, insert without explicit ID
                skill_no_id = models.VocationalSkill(
                    title=track["title"],
                    category=track["category"],
                    bayelsa_focus=track["bayelsa_focus"],
                )
                db.add(skill_no_id)
                db.commit()

    return list_vocational_courses(db)


def get_vocational_course_by_id(db: Session, course_id: int) -> Optional[models.VocationalSkill]:
    """Retrieve a vocational course track by primary key."""
    return db.query(models.VocationalSkill).filter(models.VocationalSkill.id == course_id).first()


def get_vocational_course_by_title(db: Session, title: str) -> Optional[models.VocationalSkill]:
    """Retrieve a vocational course track by title (case-insensitive)."""
    clean_title = title.strip().lower()
    return (
        db.query(models.VocationalSkill)
        .filter(func.lower(models.VocationalSkill.title) == clean_title)
        .first()
    )


def list_vocational_courses(db: Session) -> List[models.VocationalSkill]:
    """Retrieve all vocational course tracks ordered by ID."""
    tracks = db.query(models.VocationalSkill).order_by(models.VocationalSkill.id).all()
    if not tracks:
        for track in CANONICAL_VOCATIONAL_TRACKS:
            skill = models.VocationalSkill(
                title=track["title"],
                category=track["category"],
                bayelsa_focus=track["bayelsa_focus"],
            )
            db.add(skill)
        db.commit()
        tracks = db.query(models.VocationalSkill).order_by(models.VocationalSkill.id).all()
    return tracks


def create_vocational_course(
    db: Session,
    title: str,
    category: str = "Vocational",
    bayelsa_focus: bool = True,
    description: Optional[str] = None,
) -> models.VocationalSkill:
    """Create a new vocational course track or return existing if title matches."""
    existing = get_vocational_course_by_title(db, title)
    if existing:
        return existing

    skill = models.VocationalSkill(
        title=title.strip(),
        category=category.strip(),
        bayelsa_focus=bayelsa_focus,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


def get_course_module_by_week(
    db: Session,
    course_id: int,
    week_number: int,
) -> Optional[models.VideoChapter]:
    """Retrieve a video chapter/module for a specific course and week."""
    return (
        db.query(models.VideoChapter)
        .filter(
            models.VideoChapter.vocational_skill_id == course_id,
            models.VideoChapter.week_number == week_number,
        )
        .first()
    )


def create_or_update_course_module(
    db: Session,
    course_id: int,
    week_number: int,
    title: str,
    description: Optional[str] = None,
    video_url: Optional[str] = None,
    duration_seconds: float = 600.0,
    checklist_items: Optional[List[str]] = None,
) -> models.VideoChapter:
    """Create or update a weekly module/chapter with smart YouTube embed conversion."""
    skill = get_vocational_course_by_id(db, course_id)
    if not skill:
        raise ValueError(f"Vocational course ID {course_id} does not exist.")

    clean_embed = None
    if video_url and video_url.strip():
        clean_embed = normalize_youtube_embed_url(video_url.strip()) or video_url.strip()

    chapter = get_course_module_by_week(db, course_id, week_number)

    if chapter is None:
        chapter = models.VideoChapter(
            vocational_skill_id=course_id,
            week_number=week_number,
            title=title.strip(),
            reading_material=description.strip() if description else None,
            video_url=clean_embed or "",
            stream_url=clean_embed or "",
            embed_url=clean_embed,
            youtube_url=video_url.strip() if video_url else None,
            duration_seconds=duration_seconds,
            order_index=week_number,
        )
        db.add(chapter)
    else:
        chapter.title = title.strip()
        if description is not None:
            chapter.reading_material = description.strip()
        if clean_embed:
            chapter.video_url = clean_embed
            chapter.stream_url = clean_embed
            chapter.embed_url = clean_embed
            chapter.youtube_url = video_url.strip() if video_url else None
        if duration_seconds:
            chapter.duration_seconds = duration_seconds

    db.commit()
    db.refresh(chapter)

    # Optional checklist items
    if checklist_items:
        # Clear existing and add new
        db.query(models.ChecklistItem).filter(models.ChecklistItem.chapter_id == chapter.id).delete()
        for idx, item_text in enumerate(checklist_items, 1):
            chk = models.ChecklistItem(
                chapter_id=chapter.id,
                text=item_text.strip(),
                order_index=idx,
            )
            db.add(chk)
        db.commit()
    return chapter


def list_course_week_video_chapters(
    db: Session,
    course_id: int,
    week_number: int,
) -> List[models.VideoChapter]:
    """Retrieve all video sequence chapters for a specific course and week, ordered by order_index."""
    return (
        db.query(models.VideoChapter)
        .filter(
            models.VideoChapter.vocational_skill_id == course_id,
            models.VideoChapter.week_number == week_number,
        )
        .order_by(models.VideoChapter.order_index, models.VideoChapter.id)
        .all()
    )


def save_direct_video_file_chapter(
    db: Session,
    course_id: int,
    week_number: int,
    file_url: str,
    title: Optional[str] = None,
    description: Optional[str] = None,
    order_index: Optional[int] = None,
    duration_seconds: float = 180.0,
    thumbnail_url: Optional[str] = None,
    replace_existing: bool = False,
) -> models.VideoChapter:
    """
    Append or replace a direct video file entry in the course week sequence.
    """
    skill = get_vocational_course_by_id(db, course_id)
    if not skill:
        raise ValueError(f"Vocational course ID {course_id} does not exist.")

    if replace_existing:
        chapter = get_course_module_by_week(db, course_id, week_number)
        if chapter:
            chapter.video_url = file_url
            chapter.stream_url = file_url
            chapter.embed_url = None if file_url.startswith("/") or file_url.lower().endswith((".mp4", ".webm", ".mov", ".m4v", ".ogg")) else file_url
            if title:
                chapter.title = title.strip()
            if description is not None:
                chapter.reading_material = description.strip()
            if thumbnail_url:
                chapter.thumbnail_url = thumbnail_url
            if duration_seconds:
                chapter.duration_seconds = duration_seconds
            db.commit()
            db.refresh(chapter)
            return chapter

    # Compute next sequence order index
    if order_index is None:
        max_order = (
            db.query(func.max(models.VideoChapter.order_index))
            .filter(
                models.VideoChapter.vocational_skill_id == course_id,
                models.VideoChapter.week_number == week_number,
            )
            .scalar()
        )
        order_index = (max_order or 0) + 1

    effective_title = (
        title.strip()
        if title and title.strip()
        else f"{skill.title} - Week {week_number} (Part {order_index})"
    )

    is_direct_file = file_url.startswith("/") or file_url.lower().endswith((".mp4", ".webm", ".mov", ".m4v", ".ogg"))
    new_chapter = models.VideoChapter(
        vocational_skill_id=course_id,
        week_number=week_number,
        title=effective_title,
        video_url=file_url,
        stream_url=file_url,
        embed_url=None if is_direct_file else file_url,
        thumbnail_url=thumbnail_url,
        duration_seconds=duration_seconds,
        start_time=0.0,
        order_index=order_index,
        reading_material=description.strip() if description else None,
    )
    db.add(new_chapter)
    db.commit()
    db.refresh(new_chapter)
    return new_chapter


def delete_video_chapter(db: Session, chapter_id: int) -> bool:
    """Delete a video chapter by primary key."""
    chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    if not chapter:
        return False
    db.delete(chapter)
    db.commit()
    return True
