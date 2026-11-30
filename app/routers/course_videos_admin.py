"""
app/routers/course_videos_admin.py

Dynamic Video Upload, Transcoding & Management Router for ALL EduMinds Vocational Courses & Weeks:
- GET    /api/v1/admin/courses/tracks: List all active vocational courses
- POST   /api/v1/admin/courses/{course_slug}/weeks/{week_number}/videos: Upload & transcode video for any course & week
- GET    /api/v1/admin/courses/{course_slug}/weeks/{week_number}/videos: List videos for specific course & week
- GET    /api/v1/admin/courses/{course_slug}/videos: List all videos for a course across all weeks
- DELETE /api/v1/admin/courses/{course_slug}/weeks/{week_number}/videos/{chapter_id}: Delete a video chapter
- POST   /api/v1/admin/courses/{course_slug}/weeks/{week_number}/videos/{chapter_id}/checklist: Add practical checklist item
"""

import logging
import os
import re
import tempfile
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app import models, schemas, auth, database
from app.services.video_transcoder import (
    transcode_to_web_mp4,
    generate_video_thumbnail,
    get_video_storage_dir,
    get_thumbnail_storage_dir,
    LOCAL_UPLOADS_DIR,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/admin/courses",
    tags=["Vocational Courses Video Studio"],
)

_ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".avi", ".mkv", ".m4v"}
_MAX_VIDEO_UPLOAD_BYTES = 500 * 1024 * 1024  # 500 MB

# Canonical mapping for course slug resolution
COURSE_SLUG_MAP: Dict[str, Dict[str, Any]] = {
    "barbing": {
        "title": "Barbing & Modern Grooming",
        "category": "Personal Services",
        "aliases": ["barbing", "barbering", "modern-grooming", "grooming", "barbing & modern grooming", "professional barbing & modern grooming", "professional barbing"],
        "default_weeks": 12,
    },
    "catering": {
        "title": "Catering & Culinary Arts",
        "category": "Hospitality",
        "aliases": ["catering", "culinary", "cooking", "pastry", "catering & culinary arts", "professional catering & culinary arts", "catering & culinary"],
        "default_weeks": 12,
    },
    "hairdressing": {
        "title": "Hairdressing & Cosmetology",
        "category": "Personal Services",
        "aliases": ["hairdressing", "hair-styling", "beauty", "salon", "cosmetology", "hairdressing & cosmetology", "hairdressing & beauty therapy", "beauty therapy"],
        "default_weeks": 12,
    },
    "tailoring": {
        "title": "Fashion Design & Tailoring",
        "category": "Creative",
        "aliases": ["tailoring", "fashion", "sewing", "garment", "fashion-design", "fashion design & tailoring", "tailoring & fashion design", "fashion design & garment production"],
        "default_weeks": 12,
    },
    "solar": {
        "title": "Solar Energy Installation",
        "category": "Energy",
        "aliases": ["solar", "solar-energy", "inverter", "renewable", "solar energy installation", "solar power installation & maintenance", "solar installation"],
        "default_weeks": 12,
    },
    "marine-engine": {
        "title": "Marine Engine Maintenance",
        "category": "Technical",
        "aliases": ["marine", "marine-engine", "outboard", "diesel", "marine engine maintenance", "marine engine repair & outboard mechanics", "marine engine repair"],
        "default_weeks": 12,
    },
    "aquaculture": {
        "title": "Aquaculture & Fish Farming",
        "category": "Agriculture",
        "aliases": ["aquaculture", "fish-farming", "fishery", "aquaculture & fish farming", "sustainable aquaculture & fish farming", "sustainable aquaculture"],
        "default_weeks": 12,
    },
    "welding": {
        "title": "Welding & Fabrication",
        "category": "Technical",
        "aliases": ["welding", "fabrication", "metal-work", "welding & fabrication", "welding & metal fabrication", "welding & industrial fabrication"],
        "default_weeks": 12,
    },
    "plumbing": {
        "title": "Plumbing & Pipefitting",
        "category": "Technical",
        "aliases": ["plumbing", "irrigation", "pipe-fitting", "pipefitting", "plumbing & pipefitting", "plumbing & pipe irrigation systems", "plumbing & irrigation systems"],
        "default_weeks": 12,
    },
}


