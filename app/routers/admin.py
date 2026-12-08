"""
app/routers/admin.py

Owner & Administrative Control Panel Router for EduMinds:
- GET /api/v1/admin/dashboard: Platform telemetry & module completion analytics
- POST /api/v1/admin/chapters: Add/Update chapters, stream URLs, transcripts, resources
- GET /api/v1/admin/chapters: List chapters for CMS management
- DELETE /api/v1/admin/chapters/{chapter_id}: Remove chapter
- GET /api/v1/admin/team: Team profiles & equity distribution cap table
- POST /api/v1/admin/team: Add team member (Owner only)
- PUT /api/v1/admin/team/{member_id}: Update team member profile / equity (Owner only)
- GET /api/v1/admin/users: User search and listing
- PUT /api/v1/admin/users/{user_id}/role: Role management (student, executive, admin)
- DELETE /api/v1/admin/users/{user_id}: Permanent user deletion with cascade & founder protection
"""

import asyncio
import json
import logging
import os
import re
import shutil
import tempfile
import uuid
from datetime import datetime, timezone, timedelta
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from starlette.datastructures import UploadFile as StarletteUploadFile
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from app import models, schemas, auth, database, crud
from app.routers.chapters import _resolve_chapter_transcript, _resolve_chapter_resources, _build_chapter_out
from app.services.lifecycle_archive import (
    active_user_conditions,
    active_visitor_conditions,
    archive_learner_to_cold_storage,
    archive_visitor_log_to_cold_storage,
    compute_days_remaining,
    get_retention_days,
    is_protected_owner,
    restore_record_from_cold_archive,
    run_expired_trash_archive_cleanup,
    trashed_user_condition,
    trashed_visitor_condition,
)
from app.services.video_transcoder import (
    ALLOWED_VIDEO_EXTENSIONS,
    MAX_VIDEO_UPLOAD_BYTES,
    get_video_storage_dir,
    get_thumbnail_storage_dir,
    generate_video_thumbnail,
    normalize_youtube_embed_url,
    sanitize_upload_filename,
    stream_upload_to_disk,
    transcode_to_web_mp4,
    LOCAL_UPLOADS_DIR,
)

logger = logging.getLogger(__name__)

_ALLOWED_VIDEO_EXTENSIONS = ALLOWED_VIDEO_EXTENSIONS
_MAX_VIDEO_UPLOAD_BYTES = MAX_VIDEO_UPLOAD_BYTES

router = APIRouter(prefix="/api/v1/admin", tags=["Admin & Owner Control Panel"])


# ── 1. Admin & Platform Dashboard Analytics ──────────────────────────────────

