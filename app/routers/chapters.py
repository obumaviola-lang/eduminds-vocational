"""
chapters.py — CRUD endpoints for VideoChapter and ChecklistItem.
Admins manage chapters; students read them.
"""
import json
import logging
import re
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import auth, database, models, schemas
from app.services.video_transcoder import normalize_youtube_embed_url

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/chapters", tags=["chapters"])


def _sanitize_reading_material(raw: Optional[str]) -> Optional[str]:
    """Remove legacy Naira pricing sentences (e.g. ₦3,500–₦7,000) from stored reading material."""
    if not raw:
        return raw
    cleaned = re.sub(
        r"In Yenagoa\s*\([^)]*\),?\s*salons displaying visible hospital-grade sanitation command\s*₦[\d,]+(?:\s*[–-]\s*₦?[\d,]+)?\s*per executive haircut\.?",
        "Consistent 10-minute Barbicide immersion, 0.2mm blade clearance calibration, and dry corrosion-free tool storage protect client scalp health and preserve clipper motor longevity in humid coastal workshops.",
        raw,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"[^.!?\n]*₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?[^.!?\n]*[.!?]?",
        "",
        cleaned,
    )
    return cleaned.strip()


def _strip_markdown_for_transcript(raw: str) -> str:
    """Strip raw Markdown tokens (##, ###, - **, **, >) and collapse whitespace for clean transcript cues."""
    if not raw:
        return ""
    text = _sanitize_reading_material(raw) or ""
    # Remove heading lines that simply repeat the week title
    lines = []
    for line in text.splitlines():
        s = line.strip()
        if not s:
            continue
        # Remove leading markdown symbols
        s = re.sub(r"^#{1,6}\s*", "", s)
        s = re.sub(r"^>\s*", "", s)
        s = re.sub(r"^[-*•]\s+", "", s)
        s = re.sub(r"^\d+\.\s+", "", s)
        s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s)
        s = re.sub(r"\*([^*]+)\*", r"\1", s)
        s = re.sub(r"`([^`]+)`", r"\1", s)
        s = s.strip()
        if s and not re.match(r"^week\s+\d+\s*:", s, flags=re.IGNORECASE):
            lines.append(s)
    combined = " ".join(lines)
    combined = re.sub(r"#{2,6}\s*", "", combined)
    combined = re.sub(r"\s+-\s+\*\*", " ", combined)
    combined = re.sub(r"\*\*([^*]+)\*\*", r"\1", combined)
    combined = re.sub(r"\s+", " ", combined).strip()
    return combined


def _clean_chapter_base_title(title: Optional[str]) -> str:
    """Collapse repeated '— Video 2 — Video 2' suffixes on chapter titles."""
    if not title:
        return "Vocational Practical Training"
    # If there are multiple '— Video N' suffixes, keep only the last one or strip for base topic
    cleaned = re.sub(r"(\s*[—–-]\s*(?:Video|Part)\s*\d+)+$", "", title.strip(), flags=re.IGNORECASE)
    return cleaned.strip() or title.strip()


def _resolve_chapter_transcript(ch: models.VideoChapter) -> List[schemas.TranscriptSegmentOut]:
    """Safely adapt chapter transcript cues without failing on missing or mismatched optional fields."""
    if ch.transcript_json:
        raw_items = ch.transcript_json
        if isinstance(raw_items, str):
            try:
                raw_items = json.loads(raw_items)
            except Exception:
                raw_items = None
        if isinstance(raw_items, list) and len(raw_items) > 0:
            parsed: List[schemas.TranscriptSegmentOut] = []
            for idx, seg in enumerate(raw_items, 1):
                if isinstance(seg, dict):
                    seg_id = str(seg.get("id") or seg.get("_id") or f"seg-{ch.id}-{idx}")
                    try:
                        s_sec = float(seg.get("startSec") or seg.get("start") or seg.get("start_time") or seg.get("startTime") or 0.0)
                    except (ValueError, TypeError):
                        s_sec = 0.0
                    try:
                        e_sec = float(seg.get("endSec") or seg.get("end") or seg.get("end_time") or seg.get("endTime") or (s_sec + 45.0))
                    except (ValueError, TypeError):
                        e_sec = s_sec + 45.0
                    text_val = _strip_markdown_for_transcript(
                        str(seg.get("text") or seg.get("cue") or seg.get("content") or seg.get("label") or "")
                    )
                    parsed.append(schemas.TranscriptSegmentOut(id=seg_id, startSec=s_sec, endSec=e_sec, text=text_val))
                elif isinstance(seg, str) and seg.strip():
                    parsed.append(
                        schemas.TranscriptSegmentOut(
                            id=f"seg-{ch.id}-{idx}",
                            startSec=float((idx - 1) * 30),
                            endSec=float(idx * 30),
                            text=_strip_markdown_for_transcript(seg.strip()),
                        )
                    )
            if parsed:
                return parsed

    # Default contextual interactive transcript segments based on clean chapter title and markdown-stripped reading material
    base_time = float(ch.start_time or 0.0)
    topic = _clean_chapter_base_title(ch.title)
    clean_reading = _strip_markdown_for_transcript(ch.reading_material or "")
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", clean_reading) if len(s.strip()) > 15]
    first_sentence = sentences[0].rstrip(".") if sentences else f"Welcome to {topic} workshop session"

    return [
        schemas.TranscriptSegmentOut(
            id=f"seg-{ch.id}-1",
            startSec=base_time,
            endSec=base_time + 45.0,
            text=f"Instructor Introduction: Overview of {topic} and required workshop safety protocols.",
        ),
        schemas.TranscriptSegmentOut(
            id=f"seg-{ch.id}-2",
            startSec=base_time + 45.0,
            endSec=base_time + 110.0,
            text=f"Key Demonstration: {first_sentence}. Pay close attention to tool alignment and measurement.",
        ),
        schemas.TranscriptSegmentOut(
            id=f"seg-{ch.id}-3",
            startSec=base_time + 110.0,
            endSec=base_time + 180.0,
            text="Field Practice & Quality Inspection: Verify all checklist criteria before power-up or handover.",
        ),
    ]