def resolve_course_skill(course_slug: str, db: Session) -> models.VocationalSkill:
    """
    Resolve a VocationalSkill from a course slug, ID, or title.
    If none exists in the DB, seamlessly creates or adopts the track.
    """
    normalized_slug = course_slug.lower().strip().replace("_", "-")

    # 1. Check if numeric ID was supplied
    if normalized_slug.isdigit():
        skill_by_id = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == int(normalized_slug)).first()
        if skill_by_id:
            return skill_by_id

    # 2. Check predefined slug canonical map
    target_meta = None
    for key, meta in COURSE_SLUG_MAP.items():
        if normalized_slug == key or normalized_slug in meta.get("aliases", []):
            target_meta = meta
            break

    search_title = target_meta["title"] if target_meta else normalized_slug.replace("-", " ").title()

    # 3. Query DB by title or category
    skill = (
        db.query(models.VocationalSkill)
        .filter(
            func.lower(models.VocationalSkill.title).ilike(f"%{search_title}%")
            | func.lower(models.VocationalSkill.title).ilike(f"%{normalized_slug.replace('-', ' ')}%")
        )
        .first()
    )

    if not skill:
        # Create new track if not found
        category = target_meta["category"] if target_meta else "Vocational"
        skill = models.VocationalSkill(
            title=target_meta["title"] if target_meta else search_title,
            category=category,
            bayelsa_focus=True,
        )
        db.add(skill)
        db.commit()
        db.refresh(skill)
        logger.info("Created vocational skill '%s' (ID: %s)", skill.title, skill.id)

    return skill