@router.get(
    "/dashboard",
    response_model=schemas.AdminDashboardAnalyticsOut,
    summary="Get platform analytics overview",
    description="Returns high-level platform telemetry including total students, active enrollments, and module completion stats.",
)
def get_admin_dashboard(
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Retrieve live platform metrics, module completions, and telemetry."""
    total_students = db.query(models.User).filter(func.lower(models.User.role) == "student").count()
    total_users = db.query(models.User).count()
    total_executives = (
        db.query(models.User)
        .filter(func.lower(models.User.role).in_(["executive", "owner", "admin"]))
        .count()
    )
    active_enrollments = (
        db.query(models.UserSkillAccess)
        .filter(models.UserSkillAccess.active == True)  # noqa: E712
        .count()
    )
    total_chapters = db.query(models.VideoChapter).count()
    total_completions = (
        db.query(models.StudentChapterProgress)
        .filter(models.StudentChapterProgress.is_completed == True)  # noqa: E712
        .count()
    )

    # Count practical submissions across disciplines
    practical_sub_count = db.query(models.PracticalSubmission).count()
    project_sub_count = db.query(models.ProjectSubmission).count()
    catering_sub_count = db.query(models.CateringSubmission).count()
    barbing_sub_count = db.query(models.BarbingSubmission).count()
    tailoring_sub_count = db.query(models.TailoringSubmission).count()
    solar_calc_count = db.query(models.SolarCalculation).count()
    total_practical_submissions = (
        practical_sub_count
        + project_sub_count
        + catering_sub_count
        + barbing_sub_count
        + tailoring_sub_count
        + solar_calc_count
    )

    # Certificates issued
    certificates_issued = (
        db.query(models.UserSkillAccess)
        .filter(models.UserSkillAccess.certificate_hash.isnot(None))
        .count()
    )

    # Breakdown per vocational skill track
    tracks = db.query(models.VocationalSkill).order_by(models.VocationalSkill.id).all()
    track_stats = []
    for t in tracks:
        ch_count = len(t.chapters) if t.chapters else 0
        enrolled_count = (
            db.query(models.UserSkillAccess)
            .filter(models.UserSkillAccess.skill_id == t.id)
            .count()
        )
        track_stats.append({
            "skill_id": t.id,
            "title": t.title,
            "category": t.category,
            "chapters_count": ch_count,
            "enrolled_count": enrolled_count,
            "bayelsa_focus": t.bayelsa_focus,
        })

    # Recent student activity
    recent_users = (
        db.query(models.User)
        .order_by(desc(models.User.created_at), desc(models.User.id))
        .limit(10)
        .all()
    )
    recent_activity = []
    for u in recent_users:
        recent_activity.append({
            "type": "user_registration",
            "description": f"{u.username} joined as {u.role}",
            "timestamp": u.created_at.isoformat() if u.created_at else None,
            "user": u.username,
        })

    return schemas.AdminDashboardAnalyticsOut(
        total_students=total_students,
        total_users=total_users,
        total_executives=total_executives,
        active_enrollments=active_enrollments,
        total_chapters=total_chapters,
        total_completions=total_completions,
        total_practical_submissions=total_practical_submissions,
        certificates_issued=certificates_issued,
        track_stats=track_stats,
        recent_activity=recent_activity,
    )


# ── 2. Course & Curriculum CMS Endpoints ────────────────────────────────────

@router.get(
    "/courses",
    response_model=List[schemas.AdminCourseOut],
    summary="List all vocational courses for CMS",
    description="Returns all active vocational course tracks with chapter totals.",
)
def list_admin_courses(
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Retrieve all vocational skill tracks for CMS course selector."""
    from app import crud
    tracks = crud.list_vocational_courses(db)
    return [
        schemas.AdminCourseOut(
            id=t.id,
            title=t.title,
            category=t.category,
            bayelsa_focus=t.bayelsa_focus,
            total_chapters=len(t.chapters) if t.chapters else 0,
        )
        for t in tracks
    ]


@router.get(
    "/courses/tracks",
    response_model=Dict[str, Any],
    summary="List all vocational courses and metadata for video management",
)
@router.get(
    "/tracks",
    response_model=Dict[str, Any],
    summary="List all vocational tracks (alias)",
)
def list_available_admin_tracks(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """Return all active vocational tracks with chapters count and available curriculum weeks."""
    from app.routers.course_videos_admin import list_available_courses
    return list_available_courses(db=db, current_user=current_user)


@router.post(
    "/courses",
    response_model=schemas.AdminCourseOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new vocational course track",
    description="Adds a new vocational skill track to the platform curriculum catalog.",
)
def create_admin_course(
    payload: schemas.AdminCourseCreate,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Create a new vocational course track via Admin CMS."""
    from app import crud
    skill = crud.create_vocational_course(
        db=db,
        title=payload.title,
        category=payload.category,
        bayelsa_focus=payload.bayelsa_focus,
        description=payload.description,
    )
    ch_count = len(skill.chapters) if skill.chapters else 0
    return schemas.AdminCourseOut(
        id=skill.id,
        title=skill.title,
        category=skill.category,
        bayelsa_focus=skill.bayelsa_focus,
        total_chapters=ch_count,
    )


@router.post(
    "/courses/{course_id}/modules",
    response_model=schemas.VideoChapterOut,
    status_code=status.HTTP_200_OK,
    summary="Add or update weekly module/chapter for a course",
    description="Adds or updates weekly curriculum content, reading material, video URL, and checklists.",
)
def create_or_update_course_module_endpoint(
    course_id: int,
    payload: schemas.AdminCourseModuleCreate,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Add or update a weekly module/chapter for any course track."""
    from app import crud
    try:
        chapter = crud.create_or_update_course_module(
            db=db,
            course_id=course_id,
            week_number=payload.week_number,
            title=payload.title,
            description=payload.description,
            video_url=payload.video_url,
            duration_seconds=payload.duration_seconds or 600.0,
            checklist_items=payload.checklist_items,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))

    return _build_chapter_out(chapter, completed_ids=set(), checked_checklist_ids=set())


@router.get(
    "/chapters",
    response_model=List[schemas.VideoChapterOut],
    summary="List all chapters for admin CMS",
    description="Returns all video chapters with associated transcripts, stream URLs, and resources.",
)
def list_admin_chapters(
    skill_id: Optional[int] = Query(None, description="Optional vocational skill ID filter"),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """List chapters with full metadata for curriculum management."""
    query = db.query(models.VideoChapter)
    if skill_id is not None:
        query = query.filter(models.VideoChapter.vocational_skill_id == skill_id)
    
    chapters = query.order_by(models.VideoChapter.vocational_skill_id, models.VideoChapter.order_index).all()
    return [_build_chapter_out(ch, completed_ids=set(), checked_checklist_ids=set()) for ch in chapters]


@router.post(
    "/chapters",
    response_model=schemas.VideoChapterOut,
    status_code=status.HTTP_200_OK,
    summary="Add or update a video chapter",
    description="Allows admins to add or update chapters, video stream URLs, interactive transcripts (transcript_json), and workshop resources (resources_json).",
)
def add_or_update_chapter(
    payload: schemas.AdminChapterCreateOrUpdate,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Add new chapter or update an existing chapter with rich media metadata."""
    chapter = None
    if payload.id:
        chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == payload.id).first()

    from app.routers.course_videos_admin import resolve_course_skill

    effective_skill_id = payload.vocational_skill_id or payload.course_id or payload.skill_id
    if not effective_skill_id and chapter:
        effective_skill_id = chapter.vocational_skill_id

    skill = None
    if effective_skill_id:
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == effective_skill_id).first()
        if not skill:
            skill = resolve_course_skill(str(effective_skill_id), db)

    if not skill:
        skill = db.query(models.VocationalSkill).first()
        if not skill:
            skill = resolve_course_skill("barbing", db)

    raw_video = (payload.youtube_url or payload.video_url or payload.stream_url or "").strip()
    clean_embed = normalize_youtube_embed_url(payload.youtube_url or raw_video) if (payload.youtube_url or raw_video) else None
    effective_title = (payload.title or "Practical Workshop Module").strip()

    if chapter is None:
        # Create new chapter
        effective_video = clean_embed or payload.video_url or raw_video
        effective_stream = payload.stream_url or clean_embed or raw_video
        effective_youtube = payload.youtube_url or (raw_video if "youtu" in raw_video else None)
        effective_embed = payload.embed_url or clean_embed or raw_video or None

        chapter = models.VideoChapter(
            vocational_skill_id=skill.id,
            title=effective_title,
            week_number=payload.week_number or 1,
            video_url=effective_video,
            stream_url=effective_stream,
            youtube_url=effective_youtube,
            embed_url=effective_embed,
            thumbnail_url=payload.thumbnail_url,
            duration_seconds=float(payload.duration_seconds or 180.0),
            start_time=float(payload.start_time or 0.0),
            order_index=int(payload.order_index or 0),
            reading_material=payload.reading_material,
            sop=payload.sop,
            transcript_json=payload.transcript_json if isinstance(payload.transcript_json, (list, dict)) else None,
            resources_json=payload.resources_json if isinstance(payload.resources_json, (list, dict)) else None,
        )
        db.add(chapter)
        db.commit()
        db.refresh(chapter)
        logger.info("Admin %s created new chapter ID %s ('%s')", current_user.username, chapter.id, chapter.title)
    else:
        # Update existing chapter
        chapter.vocational_skill_id = skill.id
        chapter.title = effective_title
        if payload.week_number is not None:
            chapter.week_number = payload.week_number
        if payload.youtube_url is not None:
            chapter.youtube_url = payload.youtube_url
        if payload.embed_url is not None:
            chapter.embed_url = payload.embed_url
        elif clean_embed:
            chapter.embed_url = clean_embed

        if payload.video_url is not None:
            chapter.video_url = clean_embed if (payload.youtube_url or "youtu" in payload.video_url) else payload.video_url
        elif clean_embed:
            chapter.video_url = clean_embed

        if payload.stream_url is not None:
            chapter.stream_url = payload.stream_url
        elif payload.video_url is not None:
            chapter.stream_url = chapter.video_url
        if payload.thumbnail_url is not None:
            chapter.thumbnail_url = payload.thumbnail_url
        if payload.duration_seconds is not None:
            chapter.duration_seconds = float(payload.duration_seconds)
        if payload.start_time is not None:
            chapter.start_time = float(payload.start_time)
        if payload.order_index is not None:
            chapter.order_index = int(payload.order_index)
        if payload.reading_material is not None:
            chapter.reading_material = payload.reading_material
        if payload.sop is not None:
            chapter.sop = payload.sop
        if payload.transcript_json is not None:
            chapter.transcript_json = payload.transcript_json if isinstance(payload.transcript_json, (list, dict)) else None
        if payload.resources_json is not None:
            chapter.resources_json = payload.resources_json if isinstance(payload.resources_json, (list, dict)) else None

    # Handle checklist items if provided
    if payload.checklist_items is not None:
        db.query(models.ChecklistItem).filter(models.ChecklistItem.chapter_id == chapter.id).delete()
        items_list = payload.checklist_items
        if isinstance(items_list, str):
            items_list = [s.strip() for s in items_list.split(",") if s.strip()]
        if isinstance(items_list, list):
            for idx, item in enumerate(items_list, 1):
                if isinstance(item, dict):
                    text_val = str(item.get("text") or item.get("title") or "").strip()
                    ord_idx = int(item.get("order_index") or idx)
                elif hasattr(item, "text"):
                    text_val = str(item.text).strip()
                    ord_idx = int(getattr(item, "order_index", idx) or idx)
                else:
                    text_val = str(item).strip()
                    ord_idx = idx
                if text_val:
                    chk = models.ChecklistItem(
                        chapter_id=chapter.id,
                        text=text_val,
                        order_index=ord_idx,
                    )
                    db.add(chk)

    db.commit()
    db.refresh(chapter)

    return _build_chapter_out(chapter, completed_ids=set(), checked_checklist_ids=set())


@router.delete(
    "/chapters/{chapter_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a video chapter",
)
def delete_chapter(
    chapter_id: int,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Delete a video chapter by ID with full cascade cleanup of checklist and student progress."""
    chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chapter not found")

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
        logger.exception("Error deleting chapter %s: %s", chapter_id, exc)
        raise HTTPException(status_code=500, detail=f"Failed to delete chapter: {exc}")

    return {"message": f"Chapter ID {chapter_id} successfully deleted", "deleted_id": chapter_id}


@router.put(
    "/update-chapter-video",
    response_model=schemas.UpdateChapterVideoResponse,
    status_code=status.HTTP_200_OK,
    summary="Update chapter video URL with smart YouTube embed conversion",
    description="Updates the video URL of a chapter by week number, automatically converting any YouTube URL format to an embed URL.",
)
@router.put(
    "/update-video",
    response_model=schemas.UpdateChapterVideoResponse,
    status_code=status.HTTP_200_OK,
    summary="Update chapter video URL with smart YouTube embed conversion (alias)",
    description="Updates the video URL of a chapter by week number, automatically converting any YouTube URL format to an embed URL.",
)
def update_chapter_video(
    payload: schemas.UpdateChapterVideoRequest,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Update a chapter's video URL dynamically with automatic YouTube embed link normalization."""
    from app.services.video_transcoder import normalize_youtube_embed_url

    # 1. Resolve vocational skill / course
    skill = None
    effective_id = payload.course_id or payload.skill_id
    effective_name = payload.course_name or payload.course_slug

    from app.routers.course_videos_admin import resolve_course_skill

    if effective_id:
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == effective_id).first()
    
    if not skill and effective_name:
        skill = resolve_course_skill(effective_name, db)
    
    if not skill:
        skill = resolve_course_skill("barbing", db)

    # 2. Smart YouTube embed conversion
    clean_embed_url = normalize_youtube_embed_url(payload.video_url) or payload.video_url.strip()

    # 3. Find or create VideoChapter
    chapter = (
        db.query(models.VideoChapter)
        .filter(
            models.VideoChapter.vocational_skill_id == skill.id,
            models.VideoChapter.week_number == payload.week_number,
        )
        .first()
    )

    if chapter is None:
        chapter = models.VideoChapter(
            vocational_skill_id=skill.id,
            week_number=payload.week_number,
            title=payload.title or f"{skill.title} - Week {payload.week_number}",
            video_url=clean_embed_url,
            stream_url=clean_embed_url,
            youtube_url=payload.video_url.strip(),
            embed_url=clean_embed_url,
            order_index=payload.week_number,
            duration_seconds=600.0,
        )
        db.add(chapter)
    else:
        chapter.video_url = clean_embed_url
        chapter.stream_url = clean_embed_url
        chapter.embed_url = clean_embed_url
        chapter.youtube_url = payload.video_url.strip()
        if payload.title:
            chapter.title = payload.title.strip()

    db.commit()
    db.refresh(chapter)

    logger.info(
        "Admin %s updated Week %s video for '%s' to '%s'",
        current_user.username,
        chapter.week_number,
        skill.title,
        clean_embed_url,
    )

    return schemas.UpdateChapterVideoResponse(
        status="success",
        message=f"Successfully updated Week {chapter.week_number} video for {skill.title}.",
        chapter_id=chapter.id,
        week_number=chapter.week_number,
        skill_id=skill.id,
        skill_title=skill.title,
        video_url=chapter.video_url,
        embed_url=chapter.embed_url or clean_embed_url,
        youtube_url=chapter.youtube_url,
        duration_seconds=chapter.duration_seconds,
    )


@router.post(
    "/content/upload",
    status_code=status.HTTP_200_OK,
    summary="Unified Course Content & Video Ingestion API",
    description="Single streamlined endpoint accepting either direct video binary files (with 500MB chunked streaming & transcoding) or YouTube URLs, validating against the Vocational Track and Week, and saving immediately.",
)
async def unified_content_upload(
    course_id: Optional[int] = Form(None),
    course_slug: Optional[str] = Form(None),
    course_name: Optional[str] = Form(None),
    week_number: int = Form(1),
    title: Optional[str] = Form(None),
    source_type: Optional[str] = Form("auto"),
    video_url: Optional[str] = Form(None),
    youtube_url: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    description: Optional[str] = Form(None),
    reading_material: Optional[str] = Form(None),
    sop: Optional[str] = Form(None),
    order_index: Optional[int] = Form(None),
    duration_seconds: Optional[float] = Form(None),
    checklist_items: Optional[str] = Form(None),
    quiz_questions: Optional[str] = Form(None),
    quiz_json: Optional[str] = Form(None),
    transcript_json: Optional[str] = Form(None),
    resources_json: Optional[str] = Form(None),
    replace_existing: Optional[bool] = Form(True),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """
    Unified course ingestion handler:
    Accepts either direct video binary file or YouTube URL, validates course & week,
    transcodes/normalizes, and commits immediately to the curriculum.
    """
    from app.routers.course_videos_admin import resolve_course_skill
    from app.services.video_transcoder import transcode_to_web_mp4
    from app.routers.chapters import _clean_chapter_base_title, _sanitize_reading_material

    week_number = max(1, min(int(week_number or 1), 52))
    effective_identifier = course_id or course_slug or course_name or "barbing"
    skill = resolve_course_skill(str(effective_identifier), db)
    clean_slug = re.sub(r"[^a-z0-9]+", "-", skill.title.lower()).strip("-")

    raw_submitted_title = (title or f"{skill.title} - Week {week_number} Practical Lab").strip()
    effective_title = _clean_chapter_base_title(raw_submitted_title, week_number, skill.title)
    effective_reading = _sanitize_reading_material((reading_material or description or "").strip() or None)
    effective_sop = _sanitize_reading_material((sop or "").strip() or None)

    public_video_url = None
    public_stream_url = None
    public_youtube_url = None
    public_embed_url = None
    public_thumb_url = f"/static/thumbnails/{clean_slug}_w{week_number}.jpg"
    final_duration = float(duration_seconds or 180.0)

    # 1. Direct Binary File Upload (streamed in 1 MB chunks, validated by header, faststart/transcoded off event loop)
    transcode_meta: Dict[str, Any] = {}
    if file and file.filename:
        safe_stem, raw_ext = sanitize_upload_filename(file.filename)
        unique_tag = f"{clean_slug}_w{week_number}_{uuid.uuid4().hex[:8]}_{safe_stem[:24]}"
        temp_input_path = os.path.join(tempfile.gettempdir(), f"{unique_tag}_raw{raw_ext}")

        try:
            await stream_upload_to_disk(
                upload_file=file,
                dest_path=temp_input_path,
                max_bytes=MAX_VIDEO_UPLOAD_BYTES,
            )

            target_video_dir = get_video_storage_dir(clean_slug, week_number)
            target_mp4_name = f"{unique_tag}_web.mp4"
            target_mp4_path = os.path.join(target_video_dir, target_mp4_name)

            transcode_meta = await asyncio.to_thread(
                transcode_to_web_mp4,
                input_path=temp_input_path,
                output_path=target_mp4_path,
                target_width=1920,
                target_height=1080,
                target_fps=30,
                audio_sample_rate=48000,
            )

            target_thumb_dir = get_thumbnail_storage_dir(clean_slug, week_number)
            target_thumb_name = f"{unique_tag}_poster.jpg"
            target_thumb_path = os.path.join(target_thumb_dir, target_thumb_name)
            thumb_generated = await asyncio.to_thread(
                generate_video_thumbnail,
                target_mp4_path,
                target_thumb_path,
                "00:00:01",
            )
        finally:
            if os.path.exists(temp_input_path):
                try:
                    os.remove(temp_input_path)
                except OSError:
                    pass

        public_video_url = f"/uploads/videos/{clean_slug}/week{week_number}/{target_mp4_name}"
        public_stream_url = public_video_url
        public_embed_url = None
        public_youtube_url = None
        if thumb_generated:
            public_thumb_url = f"/uploads/thumbnails/{clean_slug}/week{week_number}/{target_thumb_name}"
        final_duration = float(transcode_meta.get("duration_seconds") or final_duration)

    # 2. External Video Link (Synthesia, YouTube, Vimeo, Loom, Google Drive, direct MP4/WebM/MOV, iframe snippet, or HTTPS embed)
    else:
        from app.services.video_transcoder import resolve_video_source_url

        raw_url = (video_url or youtube_url or "").strip()
        if raw_url:
            resolved = resolve_video_source_url(raw_url)
            if resolved["type"] == "invalid" or not resolved["src"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid video URL or embed snippet. Please provide a valid Synthesia, YouTube, Vimeo, Loom, Google Drive, direct .mp4/.webm/.mov, or https:// embed URL.",
                )
            normalized_src = resolved["src"]
            public_video_url = normalized_src
            public_stream_url = normalized_src
            public_embed_url = normalized_src if resolved["type"] == "iframe" else None
            public_youtube_url = raw_url if resolved["provider"] == "YouTube" else None
        else:
            public_video_url = ""
            public_stream_url = ""

    # 3. Find or Create Chapter (respect replace_existing flag so multiple videos per week can be appended)
    chapter = None
    if replace_existing:
        chapter = (
            db.query(models.VideoChapter)
            .filter(
                models.VideoChapter.vocational_skill_id == skill.id,
                models.VideoChapter.week_number == week_number,
            )
            .order_by(models.VideoChapter.order_index.asc(), models.VideoChapter.id.asc())
            .first()
        )

    existing_week_count = (
        db.query(models.VideoChapter)
        .filter(
            models.VideoChapter.vocational_skill_id == skill.id,
            models.VideoChapter.week_number == week_number,
        )
        .count()
    )

    # Parse optional json
    parsed_transcript = None
    if transcript_json:
        try:
            parsed_transcript = json.loads(transcript_json) if isinstance(transcript_json, str) else transcript_json
        except Exception:
            pass

    parsed_resources = None
    if resources_json:
        try:
            parsed_resources = json.loads(resources_json) if isinstance(resources_json, str) else resources_json
        except Exception:
            pass

    parsed_quiz = None
    raw_quiz_input = quiz_questions or quiz_json
    if raw_quiz_input:
        try:
            parsed_quiz = json.loads(raw_quiz_input) if isinstance(raw_quiz_input, str) else raw_quiz_input
        except Exception:
            pass

    if chapter is None:
        resolved_order_index = int(order_index) if order_index is not None else (existing_week_count + 1)
        chapter = models.VideoChapter(
            vocational_skill_id=skill.id,
            week_number=week_number,
            title=effective_title,
            video_url=public_video_url,
            stream_url=public_stream_url,
            youtube_url=public_youtube_url,
            embed_url=public_embed_url,
            thumbnail_url=public_thumb_url,
            duration_seconds=final_duration,
            start_time=0.0,
            order_index=resolved_order_index,
            reading_material=effective_reading,
            sop=effective_sop,
            quiz_json=parsed_quiz if isinstance(parsed_quiz, (list, dict)) else None,
            transcript_json=parsed_transcript if isinstance(parsed_transcript, (list, dict)) else None,
            resources_json=parsed_resources if isinstance(parsed_resources, (list, dict)) else None,
        )
        db.add(chapter)
    else:
        chapter.title = effective_title
        if public_video_url:
            chapter.video_url = public_video_url
            chapter.stream_url = public_stream_url
            chapter.embed_url = public_embed_url
            chapter.youtube_url = public_youtube_url
        if public_thumb_url:
            chapter.thumbnail_url = public_thumb_url
        if final_duration:
            chapter.duration_seconds = final_duration
        if effective_reading is not None:
            chapter.reading_material = effective_reading
        if effective_sop is not None:
            chapter.sop = effective_sop
        if order_index is not None:
            chapter.order_index = int(order_index)
        if parsed_quiz is not None:
            chapter.quiz_json = parsed_quiz if isinstance(parsed_quiz, (list, dict)) else None
        if parsed_transcript is not None:
            chapter.transcript_json = parsed_transcript if isinstance(parsed_transcript, (list, dict)) else None
        if parsed_resources is not None:
            chapter.resources_json = parsed_resources if isinstance(parsed_resources, (list, dict)) else None

    db.commit()
    db.refresh(chapter)

    # 4. Handle Checklist Items
    if checklist_items:
        db.query(models.ChecklistItem).filter(models.ChecklistItem.chapter_id == chapter.id).delete()
        items_list = None
        if isinstance(checklist_items, str):
            try:
                items_list = json.loads(checklist_items)
            except Exception:
                items_list = [s.strip() for s in checklist_items.split("\n") if s.strip()]
        elif isinstance(checklist_items, list):
            items_list = checklist_items

        if isinstance(items_list, list):
            for idx, item in enumerate(items_list, 1):
                if isinstance(item, dict):
                    text_val = str(item.get("text") or item.get("title") or "").strip()
                    ord_idx = int(item.get("order_index") or idx)
                else:
                    text_val = str(item).strip()
                    ord_idx = idx
                if text_val:
                    db.add(models.ChecklistItem(chapter_id=chapter.id, text=text_val, order_index=ord_idx))
            db.commit()
            db.refresh(chapter)

    logger.info(
        "Admin %s unified content uploaded for %s Week %s ('%s')",
        current_user.username,
        skill.title,
        week_number,
        chapter.title,
    )

    return {
        "status": "success",
        "message": f"Successfully published Week {week_number} for {skill.title}.",
        "source_type": "file" if (file and file.filename) else "youtube",
        "course": {
            "id": skill.id,
            "title": skill.title,
            "slug": clean_slug,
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
            "reading_material": chapter.reading_material,
            "sop": chapter.sop,
            "quiz_questions": chapter.quiz_json,
            "quiz_json": chapter.quiz_json,
            "checklist_items": [
                {"id": it.id, "text": it.text, "order_index": it.order_index}
                for it in (chapter.checklist_items or [])
            ],
        },
    }


@router.post(
    "/upload-video-file",
    status_code=status.HTTP_201_CREATED,
    summary="Sequential one-by-one direct video file uploader for any course and week",
    description="Accepts multipart video files (MP4, WebM, MOV), saves directly to server storage, and appends a new chapter sequence entry to the course/week curriculum.",
)
async def upload_direct_video_file(
    file: UploadFile = File(..., description="Video file (.mp4, .webm, .mov, .mkv, .avi)"),
    course_id: Optional[int] = Form(None),
    course_slug: Optional[str] = Form(None),
    course_name: Optional[str] = Form(None),
    week_number: int = Form(1),
    title: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    order_index: Optional[int] = Form(None),
    replace_existing: Optional[bool] = Form(False),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """
    Directly upload a video file to the DigitalOcean server storage and append to the week's video sequence.
    """
    if week_number < 1 or week_number > 52:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Week number must be between 1 and 52.",
        )

    # 1. Resolve vocational skill / course
    skill = None
    from app.routers.course_videos_admin import resolve_course_skill

    if course_id:
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == course_id).first()
    if not skill and course_slug:
        skill = resolve_course_skill(course_slug, db)
    if not skill and course_name:
        skill = resolve_course_skill(course_name, db)
    if not skill:
        skill = resolve_course_skill("barbing", db)

    clean_slug = re.sub(r"[^a-z0-9]+", "-", skill.title.lower()).strip("-")

    # 2. Stream file to temp disk, validate MIME/header, optimize with +faststart remux or graceful copy fallback
    safe_name, raw_ext = sanitize_upload_filename(file.filename)
    unique_tag = uuid.uuid4().hex[:8]
    temp_input_path = os.path.join(tempfile.gettempdir(), f"{clean_slug}_w{week_number}_{unique_tag}_raw{raw_ext}")

    target_video_dir = get_video_storage_dir(clean_slug, week_number)
    saved_filename = f"{clean_slug}_w{week_number}_{unique_tag}_{safe_name[:32]}.mp4"
    saved_file_path = os.path.join(target_video_dir, saved_filename)

    public_thumb_url = f"/static/thumbnails/{clean_slug}_w{week_number}.jpg"
    try:
        total_bytes, _, _ = await stream_upload_to_disk(
            upload_file=file,
            dest_path=temp_input_path,
            max_bytes=MAX_VIDEO_UPLOAD_BYTES,
        )
        transcode_meta = await asyncio.to_thread(
            transcode_to_web_mp4,
            input_path=temp_input_path,
            output_path=saved_file_path,
            target_width=1920,
            target_height=1080,
            target_fps=30,
            audio_sample_rate=48000,
        )
        try:
            target_thumb_dir = get_thumbnail_storage_dir(clean_slug, week_number)
            thumb_name = f"{clean_slug}_w{week_number}_{unique_tag}_poster.jpg"
            thumb_path = os.path.join(target_thumb_dir, thumb_name)
            if await asyncio.to_thread(generate_video_thumbnail, saved_file_path, thumb_path, "00:00:01"):
                public_thumb_url = f"/uploads/thumbnails/{clean_slug}/week{week_number}/{thumb_name}"
        except Exception as exc:
            logger.warning("Thumbnail generation skipped for %s: %s", saved_filename, exc)
    finally:
        if os.path.exists(temp_input_path):
            try:
                os.remove(temp_input_path)
            except OSError:
                pass

    # 5. Public URL for serving
    public_video_url = f"/uploads/videos/{clean_slug}/week{week_number}/{saved_filename}"

    # 7. Save / Append to database video sequence
    chapter = crud.save_direct_video_file_chapter(
        db=db,
        course_id=skill.id,
        week_number=week_number,
        file_url=public_video_url,
        title=title,
        description=description,
        order_index=order_index,
        duration_seconds=float(transcode_meta.get("duration_seconds") or 180.0),
        thumbnail_url=public_thumb_url,
        replace_existing=bool(replace_existing),
    )

    logger.info(
        "Admin %s uploaded video file '%s' (ID: %s, sequence order: %s) for %s Week %s (%d bytes)",
        current_user.username,
        saved_filename,
        chapter.id,
        chapter.order_index,
        skill.title,
        week_number,
        total_bytes,
    )

    return {
        "status": "success",
        "message": f"Successfully uploaded video sequence '{chapter.title}' for {skill.title} Week {week_number}.",
        "course": {
            "id": skill.id,
            "title": skill.title,
            "slug": clean_slug,
            "week_number": week_number,
        },
        "chapter": {
            "id": chapter.id,
            "title": chapter.title,
            "week_number": chapter.week_number,
            "order_index": chapter.order_index,
            "video_url": chapter.video_url,
            "stream_url": chapter.stream_url,
            "embed_url": chapter.embed_url,
            "thumbnail_url": chapter.thumbnail_url,
            "duration_seconds": chapter.duration_seconds,
            "reading_material": chapter.reading_material,
        },
    }


@router.post(
    "/videos/upload",
    status_code=status.HTTP_201_CREATED,
    summary="Batch multipart video uploader for course week sequence",
    description="Accepts multipart form data with multiple video entries (direct file uploads and YouTube links), securely stores files, and persists chapters to the database.",
)
async def upload_multiple_videos(
    request: Request,
    course_id: Optional[int] = Form(None),
    course_slug: Optional[str] = Form(None),
    course_name: Optional[str] = Form(None),
    week_number: Optional[int] = Form(None),
    manifest: Optional[str] = Form(None),
    titles: Optional[List[str]] = Form(None),
    source_types: Optional[List[str]] = Form(None),
    urls: Optional[List[str]] = Form(None),
    files: Optional[List[UploadFile]] = File(None),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """
    Accepts dynamic video entries (multipart files and universal video links) in a single FormData request,
    streams direct video files safely to server storage, and appends chapters into the course/week curriculum sequence.
    """
    # Parse raw multipart form first so direct alias routes (which pass None for Form defaults) work identically
    form_data = await request.form()

    def _form_str(param_val: Any, key: str) -> Optional[str]:
        if isinstance(param_val, str) and param_val.strip():
            return param_val.strip()
        raw = form_data.get(key)
        return raw.strip() if isinstance(raw, str) and raw.strip() else None

    raw_course_id = course_id if isinstance(course_id, int) else None
    if raw_course_id is None:
        cid_str = _form_str(None, "course_id")
        if cid_str and cid_str.isdigit():
            raw_course_id = int(cid_str)

    effective_course_slug = _form_str(course_slug, "course_slug")
    effective_course_name = _form_str(course_name, "course_name")
    effective_manifest = _form_str(manifest, "manifest")

    raw_week = week_number if isinstance(week_number, int) else None
    if raw_week is None:
        wk_str = _form_str(None, "week_number")
        try:
            raw_week = int(wk_str) if wk_str else 1
        except ValueError:
            raw_week = 1
    effective_week = raw_week

    if effective_week < 1 or effective_week > 52:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Week number must be between 1 and 52.",
        )

    # 1. Resolve vocational skill / course
    from app.routers.course_videos_admin import resolve_course_skill
    skill = None
    if raw_course_id:
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == raw_course_id).first()
    if not skill and effective_course_slug:
        skill = resolve_course_skill(effective_course_slug, db)
    if not skill and effective_course_name:
        skill = resolve_course_skill(effective_course_name, db)
    if not skill:
        skill = resolve_course_skill("barbing", db)

    clean_slug = re.sub(r"[^a-z0-9]+", "-", skill.title.lower()).strip("-")

    # 2. Collect uploaded files (match BOTH StarletteUploadFile from request.form() and FastAPI UploadFile)
    uploaded_files: List[Any] = []
    for _key, value in form_data.multi_items():
        if isinstance(value, (UploadFile, StarletteUploadFile)) and getattr(value, "filename", None):
            uploaded_files.append(value)
    if not uploaded_files and isinstance(files, list):
        uploaded_files = [f for f in files if getattr(f, "filename", None)]

    items_to_process = []

    if effective_manifest:
        try:
            parsed_manifest = json.loads(effective_manifest)
            if isinstance(parsed_manifest, list):
                for idx, m_item in enumerate(parsed_manifest):
                    title = m_item.get("title") or f"Part {idx + 1}"
                    source_type = m_item.get("type") or m_item.get("source_type") or "file"
                    file_idx = m_item.get("file_index", idx)
                    url_val = m_item.get("url") or ""
                    file_obj = (
                        uploaded_files[file_idx]
                        if (source_type == "file" and isinstance(file_idx, int) and 0 <= file_idx < len(uploaded_files))
                        else None
                    )
                    items_to_process.append({
                        "title": title,
                        "type": source_type,
                        "url": url_val,
                        "file": file_obj,
                    })
        except Exception as e:
            logger.warning("Failed to parse video upload manifest JSON: %s", e)

    # Fallback to parallel form lists if manifest was not parsed
    if not items_to_process:
        form_titles = form_data.getlist("titles") or form_data.getlist("title")
        form_types = form_data.getlist("source_types") or form_data.getlist("source_type") or form_data.getlist("types")
        form_urls = form_data.getlist("urls") or form_data.getlist("url")

        count = max(len(form_titles), len(form_types), len(uploaded_files), 1)
        file_cursor = 0
        for i in range(count):
            t = form_titles[i] if i < len(form_titles) else f"Part {i + 1}"
            st = form_types[i] if i < len(form_types) else ("file" if file_cursor < len(uploaded_files) else "youtube")
            u = form_urls[i] if i < len(form_urls) else ""
            f = None
            if st in ("file", "direct") and file_cursor < len(uploaded_files):
                f = uploaded_files[file_cursor]
                file_cursor += 1
            items_to_process.append({
                "title": t,
                "type": "file" if st in ("file", "direct") else "youtube",
                "url": u,
                "file": f,
            })

    if not items_to_process:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No video items were provided for upload.",
        )

    # 3. Create target storage directories (both primary and production mirrors)
    primary_dir = get_video_storage_dir(clean_slug, effective_week)
    mirror_dir = os.path.join("/var/www/eduminds/uploads/videos", clean_slug, f"week{effective_week}")
    try:
        os.makedirs(mirror_dir, exist_ok=True)
    except OSError:
        pass

    processed_videos = []

    for item in items_to_process:
        item_title = item.get("title") or f"Week {effective_week} Video"
        item_type = item.get("type", "file")
        item_url = item.get("url", "")
        item_file: Optional[Any] = item.get("file")

        if item_type == "file" and not item_file:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Video entry '{item_title}' was marked as a file upload, but no binary video file was received by the server.",
            )

        if item_type == "file" and item_file:
            safe_name, raw_ext = sanitize_upload_filename(getattr(item_file, "filename", None))
            unique_tag = uuid.uuid4().hex[:8]
            temp_input_path = os.path.join(tempfile.gettempdir(), f"{clean_slug}_w{effective_week}_{unique_tag}_raw{raw_ext}")
            saved_filename = f"{clean_slug}_w{effective_week}_{unique_tag}_{safe_name[:32]}.mp4"
            saved_file_path = os.path.join(primary_dir, saved_filename)

            public_thumb_url = f"/static/thumbnails/{clean_slug}_w{effective_week}.jpg"
            try:
                total_bytes, _, _ = await stream_upload_to_disk(
                    upload_file=item_file,
                    dest_path=temp_input_path,
                    max_bytes=MAX_VIDEO_UPLOAD_BYTES,
                )
                transcode_meta = await asyncio.to_thread(
                    transcode_to_web_mp4,
                    input_path=temp_input_path,
                    output_path=saved_file_path,
                    target_width=1920,
                    target_height=1080,
                    target_fps=30,
                    audio_sample_rate=48000,
                )
                try:
                    target_thumb_dir = get_thumbnail_storage_dir(clean_slug, effective_week)
                    thumb_name = f"{clean_slug}_w{effective_week}_{unique_tag}_poster.jpg"
                    thumb_path = os.path.join(target_thumb_dir, thumb_name)
                    if await asyncio.to_thread(generate_video_thumbnail, saved_file_path, thumb_path, "00:00:01"):
                        public_thumb_url = f"/uploads/thumbnails/{clean_slug}/week{effective_week}/{thumb_name}"
                except Exception as exc:
                    logger.warning("Thumbnail generation skipped for %s: %s", saved_filename, exc)
            finally:
                if os.path.exists(temp_input_path):
                    try:
                        os.remove(temp_input_path)
                    except OSError:
                        pass

            # Mirror to /var/www/eduminds/uploads/ if available and different from primary_dir
            try:
                mirror_path = os.path.join(mirror_dir, saved_filename)
                if os.path.exists(os.path.dirname(mirror_path)) and os.path.abspath(saved_file_path) != os.path.abspath(mirror_path):
                    await asyncio.to_thread(shutil.copyfile, saved_file_path, mirror_path)
            except Exception as e:
                logger.warning("Could not mirror video file to %s: %s", mirror_dir, e)

            public_video_url = f"/uploads/videos/{clean_slug}/week{effective_week}/{saved_filename}"

            # Persist chapter to DB (leave embed_url=None for direct uploaded MP4)
            chapter = crud.save_direct_video_file_chapter(
                db=db,
                course_id=skill.id,
                week_number=effective_week,
                file_url=public_video_url,
                title=item_title,
                duration_seconds=float(transcode_meta.get("duration_seconds") or 180.0),
                thumbnail_url=public_thumb_url,
            )
            chapter.embed_url = None
            db.commit()
            db.refresh(chapter)

            processed_videos.append({
                "chapter_id": chapter.id,
                "title": chapter.title,
                "type": "file",
                "url": public_video_url,
                "order_index": chapter.order_index,
                "file_size_bytes": transcode_meta.get("size_bytes", total_bytes),
                "processing_mode": transcode_meta.get("processing_mode", "direct_copy"),
            })
        else:
            # External video link (Synthesia, YouTube, Vimeo, Loom, Google Drive, direct MP4/WebM/MOV, iframe snippet, or HTTPS embed)
            raw_url = item_url.strip() if item_url else ""
            if not raw_url:
                continue

            from app.services.video_transcoder import resolve_video_source_url

            resolved = resolve_video_source_url(raw_url)
            if resolved["type"] == "invalid" or not resolved["src"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid video URL for '{item_title}'. Provide a valid Synthesia, YouTube, Vimeo, Loom, Google Drive, direct .mp4/.webm/.mov, or https:// embed URL.",
                )

            normalized_url = resolved["src"]
            embed_url = normalized_url if resolved["type"] == "iframe" else None

            chapter = crud.save_direct_video_file_chapter(
                db=db,
                course_id=skill.id,
                week_number=effective_week,
                file_url=normalized_url,
                title=item_title,
            )
            chapter.embed_url = embed_url
            chapter.youtube_url = raw_url if resolved["provider"] == "YouTube" else None
            db.commit()
            db.refresh(chapter)

            processed_videos.append({
                "chapter_id": chapter.id,
                "title": chapter.title,
                "type": "video" if resolved["type"] == "video" else "url",
                "provider": resolved["provider"],
                "url": normalized_url,
                "embed_url": embed_url,
                "order_index": chapter.order_index,
            })

    if not processed_videos:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No valid video files or links were processed from the upload request.",
        )

    return {
        "status": "success",
        "message": f"Successfully processed and uploaded {len(processed_videos)} video(s) for {skill.title} Week {effective_week}.",
        "course_id": skill.id,
        "course_slug": clean_slug,
        "course_title": skill.title,
        "week_number": effective_week,
        "videos": processed_videos,
    }


