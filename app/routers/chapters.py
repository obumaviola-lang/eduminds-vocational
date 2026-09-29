"""
chapters.py — CRUD endpoints for VideoChapter and ChecklistItem.
Admins manage chapters; students read them.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app import auth, database, models, schemas

router = APIRouter(prefix="/api/v1/chapters", tags=["chapters"])


def _resolve_chapter_transcript(ch: models.VideoChapter) -> List[schemas.TranscriptSegmentOut]:
    if ch.transcript_json and isinstance(ch.transcript_json, list):
        return [schemas.TranscriptSegmentOut(**seg) for seg in ch.transcript_json]
    
    # Generate contextual interactive transcript segments based on chapter title and reading material
    base_time = float(ch.start_time or 0.0)
    topic = ch.title or "Vocational Practical Training"
    reading = ch.reading_material or ""
    first_sentence = reading.split(".")[0].strip() if reading else f"Welcome to {topic} workshop session"
    
    return [
        schemas.TranscriptSegmentOut(
            id=f"seg-{ch.id}-1",
            startSec=base_time,
            endSec=base_time + 45.0,
            text=f"Instructor Introduction: Overview of {topic} and required workshop safety protocols."
        ),
        schemas.TranscriptSegmentOut(
            id=f"seg-{ch.id}-2",
            startSec=base_time + 45.0,
            endSec=base_time + 110.0,
            text=f"Key Demonstration: {first_sentence}. Pay close attention to tool alignment and measurement."
        ),
        schemas.TranscriptSegmentOut(
            id=f"seg-{ch.id}-3",
            startSec=base_time + 110.0,
            endSec=base_time + 180.0,
            text="Field Practice & Quality Inspection: Verify all checklist criteria before power-up or handover."
        ),
    ]


def _resolve_chapter_resources(ch: models.VideoChapter) -> List[schemas.MediaResourceOut]:
    if ch.resources_json and isinstance(ch.resources_json, list):
        return [schemas.MediaResourceOut(**res) for res in ch.resources_json]

    # Generate practical workshop resources
    skill_title = ch.skill.title if ch.skill else "Vocational Track"
    week_num = ch.week_number or 1
    return [
        schemas.MediaResourceOut(
            title=f"{skill_title} - Week {week_num} Standard Operating Guide",
            url=f"/api/v1/handbook/{ch.vocational_skill_id}/pdf?week={week_num}",
            type="pdf",
            size_kb=245,
        ),
        schemas.MediaResourceOut(
            title=f"Workshop Technical Schematic: {ch.title}",
            url=f"/static/schematics/skill_{ch.vocational_skill_id}_week_{week_num}.svg",
            type="diagram",
            size_kb=85,
        ),
        schemas.MediaResourceOut(
            title="Practical Safety & PPE Checklist (Bayelsa Standards)",
            url=f"/static/checklists/safety_standard_w{week_num}.pdf",
            type="guide",
            size_kb=110,
        ),
    ]


def _build_chapter_out(
    ch: models.VideoChapter,
    completed_ids: set,
    checked_checklist_ids: set,
) -> schemas.VideoChapterOut:
    from app.services.video_transcoder import normalize_youtube_embed_url

    chk_items = [
        schemas.ChecklistItemOut(
            id=item.id,
            chapter_id=item.chapter_id,
            text=item.text,
            order_index=item.order_index,
            is_checked=(item.id in checked_checklist_ids),
        )
        for item in sorted(ch.checklist_items, key=lambda x: x.order_index)
    ]

    skill_title = (ch.skill.title if ch.skill else "").lower()
    is_barbing_w1 = "barbing" in skill_title and ch.week_number == 1
    ch_youtube = ch.youtube_url or (ch.video_url if ch.video_url and "youtu" in ch.video_url else None) or ("https://youtu.be/Cn0gMCt5814" if is_barbing_w1 else None)
    ch_embed = ch.embed_url or normalize_youtube_embed_url(ch.video_url or ch_youtube) or ("https://www.youtube.com/embed/Cn0gMCt5814" if is_barbing_w1 else None)

    return schemas.VideoChapterOut(
        id=ch.id,
        vocational_skill_id=ch.vocational_skill_id,
        title=ch.title,
        week_number=ch.week_number,
        video_url=ch.video_url,
        stream_url=ch.stream_url or ch.video_url,
        youtube_url=ch_youtube,
        embed_url=ch_embed,
        thumbnail_url=ch.thumbnail_url or f"/static/thumbnails/ch_{ch.id}.jpg",
        duration_seconds=ch.duration_seconds or 180.0,
        reading_material=ch.reading_material,
        sop=ch.sop,
        diagram_url=ch.diagram_url,
        start_time=ch.start_time,
        order_index=ch.order_index,
        is_completed=(ch.id in completed_ids),
        checklist_items=chk_items,
        transcript=_resolve_chapter_transcript(ch),
        resources=_resolve_chapter_resources(ch),
    )


@router.get("/{skill_id}", response_model=List[schemas.VideoChapterOut])
def list_chapters(
    skill_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Return all chapters for a vocational skill with rich media metadata and student's live completion status."""
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")

    completed_chapter_ids = {
        p.chapter_id
        for p in db.query(models.StudentChapterProgress)
        .filter(
            models.StudentChapterProgress.user_id == current_user.id,
            models.StudentChapterProgress.is_completed == True,
        )
        .all()
    }
    checked_checklist_ids = {
        c.checklist_item_id
        for c in db.query(models.StudentChecklistProgress)
        .filter(
            models.StudentChecklistProgress.user_id == current_user.id,
            models.StudentChecklistProgress.is_checked == True,
        )
        .all()
    }

    chapters = (
        db.query(models.VideoChapter)
        .filter(models.VideoChapter.vocational_skill_id == skill_id)
        .order_by(models.VideoChapter.order_index)
        .all()
    )

    return [
        _build_chapter_out(ch, completed_chapter_ids, checked_checklist_ids)
        for ch in chapters
    ]