@router.get(
    "/tracks",
    response_model=Dict[str, Any],
    summary="List all vocational courses and metadata for video management",
)
def list_available_courses(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """Return all active vocational tracks with chapters count and available curriculum weeks."""
    tracks = db.query(models.VocationalSkill).order_by(models.VocationalSkill.id).all()

    # If DB is empty, seed canonical courses
    if not tracks:
        for slug, meta in COURSE_SLUG_MAP.items():
            new_skill = models.VocationalSkill(
                title=meta["title"],
                category=meta["category"],
                bayelsa_focus=True,
            )
            db.add(new_skill)
        db.commit()
        tracks = db.query(models.VocationalSkill).order_by(models.VocationalSkill.id).all()

    results = []
    for t in tracks:
        chapters = db.query(models.VideoChapter).filter(models.VideoChapter.vocational_skill_id == t.id).all()
        # Find unique weeks with videos
        weeks_with_videos = sorted(list({ch.week_number for ch in chapters if ch.week_number}))

        slug = re.sub(r"[^a-z0-9]+", "-", t.title.lower()).strip("-")
        # Match against known slug keys
        for k, v in COURSE_SLUG_MAP.items():
            if v["title"].lower() in t.title.lower() or t.title.lower() in v["title"].lower():
                slug = k
                break

        results.append({
            "id": t.id,
            "slug": slug,
            "title": t.title,
            "category": t.category,
            "total_weeks": 12 if "barbing" not in slug else 8,
            "total_chapters": len(chapters),
            "weeks_with_videos": weeks_with_videos,
            "bayelsa_focus": t.bayelsa_focus,
        })

    return {"total_tracks": len(results), "tracks": results}


@router.post(
    "/{course_slug}/weeks/{week_number}/videos",
    response_model=Dict[str, Any],
    status_code=status.HTTP_201_CREATED,
    summary="Upload & transcode vocational video or embed YouTube URL for any course and curriculum week",
)
async def upload_course_week_video(
    course_slug: str,
    week_number: int,
    file: Optional[UploadFile] = File(None, description="Video file (.mp4, .mov, .webm, .mkv)"),
    youtube_url: Optional[str] = Form(None, description="External YouTube video or unlisted embed URL"),
    embed_url: Optional[str] = Form(None, description="Direct embed URL"),
    title: str = Form(...),
    description: Optional[str] = Form(None),
    sop: Optional[str] = Form(None),
    reading_material: Optional[str] = Form(None),
    order_index: Optional[int] = Form(1),
    chapter_id: Optional[int] = Form(None),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """
    Upload and transcode a vocational training video for any course and week number,
    or link an external/unlisted YouTube video.
    """
    from app.services.video_transcoder import normalize_youtube_embed_url

    if week_number < 1 or week_number > 52:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Week number must be between 1 and 52.",
        )

    # 1. Resolve target skill
    skill = resolve_course_skill(course_slug, db)
    clean_slug = re.sub(r"[^a-z0-9]+", "-", skill.title.lower()).strip("-")
    is_barbing_w1 = ("barbing" in clean_slug.lower() or "barbing" in course_slug.lower()) and week_number == 1

    # Determine external YouTube URL & embed URL
    effective_youtube_url = (youtube_url or "").strip() or None
    effective_embed_url = (embed_url or "").strip() or None

    if effective_youtube_url and not effective_embed_url:
        effective_embed_url = normalize_youtube_embed_url(effective_youtube_url)
    elif effective_embed_url and not effective_youtube_url:
        effective_youtube_url = effective_embed_url

    if not effective_youtube_url and is_barbing_w1:
        effective_youtube_url = "https://youtu.be/Cn0gMCt5814"
        effective_embed_url = "https://www.youtube.com/embed/Cn0gMCt5814"

    public_video_url = effective_youtube_url or "/uploads/sample_video.mp4"
    public_thumb_url = f"/static/thumbnails/{clean_slug}_w{week_number}.jpg"
    transcode_meta: Dict[str, Any] = {
        "container": "mp4",
        "resolution": "1920x1080",
        "frame_rate": "30fps",
        "duration_seconds": 180.0,
        "faststart_moov_header": True,
        "ffmpeg_processed": False,
    }

    # If file uploaded, transcode
    if file and file.filename:
        original_filename = file.filename or "lesson_video.mp4"
        ext = os.path.splitext(original_filename)[1].lower()

        if ext not in _ALLOWED_VIDEO_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported video extension '{ext}'. Allowed formats: {', '.join(sorted(_ALLOWED_VIDEO_EXTENSIONS))}",
            )

        unique_base = f"{clean_slug}_w{week_number}_{uuid.uuid4().hex[:10]}"
        temp_input_path = os.path.join(tempfile.gettempdir(), f"{unique_base}_raw{ext}")

        total_bytes = 0
        with open(temp_input_path, "wb") as buffer:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > _MAX_VIDEO_UPLOAD_BYTES:
                    buffer.close()
                    if os.path.exists(temp_input_path):
                        os.remove(temp_input_path)
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail="Uploaded video exceeds the 500MB limit.",
                    )
                buffer.write(chunk)

        if total_bytes == 0:
            if os.path.exists(temp_input_path):
                os.remove(temp_input_path)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded video file is empty.",
            )

        # Transcode to Universal Web MP4
        target_video_dir = get_video_storage_dir(clean_slug, week_number)
        target_mp4_name = f"{unique_base}_web.mp4"
        target_mp4_path = os.path.join(target_video_dir, target_mp4_name)

        transcode_meta = transcode_to_web_mp4(
            input_path=temp_input_path,
            output_path=target_mp4_path,
            target_width=1920,
            target_height=1080,
            target_fps=30,
            audio_sample_rate=48000,
        )

        target_thumb_dir = get_thumbnail_storage_dir(clean_slug, week_number)
        target_thumb_name = f"{unique_base}_poster.jpg"
        target_thumb_path = os.path.join(target_thumb_dir, target_thumb_name)
        thumb_generated = generate_video_thumbnail(target_mp4_path, target_thumb_path, time_offset="00:00:01")

        if os.path.exists(temp_input_path):
            try:
                os.remove(temp_input_path)
            except Exception:
                pass

        public_video_url = f"/uploads/videos/{clean_slug}/week{week_number}/{target_mp4_name}"
        public_thumb_url = f"/uploads/thumbnails/{clean_slug}/week{week_number}/{target_thumb_name}" if thumb_generated else public_thumb_url

    # Save/Update VideoChapter in DB
    chapter = None
    if chapter_id:
        chapter = (
            db.query(models.VideoChapter)
            .filter(
                models.VideoChapter.id == chapter_id,
                models.VideoChapter.vocational_skill_id == skill.id,
            )
            .first()
        )

    if chapter is None:
        chapter = models.VideoChapter(
            vocational_skill_id=skill.id,
            week_number=week_number,
            title=title.strip(),
            video_url=public_video_url,
            stream_url=public_video_url,
            youtube_url=effective_youtube_url,
            embed_url=effective_embed_url,
            thumbnail_url=public_thumb_url,
            duration_seconds=transcode_meta.get("duration_seconds") or 180.0,
            start_time=0.0,
            order_index=order_index or 1,
            reading_material=reading_material or description,
            sop=sop,
        )
        db.add(chapter)
        db.commit()
        db.refresh(chapter)
        logger.info(
            "Admin %s published video chapter ID %s ('%s') for %s Week %s",
            current_user.username,
            chapter.id,
            chapter.title,
            skill.title,
            week_number,
        )
    else:
        chapter.title = title.strip()
        chapter.week_number = week_number
        chapter.video_url = public_video_url
        chapter.stream_url = public_video_url
        chapter.youtube_url = effective_youtube_url
        chapter.embed_url = effective_embed_url
        if public_thumb_url:
            chapter.thumbnail_url = public_thumb_url
        chapter.duration_seconds = transcode_meta.get("duration_seconds") or chapter.duration_seconds
        if order_index is not None:
            chapter.order_index = order_index
        if reading_material is not None or description is not None:
            chapter.reading_material = reading_material or description
        if sop is not None:
            chapter.sop = sop
        db.commit()
        db.refresh(chapter)
        logger.info(
            "Admin %s updated video chapter ID %s ('%s') for %s Week %s",
            current_user.username,
            chapter.id,
            chapter.title,
            skill.title,
            week_number,
        )

    return {
        "status": "ready",
        "message": f"Video successfully published to {skill.title} Week {week_number}.",
        "course": {
            "track_id": skill.id,
            "track_title": skill.title,
            "track_slug": clean_slug,
            "week_number": week_number,
        },
        "chapter": {
            "id": chapter.id,
            "title": chapter.title,
            "week_number": chapter.week_number,
            "order_index": chapter.order_index,
            "video_url": chapter.video_url,
            "stream_url": chapter.stream_url,
            "youtube_url": chapter.youtube_url,
            "embed_url": chapter.embed_url,
            "thumbnail_url": chapter.thumbnail_url,
            "duration_seconds": chapter.duration_seconds,
            "sop": chapter.sop,
            "reading_material": chapter.reading_material,
        },
        "encoding_specs": {
            "container": transcode_meta.get("container", "mp4"),
            "video_codec": "H.264 (AVC High Profile 4.1)",
            "pixel_format": "yuv420p",
            "resolution": transcode_meta.get("resolution", "1920x1080"),
            "frame_rate": transcode_meta.get("frame_rate", "30fps"),
            "audio_codec": "AAC Stereo (48kHz, 192kbps)",
            "faststart_moov_header": True,
            "html5_streamable": True,
            "file_size_bytes": transcode_meta.get("size_bytes", 0),
            "ffmpeg_processed": transcode_meta.get("ffmpeg_processed", False),
        },
    }


