"""
app/routers/translation.py — NKENNEAi Localized Translation Router.

Exposes endpoints for on-demand Nigerian Pidgin (Naijá) translation of:
- Linear student lesson summaries & overviews
- Technical Standard Operating Procedures (SOPs)
- Video transcripts & chapters
- Owner Control Panel CMS chapter preview & playground
"""

import logging
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import schemas, database, models
from app.services.translation_service import translation_service

logger = logging.getLogger(__name__)

router = APIRouter(
    tags=["Localized Translation (NKENNEAi)"],
)


@router.post(
    "/api/v1/translate",
    response_model=schemas.TranslationResponse,
    summary="Translate text to Nigerian Pidgin via NKENNEAi",
)
@router.post(
    "/translate",
    response_model=schemas.TranslationResponse,
    include_in_schema=False,
)
def translate_text_endpoint(payload: schemas.TranslationRequest):
    """Translate single string into Nigerian Pidgin (or configured target language)."""
    text = (payload.text or "").strip()
    if not text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text field is required for translation.",
        )

    result = translation_service.translate_text(
        text=text,
        source_lang=payload.source_lang or "en",
        target_lang=payload.target_lang or "pcm",
        context=payload.context,
    )
    return result


@router.post(
    "/api/v1/translate/batch",
    response_model=List[schemas.TranslationResponse],
    summary="Batch translate text strings via NKENNEAi",
)
def translate_batch_endpoint(payload: schemas.BatchTranslationRequest):
    """Translate multiple text strings in a single request."""
    if not payload.texts:
        return []

    return translation_service.translate_batch(
        texts=payload.texts,
        source_lang=payload.source_lang or "en",
        target_lang=payload.target_lang or "pcm",
    )


@router.post(
    "/api/v1/translate/sop",
    summary="Translate Technical SOP items into Nigerian Pidgin",
)
def translate_sop_endpoint(payload: Dict[str, Any]):
    """
    Translates an array of SOP steps (title, action, caution, metric).
    Accepts: { "sops": [ { "stepNumber": 1, "title": "...", "action": "...", "caution": "..." } ] }
    """
    sops = payload.get("sops") or []
    if not isinstance(sops, list):
        raise HTTPException(status_code=400, detail="'sops' must be a list of SOP objects.")

    translated_sops = [translation_service.translate_sop_item(sop) for sop in sops]
    return {
        "status": "success",
        "provider": "NKENNEAi",
        "target_lang": "pcm",
        "count": len(translated_sops),
        "sops": translated_sops,
    }


@router.post(
    "/api/v1/translate/lesson",
    summary="Translate complete modular lesson (Summary, Takeaways, SOPs) into Nigerian Pidgin",
)
def translate_lesson_endpoint(payload: schemas.LessonTranslationRequest):
    """
    Translates lesson title, overview, key takeaways, SOPs, and reading notes,
    returning structured English and Nigerian Pidgin side-by-side.
    """
    lesson_data = payload.model_dump()
    result = translation_service.translate_lesson_content(lesson_data)
    return result


@router.post(
    "/api/v1/translate/preview",
    summary="CMS Owner Control Panel: Test & Preview chapter text in Nigerian Pidgin",
)
def preview_chapter_translation_endpoint(payload: schemas.ChapterPreviewTranslationRequest):
    """
    Dedicated endpoint for the unified Course & Video Studio CMS.
    Allows platform owners to test and preview how chapter text, SOPs, and instructions
    render in Nigerian Pidgin before publishing.
    """
    title = (payload.title or "").strip()
    sop = (payload.sop or "").strip()
    reading = (payload.reading_material or "").strip()
    custom_text = (payload.custom_text or "").strip()

    title_res = translation_service.translate_text(title)["translated"] if title else None
    sop_res = translation_service.translate_text(sop)["translated"] if sop else None
    reading_res = translation_service.translate_text(reading)["translated"] if reading else None
    custom_res = translation_service.translate_text(custom_text)["translated"] if custom_text else None

    return {
        "provider": "NKENNEAi",
        "target_lang": payload.target_lang or "pcm",
        "language_name": "Nigerian Pidgin (Naijá)",
        "source": {
            "title": title or None,
            "sop": sop or None,
            "reading_material": reading or None,
            "custom_text": custom_text or None,
        },
        "preview": {
            "title_pidgin": title_res,
            "sop_pidgin": sop_res,
            "reading_material_pidgin": reading_res,
            "custom_text_pidgin": custom_res,
        },
    }


@router.get(
    "/api/v1/translate/status",
    summary="Check NKENNEAi API connection and translation service status",
)
def translation_service_status_endpoint():
    """Return translation service configuration, supported dialects, and cache statistics."""
    return translation_service.get_service_status()