@router.post("/", response_model=schemas.VideoChapterOut, status_code=201)
def create_chapter(
    payload: schemas.VideoChapterCreate,
    admin: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Create a new chapter with optional checklist items. Admin only."""
    from app.services.video_transcoder import normalize_youtube_embed_url

    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == payload.vocational_skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")

    effective_youtube = payload.youtube_url or (payload.video_url if (payload.video_url and "youtu" in payload.video_url) else None)
    effective_embed = payload.embed_url or normalize_youtube_embed_url(effective_youtube)

    chapter = models.VideoChapter(
        vocational_skill_id=payload.vocational_skill_id,
        title=payload.title,
        week_number=payload.week_number,
        video_url=payload.video_url,
        stream_url=payload.stream_url or payload.video_url,
        youtube_url=effective_youtube,
        embed_url=effective_embed,
        thumbnail_url=payload.thumbnail_url,
        duration_seconds=payload.duration_seconds or 0.0,
        reading_material=payload.reading_material,
        sop=payload.sop,
        diagram_url=payload.diagram_url,
        start_time=payload.start_time,
        order_index=payload.order_index,
    )
    db.add(chapter)
    db.flush()

    for item in payload.checklist_items:
        db.add(models.ChecklistItem(chapter_id=chapter.id, text=item.text, order_index=item.order_index))

    db.commit()
    db.refresh(chapter)
    return _build_chapter_out(chapter, set(), set())


@router.put("/{chapter_id}", response_model=schemas.VideoChapterOut)
def update_chapter(
    chapter_id: int,
    payload: schemas.VideoChapterUpdate,
    admin: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Update chapter metadata. Admin only."""
    from app.services.video_transcoder import normalize_youtube_embed_url

    chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    if payload.title is not None:
        chapter.title = payload.title
    if payload.week_number is not None:
        chapter.week_number = payload.week_number
    if payload.video_url is not None:
        chapter.video_url = payload.video_url
    if payload.stream_url is not None:
        chapter.stream_url = payload.stream_url
    if payload.youtube_url is not None:
        chapter.youtube_url = payload.youtube_url
        chapter.embed_url = normalize_youtube_embed_url(payload.youtube_url)
    if payload.embed_url is not None:
        chapter.embed_url = payload.embed_url
    if payload.thumbnail_url is not None:
        chapter.thumbnail_url = payload.thumbnail_url
    if payload.duration_seconds is not None:
        chapter.duration_seconds = payload.duration_seconds
    if payload.reading_material is not None:
        chapter.reading_material = payload.reading_material
    if payload.sop is not None:
        chapter.sop = payload.sop
    if payload.diagram_url is not None:
        chapter.diagram_url = payload.diagram_url
    if payload.start_time is not None:
        chapter.start_time = payload.start_time
    if payload.order_index is not None:
        chapter.order_index = payload.order_index

    db.commit()
    db.refresh(chapter)
    return _build_chapter_out(chapter, set(), set())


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