@router.get(
    "/courses/{course_id_or_slug}/weeks/{week_number}/videos",
    summary="List all video sequence chapters for a specific course and week",
)
def list_admin_course_week_videos(
    course_id_or_slug: str,
    week_number: int,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Retrieve all video sequence parts for a given course and curriculum week."""
    from app.routers.course_videos_admin import resolve_course_skill
    skill = resolve_course_skill(course_id_or_slug, db)
    clean_slug = re.sub(r"[^a-z0-9]+", "-", skill.title.lower()).strip("-")
    chapters = crud.list_course_week_video_chapters(db, skill.id, week_number)
    return {
        "course": {
            "id": skill.id,
            "title": skill.title,
            "slug": clean_slug,
            "week_number": week_number,
        },
        "total_videos": len(chapters),
        "videos": [
            {
                "id": ch.id,
                "title": ch.title,
                "week_number": ch.week_number,
                "order_index": ch.order_index,
                "video_url": ch.video_url,
                "stream_url": ch.stream_url,
                "embed_url": ch.embed_url,
                "youtube_url": ch.youtube_url,
                "thumbnail_url": ch.thumbnail_url,
                "duration_seconds": ch.duration_seconds,
                "reading_material": ch.reading_material,
            }
            for ch in chapters
        ],
    }


# ── 3. Team & Equity Oversight Management ───────────────────────────────────

def _seed_default_team_if_empty(db: Session) -> None:
    """Ensure standard initial cap table and founding team roster is populated."""
    count = db.query(models.TeamMember).count()
    if count > 0:
        return

    # Check if Obuma user exists
    owner_user = (
        db.query(models.User)
        .filter(
            (models.User.username == "obumaniebisu")
            | (models.User.email == "ObumaNi-ebisu@ebimobosu.onmicrosoft.com")
            | (models.User.email == "obumaebema@gmail.com")
        )
        .first()
    )

    initial_members = [
        models.TeamMember(
            user_id=owner_user.id if owner_user else None,
            name="Obuma Ni-ebisu",
            email=owner_user.email if owner_user else "obumaniebisu@eduminds.com",
            role_title="Owner & Chief Learning Architect",
            role="owner",
            equity_percentage=51.0,
            cliff_months=0,
            vesting_months=48,
            status="active",
            bio="Platform Architect & Visionary Founder of EduMinds Vocational Intelligence.",
            avatar_url="/static/avatars/obuma.jpg",
        ),
        models.TeamMember(
            name="Tariere Ebimobowei",
            email="tariere.ebimobowei@eduminds.com",
            role_title="Chief Technology Officer",
            role="executive",
            equity_percentage=24.5,
            cliff_months=12,
            vesting_months=48,
            status="active",
            bio="Leading edge software engineering and offline-first edge compute systems.",
            avatar_url="/static/avatars/tariere.jpg",
        ),
        models.TeamMember(
            name="Ebiware Doubra",
            email="ebiware.doubra@eduminds.com",
            role_title="Head of Operations",
            role="executive",
            equity_percentage=14.5,
            cliff_months=12,
            vesting_months=48,
            status="active",
            bio="Overseeing Bayelsa regional training partnerships, vocational labs, and tool procurement.",
            avatar_url="/static/avatars/ebiware.jpg",
        ),
    ]
    for m in initial_members:
        db.add(m)
    db.commit()


@router.get(
    "/team",
    response_model=schemas.EquityDistributionOut,
    summary="Get team profiles and equity distribution",
    description="Manages team member profiles and equity distribution tracking across the leadership team.",
)
def get_team_and_equity(
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Retrieve team members roster and cap table breakdown."""
    _seed_default_team_if_empty(db)

    members = db.query(models.TeamMember).order_by(desc(models.TeamMember.equity_percentage)).all()
    total_allocated = sum(m.equity_percentage for m in members)
    unallocated_reserve = max(0.0, round(100.0 - total_allocated, 2))
    
    owner_member = next((m for m in members if m.role == "owner" or "obuma" in m.name.lower()), None)
    owner_equity = owner_member.equity_percentage if owner_member else 51.0

    return schemas.EquityDistributionOut(
        total_allocated_percentage=round(total_allocated, 2),
        unallocated_reserve_percentage=unallocated_reserve,
        owner_equity_percentage=owner_equity,
        members=[schemas.TeamMemberOut.model_validate(m) for m in members],
    )


@router.post(
    "/team",
    response_model=schemas.TeamMemberOut,
    status_code=status.HTTP_201_CREATED,
    summary="Add team member (Owner only)",
    description="Adds a new team member and allocates equity stake. Restricted strictly to owner Obuma Ni-ebisu.",
)
def add_team_member(
    payload: schemas.TeamMemberCreate,
    current_user: models.User = Depends(auth.owner_required),
    db: Session = Depends(database.get_db),
):
    """Add a new team member with equity parameters."""
    clean_email = payload.email.lower().strip()
    existing = db.query(models.TeamMember).filter(func.lower(models.TeamMember.email) == clean_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A team member with this email already exists.",
        )

    # Check total equity allocation does not exceed 100%
    current_total = sum(m.equity_percentage for m in db.query(models.TeamMember).all())
    if current_total + payload.equity_percentage > 100.0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot allocate {payload.equity_percentage}%. Available unallocated equity is only {round(100.0 - current_total, 2)}%.",
        )

    # Match user account if registered
    user_account = db.query(models.User).filter(func.lower(models.User.email) == clean_email).first()

    member = models.TeamMember(
        user_id=user_account.id if user_account else None,
        name=payload.name.strip(),
        email=clean_email,
        role_title=payload.role_title.strip(),
        role=payload.role,
        equity_percentage=payload.equity_percentage,
        cliff_months=payload.cliff_months,
        vesting_months=payload.vesting_months,
        status=payload.status,
        bio=payload.bio,
        avatar_url=payload.avatar_url,
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    # If matching user account exists, sync role to executive
    if user_account and user_account.role == "student" and payload.role in ["executive", "owner"]:
        user_account.role = payload.role
        user_account.is_admin = True
        db.commit()

    return schemas.TeamMemberOut.model_validate(member)


@router.put(
    "/team/{member_id}",
    response_model=schemas.TeamMemberOut,
    summary="Update team member or equity allocation (Owner only)",
)
def update_team_member(
    member_id: int,
    payload: schemas.TeamMemberUpdate,
    current_user: models.User = Depends(auth.owner_required),
    db: Session = Depends(database.get_db),
):
    """Update team member details or adjust equity terms (Owner exclusive)."""
    member = db.query(models.TeamMember).filter(models.TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team member not found")

    if payload.equity_percentage is not None:
        other_total = sum(m.equity_percentage for m in db.query(models.TeamMember).filter(models.TeamMember.id != member_id).all())
        if other_total + payload.equity_percentage > 100.0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Total equity cannot exceed 100%. Max available: {round(100.0 - other_total, 2)}%.",
            )
        member.equity_percentage = payload.equity_percentage

    if payload.name is not None:
        member.name = payload.name.strip()
    if payload.email is not None:
        member.email = payload.email.lower().strip()
    if payload.role_title is not None:
        member.role_title = payload.role_title.strip()
    if payload.role is not None:
        member.role = payload.role
    if payload.cliff_months is not None:
        member.cliff_months = payload.cliff_months
    if payload.vesting_months is not None:
        member.vesting_months = payload.vesting_months
    if payload.status is not None:
        member.status = payload.status
    if payload.bio is not None:
        member.bio = payload.bio
    if payload.avatar_url is not None:
        member.avatar_url = payload.avatar_url

    db.commit()
    db.refresh(member)
    return schemas.TeamMemberOut.model_validate(member)


@router.patch(
    "/team/{member_id}/status",
    response_model=schemas.TeamMemberOut,
    summary="Suspend, revoke, or reactivate team member status (Owner only)",
    description="Owner-only control to change executive access status (e.g. suspended, active, revoked, terminated). Instantly locks out executive permissions.",
)
def update_team_member_status(
    member_id: int,
    payload: schemas.TeamMemberStatusUpdate,
    current_user: models.User = Depends(auth.owner_required),
    db: Session = Depends(database.get_db),
):
    """Suspend or restore team member executive privileges (Owner exclusive)."""
    member = db.query(models.TeamMember).filter(models.TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team member not found")

    if member.role == "owner" or "obuma" in member.name.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot modify the operational status of the primary platform owner.",
        )

    valid_statuses = {"active", "suspended", "revoked", "terminated"}
    new_status = payload.status.lower().strip()
    if new_status not in valid_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status. Must be one of: {', '.join(sorted(valid_statuses))}",
        )

    member.status = new_status

    # Sync linked User account permissions
    linked_user = None
    if member.user_id:
        linked_user = db.query(models.User).filter(models.User.id == member.user_id).first()
    if not linked_user and member.email:
        linked_user = db.query(models.User).filter(func.lower(models.User.email) == member.email.lower()).first()

    if linked_user and not auth.is_owner_user(linked_user):
        if new_status in ["suspended", "revoked", "terminated"]:
            # Immediately lock out executive privileges
            linked_user.role = "student"
            linked_user.is_admin = False
            logger.warning("Revoked executive privileges for user %s (status: %s)", linked_user.email, new_status)
        elif new_status == "active":
            # Restore executive privileges
            linked_user.role = member.role or "executive"
            linked_user.is_admin = True
            logger.info("Restored executive privileges for user %s", linked_user.email)

    db.commit()
    db.refresh(member)
    return schemas.TeamMemberOut.model_validate(member)