def _resolve_chapter_resources(ch: models.VideoChapter) -> List[schemas.MediaResourceOut]:
    """Safely adapt workshop media resources without throwing validation errors."""
    if ch.resources_json:
        raw_res = ch.resources_json
        if isinstance(raw_res, str):
            try:
                raw_res = json.loads(raw_res)
            except Exception:
                raw_res = None
        if isinstance(raw_res, list) and len(raw_res) > 0:
            parsed: List[schemas.MediaResourceOut] = []
            for idx, res in enumerate(raw_res, 1):
                if isinstance(res, dict):
                    title_val = str(res.get("title") or res.get("name") or res.get("label") or f"Resource {idx}")
                    url_val = str(res.get("url") or res.get("link") or res.get("file_url") or "")
                    type_val = str(res.get("type") or "guide")
                    size_val = res.get("size_kb") or res.get("size")
                    try:
                        size_val = int(size_val) if size_val is not None else None
                    except (ValueError, TypeError):
                        size_val = None
                    parsed.append(schemas.MediaResourceOut(title=title_val, url=url_val, type=type_val, size_kb=size_val))
                elif isinstance(res, str) and res.strip():
                    parsed.append(schemas.MediaResourceOut(title=f"Resource {idx}", url=res.strip(), type="guide", size_kb=None))
            if parsed:
                return parsed

    # Default practical workshop resources
    skill_title = ch.skill.title if ch.skill else "Vocational Track"
    week_num = ch.week_number or 1
    skill_id = ch.vocational_skill_id or 1
    return [
        schemas.MediaResourceOut(
            title=f"{skill_title} - Week {week_num} Standard Operating Guide",
            url=f"/api/v1/handbook/{skill_id}/pdf?week={week_num}",
            type="pdf",
            size_kb=245,
        ),
        schemas.MediaResourceOut(
            title=f"Workshop Technical Schematic: {ch.title or 'Practical Blueprint'}",
            url=f"/static/schematics/skill_{skill_id}_week_{week_num}.svg",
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
    """Build a complete, resilient VideoChapterOut response model."""
    chk_items = [
        schemas.ChecklistItemOut(
            id=item.id,
            chapter_id=item.chapter_id,
            text=item.text,
            order_index=item.order_index,
            is_checked=(item.id in checked_checklist_ids),
        )
        for item in sorted(ch.checklist_items or [], key=lambda x: getattr(x, "order_index", 0) or 0)
    ]

    skill_title = (ch.skill.title if ch.skill else "").lower()
    raw_video = (ch.youtube_url or ch.video_url or ch.stream_url or "").strip()
    is_placeholder = raw_video in ("", "/uploads/sample_video.mp4", "https://www.youtube.com/watch?v=TFOutBiXvFI")
    ch_youtube = (
        None
        if is_placeholder
        else (ch.youtube_url or (ch.video_url if ch.video_url and "youtu" in ch.video_url else None))
    )
    ch_embed = (
        None
        if is_placeholder
        else (ch.embed_url or normalize_youtube_embed_url(raw_video or ch_youtube))
    )
    effective_video = "" if is_placeholder else (ch.video_url or ch_embed or ch_youtube or "")
    effective_stream = "" if is_placeholder else (ch.stream_url or effective_video)

    # Collapse any duplicate '— Video 2 — Video 2' suffix to a single suffix
    raw_title = (ch.title or f"Chapter {ch.id}").strip()
    deduped_title = re.sub(
        r"(\s*[—–-]\s*(?:Video|Part)\s*(\d+))(?:\s*[—–-]\s*(?:Video|Part)\s*\d+)+$",
        r" — Video \2",
        raw_title,
        flags=re.IGNORECASE,
    )

    return schemas.VideoChapterOut(
        id=ch.id,
        vocational_skill_id=ch.vocational_skill_id,
        title=deduped_title,
        week_number=ch.week_number or 1,
        video_url=effective_video,
        stream_url=effective_stream,
        youtube_url=ch_youtube,
        embed_url=ch_embed,
        thumbnail_url=ch.thumbnail_url or f"/static/thumbnails/ch_{ch.id}.jpg",
        duration_seconds=ch.duration_seconds or 180.0,
        reading_material=_sanitize_reading_material(ch.reading_material),
        sop=ch.sop,
        diagram_url=ch.diagram_url,
        quiz_json=ch.quiz_json,
        quiz_questions=ch.quiz_json,
        start_time=ch.start_time or 0.0,
        order_index=ch.order_index or 0,
        is_completed=(ch.id in completed_ids),
        checklist_items=chk_items,
        transcript=_resolve_chapter_transcript(ch),
        resources=_resolve_chapter_resources(ch),
    )


@router.get("/{skill_id}", response_model=List[schemas.VideoChapterOut])
def list_chapters(
    skill_id: int,
    week_number: Optional[int] = Query(None, description="Optional week_number filter (1-8) for strict week isolation"),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Return chapters for a vocational skill (optionally filtered strictly by week_number) sorted by week_number ASC, order_index ASC, id ASC."""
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

    query = db.query(models.VideoChapter).filter(models.VideoChapter.vocational_skill_id == skill_id)
    if week_number is not None:
        query = query.filter(models.VideoChapter.week_number == week_number)

    chapters = (
        query.order_by(
            models.VideoChapter.week_number.asc(),
            models.VideoChapter.order_index.asc(),
            models.VideoChapter.id.asc(),
        )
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
    from app.routers.course_videos_admin import resolve_course_skill

    effective_skill_id = payload.vocational_skill_id or payload.course_id or payload.skill_id
    skill = None
    if effective_skill_id:
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == effective_skill_id).first()
        if not skill:
            skill = resolve_course_skill(str(effective_skill_id), db)

    if not skill:
        skill = db.query(models.VocationalSkill).first()
        if not skill:
            skill = resolve_course_skill("barbing", db)

    raw_video = payload.youtube_url or payload.video_url or payload.stream_url or ""
    effective_youtube = payload.youtube_url or (raw_video if "youtu" in raw_video else None)
    effective_embed = payload.embed_url or normalize_youtube_embed_url(raw_video) or raw_video

    chapter = models.VideoChapter(
        vocational_skill_id=skill.id,
        title=(payload.title or "Practical Workshop Module").strip(),
        week_number=payload.week_number or 1,
        video_url=effective_embed or raw_video,
        stream_url=effective_embed or raw_video,
        youtube_url=effective_youtube,
        embed_url=effective_embed or raw_video,
        thumbnail_url=payload.thumbnail_url,
        duration_seconds=float(payload.duration_seconds or 180.0),
        reading_material=payload.reading_material,
        sop=payload.sop,
        diagram_url=payload.diagram_url,
        quiz_json=(payload.quiz_json or payload.quiz_questions) if isinstance(payload.quiz_json or payload.quiz_questions, (list, dict)) else None,
        start_time=float(payload.start_time or 0.0),
        order_index=int(payload.order_index or 0),
        transcript_json=payload.transcript_json if isinstance(payload.transcript_json, (list, dict)) else None,
        resources_json=payload.resources_json if isinstance(payload.resources_json, (list, dict)) else None,
    )
    db.add(chapter)
    db.flush()

    # Handle checklist items gracefully
    if payload.checklist_items:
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
                    db.add(models.ChecklistItem(chapter_id=chapter.id, text=text_val, order_index=ord_idx))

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
    chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    if payload.title is not None:
        chapter.title = payload.title.strip()
    if payload.week_number is not None:
        chapter.week_number = payload.week_number

    raw_video = payload.youtube_url or payload.video_url or payload.stream_url
    if raw_video is not None:
        clean_embed = normalize_youtube_embed_url(raw_video) or raw_video
        chapter.video_url = clean_embed
        chapter.stream_url = clean_embed
        chapter.embed_url = clean_embed
        chapter.youtube_url = payload.youtube_url or raw_video

    if payload.embed_url is not None:
        chapter.embed_url = payload.embed_url
    if payload.thumbnail_url is not None:
        chapter.thumbnail_url = payload.thumbnail_url
    if payload.duration_seconds is not None:
        chapter.duration_seconds = float(payload.duration_seconds)
    if payload.reading_material is not None:
        chapter.reading_material = payload.reading_material
    if payload.sop is not None:
        chapter.sop = payload.sop
    if payload.diagram_url is not None:
        chapter.diagram_url = payload.diagram_url
    if payload.quiz_json is not None or payload.quiz_questions is not None:
        quiz_data = payload.quiz_json or payload.quiz_questions
        chapter.quiz_json = quiz_data if isinstance(quiz_data, (list, dict)) else None
    if payload.start_time is not None:
        chapter.start_time = float(payload.start_time)
    if payload.order_index is not None:
        chapter.order_index = int(payload.order_index)
    if payload.transcript_json is not None:
        chapter.transcript_json = payload.transcript_json if isinstance(payload.transcript_json, (list, dict)) else None
    if payload.resources_json is not None:
        chapter.resources_json = payload.resources_json if isinstance(payload.resources_json, (list, dict)) else None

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
                    db.add(models.ChecklistItem(chapter_id=chapter.id, text=text_val, order_index=ord_idx))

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

