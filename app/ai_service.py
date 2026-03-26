# app/ai_service.py
import os
import random
import time
import logging
from azure.core.credentials import AzureKeyCredential
from azure.ai.vision.imageanalysis import ImageAnalysisClient
from azure.ai.vision.imageanalysis.models import VisualFeatures

logger = logging.getLogger(__name__)

from app.i18n import Translator


def analyze_video_content(video_url: str, skill_name: str):
    """
    Fallback AI video analysis simulation.
    """
    logger.info(f"--- AI Simulated Analyzing Video: {video_url} ---")

    time.sleep(1)

    confidence_score = random.randint(70, 99)
    skill_lower = (skill_name or "").lower()

    if "sewing" in skill_lower:
        feedback = "AI detected: Needlework, fabric manipulation, and sewing machine usage."
        approved = True
    elif "catering" in skill_lower:
        feedback = "AI detected: Food preparation, kitchen safety protocols, and plating."
        approved = True
    elif "barb" in skill_lower or "hair" in skill_lower:
        feedback = "AI detected: Haircutting and grooming procedure."
        approved = True
    else:
        feedback = "AI detected general technical activity, but could not map to a specific skill module."
        approved = False

    return {
        "ai_approved": approved,
        "ai_feedback": feedback,
        "ai_score": float(confidence_score),
    }


def evaluate_submission(video_url: str, user_lang: str = "en"):
    """Analyze a video submission via Azure Vision and translate feedback."""
    if not video_url:
        return {
            "ai_score": 0.0,
            "ai_feedback": Translator.translate("feedback_generic_check_details", user_lang),
            "ai_approved": False,
        }

    resource_name = "obumaniebisu1985-9471-resource"
    endpoint = os.getenv("AZURE_VISION_ENDPOINT", f"https://{resource_name}.cognitiveservices.azure.com/")
    key = os.getenv("AZURE_VISION_KEY")

    client = None
    try:
        if not key:
            raise ValueError("AZURE_VISION_KEY environment variable is required for Azure Vision analysis")

        client = ImageAnalysisClient(endpoint=endpoint, credential=AzureKeyCredential(key))
        result = client.analyze_from_url(
            video_url,
            [VisualFeatures.CAPTION, VisualFeatures.TAGS, VisualFeatures.OBJECTS],
            language=user_lang,
        )

        caption_text = "".join([c.text for c in (result.caption.captions or [])]) if result.caption else ""
        tags = [t.name.lower() for t in (result.tags or [])]
        objects = [o.name.lower() for o in (result.objects or [])]

        combined_text = " ".join([caption_text, " ".join(tags), " ".join(objects)]).lower()
        score = 50
        if result.caption and result.caption.captions:
            score = int(result.caption.captions[0].confidence * 100)
        score = float(max(0, min(score, 100)))

        # Heuristic routing to feedback keys
        if any(k in combined_text for k in ["sewing", "needle", "stitch"]):
            key = "feedback_good_pattern_drafting"
            approved = True
        elif any(k in combined_text for k in ["barb", "haircut", "clipper"]):
            key = "feedback_check_blade_angle"
            approved = True
        elif any(k in combined_text for k in ["catering", "kitchen", "chef", "food"]):
            key = "feedback_keep_kitchen_hygiene"
            approved = True
        else:
            key = "feedback_generic_check_details"
            approved = False

        # Step 4.5: force pending for lower confidence results
        if score < 60:
            approved = False
            status = "pending"
        else:
            status = "approved" if approved else "rejected"

        return {
            "ai_score": score,
            "ai_feedback": Translator.translate(key, user_lang),
            "ai_approved": approved,
            "status": status,
        }

    except Exception as ex:
        logger.error(f"AI submission analysis error: {ex}")
        fallback = analyze_video_content(video_url, "general")
        fallback_status = "pending" if fallback.get("ai_score", 0) < 60 else ("approved" if fallback.get("ai_approved") else "rejected")
        return {
            "ai_score": float(fallback.get("ai_score", 0)),
            "ai_feedback": Translator.translate("feedback_generic_check_details", user_lang),
            "ai_approved": fallback.get("ai_approved", False),
            "status": fallback_status,
        }

    finally:
        if client:
            client.close()