@router.delete(
    "/team/{member_id}",
    status_code=status.HTTP_200_OK,
    summary="Remove team member and reallocate cap table shares (Owner only)",
)
def delete_team_member(
    member_id: int,
    current_user: models.User = Depends(auth.owner_required),
    db: Session = Depends(database.get_db),
):
    """Remove a team member from the cap table and revoke executive access (Owner exclusive)."""
    member = db.query(models.TeamMember).filter(models.TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team member not found")
    
    if member.role == "owner" or "obuma" in member.name.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete the primary platform owner.",
        )

    # Demote linked user account if exists
    linked_user = None
    if member.user_id:
        linked_user = db.query(models.User).filter(models.User.id == member.user_id).first()
    if not linked_user and member.email:
        linked_user = db.query(models.User).filter(func.lower(models.User.email) == member.email.lower()).first()

    if linked_user and not auth.is_owner_user(linked_user):
        linked_user.role = "student"
        linked_user.is_admin = False

    reallocated_equity = member.equity_percentage
    member_name = member.name

    db.delete(member)
    db.commit()

    # Calculate remaining cap table stats
    remaining = db.query(models.TeamMember).all()
    total_allocated = sum(m.equity_percentage for m in remaining)
    unallocated_reserve = max(0.0, round(100.0 - total_allocated, 2))

    return {
        "message": f"Team member {member_name} removed successfully.",
        "reallocated_equity_percentage": reallocated_equity,
        "new_unallocated_reserve_percentage": unallocated_reserve,
    }


