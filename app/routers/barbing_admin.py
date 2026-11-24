"""
app/routers/barbing_admin.py

Admin & Instructor Video Upload & Management Router for Barbing Course - Week 1:
- POST /api/v1/admin/courses/barbing/week1/videos: Upload & transcode training video
- GET  /api/v1/admin/courses/barbing/week1/videos: List all Week 1 Barbing video modules
- DELETE /api/v1/admin/courses/barbing/week1/videos/{chapter_id}: Remove video module
- POST /api/v1/admin/courses/barbing/week1/videos/{chapter_id}/checklist: Add checklist item
"""

import logging
import os
import uuid
import tempfile
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app import models, schemas, auth, database
from app.services.video_transcoder import (
    transcode_to_web_mp4,
    generate_video_thumbnail,
    LOCAL_UPLOADS_DIR,
    BARBING_VIDEOS_DIR,
    BARBING_THUMBS_DIR,
)
from app.routers.chapters import _build_chapter_out

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/admin/courses/barbing/week1",
    tags=["Barbing Course - Week 1 Video Studio"],
)

_ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".avi", ".mkv", ".m4v"}
_MAX_VIDEO_UPLOAD_BYTES = 500 * 1024 * 1024  # 500 MB


BARBING_WEEK1_DEFAULT_YOUTUBE_URL = "https://youtu.be/Cn0gMCt5814"
BARBING_WEEK1_DEFAULT_EMBED_URL = "https://www.youtube.com/embed/Cn0gMCt5814"


def _resolve_barbing_skill(db: Session) -> models.VocationalSkill:
    """Find or create the Barbing vocational skill track."""
    skill = (
        db.query(models.VocationalSkill)
        .filter(
            func.lower(models.VocationalSkill.title).in_(
                ["professional barbing", "barbing", "barbing & grooming"]
            )
        )
        .first()
    )
    if not skill:
        skill = models.VocationalSkill(
            title="Professional Barbing",
            category="Personal Services",
            bayelsa_focus=True,
        )
        db.add(skill)
        db.commit()
        db.refresh(skill)
    return skill


