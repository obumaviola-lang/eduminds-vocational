"""
app/routers/ai_tutor.py — Gemini AI Study Assistant & Vocational Tutor.

Provides contextual, hands-on trade explanations and workshop safety advice
powered by the Google Gemini API (GEMINI_API_KEY).
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas, auth_utils, database, ai_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["AI Study Assistant"])


@router.post(
    "/api/v1/ai/tutor",
    response_model=schemas.AITutorResponse,
    summary="Ask the Gemini AI Study Assistant",
    description="Provides real-time, vocational-focused explanations tailored to the student's active chapter and 12-week trade module.",
)
@router.post(
    "/ai/tutor",
    response_model=schemas.AITutorResponse,
    include_in_schema=False,
)
def ask_ai_tutor(
    payload: schemas.AITutorRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    question = (payload.question or "").strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question is required.",
        )

    skill_title: Optional[str] = None
    week_number: Optional[int] = payload.week_number
    chapter_topic: Optional[str] = payload.topic
    reading_context: Optional[str] = None

    # Load context from database if chapter_id is provided
    if payload.chapter_id is not None:
        chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == payload.chapter_id).first()
        if chapter:
            chapter_topic = chapter_topic or chapter.title
            week_number = week_number or chapter.week_number
            reading_context = chapter.reading_material
            if chapter.skill:
                skill_title = getattr(chapter.skill, "title", None) or getattr(chapter.skill, "name", None)

    # Load context from database if skill_id is provided
    if skill_title is None and payload.skill_id is not None:
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == payload.skill_id).first()
        if skill:
            skill_title = getattr(skill, "title", None) or getattr(skill, "name", None)

    trade_category: Optional[str] = payload.trade_category
    if trade_category is None and payload.skill_id is not None:
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == payload.skill_id).first()
        if skill:
            trade_category = getattr(skill, "category", None)

    logger.info(
        "AI Tutor request from user %d (%s): question='%s', skill='%s', week=%s, topic='%s', mode='%s'",
        current_user.id,
        current_user.email,
        question[:60],
        skill_title,
        week_number,
        chapter_topic,
        payload.mode,
    )

    tutor_result = ai_service.ask_gemini_tutor(
        question=question,
        skill_title=skill_title,
        week_number=week_number,
        chapter_topic=chapter_topic,
        reading_context=reading_context,
        mode=payload.mode or "general",
        trade_category=trade_category,
    )

    return schemas.AITutorResponse(
        answer=tutor_result["answer"],
        skill_title=skill_title,
        week_number=week_number,
        topic=chapter_topic,
        practical_tips=tutor_result.get("practical_tips", []),
        safety_warning=tutor_result.get("safety_warning"),
        diagnostic_steps=tutor_result.get("diagnostic_steps"),
        tools_required=tutor_result.get("tools_required"),
        root_cause=tutor_result.get("root_cause"),
        source=tutor_result.get("source", "gemini"),
    )
