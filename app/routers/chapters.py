"""
chapters.py — CRUD endpoints for VideoChapter and ChecklistItem.
Admins manage chapters; students read them.
"""
import json
import logging
import re
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app import auth, database, models, schemas
from app.services.curriculum_progress import assert_week_unlocked, normalize_track_slug
from app.services.video_transcoder import normalize_youtube_embed_url

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/chapters", tags=["chapters"])


def _sanitize_reading_material(raw: Optional[str]) -> Optional[str]:
    """Remove legacy Naira pricing sentences (e.g. ₦3,500–₦7,000), pricing headings, and raw Markdown symbols from stored reading material."""
    if not raw:
        return raw
    cleaned = re.sub(
        r"In Yenagoa\s*\([^)]*\),?\s*salons displaying visible hospital-grade sanitation command\s*₦[\d,]+(?:\s*[–-]\s*₦?[\d,]+)?\s*per executive haircut\.?",
        "Consistent 10-minute Barbicide immersion, 0.2mm blade clearance calibration, and dry corrosion-free tool storage protect client scalp health and preserve clipper motor longevity in humid coastal workshops.",
        raw,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"BAYELSA\s+REGIONAL\s+ENTERPRISE\s*&\s*PRICING\s+NOTE\s*:",
        "TECHNICAL CRAFTSMANSHIP & HYGIENE NOTE:",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\[Bayelsa\s+Market\s*&\s*Pricing\s+Note\]",
        "[Technical Craftsmanship & Hygiene Note]",
        cleaned,
        flags=re.IGNORECASE,
    )
    # Remove any sentence or line containing a Naira figure (₦...)
    cleaned = re.sub(
        r"[^.!?\n]*₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?[^.!?\n]*[.!?]?",
        "",
        cleaned,
    )
    cleaned = re.sub(r"₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?", "", cleaned)
    # Strip raw Markdown tokens (##, ###, >, **) while preserving clean line breaks and bullet structure
    out_lines = []
    for line in cleaned.splitlines():
        s = line.strip()
        if not s:
            out_lines.append("")
            continue
        s = re.sub(r"^#{1,6}\s*", "", s)
        s = re.sub(r"^>\s*", "", s)
        s = re.sub(r"^\s*[-*]\s+\*\*([^*]+)\*\*", r"• \1", s)
        s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s)
        s = re.sub(r"`([^`]+)`", r"\1", s)
        out_lines.append(s)
    result = "\n".join(out_lines)
    result = re.sub(r"\n{3,}", "\n\n", result).strip()
    return result


def _strip_markdown_for_transcript(raw: str) -> str:
    """Strip raw Markdown tokens (##, ###, - **, **, >) and collapse whitespace for clean transcript cues."""
    if not raw:
        return ""
    text = _sanitize_reading_material(raw) or ""
    lines = []
    for line in text.splitlines():
        s = line.strip()
        if not s:
            continue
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


def _clean_chapter_base_title(title: Optional[str], week_number: Optional[int] = None, skill_title: Optional[str] = None) -> str:
    """Strip repeated 'Week N: Week N:' prefixes and trailing '— Video 2 — Video 2' suffixes on chapter titles."""
    raw = (title or "").strip()
    cleaned = re.sub(r"^(?:Week\s+\d+\s*[:\-–—•]\s*)+", "", raw, flags=re.IGNORECASE)
    cleaned = re.sub(r"(\s*[—–-]\s*(?:Video|Part)\s*\d+)+$", "", cleaned, flags=re.IGNORECASE).strip()

    is_barbing = bool(skill_title and ("barb" in skill_title.lower() or "groom" in skill_title.lower()))
    if (is_barbing or "barbicide" in cleaned.lower() or "clipper sanitation" in cleaned.lower()) and (week_number == 1 or week_number is None):
        if not cleaned or "barbicide" in cleaned.lower() or "clipper sanitation" in cleaned.lower() or "sanitation, sterilization" in cleaned.lower():
            cleaned = "Hospital-Grade Clipper Sanitation, Zero-Gap Calibration & Bald Fade Foundations"
    elif is_barbing and week_number == 2:
        if not cleaned or "scalp anatomy" in cleaned.lower() or "cranial landmarks" in cleaned.lower():
            cleaned = "Scalp Anatomy, Hair Follicle Dynamics & 4C Texture Analysis"

    if not cleaned:
        cleaned = f"Week {week_number} Practical Training" if week_number else "Vocational Practical Training"

    if week_number:
        return f"Week {week_number}: {cleaned}"
    return cleaned