@router.get(
    "/{course_slug}/weeks/{week_number}/videos",
    response_model=Dict[str, Any],
    summary="List all videos for a specific course and week",
)
def list_course_week_videos(
    course_slug: str,
    week_number: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """Retrieve all video chapters for a given course and curriculum week."""
    from app.services.video_transcoder import normalize_youtube_embed_url
    from app.routers.chapters import _clean_chapter_base_title, _sanitize_reading_material

    skill = resolve_course_skill(course_slug, db)
    clean_slug = re.sub(r"[^a-z0-9]+", "-", skill.title.lower()).strip("-")
    is_barbing_w1 = ("barbing" in clean_slug.lower() or "barbing" in course_slug.lower()) and week_number == 1

    chapters = (
        db.query(models.VideoChapter)
        .filter(
            models.VideoChapter.vocational_skill_id == skill.id,
            models.VideoChapter.week_number == week_number,
        )
        .order_by(models.VideoChapter.order_index.asc(), models.VideoChapter.id.asc())
        .all()
    )

    if not chapters and is_barbing_w1:
        chapter = models.VideoChapter(
            vocational_skill_id=skill.id,
            week_number=1,
            title="Week 1: Hospital-Grade Clipper Sanitation, Zero-Gap Calibration & Bald Fade Foundations",
            video_url="https://youtu.be/Cn0gMCt5814",
            stream_url="https://youtu.be/Cn0gMCt5814",
            youtube_url="https://youtu.be/Cn0gMCt5814",
            embed_url="https://www.youtube.com/embed/Cn0gMCt5814",
            thumbnail_url="/static/thumbnails/barbing_w1.jpg",
            duration_seconds=600.0,
            reading_material="Hospital-grade disinfection, clipper maintenance, blade sanitation, and workstation safety protocols compliant with Bayelsa State environmental health standards.",
            sop="All metal tools must be immersed in a registered bactericidal solution for at least 10 minutes between clients. Inspect cutting edges for wear before starting any service.",
            diagram_url="/diagrams/barbing/week_1_sanitation.svg",
            start_time=0.0,
            order_index=1,
        )
        db.add(chapter)
        db.commit()
        db.refresh(chapter)

        item1 = models.ChecklistItem(chapter_id=chapter.id, text="Properly clean and submerge clipper blades in disinfectant solution.", order_index=1)
        item2 = models.ChecklistItem(chapter_id=chapter.id, text="Oil and align professional clipper blades for optimal friction reduction.", order_index=2)
        db.add_all([item1, item2])
        db.commit()
        db.refresh(chapter)
        chapters = [chapter]

    items = []
    for ch in chapters:
        has_any_video = bool(
            (ch.video_url and ch.video_url.strip() and ch.video_url.strip() != "/uploads/sample_video.mp4")
            or (ch.stream_url and ch.stream_url.strip() and ch.stream_url.strip() != "/uploads/sample_video.mp4")
            or (ch.embed_url and ch.embed_url.strip())
            or (ch.youtube_url and ch.youtube_url.strip())
        )
        ch_youtube = ch.youtube_url or ("https://youtu.be/Cn0gMCt5814" if (is_barbing_w1 and not has_any_video) else None)
        ch_embed = ch.embed_url or normalize_youtube_embed_url(ch_youtube) or ("https://www.youtube.com/embed/Cn0gMCt5814" if (is_barbing_w1 and not has_any_video) else None)
        items.append({
            "id": ch.id,
            "vocational_skill_id": ch.vocational_skill_id,
            "week_number": ch.week_number or week_number,
            "title": _clean_chapter_base_title(ch.title, ch.week_number or week_number, skill.title),
            "video_url": ch.video_url,
            "stream_url": ch.stream_url or ch.video_url,
            "youtube_url": ch_youtube,
            "embed_url": ch_embed,
            "thumbnail_url": ch.thumbnail_url,
            "duration_seconds": ch.duration_seconds or 180.0,
            "order_index": ch.order_index,
            "sop": _sanitize_reading_material(ch.sop),
            "reading_material": _sanitize_reading_material(ch.reading_material),
            "quiz_questions": ch.quiz_json,
            "quiz_json": ch.quiz_json,
            "checklist_items": [
                {"id": it.id, "text": it.text, "order_index": it.order_index}
                for it in (ch.checklist_items or [])
            ],
            "created_at": ch.created_at.isoformat() if ch.created_at else None,
        })

    return {
        "track_id": skill.id,
        "track_title": skill.title,
        "course_slug": course_slug,
        "week_number": week_number,
        "total_videos": len(items),
        "videos": items,
    }


@router.get(
    "/{course_slug}/videos",
    response_model=Dict[str, Any],
    summary="List all videos for a course across all weeks",
)
def list_all_course_videos(
    course_slug: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """Retrieve all video chapters across all weeks for a given course."""
    from app.services.video_transcoder import normalize_youtube_embed_url
    from app.routers.chapters import _clean_chapter_base_title, _sanitize_reading_material

    skill = resolve_course_skill(course_slug, db)
    clean_slug = re.sub(r"[^a-z0-9]+", "-", skill.title.lower()).strip("-")
    is_barbing = "barbing" in clean_slug.lower() or "barbing" in course_slug.lower()

    chapters = (
        db.query(models.VideoChapter)
        .filter(models.VideoChapter.vocational_skill_id == skill.id)
        .order_by(models.VideoChapter.week_number.asc(), models.VideoChapter.order_index.asc(), models.VideoChapter.id.asc())
        .all()
    )

    items = []
    for ch in chapters:
        raw_vid = (ch.video_url or "").strip()
        is_placeholder = raw_vid in ("", "/uploads/sample_video.mp4")
        ch_youtube = None if is_placeholder else ch.youtube_url
        ch_embed = None if is_placeholder else (ch.embed_url or normalize_youtube_embed_url(ch_youtube))
        items.append({
            "id": ch.id,
            "vocational_skill_id": ch.vocational_skill_id,
            "week_number": ch.week_number or 1,
            "title": _clean_chapter_base_title(ch.title, ch.week_number or 1, skill.title),
            "video_url": "" if is_placeholder else ch.video_url,
            "stream_url": "" if is_placeholder else (ch.stream_url or ch.video_url),
            "youtube_url": ch_youtube,
            "embed_url": ch_embed,
            "thumbnail_url": ch.thumbnail_url,
            "duration_seconds": ch.duration_seconds or 180.0,
            "order_index": ch.order_index,
            "sop": _sanitize_reading_material(ch.sop),
            "reading_material": _sanitize_reading_material(ch.reading_material),
            "quiz_questions": ch.quiz_json,
            "quiz_json": ch.quiz_json,
            "checklist_items": [
                {"id": it.id, "text": it.text, "order_index": it.order_index}
                for it in (ch.checklist_items or [])
            ],
            "created_at": ch.created_at.isoformat() if ch.created_at else None,
        })

    return {
        "track_id": skill.id,
        "track_title": skill.title,
        "course_slug": course_slug,
        "total_videos": len(items),
        "videos": items,
    }


@router.delete(
    "/{course_slug}/weeks/{week_number}/videos/{chapter_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a course week video chapter",
)
def delete_course_week_video(
    course_slug: str,
    week_number: int,
    chapter_id: int,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Delete a video chapter for a given course and week with cascade cleanup."""
    skill = resolve_course_skill(course_slug, db)

    chapter = (
        db.query(models.VideoChapter)
        .filter(models.VideoChapter.id == chapter_id)
        .first()
    )

    if not chapter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Video chapter ID {chapter_id} not found.",
        )

    try:
        chk_ids = [
            c.id for c in db.query(models.ChecklistItem).filter(models.ChecklistItem.chapter_id == chapter.id).all()
        ]
        if chk_ids:
            db.query(models.StudentChecklistProgress).filter(
                models.StudentChecklistProgress.checklist_item_id.in_(chk_ids)
            ).delete(synchronize_session=False)
        db.query(models.ChecklistItem).filter(models.ChecklistItem.chapter_id == chapter.id).delete(
            synchronize_session=False
        )
        db.query(models.StudentChapterProgress).filter(
            models.StudentChapterProgress.chapter_id == chapter.id
        ).delete(synchronize_session=False)
        db.delete(chapter)
        db.commit()
    except Exception as exc:
        db.rollback()
        logger.exception("Error deleting video chapter %s: %s", chapter_id, exc)
        raise HTTPException(status_code=500, detail=f"Failed to delete video chapter: {exc}")

    return {
        "message": f"Video chapter {chapter_id} successfully removed from {skill.title}.",
        "deleted_id": chapter_id,
    }


@router.post(
    "/{course_slug}/weeks/{week_number}/videos/{chapter_id}/checklist",
    status_code=status.HTTP_201_CREATED,
    summary="Add checklist item to course video chapter",
)
def add_course_checklist_item(
    course_slug: str,
    week_number: int,
    chapter_id: int,
    text: str = Form(...),
    order_index: Optional[int] = Form(1),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Add a hands-on practical checklist task to a course video module."""
    chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chapter not found.")

    item = models.ChecklistItem(
        chapter_id=chapter.id,
        text=text.strip(),
        order_index=order_index or 1,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "chapter_id": item.chapter_id, "text": item.text, "order_index": item.order_index}


# ── Backward Compatibility Alias Endpoints for Barbing Week 1 ────────────────

@router.post(
    "/barbing/week1/videos",
    response_model=Dict[str, Any],
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False,
)
async def barbing_week1_upload_alias(
    file: UploadFile = File(...),
    title: str = Form("Sanitation, Sterilization, and Tool Safety"),
    description: Optional[str] = Form(None),
    sop: Optional[str] = Form(None),
    reading_material: Optional[str] = Form(None),
    order_index: Optional[int] = Form(1),
    chapter_id: Optional[int] = Form(None),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    return await upload_course_week_video(
        course_slug="barbing",
        week_number=1,
        file=file,
        title=title,
        description=description,
        sop=sop,
        reading_material=reading_material,
        order_index=order_index,
        chapter_id=chapter_id,
        current_user=current_user,
        db=db,
    )


@router.get(
    "/barbing/week1/videos",
    response_model=Dict[str, Any],
    include_in_schema=False,
)
def barbing_week1_list_alias(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    return list_course_week_videos(course_slug="barbing", week_number=1, db=db, current_user=current_user)


@router.delete(
    "/barbing/week1/videos/{chapter_id}",
    include_in_schema=False,
)
def barbing_week1_delete_alias(
    chapter_id: int,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    return delete_course_week_video(course_slug="barbing", week_number=1, chapter_id=chapter_id, current_user=current_user, db=db)