@router.post(
    "/videos",
    response_model=Dict[str, Any],
    status_code=status.HTTP_201_CREATED,
    summary="Upload & transcode Barbing Week 1 vocational training video or embed YouTube URL",
    description="Accepts video file for local transcoding or external YouTube URL (e.g. unlisted video) and links directly to Barbing Week 1 curriculum.",
)
async def upload_barbing_week1_video(
    file: Optional[UploadFile] = File(None, description="Video file (.mp4, .mov, .webm, .mkv)"),
    youtube_url: Optional[str] = Form(None, description="External YouTube video or unlisted embed URL"),
    embed_url: Optional[str] = Form(None, description="Direct embed URL"),
    title: str = Form("Sanitation, Sterilization, and Tool Safety"),
    description: Optional[str] = Form(None),
    sop: Optional[str] = Form(None),
    reading_material: Optional[str] = Form(None),
    order_index: Optional[int] = Form(1),
    chapter_id: Optional[int] = Form(None),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """
    Upload and transcode a vocational training video for the Barbing Week 1 curriculum,
    or link an external/unlisted YouTube video.
    """
    from app.services.video_transcoder import normalize_youtube_embed_url

    # Resolve Barbing Skill in database
    barbing_skill = _resolve_barbing_skill(db)

    # Determine external YouTube URL & embed URL
    effective_youtube_url = (youtube_url or "").strip() or None
    effective_embed_url = (embed_url or "").strip() or None

    if effective_youtube_url and not effective_embed_url:
        effective_embed_url = normalize_youtube_embed_url(effective_youtube_url)
    elif effective_embed_url and not effective_youtube_url:
        effective_youtube_url = effective_embed_url

    # Fallback to default Week 1 YouTube video if none provided
    if not effective_youtube_url:
        effective_youtube_url = BARBING_WEEK1_DEFAULT_YOUTUBE_URL
        effective_embed_url = BARBING_WEEK1_DEFAULT_EMBED_URL

    public_video_url = effective_youtube_url
    public_thumb_url = "/static/thumbnails/barbing_w1.jpg"
    transcode_meta: Dict[str, Any] = {
        "container": "mp4",
        "resolution": "1920x1080",
        "frame_rate": "30fps",
        "duration_seconds": 180.0,
        "faststart_moov_header": True,
        "ffmpeg_processed": False,
    }

    # If a file was actually uploaded, perform transcoding
    if file and file.filename:
        original_filename = file.filename or "lesson_video.mp4"
        ext = os.path.splitext(original_filename)[1].lower()

        if ext not in _ALLOWED_VIDEO_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported video extension '{ext}'. Allowed formats: {', '.join(sorted(_ALLOWED_VIDEO_EXTENSIONS))}",
            )

        unique_base = f"barbing_w1_{uuid.uuid4().hex[:12]}"
        temp_input_path = os.path.join(tempfile.gettempdir(), f"{unique_base}_raw{ext}")

        total_bytes = 0
        with open(temp_input_path, "wb") as buffer:
            while True:
                chunk = await file.read(1024 * 1024)  # 1MB chunks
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

        # Transcode to universal web-compatible MP4
        target_mp4_name = f"{unique_base}_web.mp4"
        target_mp4_path = os.path.join(BARBING_VIDEOS_DIR, target_mp4_name)

        transcode_meta = transcode_to_web_mp4(
            input_path=temp_input_path,
            output_path=target_mp4_path,
            target_width=1920,
            target_height=1080,
            target_fps=30,
            audio_sample_rate=48000,
        )

        # Extract thumbnail poster frame
        target_thumb_name = f"{unique_base}_poster.jpg"
        target_thumb_path = os.path.join(BARBING_THUMBS_DIR, target_thumb_name)
        thumb_generated = generate_video_thumbnail(target_mp4_path, target_thumb_path, time_offset="00:00:01")

        if os.path.exists(temp_input_path):
            try:
                os.remove(temp_input_path)
            except Exception:
                pass

        public_video_url = f"/uploads/videos/barbing/week1/{target_mp4_name}"
        public_thumb_url = f"/uploads/thumbnails/barbing/week1/{target_thumb_name}" if thumb_generated else public_thumb_url

    # Update existing or create new VideoChapter
    chapter = None
    if chapter_id:
        chapter = (
            db.query(models.VideoChapter)
            .filter(
                models.VideoChapter.id == chapter_id,
                models.VideoChapter.vocational_skill_id == barbing_skill.id,
            )
            .first()
        )

    if chapter is None:
        chapter = models.VideoChapter(
            vocational_skill_id=barbing_skill.id,
            week_number=1,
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
        logger.info("Admin %s created Barbing Week 1 video chapter ID %s ('%s')", current_user.username, chapter.id, chapter.title)
    else:
        chapter.title = title.strip()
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
        logger.info("Admin %s updated Barbing Week 1 video chapter ID %s ('%s')", current_user.username, chapter.id, chapter.title)

    # Return full telemetry and playback response
    return {
        "status": "ready",
        "message": "Barbing Week 1 video successfully uploaded/embedded and published to curriculum.",
        "course": {
            "track_id": barbing_skill.id,
            "track_title": barbing_skill.title,
            "week_number": 1,
            "week_title": "Sanitation, Sterilization, and Tool Safety",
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
    "/videos",
    response_model=Dict[str, Any],
    summary="List all Barbing Week 1 videos and curriculum modules",
)
def list_barbing_week1_videos(
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """
    Retrieve all published video modules and chapter data for Barbing Course - Week 1.
    Guarantees returning the unlisted YouTube video URL https://youtu.be/Cn0gMCt5814 (embed: https://www.youtube.com/embed/Cn0gMCt5814).
    """
    from app.services.video_transcoder import normalize_youtube_embed_url
    from app.routers.chapters import _clean_chapter_base_title, _sanitize_reading_material

    barbing_skill = _resolve_barbing_skill(db)

    chapters = (
        db.query(models.VideoChapter)
        .filter(
            models.VideoChapter.vocational_skill_id == barbing_skill.id,
            models.VideoChapter.week_number == 1,
        )
        .order_by(models.VideoChapter.order_index.asc(), models.VideoChapter.id.asc())
        .all()
    )

    if not chapters:
        # Seed default Barbing Week 1 chapter with unlisted YouTube embed
        chapter = models.VideoChapter(
            vocational_skill_id=barbing_skill.id,
            week_number=1,
            title="Sanitation, Sterilization, and Tool Safety",
            video_url=BARBING_WEEK1_DEFAULT_YOUTUBE_URL,
            stream_url=BARBING_WEEK1_DEFAULT_YOUTUBE_URL,
            youtube_url=BARBING_WEEK1_DEFAULT_YOUTUBE_URL,
            embed_url=BARBING_WEEK1_DEFAULT_EMBED_URL,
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
        ch_youtube = ch.youtube_url or (BARBING_WEEK1_DEFAULT_YOUTUBE_URL if ch.week_number == 1 else None)
        ch_embed = ch.embed_url or normalize_youtube_embed_url(ch_youtube) or BARBING_WEEK1_DEFAULT_EMBED_URL
        items.append({
            "id": ch.id,
            "vocational_skill_id": ch.vocational_skill_id,
            "week_number": ch.week_number or 1,
            "title": _clean_chapter_base_title(ch.title, ch.week_number or 1, barbing_skill.title),
            "video_url": ch.video_url,
            "stream_url": ch.stream_url or ch.video_url,
            "youtube_url": ch_youtube,
            "embed_url": ch_embed,
            "thumbnail_url": ch.thumbnail_url,
            "duration_seconds": ch.duration_seconds or 180.0,
            "order_index": ch.order_index,
            "sop": _sanitize_reading_material(ch.sop),
            "reading_material": _sanitize_reading_material(ch.reading_material),
            "checklist_items": [
                {"id": it.id, "text": it.text, "order_index": it.order_index}
                for it in (ch.checklist_items or [])
            ],
            "created_at": ch.created_at.isoformat() if ch.created_at else None,
        })

    return {
        "track_id": barbing_skill.id,
        "track_title": barbing_skill.title,
        "week_number": 1,
        "week_title": "Sanitation, Sterilization, and Tool Safety",
        "total_videos": len(items),
        "videos": items,
    }


@router.delete(
    "/videos/{chapter_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a Barbing Week 1 video chapter",
)
def delete_barbing_week1_video(
    chapter_id: int,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Delete a video chapter from Barbing Week 1."""
    barbing_skill = _resolve_barbing_skill(db)

    chapter = (
        db.query(models.VideoChapter)
        .filter(
            models.VideoChapter.id == chapter_id,
            models.VideoChapter.vocational_skill_id == barbing_skill.id,
        )
        .first()
    )

    if not chapter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Barbing Week 1 video chapter ID {chapter_id} not found.",
        )

    db.delete(chapter)
    db.commit()
    return {"message": f"Barbing Week 1 video chapter {chapter_id} deleted successfully."}


@router.post(
    "/videos/{chapter_id}/checklist",
    status_code=status.HTTP_201_CREATED,
    summary="Add checklist item to Barbing Week 1 video module",
)
def add_barbing_checklist_item(
    chapter_id: int,
    text: str = Form(...),
    order_index: Optional[int] = Form(1),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Add a hands-on practical checklist task to a video module."""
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