def sanitize_stored_database_chapters(session: Optional[Session] = None) -> Dict[str, Any]:
    """
    Sanitize and migrate all stored VideoChapter and ChecklistItem rows in the database:
    1. Strip all Naira (₦...) price ranges, BAYELSA REGIONAL ENTERPRISE & PRICING NOTE headings,
       and raw Markdown symbols (##, ###, **, >) from reading_material, sop, and transcript_json.
    2. Deduplicate stacked '— Video 2 — Video 2' / '— Video 3' suffixes and 'Week N: Week N:' prefixes
       on stored chapter titles so Week 1 cleanly reads
       'Week 1: Hospital-Grade Clipper Sanitation, Zero-Gap Calibration & Bald Fade Foundations'
       and Week 2 cleanly reads
       'Week 2: Scalp Anatomy, Hair Follicle Dynamics & 4C Texture Analysis'.
    """
    close_session = False
    if session is None:
        session = database.get_session()
        close_session = True

    updated_count = 0
    updated_ids: List[int] = []
    try:
        chapters = session.query(models.VideoChapter).order_by(models.VideoChapter.id.asc()).all()
        for ch in chapters:
            changed = False
            skill_title = ch.skill.title if ch.skill else ""
            wk = ch.week_number or 1

            clean_title = _clean_chapter_base_title(ch.title, wk, skill_title)
            if ch.title != clean_title:
                ch.title = clean_title
                changed = True

            if ch.reading_material:
                clean_rm = _sanitize_reading_material(ch.reading_material)
                if clean_rm != ch.reading_material:
                    ch.reading_material = clean_rm
                    changed = True

            if ch.sop:
                clean_sop = _sanitize_reading_material(ch.sop)
                if clean_sop != ch.sop:
                    ch.sop = clean_sop
                    changed = True

            if ch.transcript_json:
                raw_t = ch.transcript_json
                if isinstance(raw_t, str):
                    try:
                        raw_t = json.loads(raw_t)
                    except Exception:
                        raw_t = None
                if isinstance(raw_t, list):
                    new_t = []
                    t_changed = False
                    for seg in raw_t:
                        if isinstance(seg, dict):
                            old_txt = str(seg.get("text") or "")
                            new_txt = _strip_markdown_for_transcript(old_txt)
                            if new_txt != old_txt:
                                seg = {**seg, "text": new_txt}
                                t_changed = True
                        new_t.append(seg)
                    if t_changed:
                        ch.transcript_json = new_t
                        changed = True

            for item in ch.checklist_items or []:
                if item.text:
                    clean_chk = _sanitize_reading_material(item.text) or item.text
                    if clean_chk != item.text:
                        item.text = clean_chk
                        changed = True

            if changed:
                updated_count += 1
                updated_ids.append(ch.id)

        if updated_count > 0:
            session.commit()
            logger.info(
                "[DB-CLEANUP] Sanitized %d VideoChapter rows (IDs: %s)",
                updated_count,
                updated_ids,
            )
        return {"updated_count": updated_count, "updated_ids": updated_ids}
    except Exception as exc:
        session.rollback()
        logger.warning("[DB-CLEANUP] Failed to sanitize chapters: %s", exc)
        return {"updated_count": 0, "updated_ids": [], "error": str(exc)}
    finally:
        if close_session:
            session.close()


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
    skill_title = ch.skill.title if ch.skill else ""
    topic = _clean_chapter_base_title(ch.title, ch.week_number or 1, skill_title)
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

    from app.services.video_transcoder import resolve_video_source_url

    raw_video = (ch.video_url or ch.embed_url or ch.youtube_url or ch.stream_url or "").strip()
    is_placeholder = raw_video in ("", "/uploads/sample_video.mp4", "https://www.youtube.com/watch?v=TFOutBiXvFI")
    resolved_video = resolve_video_source_url(raw_video) if not is_placeholder else {"type": "invalid", "src": "", "provider": None}
    ch_youtube = (
        None
        if is_placeholder
        else (ch.youtube_url or (ch.video_url if ch.video_url and "youtu" in ch.video_url else None))
    )
    ch_embed = (
        None
        if is_placeholder
        else (
            resolved_video["src"]
            if resolved_video["type"] == "iframe" and resolved_video["src"]
            else (ch.embed_url if ch.embed_url and resolved_video["type"] != "video" else None)
        )
    )
    effective_video = "" if is_placeholder else (resolved_video["src"] or ch.video_url or ch_embed or ch_youtube or "")
    effective_stream = "" if is_placeholder else (ch.stream_url or effective_video)

    # Normalize chapter title so no duplicate 'Week N: Week N:' or '— Video 2 — Video 2' artifacts remain
    deduped_title = _clean_chapter_base_title(ch.title, ch.week_number or 1, ch.skill.title if ch.skill else "")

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
        sop=_sanitize_reading_material(ch.sop),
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
    request: Request,
    week_number: Optional[int] = Query(None, description="Optional week_number filter (1-8) for strict week isolation"),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Return chapters for a vocational skill (optionally filtered strictly by week_number) sorted by week_number ASC, order_index ASC, id ASC."""
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")

    # Enforce strict sequential week lock when a student directly queries a locked week (>= 2)
    if week_number is not None and week_number >= 2:
        assert_week_unlocked(
            db=db,
            user=current_user,
            track_slug=normalize_track_slug(skill.title),
            week_number=week_number,
            request=request,
        )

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

    from app.services.video_transcoder import resolve_video_source_url

    raw_video = (payload.youtube_url or payload.video_url or payload.stream_url or "").strip()
    resolved = resolve_video_source_url(raw_video) if raw_video else {"type": "invalid", "src": "", "provider": None}
    normalized_src = resolved["src"] if resolved["type"] != "invalid" and resolved["src"] else raw_video
    effective_youtube = payload.youtube_url or (raw_video if resolved.get("provider") == "YouTube" else None)
    effective_embed = (
        payload.embed_url
        if payload.embed_url is not None
        else (normalized_src if resolved["type"] == "iframe" else None)
    )

    chapter = models.VideoChapter(
        vocational_skill_id=skill.id,
        title=(payload.title or "Practical Workshop Module").strip(),
        week_number=payload.week_number or 1,
        video_url=normalized_src,
        stream_url=normalized_src,
        youtube_url=effective_youtube,
        embed_url=effective_embed,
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
        from app.services.video_transcoder import resolve_video_source_url

        resolved = resolve_video_source_url(raw_video)
        normalized_src = resolved["src"] if resolved["type"] != "invalid" and resolved["src"] else raw_video.strip()
        chapter.video_url = normalized_src
        chapter.stream_url = normalized_src
        chapter.embed_url = normalized_src if resolved["type"] == "iframe" else None
        chapter.youtube_url = payload.youtube_url or (raw_video.strip() if resolved.get("provider") == "YouTube" else None)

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