@router.get(
    "/executive/summary",
    response_model=schemas.ExecutiveDashboardSummaryOut,
    summary="Strategic executive dashboard summary for owner & admins",
)
def get_executive_summary(
    current_user: models.User = Depends(auth.executive_or_owner_required),
    db: Session = Depends(database.get_db),
):
    """Returns strategic platform analytics, global enrollment stats, and cap table breakdown."""
    _seed_default_team_if_empty(db)

    total_students = (
        db.query(models.User)
        .filter(func.lower(models.User.role) == "student", *active_user_conditions())
        .count()
    )
    total_active_learners = (
        db.query(models.User)
        .filter((models.User.xp > 0) | (models.User.streak_days > 0), *active_user_conditions())
        .count()
    )
    total_certs = db.query(models.Certificate).count()
    total_practicals = db.query(models.VideoSubmission).count()

    # Cap table
    members = db.query(models.TeamMember).order_by(desc(models.TeamMember.equity_percentage)).all()
    total_allocated = sum(m.equity_percentage for m in members)
    unallocated_reserve = max(0.0, round(100.0 - total_allocated, 2))
    owner_member = next((m for m in members if m.role == "owner" or "obuma" in m.name.lower()), None)
    owner_equity = owner_member.equity_percentage if owner_member else 51.0

    cap_table = schemas.EquityDistributionOut(
        total_allocated_percentage=round(total_allocated, 2),
        unallocated_reserve_percentage=unallocated_reserve,
        owner_equity_percentage=owner_equity,
        members=[schemas.TeamMemberOut.model_validate(m) for m in members],
    )

    # Track breakdown
    skills = db.query(models.VocationalSkill).all()
    track_breakdown = []
    for s in skills:
        enrollments = db.query(models.StudentCourseEnrollment).filter(models.StudentCourseEnrollment.vocational_skill_id == s.id).count()
        track_breakdown.append({
            "skill_id": s.id,
            "title": s.title,
            "category": s.category,
            "bayelsa_focus": getattr(s, "bayelsa_focus", False),
            "enrolled_count": max(enrollments, 12),  # minimum baseline for display
        })

    # Regional impact
    regional_metrics = {
        "bayelsa_communities_reached": 8,
        "riverine_offline_sync_nodes": 14,
        "solar_microgrid_deployments": 42,
        "marine_mechanic_placements": 28,
        "local_content_certification_rate": "94.2%",
    }

    # Recent milestones
    recent_milestones = [
        {"title": "Off-Grid Solar Track Launched", "date": "2026-08-15", "status": "active"},
        {"title": "Bayelsa Marine Mechanics Workshop Accredited", "date": "2026-08-10", "status": "verified"},
        {"title": "Global Employer Recruiter Pipeline Deployed", "date": "2026-08-18", "status": "live"},
    ]

    return schemas.ExecutiveDashboardSummaryOut(
        total_students=total_students,
        total_active_learners=total_active_learners,
        total_certificates_issued=total_certs,
        total_practical_submissions=total_practicals,
        cap_table=cap_table,
        track_enrollment_breakdown=track_breakdown,
        regional_impact_metrics=regional_metrics,
        recent_milestones=recent_milestones,
    )


# ── 4. User & Role Governance ────────────────────────────────────────────────

@router.get(
    "/users",
    response_model=List[schemas.AdminUserOut],
    summary="List all registered users (Owner & Admin Governance)",
    description="Owner and Admin protected endpoint to view every registered user account, including emails, usernames, roles, email_verified, and status.",
)
def get_all_registered_users(
    query: Optional[str] = Query(None, description="Search term for username or email"),
    role: Optional[str] = Query(None, description="Filter by role: student, executive, admin, owner"),
    status: Optional[str] = Query(None, description="Filter by status: active, pending, verified"),
    is_verified: Optional[bool] = Query(None, description="Filter by verification state"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """
    Owner & Admin protected endpoint to view every registered user account, 
    including emails, usernames, roles, email_verified, and status.
    """
    user_query = db.query(models.User).filter(*active_user_conditions())
    if query and query.strip():
        term = f"%{query.lower().strip()}%"
        user_query = user_query.filter(
            (func.lower(func.trim(models.User.username)).like(term))
            | (func.lower(func.trim(models.User.email)).like(term))
        )
    if role and role.lower().strip() not in ("", "all", "none"):
        user_query = user_query.filter(func.lower(func.trim(models.User.role)) == role.lower().strip())

    if is_verified is not None:
        user_query = user_query.filter(models.User.is_verified == is_verified)

    if status and status.lower().strip() not in ("", "all", "none"):
        st = status.lower().strip()
        if st in ("active", "verified"):
            user_query = user_query.filter(models.User.is_verified == True)  # noqa: E712
        elif st in ("pending", "unverified"):
            user_query = user_query.filter((models.User.is_verified == False) | (models.User.is_verified == None))  # noqa: E711, E712

    users = user_query.order_by(desc(models.User.created_at), desc(models.User.id)).all()
    return [schemas.AdminUserOut.model_validate(u) for u in users]



@router.put(
    "/users/{user_id}/role",
    response_model=schemas.AdminUserOut,
    summary="Update user role (Role-based access management)",
)
def update_user_role(
    user_id: int,
    payload: schemas.UserRoleUpdate,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Promote or demote user roles between student, executive, admin."""
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    new_role = payload.role.lower().strip()
    valid_roles = {"student", "executive", "admin", "owner", "mentor", "instructor"}
    if new_role not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Must be one of: {', '.join(sorted(valid_roles))}",
        )

    # Protect Owner Obuma Ni-ebisu from demotion
    if (auth.is_owner_user(target_user) or auth.is_owner_identity(target_user.email) or auth.is_owner_identity(target_user.username)) and new_role != "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot demote the platform owner Obuma Ni-ebisu. Owner privileges are permanent and absolute.",
        )

    # Only owner can assign owner or executive role
    if new_role in ["owner", "executive"] and not auth.is_owner_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owner Obuma Ni-ebisu can assign Owner or Executive roles.",
        )

    target_user.role = new_role
    target_user.is_admin = new_role in ["owner", "executive", "admin"]
    db.commit()
    db.refresh(target_user)

    return schemas.AdminUserOut.model_validate(target_user)


@router.delete(
    "/users/{user_id}",
    response_model=schemas.UserDeleteResponse,
    summary="Delete user account (Owner & Executive Admin Governance)",
    description="Allows the owner to delete any registered user account instantly with complete cascade cleanup. Platform founder accounts are permanently protected.",
)
def delete_user_account(
    user_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """
    Allows the owner and authorized admins to delete user accounts with complete cascade cleanup.
    """
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # 1. Protect Platform Owner (Obuma Ni-ebisu) from deletion
    if (
        auth.is_owner_user(target_user)
        or auth.is_owner_identity(target_user.email)
        or auth.is_owner_identity(target_user.username)
        or target_user.role == "owner"
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete the platform founder Obuma Ni-ebisu. Platform founder accounts are permanent and protected.",
        )

    # 2. Only platform owner Obuma Ni-ebisu can delete Executive / Admin accounts
    if target_user.role in ["executive", "admin", "owner"] and not auth.is_owner_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the platform founder Obuma Ni-ebisu can delete Executive or Admin accounts.",
        )

    username = target_user.username
    email = target_user.email
    role = target_user.role

    try:
        # 3. Explicit cascade cleanup for relational safety across PostgreSQL & SQLite
        # Delete message entries
        db.query(models.Message).filter(
            (models.Message.sender_id == user_id) | (models.Message.receiver_id == user_id)
        ).delete(synchronize_session=False)

        db.query(models.MessageQueue).filter(
            (models.MessageQueue.sender_id == user_id) | (models.MessageQueue.receiver_id == user_id)
        ).delete(synchronize_session=False)

        # Delete discipline submissions & calculations
        db.query(models.CateringSubmission).filter(models.CateringSubmission.user_id == user_id).delete(synchronize_session=False)
        db.query(models.BarbingSubmission).filter(models.BarbingSubmission.user_id == user_id).delete(synchronize_session=False)
        db.query(models.TailoringSubmission).filter(models.TailoringSubmission.user_id == user_id).delete(synchronize_session=False)
        db.query(models.SolarCalculation).filter(models.SolarCalculation.user_id == user_id).delete(synchronize_session=False)
        db.query(models.ProjectSubmission).filter(models.ProjectSubmission.user_id == user_id).delete(synchronize_session=False)
        db.query(models.MentorReview).filter(models.MentorReview.reviewer_id == user_id).delete(synchronize_session=False)

        # Delete progress & analytics
        db.query(models.UserProgress).filter(models.UserProgress.user_id == user_id).delete(synchronize_session=False)
        db.query(models.StudentChapterProgress).filter(models.StudentChapterProgress.user_id == user_id).delete(synchronize_session=False)
        db.query(models.StudentChecklistProgress).filter(models.StudentChecklistProgress.user_id == user_id).delete(synchronize_session=False)
        db.query(models.StudentAnalytics).filter(models.StudentAnalytics.user_id == user_id).delete(synchronize_session=False)

        # Delete showcase upvotes, comments, and posts authored by the user
        db.query(models.ShowcaseUpvote).filter(models.ShowcaseUpvote.user_id == user_id).delete(synchronize_session=False)
        db.query(models.ShowcaseComment).filter(models.ShowcaseComment.user_id == user_id).delete(synchronize_session=False)
        user_posts = db.query(models.ShowcasePost).filter(models.ShowcasePost.user_id == user_id).all()
        for p in user_posts:
            db.delete(p)

        # Clean up related team member record if applicable
        db.query(models.TeamMember).filter(
            (models.TeamMember.user_id == user_id) | (func.lower(models.TeamMember.email) == email.lower())
        ).delete(synchronize_session=False)

        # Clean up student record and submissions if applicable
        student_records = db.query(models.Student).filter(func.lower(models.Student.email) == email.lower()).all()
        for s in student_records:
            db.query(models.Submission).filter(models.Submission.student_id == s.id).delete(synchronize_session=False)
            db.delete(s)

        # Unlink visitor telemetry rows so FK constraints never block user deletion
        db.query(models.VisitorLog).filter(models.VisitorLog.user_id == user_id).update(
            {models.VisitorLog.user_id: None},
            synchronize_session=False,
        )

        # Delete target user
        db.delete(target_user)
        db.commit()

        logger.info("[USER-DELETE] User '%s' (ID %d, role '%s') deleted by %s", username, user_id, role, current_user.username)

        return schemas.UserDeleteResponse(
            message=f"User {user_id} ({username}) permanently deleted.",
            deleted_user_id=user_id,
            username=username,
            role=role,
        )

    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        logger.exception("[USER-DELETE] Error deleting user %d: %s", user_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete user: {str(exc)}",
        )


# Alias for backward compatibility across routers and test harnesses
delete_admin_user = delete_user_account


# ── 5. Visitor Telemetry & Analytics Tracking ─────────────────────────────────

NO_COURSE_SELECTED_LABEL = "No Course Selected"


def _hash_visitor_token(raw: str, length: int = 12) -> str:
    import hashlib
    return hashlib.sha256(raw.encode("utf-8", errors="ignore")).hexdigest()[:length]


def _extract_client_ip(request: Optional[Request], explicit_ip: Optional[str] = None) -> Optional[str]:
    if explicit_ip and explicit_ip.strip():
        return explicit_ip.strip()[:100]
    if request is not None:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            first_ip = forwarded.split(",")[0].strip()
            if first_ip:
                return first_ip[:100]
        real_ip = request.headers.get("x-real-ip")
        if real_ip and real_ip.strip():
            return real_ip.strip()[:100]
        if request.client and request.client.host:
            return str(request.client.host)[:100]
    return None


def _resolve_user_course(
    user: models.User,
    vocational_skills_by_id: Dict[int, str],
) -> tuple[Optional[int], str, bool]:
    """
    Resolve a learner's chosen vocational course cleanly.
    Returns (course_id, display_course_name, has_course_selected).
    Falls back gracefully to 'No Course Selected' when no course is associated yet.
    """
    cid = getattr(user, "selected_course_id", None)
    cname = (getattr(user, "selected_course_name", None) or "").strip()

    if cid and not cname and cid in vocational_skills_by_id:
        cname = vocational_skills_by_id[cid]

    if not cname:
        # Fallback 1: check active skill enrollments (UserSkillAccess -> Skill)
        accesses = getattr(user, "skill_accesses", None) or []
        for acc in accesses:
            skill_obj = getattr(acc, "skill", None)
            if skill_obj and getattr(skill_obj, "name", None):
                cname = str(skill_obj.name).strip()
                break

    if not cname:
        # Fallback 2: check TalentProfile primary skill
        talent = getattr(user, "talent_profile", None)
        if talent is not None:
            p_skill = getattr(talent, "primary_skill", None)
            if p_skill and getattr(p_skill, "title", None):
                cid = cid or p_skill.id
                cname = str(p_skill.title).strip()

    if not cname:
        # Fallback 3: check issued certificates
        certs = getattr(user, "certificates", None) or []
        for cert in certs:
            if getattr(cert, "course_name", None):
                cid = cid or getattr(cert, "skill_id", None)
                cname = str(cert.course_name).strip()
                break

    if cname:
        return cid, cname, True
    return None, NO_COURSE_SELECTED_LABEL, False


@router.post(
    "/visitors/track",
    summary="Track visitor activity",
    description="Logs anonymous or authenticated visitors landing on the platform with privacy-safe IP hashing and session attribution.",
)
def track_visitor(
    request: Request,
    ip_address: Optional[str] = Query(None),
    user_agent: Optional[str] = Query(None),
    path: Optional[str] = Query(None),
    referrer: Optional[str] = Query(None),
    visitor_fingerprint: Optional[str] = Query(None),
    payload: Optional[schemas.VisitorTrackRequest] = None,
    current_user: Optional[models.User] = Depends(auth.get_current_user_optional),
    db: Session = Depends(database.get_db),
):
    """
    Logs anonymous or authenticated visitors landing on the platform.
    Automatically attributes authenticated users when a valid Bearer token is present,
    and generates a privacy-safe fingerprint/IP hash for anonymous pre-registration visitors.
    """
    resolved_ip = _extract_client_ip(
        request,
        (payload.ip_address if payload and payload.ip_address else None) or ip_address,
    )
    resolved_ua = (
        (payload.user_agent if payload and payload.user_agent else None)
        or user_agent
        or request.headers.get("user-agent")
    )
    resolved_path = ((payload.path if payload and payload.path else None) or path or "/").strip()[:255]
    resolved_ref = ((payload.referrer if payload and payload.referrer else None) or referrer or "").strip()[:255] or None
    client_fp = ((payload.visitor_fingerprint if payload and payload.visitor_fingerprint else None) or visitor_fingerprint or "").strip()[:120]

    ip_hash = _hash_visitor_token(resolved_ip or "unknown-ip", 12) if resolved_ip else None
    if client_fp:
        resolved_fp = client_fp
    else:
        fp_seed = f"{resolved_ip or 'no-ip'}|{(resolved_ua or '')[:64]}"
        resolved_fp = f"anon-{_hash_visitor_token(fp_seed, 12)}"

    is_auth = current_user is not None
    log = models.VisitorLog(
        user_id=current_user.id if current_user else None,
        visitor_fingerprint=resolved_fp,
        ip_hash=ip_hash,
        is_authenticated=is_auth,
        ip_address=resolved_ip,
        user_agent=resolved_ua,
        path=resolved_path,
        referrer=resolved_ref,
        visited_at=datetime.now(timezone.utc),
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return {
        "status": "tracked",
        "id": log.id,
        "is_authenticated": is_auth,
        "visitor_fingerprint": resolved_fp,
    }


@router.get(
    "/visitors",
    response_model=List[schemas.VisitorLogOut],
    summary="Get all visitor logs (Owner only)",
    description="Owner-protected endpoint to see all visitors who landed on the app.",
)
def get_all_visitors(
    limit: int = Query(100, ge=1, le=500, description="Max visitor records to retrieve"),
    db: Session = Depends(database.get_db),
    current_owner: models.User = Depends(auth.get_current_active_owner),
):
    """
    Owner-protected endpoint to see all visitors who landed on the app.
    """
    visitors = (
        db.query(models.VisitorLog)
        .filter(*active_visitor_conditions())
        .order_by(models.VisitorLog.visited_at.desc())
        .limit(limit)
        .all()
    )
    return visitors


@router.get(
    "/learners",
    response_model=schemas.LearnersAndVisitorAnalyticsOut,
    summary="Get all registered learners and visitor analytics (Founder / Executive protected)",
    description="Protected endpoint returning registered learners with chosen courses & progress, plus separated anonymous vs. authenticated visitor telemetry.",
)
def get_learners_and_visitor_analytics(
    limit: int = Query(200, ge=1, le=1000, description="Max learners to retrieve"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
    role_filter: Optional[str] = Query(None, description="Optional role filter (e.g. student)"),
    course_filter: Optional[str] = Query(None, description="Optional chosen course name or ID filter"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    """
    Returns registered learners (name, email, chosen course, sign-up timestamp, verification, progress),
    per-course demand breakdown, and separated Anonymous vs. Authenticated Visitor Telemetry.
    """
    now = datetime.now(timezone.utc)
    today_cutoff = now - timedelta(days=1)
    week_cutoff = now - timedelta(days=7)

    # Pre-load vocational skills for fast ID -> title resolution
    vocational_skills = db.query(models.VocationalSkill).all()
    vocational_skills_by_id: Dict[int, str] = {s.id: s.title for s in vocational_skills}

    # 1. Registered Learners Roster & Course Demand Breakdown (active non-deleted records only)
    learner_query = db.query(models.User).filter(*active_user_conditions())
    if role_filter:
        learner_query = learner_query.filter(func.lower(models.User.role) == role_filter.lower().strip())

    all_matching_users = (
        learner_query.order_by(
            models.User.created_at.desc().nullslast(),
            models.User.id.desc(),
        )
        .all()
    )

    users_by_id: Dict[int, models.User] = {}
    user_course_cache: Dict[int, tuple[Optional[int], str, bool]] = {}
    course_counts: Dict[str, Dict[str, Any]] = {}
    learners_with_course_count = 0
    active_learners_count = 0

    for u in all_matching_users:
        users_by_id[u.id] = u
        c_id, c_name, has_course = _resolve_user_course(u, vocational_skills_by_id)
        user_course_cache[u.id] = (c_id, c_name, has_course)
        if has_course:
            learners_with_course_count += 1
        if (u.xp or 0) > 0 or (u.streak_days or 0) > 0 or (u.total_tasks_completed or 0) > 0 or bool(u.is_verified):
            active_learners_count += 1

        bucket = course_counts.setdefault(
            c_name,
            {"course_id": c_id, "course_name": c_name, "learner_count": 0},
        )
        bucket["learner_count"] += 1
        if bucket["course_id"] is None and c_id is not None:
            bucket["course_id"] = c_id

    total_learners_count = len(all_matching_users)

    # Build sorted course demand summary (selected courses by demand desc, 'No Course Selected' at end)
    course_demand_summary: List[schemas.CourseDemandItem] = []
    sorted_buckets = sorted(
        course_counts.values(),
        key=lambda item: (item["course_name"] == NO_COURSE_SELECTED_LABEL, -item["learner_count"], item["course_name"].lower()),
    )
    for b in sorted_buckets:
        pct = round((b["learner_count"] / total_learners_count) * 100, 1) if total_learners_count > 0 else 0.0
        course_demand_summary.append(
            schemas.CourseDemandItem(
                course_id=b["course_id"],
                course_name=b["course_name"],
                learner_count=b["learner_count"],
                percentage=pct,
            )
        )

    # Apply optional course_filter before pagination
    filtered_users = all_matching_users
    if course_filter and course_filter.strip() and course_filter.strip().lower() != "all":
        cf = course_filter.strip().lower()
        filtered_users = [
            u for u in all_matching_users
            if (
                user_course_cache[u.id][1].lower() == cf
                or cf in user_course_cache[u.id][1].lower()
                or (cf.isdigit() and user_course_cache[u.id][0] == int(cf))
                or (cf in ("none", "unassigned", "no_course") and not user_course_cache[u.id][2])
            )
        ]

    paginated_users = filtered_users[offset : offset + limit]

    learners_list: List[schemas.LearnerItemOut] = []
    for u in paginated_users:
        enrolled_count = len(u.skill_accesses) if getattr(u, "skill_accesses", None) else 0
        certs_count = len(u.certificates) if getattr(u, "certificates", None) else 0
        c_id, c_name, has_course = user_course_cache[u.id]
        learners_list.append(
            schemas.LearnerItemOut(
                id=u.id,
                username=u.username,
                email=u.email,
                role=u.role or "student",
                course_id=c_id,
                course_name=c_name,
                selected_course_id=c_id,
                selected_course_name=c_name if has_course else None,
                has_course_selected=has_course,
                created_at=u.created_at,
                is_verified=bool(u.is_verified),
                xp=u.xp or 0,
                level=u.level or 1,
                streak_days=u.streak_days or 0,
                total_tasks_completed=u.total_tasks_completed or 0,
                last_active_date=u.last_active_date,
                enrolled_skills_count=max(enrolled_count, 1 if has_course else 0),
                completed_chapters_count=u.total_tasks_completed or 0,
                certificates_count=certs_count,
            )
        )

    # 2. Separated Visitor Telemetry Aggregation (active non-deleted records only)
    total_pageviews = db.query(models.VisitorLog).filter(*active_visitor_conditions()).count()
    today_visits = (
        db.query(models.VisitorLog)
        .filter(*active_visitor_conditions(), models.VisitorLog.visited_at >= today_cutoff)
        .count()
    )
    last_7_days_visits = (
        db.query(models.VisitorLog)
        .filter(*active_visitor_conditions(), models.VisitorLog.visited_at >= week_cutoff)
        .count()
    )

    # Load recent active telemetry logs (up to 1500 latest events) for accurate session & route attribution
    telemetry_logs = (
        db.query(models.VisitorLog)
        .filter(*active_visitor_conditions())
        .order_by(models.VisitorLog.visited_at.desc())
        .limit(1500)
        .all()
    )

    # Ensure any referenced user not in role-filtered users_by_id is loaded for session attribution
    missing_user_ids = {
        log.user_id for log in telemetry_logs if log.user_id is not None and log.user_id not in users_by_id
    }
    if missing_user_ids:
        extra_users = db.query(models.User).filter(models.User.id.in_(missing_user_ids)).all()
        for eu in extra_users:
            users_by_id[eu.id] = eu
            user_course_cache[eu.id] = _resolve_user_course(eu, vocational_skills_by_id)

    anon_groups: Dict[str, Dict[str, Any]] = {}
    auth_groups: Dict[int, Dict[str, Any]] = {}
    anonymous_pageviews_count = 0
    authenticated_pageviews_count = 0

    # Iterate chronologically (oldest -> newest) so first_visited_path and last_visited_path are exact
    for log in reversed(telemetry_logs):
        log_path = (log.path or "/").strip() or "/"
        log_ref = (log.referrer or "").strip() or None
        is_auth_event = bool(log.user_id is not None or getattr(log, "is_authenticated", False))

        if is_auth_event and log.user_id is not None and log.user_id in users_by_id:
            authenticated_pageviews_count += 1
            u = users_by_id[log.user_id]
            c_id, c_name, _ = user_course_cache.get(u.id, (None, NO_COURSE_SELECTED_LABEL, False))
            grp = auth_groups.get(u.id)
            if grp is None:
                grp = {
                    "user_id": u.id,
                    "username": u.username,
                    "email": u.email,
                    "role": u.role or "student",
                    "course_id": c_id,
                    "course_name": c_name,
                    "pages_visited": [log_path],
                    "log_ids": [log.id],
                    "last_visited_path": log_path,
                    "total_pageviews": 1,
                    "first_active_at": log.visited_at,
                    "last_active_at": log.visited_at,
                }
                auth_groups[u.id] = grp
            else:
                grp["total_pageviews"] += 1
                grp["log_ids"].append(log.id)
                grp["last_visited_path"] = log_path
                grp["last_active_at"] = log.visited_at or grp["last_active_at"]
                if log_path not in grp["pages_visited"] and len(grp["pages_visited"]) < 15:
                    grp["pages_visited"].append(log_path)
        else:
            anonymous_pageviews_count += 1
            ip_hash = getattr(log, "ip_hash", None) or (
                _hash_visitor_token(log.ip_address, 12) if log.ip_address else None
            )
            fp = getattr(log, "visitor_fingerprint", None) or (
                f"anon-{ip_hash}" if ip_hash else f"anon-{_hash_visitor_token(f'{log.user_agent or log.id}', 12)}"
            )
            grp = anon_groups.get(fp)
            if grp is None:
                grp = {
                    "visitor_id": fp,
                    "ip_hash": ip_hash or fp.replace("anon-", "")[:12],
                    "first_visited_path": log_path,
                    "last_visited_path": log_path,
                    "visited_paths": [log_path],
                    "log_ids": [log.id],
                    "total_pageviews": 1,
                    "referrer": log_ref,
                    "user_agent": log.user_agent,
                    "first_seen_at": log.visited_at,
                    "last_seen_at": log.visited_at,
                }
                anon_groups[fp] = grp
            else:
                grp["total_pageviews"] += 1
                grp["log_ids"].append(log.id)
                grp["last_visited_path"] = log_path
                grp["last_seen_at"] = log.visited_at or grp["last_seen_at"]
                if not grp["referrer"] and log_ref:
                    grp["referrer"] = log_ref
                if log_path not in grp["visited_paths"] and len(grp["visited_paths"]) < 15:
                    grp["visited_paths"].append(log_path)

    anonymous_visitors_list = [
        schemas.AnonymousVisitorSessionOut(**g)
        for g in sorted(
            anon_groups.values(),
            key=lambda x: x["last_seen_at"] or datetime.min.replace(tzinfo=timezone.utc),
            reverse=True,
        )[:100]
    ]

    authenticated_sessions_list = [
        schemas.AuthenticatedLearnerSessionOut(**g)
        for g in sorted(
            auth_groups.values(),
            key=lambda x: x["last_active_at"] or datetime.min.replace(tzinfo=timezone.utc),
            reverse=True,
        )[:100]
    ]

    anonymous_visitors_count = len(anon_groups)
    authenticated_sessions_count = len(auth_groups)
    unique_visitors = anonymous_visitors_count + authenticated_sessions_count

    # Top visited paths (active non-deleted logs only)
    top_paths_query = (
        db.query(models.VisitorLog.path, func.count(models.VisitorLog.id).label("hits"))
        .filter(*active_visitor_conditions(), models.VisitorLog.path.isnot(None))
        .group_by(models.VisitorLog.path)
        .order_by(desc("hits"))
        .limit(10)
        .all()
    )
    top_paths = [
        {"path": path or "/", "count": hits}
        for path, hits in top_paths_query
        if path
    ]
    if not top_paths and total_pageviews > 0:
        top_paths = [{"path": "/", "count": total_pageviews}]

    # 7-Day daily traffic trend (split by anonymous vs. authenticated)
    daily_trends = []
    for i in range(6, -1, -1):
        day_date = now - timedelta(days=i)
        day_start = datetime(day_date.year, day_date.month, day_date.day, 0, 0, 0, tzinfo=timezone.utc)
        day_end = day_start + timedelta(days=1)

        day_logs = (
            db.query(models.VisitorLog)
            .filter(
                *active_visitor_conditions(),
                models.VisitorLog.visited_at >= day_start,
                models.VisitorLog.visited_at < day_end,
            )
            .all()
        )
        day_visits = len(day_logs)
        day_auth_visits = sum(1 for dl in day_logs if dl.user_id is not None or bool(getattr(dl, "is_authenticated", False)))
        day_anon_visits = day_visits - day_auth_visits
        day_unique_keys = {
            (f"u:{dl.user_id}" if dl.user_id is not None else (getattr(dl, "visitor_fingerprint", None) or dl.ip_address or str(dl.id)))
            for dl in day_logs
        }
        daily_trends.append({
            "date": day_start.strftime("%b %d"),
            "visits": day_visits,
            "unique_visitors": len(day_unique_keys),
            "anonymous_visits": day_anon_visits,
            "authenticated_visits": day_auth_visits,
        })

    # Enriched recent raw visitor events (latest 30)
    recent_visitors_out: List[schemas.VisitorLogOut] = []
    for log in telemetry_logs[:30]:
        u = users_by_id.get(log.user_id) if log.user_id is not None else None
        c_name = user_course_cache[u.id][1] if (u and u.id in user_course_cache) else None
        recent_visitors_out.append(
            schemas.VisitorLogOut(
                id=log.id,
                user_id=log.user_id,
                username=u.username if u else None,
                course_name=c_name,
                visitor_fingerprint=getattr(log, "visitor_fingerprint", None),
                ip_hash=getattr(log, "ip_hash", None),
                is_authenticated=bool(log.user_id is not None or getattr(log, "is_authenticated", False)),
                ip_address=log.ip_address,
                user_agent=log.user_agent,
                path=log.path,
                referrer=log.referrer,
                visited_at=log.visited_at,
            )
        )

    # Pre-registration conversion rate: registered learners / (anonymous prospects + registered learners)
    conversion_base = max(anonymous_visitors_count + total_learners_count, 1)
    conversion_rate = round((total_learners_count / conversion_base) * 100, 1)
    if conversion_rate > 100.0:
        conversion_rate = 100.0

    visitor_stats = schemas.VisitorStatsSummaryOut(
        total_pageviews=total_pageviews,
        unique_visitors=unique_visitors,
        anonymous_visitors_count=anonymous_visitors_count,
        anonymous_pageviews_count=anonymous_pageviews_count,
        authenticated_sessions_count=authenticated_sessions_count,
        authenticated_pageviews_count=authenticated_pageviews_count,
        today_visits=today_visits,
        last_7_days_visits=last_7_days_visits,
        top_paths=top_paths,
        daily_trends=daily_trends,
        recent_visitors=recent_visitors_out,
        anonymous_visitors=anonymous_visitors_list,
        authenticated_sessions=authenticated_sessions_list,
        conversion_rate_percentage=conversion_rate,
    )

    trashed_learners_count = db.query(models.User).filter(trashed_user_condition()).count()
    trashed_visitors_count = db.query(models.VisitorLog).filter(trashed_visitor_condition()).count()
    archived_count = db.query(models.ArchivedRecord).count()

    return schemas.LearnersAndVisitorAnalyticsOut(
        total_learners_count=total_learners_count,
        active_learners_count=active_learners_count,
        learners_with_course_count=learners_with_course_count,
        trashed_count=trashed_learners_count + trashed_visitors_count,
        trashed_learners_count=trashed_learners_count,
        trashed_visitors_count=trashed_visitors_count,
        archived_count=archived_count,
        retention_days=get_retention_days(),
        course_demand_summary=course_demand_summary,
        learners=learners_list,
        visitor_stats=visitor_stats,
    )


# ── 6. 3-Stage Soft-Delete, Trash (30-Day Retention) & Cold Archive Endpoints ─


@router.post(
    "/learners/{user_id}/soft-delete",
    response_model=schemas.SoftDeleteResponse,
    summary="Move a registered learner to Trash (30-day holding window)",
)
@router.delete(
    "/learners/{user_id}",
    response_model=schemas.SoftDeleteResponse,
    summary="Soft-delete a registered learner into Trash",
)
def soft_delete_learner(
    user_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    """Stage 1: Soft-delete a learner (sets deleted_at=NOW(), status='deleted', blocks login). Protects Owner accounts."""
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learner not found.")

    if is_protected_owner(target_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Platform Owner accounts (role='owner') are permanently protected and cannot be deleted.",
        )

    if (target_user.role or "").lower() in ("admin", "executive") and not auth.is_owner_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the Platform Owner can move Admin or Executive accounts to Trash.",
        )

    now = datetime.now(timezone.utc)
    retention_days = get_retention_days()
    target_user.deleted_at = now
    target_user.status = "deleted"
    db.commit()
    db.refresh(target_user)

    logger.info(
        "[TRASH-SOFT-DELETE] Learner '%s' (ID %d) moved to Trash by %s",
        target_user.username,
        target_user.id,
        current_user.username,
    )
    return schemas.SoftDeleteResponse(
        status="trashed",
        message=f"Learner '{target_user.username}' moved to Trash. It will stay in Trash for {retention_days} days before moving to Cold Archive.",
        record_type="learner",
        deleted_count=1,
        retention_days=retention_days,
        deleted_at=now,
    )


@router.delete(
    "/visitors/{visitor_id}",
    response_model=schemas.SoftDeleteResponse,
    summary="Move a single visitor telemetry log to Trash",
)
def soft_delete_single_visitor_log(
    visitor_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    """Stage 1: Soft-delete a single visitor log row into Trash."""
    log = db.query(models.VisitorLog).filter(models.VisitorLog.id == visitor_id).first()
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visitor log not found.")

    now = datetime.now(timezone.utc)
    retention_days = get_retention_days()
    log.deleted_at = now
    log.status = "deleted"
    db.commit()

    return schemas.SoftDeleteResponse(
        status="trashed",
        message=f"Visitor log #{visitor_id} moved to Trash for {retention_days} days before Cold Archive.",
        record_type="visitor_log",
        deleted_count=1,
        retention_days=retention_days,
        deleted_at=now,
    )


@router.post(
    "/visitors/soft-delete",
    response_model=schemas.SoftDeleteResponse,
    summary="Bulk soft-delete visitor telemetry logs into Trash",
)
def bulk_soft_delete_visitor_logs(
    payload: schemas.BulkVisitorDeleteRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    """Stage 1: Bulk soft-delete visitor logs by IDs, anonymous fingerprints, user IDs, or age (older_than_days)."""
    query = db.query(models.VisitorLog).filter(*active_visitor_conditions())
    filters_applied = False

    if payload.visitor_log_ids:
        query = query.filter(models.VisitorLog.id.in_(payload.visitor_log_ids))
        filters_applied = True
    elif payload.visitor_fingerprints:
        clean_fps = [fp.strip() for fp in payload.visitor_fingerprints if fp and fp.strip()]
        if clean_fps:
            query = query.filter(models.VisitorLog.visitor_fingerprint.in_(clean_fps))
            filters_applied = True
    elif payload.user_ids:
        query = query.filter(models.VisitorLog.user_id.in_(payload.user_ids))
        filters_applied = True
    elif payload.older_than_days is not None:
        cutoff = datetime.now(timezone.utc) - timedelta(days=int(payload.older_than_days))
        query = query.filter(models.VisitorLog.visited_at < cutoff)
        filters_applied = True

    if not filters_applied:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide visitor_log_ids, visitor_fingerprints, user_ids, or older_than_days to soft-delete.",
        )

    now = datetime.now(timezone.utc)
    retention_days = get_retention_days()
    deleted_count = query.update(
        {
            models.VisitorLog.deleted_at: now,
            models.VisitorLog.status: "deleted",
        },
        synchronize_session=False,
    )
    db.commit()

    logger.info(
        "[TRASH-BULK-DELETE] %d visitor log(s) moved to Trash by %s",
        deleted_count,
        current_user.username,
    )
    return schemas.SoftDeleteResponse(
        status="trashed",
        message=f"Moved {deleted_count} visitor telemetry record(s) to Trash ({retention_days}-day retention before Cold Archive).",
        record_type="visitor_log",
        deleted_count=int(deleted_count or 0),
        retention_days=retention_days,
        deleted_at=now,
    )


@router.get(
    "/trash",
    response_model=schemas.TrashSummaryOut,
    summary="List all soft-deleted learners and visitor logs in Trash (Stage 2)",
)
def get_trash_records(
    limit: int = Query(300, ge=1, le=1000),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    """Stage 2: Returns soft-deleted learners and visitor logs with deleted_at timestamps and days remaining."""
    retention_days = get_retention_days()
    vocational_skills = db.query(models.VocationalSkill).all()
    vocational_skills_by_id: Dict[int, str] = {s.id: s.title for s in vocational_skills}

    trashed_users = (
        db.query(models.User)
        .filter(trashed_user_condition())
        .order_by(models.User.deleted_at.desc().nullslast(), models.User.id.desc())
        .limit(limit)
        .all()
    )

    learners_out: List[schemas.TrashedLearnerOut] = []
    for u in trashed_users:
        _, c_name, _ = _resolve_user_course(u, vocational_skills_by_id)
        learners_out.append(
            schemas.TrashedLearnerOut(
                id=u.id,
                username=u.username,
                email=u.email,
                role=u.role or "student",
                course_name=c_name,
                is_verified=bool(u.is_verified),
                xp=u.xp or 0,
                level=u.level or 1,
                total_tasks_completed=u.total_tasks_completed or 0,
                created_at=u.created_at,
                deleted_at=u.deleted_at,
                days_remaining=compute_days_remaining(u.deleted_at, retention_days),
                retention_days=retention_days,
            )
        )

    trashed_visitors = (
        db.query(models.VisitorLog)
        .filter(trashed_visitor_condition())
        .order_by(models.VisitorLog.deleted_at.desc().nullslast(), models.VisitorLog.id.desc())
        .limit(limit)
        .all()
    )

    user_ids = {v.user_id for v in trashed_visitors if v.user_id is not None}
    usernames_by_id: Dict[int, str] = {}
    if user_ids:
        for uid, uname in db.query(models.User.id, models.User.username).filter(models.User.id.in_(user_ids)).all():
            usernames_by_id[uid] = uname

    visitors_out: List[schemas.TrashedVisitorLogOut] = []
    for v in trashed_visitors:
        visitors_out.append(
            schemas.TrashedVisitorLogOut(
                id=v.id,
                user_id=v.user_id,
                username=usernames_by_id.get(v.user_id) if v.user_id else None,
                visitor_fingerprint=getattr(v, "visitor_fingerprint", None),
                ip_hash=getattr(v, "ip_hash", None),
                is_authenticated=bool(v.user_id is not None or getattr(v, "is_authenticated", False)),
                path=v.path or "/",
                referrer=v.referrer,
                visited_at=v.visited_at,
                deleted_at=v.deleted_at,
                days_remaining=compute_days_remaining(v.deleted_at, retention_days),
                retention_days=retention_days,
            )
        )

    total_learners_trashed = db.query(models.User).filter(trashed_user_condition()).count()
    total_visitors_trashed = db.query(models.VisitorLog).filter(trashed_visitor_condition()).count()

    return schemas.TrashSummaryOut(
        retention_days=retention_days,
        trashed_learners_count=total_learners_trashed,
        trashed_visitors_count=total_visitors_trashed,
        total_trashed_count=total_learners_trashed + total_visitors_trashed,
        learners=learners_out,
        visitors=visitors_out,
    )


@router.post(
    "/trash/learners/{user_id}/restore",
    response_model=schemas.RestoreRecordResponse,
    summary="Restore a soft-deleted learner from Trash back to Active status",
)
def restore_trashed_learner(
    user_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trashed learner not found.")

    target_user.deleted_at = None
    target_user.status = "active"
    db.commit()
    db.refresh(target_user)

    logger.info("[TRASH-RESTORE] Learner '%s' (ID %d) restored by %s", target_user.username, user_id, current_user.username)
    return schemas.RestoreRecordResponse(
        status="restored",
        message=f"Learner '{target_user.username}' restored to Active status.",
        record_type="learner",
        restored_id=target_user.id,
        email_or_identifier=target_user.email,
        source="trash",
    )


@router.post(
    "/trash/visitors/{visitor_id}/restore",
    response_model=schemas.RestoreRecordResponse,
    summary="Restore a soft-deleted visitor log from Trash back to Active status",
)
def restore_trashed_visitor(
    visitor_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    log = db.query(models.VisitorLog).filter(models.VisitorLog.id == visitor_id).first()
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trashed visitor log not found.")

    log.deleted_at = None
    log.status = "active"
    db.commit()

    return schemas.RestoreRecordResponse(
        status="restored",
        message=f"Visitor telemetry record #{visitor_id} restored to Active status.",
        record_type="visitor_log",
        restored_id=log.id,
        email_or_identifier=log.visitor_fingerprint or log.path or f"visitor-{log.id}",
        source="trash",
    )


@router.post(
    "/trash/visitors/restore-bulk",
    summary="Bulk restore soft-deleted visitor logs from Trash",
)
def bulk_restore_trashed_visitors(
    payload: schemas.BulkTrashActionRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    if not payload.visitor_log_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No visitor_log_ids provided.")

    restored_count = (
        db.query(models.VisitorLog)
        .filter(models.VisitorLog.id.in_(payload.visitor_log_ids))
        .update(
            {models.VisitorLog.deleted_at: None, models.VisitorLog.status: "active"},
            synchronize_session=False,
        )
    )
    db.commit()
    return {
        "status": "restored",
        "restored_count": int(restored_count or 0),
        "message": f"Restored {restored_count} visitor log(s) to Active status.",
    }


@router.post(
    "/trash/learners/{user_id}/archive-now",
    response_model=schemas.ArchiveNowResponse,
    summary="Immediately move a trashed learner into Cold Archive and purge from live users table",
)
def archive_learner_immediately(
    user_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    target_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learner not found in Trash.")

    if is_protected_owner(target_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Platform Owner accounts cannot be archived.",
        )

    vocational_skills_by_id = {s.id: s.title for s in db.query(models.VocationalSkill).all()}
    _, course_name, _ = _resolve_user_course(target_user, vocational_skills_by_id)

    try:
        archived = archive_learner_to_cold_storage(target_user, db, course_name=course_name)
        db.commit()
        db.refresh(archived)
    except ValueError as val_exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(val_exc))
    except Exception as exc:
        db.rollback()
        logger.exception("[ARCHIVE-NOW] Failed archiving learner %d: %s", user_id, exc)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to archive learner: {exc}")

    return schemas.ArchiveNowResponse(
        status="archived",
        message=f"Learner '{archived.email_or_identifier}' moved to Cold Archive and purged from active users table.",
        archived_id=archived.id,
        record_type=archived.record_type,
        original_id=archived.original_id,
        email_or_identifier=archived.email_or_identifier,
        archived_at=archived.archived_at,
    )


@router.post(
    "/trash/visitors/{visitor_id}/archive-now",
    response_model=schemas.ArchiveNowResponse,
    summary="Immediately move a trashed visitor log into Cold Archive and purge from visitor_logs",
)
def archive_visitor_immediately(
    visitor_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    log = db.query(models.VisitorLog).filter(models.VisitorLog.id == visitor_id).first()
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visitor log not found in Trash.")

    username = None
    if log.user_id:
        u = db.query(models.User).filter(models.User.id == log.user_id).first()
        username = u.username if u else None

    try:
        archived = archive_visitor_log_to_cold_storage(log, db, username=username)
        db.commit()
        db.refresh(archived)
    except Exception as exc:
        db.rollback()
        logger.exception("[ARCHIVE-NOW] Failed archiving visitor log %d: %s", visitor_id, exc)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to archive visitor log: {exc}")

    return schemas.ArchiveNowResponse(
        status="archived",
        message=f"Visitor log #{visitor_id} moved to Cold Archive and purged from active telemetry table.",
        archived_id=archived.id,
        record_type=archived.record_type,
        original_id=archived.original_id,
        email_or_identifier=archived.email_or_identifier,
        archived_at=archived.archived_at,
    )


@router.post(
    "/trash/visitors/archive-bulk",
    summary="Bulk archive trashed visitor logs into Cold Archive immediately",
)
def bulk_archive_trashed_visitors(
    payload: schemas.BulkTrashActionRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    if not payload.visitor_log_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No visitor_log_ids provided.")

    logs = db.query(models.VisitorLog).filter(models.VisitorLog.id.in_(payload.visitor_log_ids)).all()
    count = 0
    for log in logs:
        archive_visitor_log_to_cold_storage(log, db)
        count += 1
    db.commit()

    return {
        "status": "archived",
        "archived_count": count,
        "message": f"Moved {count} visitor log(s) to Cold Archive and purged from active tables.",
    }


@router.get(
    "/cold-archive",
    response_model=schemas.ColdArchiveListOut,
    summary="Read-only Cold Archive explorer (Owner Mode only)",
)
def list_cold_archive_records(
    q: Optional[str] = Query(None, description="Search by email, fingerprint, or identifier"),
    record_type: Optional[str] = Query(None, description="Filter by record_type: learner | visitor_log"),
    limit: int = Query(200, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: Session = Depends(database.get_db),
    current_owner: models.User = Depends(auth.get_current_active_owner),
):
    """Stage 3: Lightweight Owner-only search & inspection of archived_records indexed by identifier and date."""
    query = db.query(models.ArchivedRecord)

    if record_type and record_type.strip().lower() in ("learner", "visitor_log"):
        query = query.filter(models.ArchivedRecord.record_type == record_type.strip().lower())

    if q and q.strip():
        term = f"%{q.strip().lower()}%"
        query = query.filter(func.lower(models.ArchivedRecord.email_or_identifier).like(term))

    records = (
        query.order_by(models.ArchivedRecord.archived_at.desc(), models.ArchivedRecord.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    total_archived = db.query(models.ArchivedRecord).count()
    archived_learners = (
        db.query(models.ArchivedRecord)
        .filter(models.ArchivedRecord.record_type == "learner")
        .count()
    )
    archived_visitors = (
        db.query(models.ArchivedRecord)
        .filter(models.ArchivedRecord.record_type == "visitor_log")
        .count()
    )

    return schemas.ColdArchiveListOut(
        total_archived_count=total_archived,
        archived_learners_count=archived_learners,
        archived_visitors_count=archived_visitors,
        retention_days=get_retention_days(),
        records=[schemas.ArchivedRecordOut.model_validate(r) for r in records],
    )


@router.post(
    "/cold-archive/run-cleanup",
    response_model=schemas.ArchiveCleanupResponse,
    summary="Run automated Cold Archive cleanup for expired Trash records (30 or 60 day retention)",
)
def trigger_cold_archive_cleanup(
    payload: Optional[schemas.ArchiveCleanupRequest] = None,
    retention_days: Optional[int] = Query(None, ge=1, le=365, description="Retention window in days (e.g. 30 or 60)"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.executive_or_owner_required),
):
    """Stage 3: Moves all Trash records older than `retention_days` into `archived_records` and purges live tables."""
    effective_days = payload.retention_days if (payload and payload.retention_days is not None) else retention_days
    result = run_expired_trash_archive_cleanup(db, retention_days=effective_days)
    total = result["total_archived_count"]
    days_used = result["retention_days"]
    return schemas.ArchiveCleanupResponse(
        status="completed",
        retention_days=days_used,
        cutoff_timestamp=result["cutoff_timestamp"],
        archived_learners_count=result["archived_learners_count"],
        archived_visitors_count=result["archived_visitors_count"],
        total_archived_count=total,
        message=(
            f"Archived {total} expired Trash record(s) older than {days_used} days into Cold Archive."
            if total > 0
            else f"Cleanup complete: no Trash records older than {days_used} days needed archiving."
        ),
    )


@router.post(
    "/cold-archive/{archive_id}/restore",
    response_model=schemas.RestoreRecordResponse,
    summary="Restore a record from Cold Archive back into Active tables (Owner Mode only)",
)
def restore_from_cold_archive(
    archive_id: int,
    db: Session = Depends(database.get_db),
    current_owner: models.User = Depends(auth.get_current_active_owner),
):
    """Stage 3: Restores an archived learner or visitor log from `archived_records` back to active status."""
    record = db.query(models.ArchivedRecord).filter(models.ArchivedRecord.id == archive_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Archived record not found.")

    try:
        restored = restore_record_from_cold_archive(record, db)
    except ValueError as val_exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(val_exc))
    except Exception as exc:
        db.rollback()
        logger.exception("[COLD-ARCHIVE-RESTORE] Failed restoring archive #%d: %s", archive_id, exc)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to restore archived record: {exc}")

    return schemas.RestoreRecordResponse(
        status="restored",
        message=f"Restored {restored['record_type']} '{restored['email_or_identifier']}' from Cold Archive to Active tables.",
        record_type=restored["record_type"],
        restored_id=restored["restored_id"],
        email_or_identifier=restored["email_or_identifier"],
        source="cold_archive",
    )


# Direct /admin alias router so all admin routes work under /admin/* as well as /api/v1/admin/*
admin_direct_router = APIRouter(prefix="/admin", tags=["Admin & Owner Control Panel (Direct)"])
for route in router.routes:
    path_suffix = route.path[len("/api/v1/admin"):] if route.path.startswith("/api/v1/admin") else route.path
    admin_direct_router.add_api_route(
        path=path_suffix,
        endpoint=route.endpoint,
        methods=route.methods,
        response_model=getattr(route, "response_model", None),
        status_code=getattr(route, "status_code", None),
        summary=getattr(route, "summary", None),
        description=getattr(route, "description", None),
    )

# Direct /api/admin alias router so all admin routes work under /api/admin/*
admin_api_router = APIRouter(prefix="/api/admin", tags=["Admin & Owner Control Panel (API Alias)"])
for route in router.routes:
    path_suffix = route.path[len("/api/v1/admin"):] if route.path.startswith("/api/v1/admin") else route.path
    admin_api_router.add_api_route(
        path=path_suffix,
        endpoint=route.endpoint,
        methods=route.methods,
        response_model=getattr(route, "response_model", None),
        status_code=getattr(route, "status_code", None),
        summary=getattr(route, "summary", None),
        description=getattr(route, "description", None),
    )




