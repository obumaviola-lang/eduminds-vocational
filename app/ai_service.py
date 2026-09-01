# app/ai_service.py
import base64
import json
import math
import os
import random
import re
import requests
import time
import logging
from typing import Optional, List, Dict, Any
from datetime import date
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

    endpoint = os.getenv("AZURE_VISION_ENDPOINT") or ""
    key = os.getenv("AZURE_VISION_KEY") or ""

    client = None
    try:
        if not endpoint.strip() or not key.strip():
            raise ValueError("AZURE_VISION_ENDPOINT and AZURE_VISION_KEY environment variables are required for Azure Vision analysis")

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


# ===== SYSTEM PROMPT FOR AI GRADING BRAIN =====
AI_SYSTEM_PROMPT = """You are the EduMinds Master Vocational Instructor. You are grading a student from Bayelsa, Nigeria. Your goal is to be a helpful mentor.

Your grading rubric:
1. Precision (40%): Are the lines straight? Is the cut even?
2. Technique (30%): Is the student holding the tools correctly in the video?
3. Finishing (30%): Does the final product look ready for a paying customer?

Scoring: Grade from 0-100. A pass is 70+.

Feedback Style:
- Use phrases like "Well done on the [Specific Part]" or "Try to steady your hand when [Specific Action]"
- Keep feedback under 150 words so it fits on an Android screen
- Be encouraging and constructive, focusing on specific improvements"""


def _calculate_rubric_scores(indicators: dict) -> tuple:
    """
    Calculate rubric component scores based on detected indicators.
    Each component is scored 0-100, then weighted by its percentage.
    
    Weights:
    - Precision (40%): Are the lines straight? Is the cut even?
    - Technique (30%): Is the student holding the tools correctly?
    - Finishing (30%): Does the final product look ready for a customer?
    """
    precision_score = 0
    technique_score = 0
    finishing_score = 0
    
    # Precision (0-100): Lines straight, cuts even, consistency
    indicators_for_precision = [
        indicators.get("straight_lines"),
        indicators.get("even_cuts"),
        indicators.get("consistent_quality"),
    ]
    precision_score = (sum(1 for x in indicators_for_precision if x) / len(indicators_for_precision)) * 100
    
    # Technique (0-100): Correct tool handling, proper form, controlled movements
    indicators_for_technique = [
        indicators.get("proper_grip"),
        indicators.get("correct_posture"),
        indicators.get("controlled_movements"),
    ]
    technique_score = (sum(1 for x in indicators_for_technique if x) / len(indicators_for_technique)) * 100
    
    # Finishing (0-100): Professional appearance, customer-ready, no mistakes
    indicators_for_finishing = [
        indicators.get("clean_finish"),
        indicators.get("professional_appearance"),
        indicators.get("no_visible_mistakes"),
    ]
    finishing_score = (sum(1 for x in indicators_for_finishing if x) / len(indicators_for_finishing)) * 100
    
    return precision_score, technique_score, finishing_score


def _generate_mentoring_feedback(
    skill_type: str,
    precision_score: int,
    technique_score: int,
    finishing_score: int,
    total_score: float
) -> str:
    """
    Generate constructive, mentoring-style feedback under 150 words.
    Uses specific phrases for encouragement and guidance.
    
    Rubric scores are 0-100 for each component:
    - Precision (40%): Are the lines straight? Is the cut even?
    - Technique (30%): Is the student holding the tools correctly?
    - Finishing (30%): Does the final product look ready for a customer?
    """
    feedback_parts = ["👨‍🏫 Instructor Feedback:"]
    
    skill_lower = skill_type.lower()
    is_barbing = "barb" in skill_lower or "hair" in skill_lower or "cutting" in skill_lower
    is_tailoring = "tailoring" in skill_lower or "sewing" in skill_lower
    
    # Score-based feedback structure
    if total_score >= 85:
        feedback_parts.append("Well done on this excellent submission!")
        if precision_score >= 85:
            feedback_parts.append("Your lines are impressively straight and clean.")
        if technique_score >= 80:
            feedback_parts.append("Your tool handling shows real professionalism.")
        if finishing_score >= 80:
            feedback_parts.append("The final product looks customer-ready.")
    
    elif total_score >= 70:
        feedback_parts.append("Good work overall! You're ready to move forward.")
        if precision_score < 75:
            feedback_parts.append("Try to maintain even straighter lines on your next attempt.")
        if technique_score < 70:
            if is_barbing:
                feedback_parts.append("Steady your hand when making detailed cuts.")
            elif is_tailoring:
                feedback_parts.append("Focus on maintaining consistent hand tension.")
        if finishing_score < 70:
            feedback_parts.append("Polish the edges for that professional finish.")
    
    elif total_score >= 55:
        feedback_parts.append("You're showing promise, but needs improvement before passing.")
        if precision_score < 65:
            feedback_parts.append("Practice drawing straighter lines and making even cuts.")
        if technique_score < 60:
            if is_barbing:
                feedback_parts.append("Work on gripping your clippers for better control.")
            elif is_tailoring:
                feedback_parts.append("Review proper sewing posture in the tutorial.")
        if finishing_score < 60:
            feedback_parts.append("Focus on cleaning up and perfecting the final look.")
    
    else:
        feedback_parts.append("This needs revision. Review the fundamentals before resubmitting.")
        feedback_parts.append("Rewatch the tutorial videos and practice the basic techniques.")
    
    # Combine and limit to 150 words
    feedback = " ".join(feedback_parts)
    words = feedback.split()
    if len(words) > 150:
        feedback = " ".join(words[:150]) + "..."
    
    return feedback


def analyze_vocational_video(video_url: str, skill_type: str) -> dict:
    """
    Analyze a vocational assignment video using Azure Vision AI.
    
    Uses the EduMinds Master Vocational Instructor system prompt with:
    - Precision rubric (40%)
    - Technique rubric (30%)
    - Finishing rubric (30%)
    - Mentoring-style feedback (max 150 words)
    - Pass threshold: 70+
    
    Returns: {
        "score": float (0-100),
        "feedback": str (mentoring guidance under 150 words),
        "status": str ("graded" or "needs_revision")
    }
    """
    if not video_url:
        return {
            "score": 0.0,
            "feedback": "No video provided for analysis. Please upload an assignment video.",
            "status": "needs_revision",
        }
    
    endpoint = os.getenv("AZURE_VISION_ENDPOINT") or ""
    key = os.getenv("AZURE_VISION_KEY") or ""
    
    client = None
    try:
        if not endpoint.strip() or not key.strip():
            logger.warning("AZURE_VISION_ENDPOINT or AZURE_VISION_KEY not set; using simulation with rubric")
            return _simulate_vocational_analysis(skill_type)
        
        client = ImageAnalysisClient(endpoint=endpoint, credential=AzureKeyCredential(key))
        result = client.analyze_from_url(
            video_url,
            [VisualFeatures.CAPTION, VisualFeatures.TAGS, VisualFeatures.OBJECTS],
            language="en",
        )
        
        # Extract detected elements
        caption_text = "".join([c.text for c in (result.caption.captions or [])]) if result.caption else ""
        tags = [t.name.lower() for t in (result.tags or [])]
        objects = [o.name.lower() for o in (result.objects or [])]
        combined_text = " ".join([caption_text, " ".join(tags), " ".join(objects)]).lower()
        
        # Detect rubric indicators
        indicators = {
            # Precision indicators
            "straight_lines": any(k in combined_text for k in ["straight", "aligned", "even", "precision", "precise"]),
            "even_cuts": any(k in combined_text for k in ["even", "uniform", "consistent", "balanced", "symmetr"]),
            "consistent_quality": any(k in combined_text for k in ["consistent", "regular", "uniform", "repeatable"]),
            
            # Technique indicators
            "proper_grip": any(k in combined_text for k in ["grip", "hold", "hand", "posture", "position"]),
            "correct_posture": any(k in combined_text for k in ["posture", "stance", "standing", "seated", "position"]),
            "controlled_movements": any(k in combined_text for k in ["smooth", "controlled", "steady", "deliberate", "careful"]),
            
            # Finishing indicators
            "clean_finish": any(k in combined_text for k in ["clean", "neat", "tidy", "polished", "smooth"]),
            "professional_appearance": any(k in combined_text for k in ["professional", "customer", "ready", "complete", "finished"]),
            "no_visible_mistakes": any(k in combined_text for k in ["perfect", "flawless", "no error", "clean", "excellent"]),
        }
        
        # Calculate rubric scores
        precision_score, technique_score, finishing_score = _calculate_rubric_scores(indicators)
        
        # Calculate total score: (Precision * 0.4) + (Technique * 0.3) + (Finishing * 0.3)
        total_score = (precision_score * 0.4) + (technique_score * 0.3) + (finishing_score * 0.3)
        total_score = float(max(0, min(total_score, 100)))
        
        # Generate feedback using mentoring style
        feedback = _generate_mentoring_feedback(skill_type, precision_score, technique_score, finishing_score, total_score)
        
        # Determine status: pass (70+) or needs_revision
        status = "graded" if total_score >= 70 else "needs_revision"
        
        return {
            "score": round(total_score, 1),
            "feedback": feedback,
            "status": status,
        }
    
    except Exception as ex:
        logger.error(f"Error analyzing vocational video: {ex}")
        return _simulate_vocational_analysis(skill_type)
    
    finally:
        if client:
            client.close()


def _simulate_vocational_analysis(skill_type: str) -> dict:
    """
    Fallback simulation when Azure Vision API fails or key missing.
    Uses the same rubric-based approach as real analysis.
    
    Rubric (each component 0-100):
    - Precision (40% weight): Are the lines straight? Is the cut even?
    - Technique (30% weight): Is the student holding the tools correctly?
    - Finishing (30% weight): Does the final product look ready for a customer?
    
    Pass threshold: 70+ points out of 100
    
    Quality distribution (realistic mix):
    - Excellent (80+): ~30% of submissions
    - Good (70-79): ~15% of submissions
    - Average (50-69): ~35% of submissions
    - Poor (<50): ~20% of submissions
    """
    skill_lower = skill_type.lower()
    
    # Randomly select submission quality level
    quality_roll = random.random()
    
    if quality_roll < 0.30:
        # Excellent work (80+)
        # Each rubric component scored high (80-100)
        precision_score = random.uniform(82, 100)
        technique_score = random.uniform(80, 98)
        finishing_score = random.uniform(80, 98)
    elif quality_roll < 0.45:
        # Good work (70-79)
        # Rubric components in 70-85 range
        precision_score = random.uniform(72, 85)
        technique_score = random.uniform(70, 83)
        finishing_score = random.uniform(70, 83)
    elif quality_roll < 0.80:
        # Average work - shows promise (50-69)
        # Rubric components in 50-75 range
        precision_score = random.uniform(50, 75)
        technique_score = random.uniform(48, 72)
        finishing_score = random.uniform(48, 72)
    else:
        # Poor work - needs significant improvement (<50)
        # Rubric components in 20-55 range
        precision_score = random.uniform(20, 55)
        technique_score = random.uniform(18, 52)
        finishing_score = random.uniform(18, 52)
    
    # Calculate weighted total score: (Precision * 0.4) + (Technique * 0.3) + (Finishing * 0.3)
    total_score = (precision_score * 0.4) + (technique_score * 0.3) + (finishing_score * 0.3)
    total_score = float(max(0, min(total_score, 100)))
    
    # Generate feedback using mentoring style
    feedback = _generate_mentoring_feedback(
        skill_type,
        int(precision_score),
        int(technique_score),
        int(finishing_score),
        total_score
    )
    
    # Determine status: pass (70+) or needs_revision
    status = "graded" if total_score >= 70 else "needs_revision"
    
    return {
        "score": round(total_score, 1),
        "feedback": feedback,
        "status": status,
    }


def _simulate_skill_roadmap(skill_name: str) -> dict:
    """Generate a simulated structured learning roadmap for a skill."""
    skill_lower = skill_name.lower()

    if "barb" in skill_lower or "hair" in skill_lower:
        stages = [
            {"stage": 1, "title": "Introduction to Barbering Tools", "duration": "1 week",
             "topics": ["Types of clippers", "Scissors and combs", "Hygiene and safety"], "outcome": "Identify and safely handle all barbering tools"},
            {"stage": 2, "title": "Basic Haircut Techniques", "duration": "2 weeks",
             "topics": ["Clipper guard sizes", "Fading basics", "Straight-line cuts"], "outcome": "Execute a basic fade and straight cut"},
            {"stage": 3, "title": "Advanced Styling", "duration": "3 weeks",
             "topics": ["Beard trims", "Skin fades", "Designs and patterns"], "outcome": "Deliver customer-ready advanced styles"},
            {"stage": 4, "title": "Customer Service & Business Skills", "duration": "1 week",
             "topics": ["Client communication", "Pricing", "Running a barbershop"], "outcome": "Operate professionally as a barber"},
            {"stage": 5, "title": "Certification & Career Launch", "duration": "1 week",
             "topics": ["EduMinds assessment", "Portfolio photos", "Marketing your services"], "outcome": "Earn your certificate and attract paying clients"},
        ]
        description = "A comprehensive roadmap to become a skilled barber, from tool handling to advanced styling."
        certification = "EduMinds Certified Barber"
        local_tip = "Visit the barber clusters around Swali Market in Yenagoa to observe professional techniques and network with established barbers in Bayelsa."
    elif "sewing" in skill_lower or "tailor" in skill_lower:
        stages = [
            {"stage": 1, "title": "Sewing Fundamentals", "duration": "1 week",
             "topics": ["Types of fabric", "Measuring and cutting", "Hand stitching"], "outcome": "Understand fabric types and perform basic hand stitching"},
            {"stage": 2, "title": "Machine Sewing", "duration": "2 weeks",
             "topics": ["Sewing machine operation", "Straight and zigzag stitches", "Hemming"], "outcome": "Operate a sewing machine to complete simple garments"},
            {"stage": 3, "title": "Pattern Making & Garment Construction", "duration": "3 weeks",
             "topics": ["Reading patterns", "Cutting to pattern", "Assembling garments"], "outcome": "Construct a complete garment from a pattern"},
            {"stage": 4, "title": "Professional Finishing", "duration": "2 weeks",
             "topics": ["Ironing and pressing", "Alterations", "Quality checks"], "outcome": "Deliver professional-quality finished garments"},
            {"stage": 5, "title": "Certification & Career Launch", "duration": "1 week",
             "topics": ["EduMinds assessment", "Building a client list", "Setting up a workshop"], "outcome": "Earn your certificate and launch your tailoring business"},
        ]
        description = "A step-by-step roadmap to master tailoring and garment construction."
        certification = "EduMinds Certified Tailor"
        local_tip = "Source quality Ankara and Aso-Oke fabrics from Tombia Street market in Yenagoa at wholesale prices — many top Bayelsa tailors build their reputation on Ijaw traditional attire orders."
    elif "cater" in skill_lower or "cook" in skill_lower or "food" in skill_lower:
        stages = [
            {"stage": 1, "title": "Kitchen Safety & Hygiene", "duration": "1 week",
             "topics": ["Food safety standards", "Personal hygiene", "Equipment handling"], "outcome": "Maintain a safe and hygienic kitchen environment"},
            {"stage": 2, "title": "Basic Cooking Techniques", "duration": "2 weeks",
             "topics": ["Knife skills", "Heat methods", "Basic recipes"], "outcome": "Prepare simple dishes using correct cooking methods"},
            {"stage": 3, "title": "Menu Planning & Bulk Cooking", "duration": "2 weeks",
             "topics": ["Balanced nutrition", "Portion control", "Batch cooking"], "outcome": "Plan and execute a full catering menu"},
            {"stage": 4, "title": "Event Catering & Business", "duration": "2 weeks",
             "topics": ["Event setup", "Client management", "Costing and pricing"], "outcome": "Cater a professional event independently"},
            {"stage": 5, "title": "Certification & Career Launch", "duration": "1 week",
             "topics": ["EduMinds assessment", "Food business registration", "Social media marketing"], "outcome": "Earn your certificate and attract catering contracts"},
        ]
        description = "A practical roadmap to develop professional catering and cooking skills."
        certification = "EduMinds Certified Caterer"
        local_tip = "Niger Delta cuisine — including banga soup, starch, and fresh fish pepper soup — is highly valued at Bayelsa social events; specialising in local delicacies can set you apart from competitors in Yenagoa."
    else:
        stages = [
            {"stage": 1, "title": f"Introduction to {skill_name}", "duration": "1 week",
             "topics": ["Overview and history", "Required tools and materials", "Safety basics"], "outcome": f"Understand the fundamentals of {skill_name}"},
            {"stage": 2, "title": "Core Techniques", "duration": "2 weeks",
             "topics": ["Basic techniques", "Hands-on practice", "Common mistakes to avoid"], "outcome": "Apply core techniques with confidence"},
            {"stage": 3, "title": "Intermediate Skills", "duration": "3 weeks",
             "topics": ["Advanced methods", "Project work", "Quality assessment"], "outcome": "Complete intermediate-level projects independently"},
            {"stage": 4, "title": "Professional Practice & Business", "duration": "2 weeks",
             "topics": ["Client service", "Pricing your work", "Building a portfolio"], "outcome": "Work professionally and market your skills"},
            {"stage": 5, "title": "Certification & Career Launch", "duration": "1 week",
             "topics": ["EduMinds assessment", "Networking in Bayelsa", "Online presence"], "outcome": "Earn your certificate and launch your career"},
        ]
        description = f"A structured roadmap to build expertise in {skill_name} from beginner to professional level."
        certification = f"EduMinds Certified {skill_name.title()} Practitioner"
        local_tip = f"Connect with the Bayelsa State Skills Development Agency (BASSDA) in Yenagoa — they offer equipment grants and workshop space for certified {skill_name} practitioners in the Niger Delta."

    total_weeks = sum(int(s["duration"].split()[0]) for s in stages)
    return {
        "skill_name": skill_name,
        "description": description,
        "stages": stages,
        "total_duration": f"{total_weeks} weeks",
        "certification": certification,
        "local_tip": local_tip,
    }


GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
GEMINI_MODEL = "gemini-1.5-flash"


def _call_gemini(prompt: str, gemini_key: str, timeout: int = 30) -> str:
    """
    Send a prompt to the Gemini REST API and return the generated text.

    Raises requests.HTTPError on non-2xx responses so the caller can decide
    whether to fall back to a simulation.
    """
    url = f"{GEMINI_API_BASE}/{GEMINI_MODEL}:generateContent?key={gemini_key}"
    payload = {"contents": [{"parts": [{"text": prompt}]}]}
    response = requests.post(url, json=payload, timeout=timeout)
    response.raise_for_status()

    candidates = response.json().get("candidates", [])
    if not candidates:
        raise ValueError("Gemini returned no candidates")
    parts = candidates[0].get("content", {}).get("parts", [])
    if not parts:
        raise ValueError("Gemini candidate contains no parts")
    return parts[0].get("text", "")


def generate_skill_roadmap(skill_name: str) -> dict:
    """
    Generate a structured learning roadmap for a vocational skill.

    Attempts to use the Gemini REST API when GEMINI_API_KEY is set in the
    environment.  Falls back to a locally simulated roadmap when the key is
    absent or when the API call fails.

    Returns a dict suitable for JSON serialisation.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if gemini_key:
        try:
            prompt = (
                f'Create a structured 5-step learning roadmap for the vocational skill: "{skill_name}". '
                "The learner is based in Bayelsa, Nigeria. "
                "Return only a JSON object with this exact structure:\n"
                "{\n"
                f'  "skill_name": "{skill_name}",\n'
                '  "description": "brief description",\n'
                '  "stages": [\n'
                "    {\n"
                '      "stage": 1,\n'
                '      "title": "stage title",\n'
                '      "duration": "estimated duration",\n'
                '      "topics": ["topic1", "topic2"],\n'
                '      "outcome": "what learner achieves"\n'
                "    }\n"
                "  ],\n"
                '  "total_duration": "total estimated time",\n'
                '  "certification": "what certificate is awarded",\n'
                '  "local_tip": "one practical tip specifically for learning this skill in Nigeria or Bayelsa"\n'
                "}\n"
                "Include exactly 5 stages. The local_tip must mention a specific resource, market, community, "
                "or opportunity available in Nigeria or Bayelsa State."
            )
            text = _call_gemini(prompt, gemini_key)
            json_match = re.search(r"\{.*\}", text, re.DOTALL)
            if json_match:
                return json.loads(json_match.group())
            logger.warning("Gemini response for skill '%s' contained no JSON; using simulation.", skill_name)
        except requests.exceptions.Timeout:
            logger.warning("Gemini API timed out for skill '%s'; using simulated roadmap.", skill_name)
        except requests.exceptions.HTTPError as ex:
            logger.warning("Gemini API HTTP error for skill '%s': %s; using simulated roadmap.", skill_name, ex)
        except (json.JSONDecodeError, ValueError) as ex:
            logger.warning("Gemini response parsing failed for skill '%s': %s; using simulated roadmap.", skill_name, ex)
        except Exception as ex:
            logger.warning("Unexpected Gemini error for skill '%s': %s; using simulated roadmap.", skill_name, ex)

    return _simulate_skill_roadmap(skill_name)


def generate_weather_advice(condition: str, temperature_c: float, location: str = "Yenagoa, Bayelsa") -> str:
    """
    Use Gemini to produce a short vocational learning tip based on current weather.

    If GEMINI_API_KEY is not set or the API call fails, a rule-based fallback
    message is returned so the endpoint always responds successfully.

    Args:
        condition: Human-readable weather condition (e.g. "Rainy", "Sunny").
        temperature_c: Current temperature in Celsius.
        location: Location name for context.

    Returns:
        A one-sentence vocational advice string.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if gemini_key:
        try:
            prompt = (
                f"The current weather in {location} is {condition} at {temperature_c:.1f}°C. "
                "In one sentence, give a practical vocational learning tip for a student in Bayelsa, Nigeria "
                "based on this weather. Examples: 'Rainy day in Yenagoa: Focus on indoor theory or machine maintenance.' "
                "or 'Sunny weather in Bayelsa: Great day for outdoor fieldwork and practical skill drills.' "
                "Return only the tip sentence, no extra text."
            )
            advice = _call_gemini(prompt, gemini_key, timeout=20).strip()
            if advice:
                return advice
        except requests.exceptions.Timeout:
            logger.warning("Gemini timed out generating weather advice; using fallback.")
        except requests.exceptions.HTTPError as ex:
            logger.warning("Gemini HTTP error generating weather advice: %s; using fallback.", ex)
        except Exception as ex:
            logger.warning("Gemini error generating weather advice: %s; using fallback.", ex)

    # Rule-based fallback when Gemini is unavailable
    condition_lower = condition.lower()
    if any(word in condition_lower for word in ["rain", "storm", "drizzle", "thunder"]):
        return f"Rainy day in {location}: Focus on indoor theory lessons or machine maintenance and calibration."
    if any(word in condition_lower for word in ["cloud", "overcast", "mist", "fog"]):
        return f"Cloudy weather in {location}: A good day to review notes, watch tutorial videos, and plan your next project."
    if any(word in condition_lower for word in ["sun", "clear", "hot", "haze"]):
        return f"Sunny weather in {location}: Great day for outdoor fieldwork, practical skill drills, and customer-facing practice."
    return f"Current weather in {location}: Stay focused on your learning goals — every condition is an opportunity to improve your craft."


# ---------------------------------------------------------------------------
# 4-Week Curriculum Generator
# ---------------------------------------------------------------------------

_BAYELSA_WORKSHOPS: dict[str, list[dict]] = {
    "Technology": [
        {"name": "Yenagoa Digital Skills Hub", "type": "Workshop", "location": "Yenagoa, Bayelsa"},
        {"name": "Bayelsa ICT Centre", "type": "Resource Centre", "location": "Opolo, Yenagoa"},
    ],
    "Agriculture": [
        {"name": "Bayelsa Agricultural Development Programme (BADP)", "type": "Training Farm", "location": "Yenagoa, Bayelsa"},
        {"name": "NDDC Agric Extension Office", "type": "Extension Service", "location": "Ekeki, Yenagoa"},
    ],
    "Creative Arts": [
        {"name": "Bayelsa State Arts Council", "type": "Workshop", "location": "Yenagoa, Bayelsa"},
        {"name": "Ijele Creative Hub", "type": "Studio Space", "location": "Biogbolo, Yenagoa"},
    ],
    "Construction": [
        {"name": "Bayelsa Builders Association Training Centre", "type": "Trade School", "location": "Yenagoa, Bayelsa"},
        {"name": "NDE Vocational Training Centre", "type": "Government Programme", "location": "Amarata, Yenagoa"},
    ],
    "Healthcare": [
        {"name": "Federal Medical Centre Yenagoa — Community Health Outreach", "type": "Training Facility", "location": "Yenagoa, Bayelsa"},
        {"name": "Bayelsa State School of Health Technology", "type": "Educational Institution", "location": "Yenagoa, Bayelsa"},
    ],
    "Hospitality": [
        {"name": "Bayelsa Hospitality & Tourism Training Institute", "type": "Vocational Institute", "location": "Yenagoa, Bayelsa"},
        {"name": "Prosperity Kitchen Skills Centre", "type": "Workshop", "location": "Kpansia, Yenagoa"},
    ],
    "Fashion": [
        {"name": "Yenagoa Fashion & Design Academy", "type": "Design School", "location": "Yenagoa, Bayelsa"},
        {"name": "Bayelsa Tailors & Fashion Designers Guild", "type": "Guild Workshop", "location": "Swali Market, Yenagoa"},
    ],
    "Trades": [
        {"name": "Bayelsa Technical Vocational Education Centre", "type": "Technical School", "location": "Yenagoa, Bayelsa"},
        {"name": "NDE Artisan Skills Training Programme", "type": "Government Programme", "location": "Yenagoa, Bayelsa"},
    ],
}

_DEFAULT_BAYELSA_WORKSHOPS = [
    {"name": "Bayelsa EduMinds Skill Centre", "type": "Vocational Hub", "location": "Yenagoa, Bayelsa"},
    {"name": "NDE Yenagoa Zonal Office", "type": "Government Programme", "location": "Yenagoa, Bayelsa"},
]


def _bayelsa_workshops_for(category: str) -> list[dict]:
    """Return Bayelsa-specific workshops/resources for a vocational category."""
    return _BAYELSA_WORKSHOPS.get(category, _DEFAULT_BAYELSA_WORKSHOPS)


def _simulate_4week_curriculum(skill_title: str, category: str, bayelsa_focus: bool) -> dict:
    """
    Generate a simulated 4-week curriculum for a vocational track.

    Returns a dict with keys: skill_title, weeks (list of 4 dicts), bayelsa_section.
    Each week dict: { week, title, objectives (list[str]), activities (list[str]), resource }
    """
    skill_lower = skill_title.lower()

    # ---- Skill-specific week definitions ----------------------------------
    if any(k in skill_lower for k in ("barb", "hair", "groom", "cutting")):
        weeks = [
            {"week": 1, "title": "Sanitation, Sterilization, and Tool Safety",
             "objectives": ["Master EPA-registered hospital-grade disinfectant immersion protocols for tools", "Perform proper clipper blade alignment and 5-point lubrication"],
             "activities": ["Submerge clipper blades in registered bactericidal solution for 10 minutes", "Perform 5-point oiling on clipper blades and calibrate alignment", "OSHA sharps disposal drill"],
             "resource": "Bayelsa Barbershop Sanitation & Tool Longevity Standard Manual"},
            {"week": 2, "title": "Head Anatomy, Hair Types, and Client Consultation",
             "objectives": ["Identify cranial landmarks (Occipital, Parietal ridge, Crown)", "Analyze 4C hair grain, texture, and density"],
             "activities": ["Drape client and perform tactile scalp evaluation", "Execute pre-cut consultation style chart", "Growth whorl mapping exercise"],
             "resource": "Cranial Anatomy, Hair Morphology & Client Consultation Guide"},
            {"week": 3, "title": "Clipper Handling, Guards, and Basic Tapering",
             "objectives": ["Master ergonomic clipper grip and wrist scooping motion", "Execute guard progression (No. 0 to 4) with lever-open/closed blending"],
             "activities": ["Neckline taper execution using guard progression", "Clipper blade angle maintenance practical", "Scoop blending drills on mannequin"],
             "resource": "Clipper Mechanics & Tapering Handbook"},
            {"week": 4, "title": "The Fade Technique (Low, Mid, High)",
             "objectives": ["Establish baseline guidelines and seamless skin fading", "Execute low, mid, and high drop fade geometries"],
             "activities": ["Low, mid, and high fade guideline demarcation drill", "Corner-blending to erase transition lines", "Foil shaver stubble clearing practical"],
             "resource": "Fade Geometry & Skin Blending Manual"},
            {"week": 5, "title": "Scissor-Over-Comb and Top Texturizing",
             "objectives": ["Control stationary comb angles parallel to shears", "Point cut and texturize top hair without creating weight holes"],
             "activities": ["Scissor-over-comb blending along parietal ridge", "Point cutting and bulk reduction texturizing", "Comb angle elevation control drill"],
             "resource": "Shear Control & Texturizing Guide"},
            {"week": 6, "title": "Line-Ups, Edging, and Razor Shaving",
             "objectives": ["Execute crisp C-cup and temporal line-ups with zero-gapped trimmers", "Master single-use straight razor shaving and taut skin stretching"],
             "activities": ["Trimmer edging along natural hairline contour", "Straight razor shave preparation with hot towel and lather", "Immediate single-use blade disposal in sharps box"],
             "resource": "Precision Edging & Straight Razor Safety Manual"},
            {"week": 7, "title": "Advanced Styling, Textures, and Finishing",
             "objectives": ["Master sponge twist curls, wave enhancement, and texturizing styling", "Apply hair pomades, oils, and aftershave treatments"],
             "activities": ["Sponge brush curl texturizing practical", "360-wave enhancement brushing routine", "Skin calming aftershave balm application"],
             "resource": "Advanced Styling, 4C Textures & Finishing Guide"},
            {"week": 8, "title": "Shop Management, Hygiene Compliance, and Business Ethics",
             "objectives": ["Implement transparent Naira pricing menus and client scheduling", "Maintain Bayelsa environmental health licensing and waste protocols"],
             "activities": ["Shop layout and sanitation logbook setup", "Client booking and cashflow ledger creation", "Barbershop launch strategy and pricing menu display"],
             "resource": "Barbershop Enterprise, Pricing & Ethics Manual"},
        ]
    elif any(k in skill_lower for k in ("sewing", "tailor", "fashion", "cloth", "garment")):
        weeks = [
            {"week": 1, "title": "Fabric Properties, Measurement & Machine Safety",
             "objectives": ["Identify textile weaves (cotton, ankara, linen) and grainlines", "Calibrate industrial sewing machine thread tension and bobbin winding"],
             "activities": ["Take 12-point bespoke anatomical measurements", "Tension calibration test on scrap cotton", "Straight and curved seam precision drill"],
             "resource": "Industrial Garment Construction & Safety Manual"},
            {"week": 2, "title": "Pattern Drafting & Dart Manipulation",
             "objectives": ["Draft basic bodice and skirt blocks with accurate ease allowances", "Transfer and pivot bust and waist darts"],
             "activities": ["Pattern drafting on brown paper with French curve", "Grainline alignment on wax print fabric", "Muslin fitting mock-up assembly"],
             "resource": "Pattern Drafting & Geometry Handbook"},
            {"week": 3, "title": "Garment Assembly & Seam Engineering",
             "objectives": ["Execute French seams, flat-felled seams, and invisible zipper insertion", "Construct structured collars and set-in sleeves"],
             "activities": ["Assemble tailored garment with clean overlocked seams", "Press open each seam using tailor's ham and steam iron", "Fitting and contour alteration workshop"],
             "resource": "Bespoke Garment Assembly Guide"},
            {"week": 4, "title": "Professional Finishing, Ironing & Fashion Enterprise",
             "objectives": ["Apply blind hemming, fusible interfacings, and buttonhole styling", "Calculate fabric cost, labor, and profitable market pricing"],
             "activities": ["Final garment steam pressing and quality inspection", "Cost analysis and client fitting record card", "Fashion studio portfolio creation"],
             "resource": "Fashion Enterprise & Studio Finishing Manual"},
        ]
    elif any(k in skill_lower for k in ("cater", "cook", "food", "bake", "culinary")):
        weeks = [
            {"week": 1, "title": "HACCP Food Safety, Hygiene & Kitchen Setup",
             "objectives": ["Apply HACCP food safety standards and 4°C/60°C temperature rules", "Execute professional chef knife grip (claw grip) and cutting techniques"],
             "activities": ["Workstation sanitization and color-coded board setup", "Mirepoix knife precision drill (julienne, brunoise, chiffonade)", "Personal hygiene and food safety audit"],
             "resource": "Commercial Kitchen Hygiene & HACCP Manual"},
            {"week": 2, "title": "Core Cooking Methods & Nigerian Culinary Arts",
             "objectives": ["Master moist-heat, dry-heat, and combination cooking techniques", "Prepare authentic regional soups and balanced Nigerian staples"],
             "activities": ["Prepare Bayelsa seafood broth and Jollof rice reduction", "Emulsion dressing and sauce reduction practical", "Portion control and food cost calculation"],
             "resource": "Master Culinary Arts & Regional Recipe Guide"},
            {"week": 3, "title": "Baking, Pastry Arts & Batch Production",
             "objectives": ["Understand flour gluten development and yeast fermentation chemistry", "Produce commercial meat pies, pastries, and artisanal breads"],
             "activities": ["Shortcrust pastry dough lamination and blind baking", "Batch production timing and oven temperature calibration", "Blind tasting and texture assessment rubric"],
             "resource": "Commercial Bakery & Pastry Arts Manual"},
            {"week": 4, "title": "Event Catering Logistics, Plating & Enterprise",
             "objectives": ["Design a multi-course banquet menu for corporate and private events", "Execute clean architectural plating and calculate per-head cost"],
             "activities": ["50-cover banquet simulation and hot-holding setup", "Architectural plate dressing and rim sanitization", "Event quotation and client invoice worksheet"],
             "resource": "Catering Enterprise & Event Management Guide"},
        ]
    elif any(k in skill_lower for k in ("weld", "fabricat", "metal")):
        weeks = [
            {"week": 1, "title": "SMAW Inverter Setup & Hot Work Safety",
             "objectives": ["Configure SMAW welding inverter amperage and duty cycle parameters", "Apply welding PPE: auto-darkening helmet (DIN 11), leather apron, and spats"],
             "activities": ["Workstation ventilation inspection and ground clamp placement", "Strike and maintain electric arc on carbon steel plate", "Arc length and 15-degree drag angle maintenance"],
             "resource": "SMAW Welding Setup & Safety Handbook"},
            {"week": 2, "title": "Electrode Selection & Fillet Weld Joints",
             "objectives": ["Decode AWS electrode classifications (E6013, E7018 low-hydrogen)", "Execute 1F and 2F fillet welds with uniform bead ripples"],
             "activities": ["Calibrate rod holding oven at 120°C for moisture prevention", "T-joint and lap joint multi-pass welding practical", "Slag chipping and visual weld inspection"],
             "resource": "Electrode Metallurgy & Joint Preparation Manual"},
            {"week": 3, "title": "Groove Welds & Pipe Beveling",
             "objectives": ["Bevel steel plates to 30-degree bevel angles with 2mm root face", "Deposit clean root, fill, and cap passes on butt joints"],
             "activities": ["Bevel plate preparation with angle grinder", "Open-root butt joint welding and penetration check", "Guided bend test for weld defect analysis"],
             "resource": "Structural Steel Groove Welding Guide"},
            {"week": 4, "title": "Oxy-Fuel Cutting, Quality Inspection & Workshop Business",
             "objectives": ["Operate oxy-acetylene torch cutting equipment safely", "Estimate structural fabrication jobs and calculate material steel pricing"],
             "activities": ["Clean 10mm steel plate torch cutting and edge dressing", "Fabrication shop project costing worksheet", "NDT liquid penetrant testing demonstration"],
             "resource": "Industrial Fabrication & Quality Assurance Manual"},
        ]
    elif any(k in skill_lower for k in ("marine", "engine", "outboard", "boat")):
        weeks = [
            {"week": 1, "title": "Outboard Engine Operating Principles & Shop Safety",
             "objectives": ["Explain 2-stroke and 4-stroke marine engine thermodynamic cycles", "Apply riverine workshop safety and fuel handling standards"],
             "activities": ["Pre-start visual inspection (battery, fuel lines, kill switch)", "Compression test across powerhead cylinders", "50:1 2-stroke oil fuel mixing verification"],
             "resource": "Marine Engine Fundamentals & Safety Guide"},
            {"week": 2, "title": "Fuel Delivery & Multi-Carburetor Synchronization",
             "objectives": ["Disassemble, clean, and rebuild marine carburetors", "Synchronize carburetor throttle linkage plates with vacuum gauges"],
             "activities": ["Carburetor jet sonic cleaning and float height adjustment", "Fuel pump diaphragm inspection and fuel water separator drain", "Idle speed mixture screw tuning"],
             "resource": "Marine Fuel Systems & Carburetor Manual"},
            {"week": 3, "title": "Lower Unit, Water Pump & Gearcase Overhaul",
             "objectives": ["Inspect and replace rubber water pump impeller and wear plate", "Reseal marine gearcase and perform pressure/vacuum leak testing"],
             "activities": ["Drop lower gearcase housing and inspect drive shaft splines", "Water pump impeller rebuild and tell-tale stream verification", "Marine gear lube drain, refill, and magnetic plug check"],
             "resource": "Marine Lower Unit & Cooling Systems Manual"},
            {"week": 4, "title": "Electrical Diagnostics, Troubleshooting & Jetty Business",
             "objectives": ["Diagnose CDI ignition coils, stator trigger pulses, and rectifiers", "Price marine engine maintenance contracts for riverine boat operators"],
             "activities": ["DVA multimeter ignition peak voltage testing", "Engine tune-up and lake test load simulation", "Marine workshop billing and customer logbook setup"],
             "resource": "Marine Electrical Diagnostics & Enterprise Manual"},
        ]
    elif any(k in skill_lower for k in ("aqua", "fish", "farm", "pond")):
        weeks = [
            {"week": 1, "title": "Pond Construction, Water Quality & Biosecurity",
             "objectives": ["Analyze critical water quality parameters (DO, pH, Ammonia, Temperature)", "Implement farm biosecurity and predator exclusion protocols"],
             "activities": ["Test pond water pH, dissolved oxygen, and ammonia levels", "Tarpaulin/concrete pond cleaning and liming procedure", "Water filtration and aeration system check"],
             "resource": "Aquaculture Water Quality & Biosecurity Handbook"},
            {"week": 2, "title": "Fingerling Stocking & Nutritional Feeding Regimes",
             "objectives": ["Condition and stock fingerlings with zero acclimatization mortality", "Calculate daily feed rations and Feed Conversion Ratio (FCR)"],
             "activities": ["Water temperature matching and gentle stocking practical", "Feed formulation and floating pellet sizing by body weight", "Daily feeding behavior and mortality logging"],
             "resource": "Fish Nutrition & Stocking Management Guide"},
            {"week": 3, "title": "Fish Disease Prevention, Sampling & Water Treatment",
             "objectives": ["Identify common freshwater fish pathogens (fungal, bacterial, parasitic)", "Perform routine fish weight sampling and salt/potassium bath treatments"],
             "activities": ["Seine net catch sampling and average weight calculation", "Diagnostic fish skin scrape and gill inspection", "Probiotic and partial water exchange treatment"],
             "resource": "Fish Health & Diagnostic Pathology Manual"},
            {"week": 4, "title": "Harvesting, Post-Harvest Smoking & Fish Market Enterprise",
             "objectives": ["Operate modern eco-friendly smoking kilns for post-harvest preservation", "Establish direct market pricing for fresh and processed catfish in Bayelsa"],
             "activities": ["Harvesting and grading live fish by size categories", "Kiln smoking, spice brining, and hygienic packaging practical", "Aquaculture enterprise budgeting and sales ledger"],
             "resource": "Fish Processing & Agribusiness Enterprise Manual"},
        ]
    elif any(k in skill_lower for k in ("web", "code", "software", "program", "tech", "ict", "computer")):
        weeks = [
            {"week": 1, "title": "Digital Literacy & Web Foundations",
             "objectives": ["Navigate developer tooling, terminals, and modern browsers", "Understand HTTP architecture and semantic HTML5 structuring"],
             "activities": ["Developer environment configuration and Git repo setup", "Build structured HTML5 technical documentation page", "Browser developer tools DOM inspection walkthrough"],
             "resource": "Web Development Foundations Guide"},
            {"week": 2, "title": "CSS3 Styling, Responsive Layouts & Design Systems",
             "objectives": ["Build mobile-first responsive layouts using CSS Flexbox and Grid", "Implement custom CSS design tokens and dark mode styling"],
             "activities": ["Build a responsive vocational business landing page", "CSS grid gallery and responsive media queries lab", "Accessibility (a11y) audit and color contrast tuning"],
             "resource": "Modern CSS & Responsive Design Manual"},
            {"week": 3, "title": "JavaScript DOM, Async Fetch & State Management",
             "objectives": ["Manipulate the DOM dynamically and handle asynchronous API requests", "Manage client-side state and offline storage with IndexedDB"],
             "activities": ["Build an interactive workshop checklist app with fetch", "Implement offline data persistence using localStorage/IndexedDB", "Form validation and real-time feedback drill"],
             "resource": "JavaScript & Web APIs Handbook"},
            {"week": 4, "title": "Full-Stack Deployment & Tech Freelancing Enterprise",
             "objectives": ["Deploy web applications to cloud platforms with CI/CD", "Price and pitch freelance software projects to local businesses"],
             "activities": ["Production build optimization and cloud deployment", "Project showcase portfolio page development", "Freelance proposal drafting and client contract review"],
             "resource": "Software Deployment & Freelancing Manual"},
        ]
    else:
        weeks = [
            {"week": 1, "title": f"Introduction to {skill_title}",
             "objectives": [f"Understand the scope of {skill_title}", "Identify essential workshop tools, materials, and safety protocols"],
             "activities": ["Tool identification exercise", "Workstation safety inspection", "Foundational practical walkthrough"],
             "resource": f"EduMinds {skill_title} Foundations Manual"},
            {"week": 2, "title": "Core Technical Operations",
             "objectives": ["Apply foundational trade techniques with precision", "Troubleshoot common operational errors and defects"],
             "activities": ["Supervised workshop practical", "Technique calibration drill", "Quality verification checklist"],
             "resource": f"EduMinds {skill_title} Technical Guide"},
            {"week": 3, "title": "Intermediate Project Execution",
             "objectives": ["Complete a trade project meeting professional tolerances", "Perform self-inspection and quality testing"],
             "activities": ["Full-scale project execution", "Material efficiency and waste reduction drill", "Peer critique and review"],
             "resource": f"EduMinds {skill_title} Project Manual"},
            {"week": 4, "title": "Quality Assurance, Safety Compliance & Enterprise",
             "objectives": ["Establish professional pricing and client record systems", "Comply with environmental health and safety regulations"],
             "activities": ["Final project quality review", "Client quotation and service pricing worksheet", "Professional portfolio documentation"],
             "resource": f"EduMinds {skill_title} Enterprise Manual"},
        ]

    bayelsa_section = {
        "headline": f"Bayelsa Resources for {skill_title}",
        "description": (
            "These local workshops, institutes, and programmes in Bayelsa State can supplement your "
            "online EduMinds learning with hands-on, in-person practice."
        ),
        "workshops": _bayelsa_workshops_for(category),
        "tip": (
            "Visit the Bayelsa State Vocational & Enterprise Development Agency (VEDA) office in "
            "Yenagoa for free registration and access to subsidised tools and materials."
        ),
    }

    return {
        "skill_title": skill_title,
        "category": category,
        "bayelsa_focus": bayelsa_focus,
        "total_weeks": len(weeks),
        "weeks": weeks,
        "bayelsa_section": bayelsa_section,
        "generated_by": "simulation",
    }


def generate_4week_curriculum(skill_title: str, category: str, bayelsa_focus: bool) -> dict:
    """
    Generate a structured 4-week curriculum for a vocational track.

    Attempts to use the Gemini REST API when GEMINI_API_KEY is present; falls
    back to a locally simulated curriculum otherwise.

    Returns a dict with: skill_title, category, bayelsa_focus, total_weeks,
    weeks (list[dict]), bayelsa_section (dict), generated_by (str).

    Prompt design notes (EduMinds Protocol):
    - Gemini is instructed with explicit Bayelsa economic context so that
      every generated activity is grounded in real local income opportunities
      (oil-and-gas support, fishing, farming, SMEs).
    - Each activity must name the specific tool or material required — this
      keeps responses practical and actionable for vocational learners.
    - Responses are kept concise because students access EduMinds on Android
      phones over low-bandwidth connections in Bayelsa.
    - 'generated_by' is set to "gemini" on success or "simulation" on fallback
      so API consumers can display appropriate provenance messaging.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if gemini_key:
        try:
            bayelsa_context = (
                "Bayelsa State, Nigeria is an oil-producing Niger Delta state whose economy centres on "
                "oil-and-gas support services, artisanal fishing, subsistence and commercial farming "
                "(cassava, plantain, yam, palm produce), riverine transport, and local trade/SMEs. "
                "Electricity supply is intermittent, so tool-based and offline-capable activities are preferred. "
                "Students typically own basic smartphones and can access low-bandwidth resources."
            )
            prompt = (
                f"You are the EduMinds AI Curriculum Designer for Bayelsa, Nigeria.\n\n"
                f"Context: {bayelsa_context}\n\n"
                f'Design a 4-week practical vocational curriculum for: "{skill_title}" (category: {category}).\n\n'
                "Requirements:\n"
                "1. Every activity must name the specific tools or materials a student needs "
                "(e.g., 'Use a hand-held clipper to practice fade cuts on a mannequin head').\n"
                "2. Tie at least one activity per week to a real Bayelsa economic opportunity "
                "(e.g., catering for oil-company events, tailoring uniforms for government workers, "
                "web development for local fishing cooperatives).\n"
                "3. Keep each objective and activity concise — students read on Android phones with slow data.\n"
                "4. The 'resource' field must name a specific affordable tool, free online guide, or local material.\n\n"
                "Return ONLY a JSON object with exactly this structure (all 4 weeks required):\n"
                "{\n"
                f'  "skill_title": "{skill_title}",\n'
                f'  "category": "{category}",\n'
                f'  "bayelsa_focus": {"true" if bayelsa_focus else "false"},\n'
                '  "total_weeks": 4,\n'
                '  "weeks": [\n'
                "    {\n"
                '      "week": 1,\n'
                '      "title": "week title",\n'
                '      "objectives": ["objective 1 (tool/outcome focused)", "objective 2"],\n'
                '      "activities": ["activity 1 — name the tool used", "activity 2", "activity 3 — Bayelsa economy link"],\n'
                '      "resource": "specific tool or free guide name"\n'
                "    }\n"
                "  ],\n"
                '  "bayelsa_section": {\n'
                '    "headline": "Bayelsa Resources for ...",\n'
                '    "description": "one sentence on local opportunity for this skill in Bayelsa",\n'
                '    "workshops": [{"name": "...", "type": "...", "location": "Yenagoa, Bayelsa"}],\n'
                '    "tip": "one actionable tip linking this skill to a Bayelsa income source"\n'
                "  }\n"
                "}"
            )
            text = _call_gemini(prompt, gemini_key, timeout=30)
            json_match = re.search(r"\{.*\}", text, re.DOTALL)
            if json_match:
                parsed = json.loads(json_match.group())
                # Always ensure local Bayelsa workshop data is present
                if "bayelsa_section" not in parsed or not parsed["bayelsa_section"].get("workshops"):
                    parsed.setdefault("bayelsa_section", {})
                    parsed["bayelsa_section"]["workshops"] = _bayelsa_workshops_for(category)
                parsed["generated_by"] = "gemini"
                return parsed
            logger.warning("Gemini response for curriculum '%s' contained no JSON; using simulation.", skill_title)
        except requests.exceptions.Timeout:
            logger.warning("Gemini API timed out for curriculum '%s'; using simulated curriculum.", skill_title)
        except requests.exceptions.HTTPError as ex:
            logger.warning("Gemini API HTTP error for curriculum '%s': %s; using simulated curriculum.", skill_title, ex)
        except (json.JSONDecodeError, ValueError) as ex:
            logger.warning("Gemini response parsing failed for curriculum '%s': %s; using simulated curriculum.", skill_title, ex)
        except Exception as ex:
            logger.warning("Unexpected Gemini error for curriculum '%s': %s; using simulated curriculum.", skill_title, ex)

    return _simulate_4week_curriculum(skill_title, category, bayelsa_focus)


# ---------------------------------------------------------------------------
# AI Chef's Eye — Catering Dish Grader (Gemini Pro Vision)
# ---------------------------------------------------------------------------

_CHEF_SYSTEM_PROMPT = (
    "You are a Master Chef and culinary instructor reviewing a student dish photo "
    "submitted by a catering student from Bayelsa, Nigeria. "
    "Evaluate the dish on Presentation (40%), Technique (30%), and Plating Professionalism (30%). "
    "Score the dish from 1 to 10 (whole numbers only). "
    "Provide exactly three short, specific, and encouraging improvement tips suitable for "
    "a vocational student. Keep each tip under 25 words. "
    "Return ONLY a JSON object with this exact structure:\n"
    "{\n"
    '  "score": <integer 1-10>,\n'
    '  "summary": "<one sentence overall assessment>",\n'
    '  "tips": ["<tip 1>", "<tip 2>", "<tip 3>"]\n'
    "}"
)

_CHEF_FALLBACK_TIPS = [
    "Garnish with fresh herbs or a lemon wedge to add colour and visual appeal to your plating.",
    "Ensure sauces are applied neatly — use a squeeze bottle for clean, precise lines on the plate.",
    "Wipe plate edges before serving; a clean rim signals professionalism to every customer.",
]


def _simulate_chef_grade() -> dict:
    """Fallback simulation when Gemini is unavailable."""
    score = random.randint(5, 9)
    summary = (
        "Your dish shows good effort! Focus on cleaner plating and consistent portion sizes "
        "to elevate your presentation to a professional standard."
    )
    return {"score": score, "summary": summary, "tips": _CHEF_FALLBACK_TIPS}


def grade_catering_dish(image_bytes: bytes, mime_type: str = "image/jpeg") -> dict:
    """
    Grade a catering student's dish photo using Gemini Pro Vision.

    Sends the image to the Gemini 1.5 Flash multimodal endpoint and asks it
    to act as a Master Chef.  Returns a dict:
        {
            "score": int (1-10),
            "summary": str,
            "tips": list[str]   # exactly 3 tips
        }

    Falls back to a simulation if GEMINI_API_KEY is not set or the API fails.
    The image is base64-encoded before transmission to keep the payload size
    small enough for low-bandwidth connections in Bayelsa.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if gemini_key:
        try:
            image_b64 = base64.b64encode(image_bytes).decode("utf-8")
            url = f"{GEMINI_API_BASE}/gemini-1.5-flash:generateContent?key={gemini_key}"
            payload = {
                "contents": [
                    {
                        "parts": [
                            {
                                "inline_data": {
                                    "mime_type": mime_type,
                                    "data": image_b64,
                                }
                            },
                            {"text": _CHEF_SYSTEM_PROMPT},
                        ]
                    }
                ]
            }
            response = requests.post(url, json=payload, timeout=45)
            response.raise_for_status()

            candidates = response.json().get("candidates", [])
            if not candidates:
                raise ValueError("Gemini returned no candidates")
            parts = candidates[0].get("content", {}).get("parts", [])
            if not parts:
                raise ValueError("Gemini candidate contains no parts")
            text = parts[0].get("text", "")

            json_match = re.search(r"\{.*\}", text, re.DOTALL)
            if not json_match:
                raise ValueError("Gemini response contained no JSON block")

            result = json.loads(json_match.group())

            # Validate and sanitise
            score = int(result.get("score", 5))
            score = max(1, min(10, score))
            summary = str(result.get("summary", "")).strip() or "Dish graded by AI Chef."
            tips = result.get("tips", [])
            if not isinstance(tips, list) or len(tips) < 3:
                tips = _CHEF_FALLBACK_TIPS
            tips = [str(t).strip() for t in tips[:3]]

            return {"score": score, "summary": summary, "tips": tips}

        except requests.exceptions.Timeout:
            logger.warning("Gemini timed out grading catering dish; using fallback.")
        except requests.exceptions.HTTPError as ex:
            logger.warning("Gemini HTTP error grading catering dish: %s; using fallback.", ex)
        except (json.JSONDecodeError, ValueError) as ex:
            logger.warning("Gemini response parsing failed for catering dish: %s; using fallback.", ex)
        except Exception as ex:
            logger.warning("Unexpected Gemini error grading catering dish: %s; using fallback.", ex)

    return _simulate_chef_grade()


# ---------------------------------------------------------------------------
# AI Barber's Eye — Haircut Photo Grader (Gemini Pro Vision)
# ---------------------------------------------------------------------------

_BARBER_SYSTEM_PROMPT = (
    "You are a Master Barber and grooming instructor reviewing a haircut photo "
    "submitted by a barbing student from Bayelsa, Nigeria. "
    "Evaluate the haircut on Symmetry (40%), Fade Quality (35%), and Clean Lines (25%). "
    "Score the haircut from 1 to 10 (whole numbers only). "
    "Provide exactly three short, specific, and encouraging improvement tips suitable for "
    "a vocational student. Keep each tip under 25 words. "
    "Return ONLY a JSON object with this exact structure:\n"
    "{\n"
    '  "score": <integer 1-10>,\n'
    '  "summary": "<one sentence overall assessment>",\n'
    '  "tips": ["<tip 1>", "<tip 2>", "<tip 3>"]\n'
    "}"
)

_BARBER_FALLBACK_TIPS = [
    "Check symmetry by combing both sides to the same length before making final cuts.",
    "Blend your fade gradually — use guard sizes in small steps for a smooth transition.",
    "Define the hairline with an outliner for clean, sharp edges that impress every client.",
]


def _simulate_barber_grade() -> dict:
    """Fallback simulation when Gemini is unavailable for barbing grading."""
    score = random.randint(5, 9)
    summary = (
        "Your haircut shows real promise! Focus on symmetry and blending your fade "
        "smoothly to achieve a professional finish."
    )
    return {"score": score, "summary": summary, "tips": _BARBER_FALLBACK_TIPS}


def grade_barbing_photo(image_bytes: bytes, mime_type: str = "image/jpeg") -> dict:
    """
    Grade a barbing student's haircut photo using Gemini Pro Vision.

    Returns a dict:
        {
            "score": int (1-10),
            "summary": str,
            "tips": list[str]   # exactly 3 tips
        }

    Falls back to a simulation if GEMINI_API_KEY is not set or the API fails.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if gemini_key:
        try:
            image_b64 = base64.b64encode(image_bytes).decode("utf-8")
            url = f"{GEMINI_API_BASE}/gemini-1.5-flash:generateContent?key={gemini_key}"
            payload = {
                "contents": [
                    {
                        "parts": [
                            {
                                "inline_data": {
                                    "mime_type": mime_type,
                                    "data": image_b64,
                                }
                            },
                            {"text": _BARBER_SYSTEM_PROMPT},
                        ]
                    }
                ]
            }
            response = requests.post(url, json=payload, timeout=45)
            response.raise_for_status()

            candidates = response.json().get("candidates", [])
            if not candidates:
                raise ValueError("Gemini returned no candidates")
            parts = candidates[0].get("content", {}).get("parts", [])
            if not parts:
                raise ValueError("Gemini candidate contains no parts")
            text = parts[0].get("text", "")

            json_match = re.search(r"\{.*\}", text, re.DOTALL)
            if not json_match:
                raise ValueError("Gemini response contained no JSON block")

            result = json.loads(json_match.group())

            score = int(result.get("score", 5))
            score = max(1, min(10, score))
            summary = str(result.get("summary", "")).strip() or "Haircut graded by AI Barber."
            tips = result.get("tips", [])
            if not isinstance(tips, list) or len(tips) < 3:
                tips = _BARBER_FALLBACK_TIPS
            tips = [str(t).strip() for t in tips[:3]]

            return {"score": score, "summary": summary, "tips": tips}

        except requests.exceptions.Timeout:
            logger.warning("Gemini timed out grading barbing photo; using fallback.")
        except requests.exceptions.HTTPError as ex:
            logger.warning("Gemini HTTP error grading barbing photo: %s; using fallback.", ex)
        except (json.JSONDecodeError, ValueError) as ex:
            logger.warning("Gemini response parsing failed for barbing photo: %s; using fallback.", ex)
        except Exception as ex:
            logger.warning("Unexpected Gemini error grading barbing photo: %s; using fallback.", ex)

    return _simulate_barber_grade()


# ---------------------------------------------------------------------------
# AI Tailor's Eye — Seam Photo Analyser (Gemini Pro Vision)
# ---------------------------------------------------------------------------

_TAILOR_SYSTEM_PROMPT = (
    "You are a Master Tailor and garment-construction instructor reviewing a seam photo "
    "submitted by a tailoring student from Bayelsa, Nigeria. "
    "Evaluate the seam on Straightness (40%), Stitch Consistency (35%), and Finish Quality (25%). "
    "Score the seam from 1 to 10 (whole numbers only). "
    "Provide exactly three short, specific, and encouraging improvement tips suitable for "
    "a vocational student. Keep each tip under 25 words. "
    "Return ONLY a JSON object with this exact structure:\n"
    "{\n"
    '  "score": <integer 1-10>,\n'
    '  "summary": "<one sentence overall assessment>",\n'
    '  "tips": ["<tip 1>", "<tip 2>", "<tip 3>"]\n'
    "}"
)

_TAILOR_FALLBACK_TIPS = [
    "Use tailor's chalk and a ruler to mark a straight guide line before sewing.",
    "Maintain steady fabric tension as you feed it through the machine for consistent stitches.",
    "Press seams open with an iron after sewing — a flat seam signals professional craftsmanship.",
]


def _simulate_tailor_grade() -> dict:
    """Fallback simulation when Gemini is unavailable for tailoring grading."""
    score = random.randint(5, 9)
    summary = (
        "Your seam work shows dedication! Focus on keeping a steady hand and consistent "
        "stitch length to achieve a professional finish."
    )
    return {"score": score, "summary": summary, "tips": _TAILOR_FALLBACK_TIPS}


def grade_tailoring_photo(image_bytes: bytes, mime_type: str = "image/jpeg") -> dict:
    """
    Grade a tailoring student's seam photo using Gemini Pro Vision.

    Returns a dict:
        {
            "score": int (1-10),
            "summary": str,
            "tips": list[str]   # exactly 3 tips
        }

    Falls back to a simulation if GEMINI_API_KEY is not set or the API fails.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if gemini_key:
        try:
            image_b64 = base64.b64encode(image_bytes).decode("utf-8")
            url = f"{GEMINI_API_BASE}/gemini-1.5-flash:generateContent?key={gemini_key}"
            payload = {
                "contents": [
                    {
                        "parts": [
                            {
                                "inline_data": {
                                    "mime_type": mime_type,
                                    "data": image_b64,
                                }
                            },
                            {"text": _TAILOR_SYSTEM_PROMPT},
                        ]
                    }
                ]
            }
            response = requests.post(url, json=payload, timeout=45)
            response.raise_for_status()

            candidates = response.json().get("candidates", [])
            if not candidates:
                raise ValueError("Gemini returned no candidates")
            parts = candidates[0].get("content", {}).get("parts", [])
            if not parts:
                raise ValueError("Gemini candidate contains no parts")
            text = parts[0].get("text", "")

            json_match = re.search(r"\{.*\}", text, re.DOTALL)
            if not json_match:
                raise ValueError("Gemini response contained no JSON block")

            result = json.loads(json_match.group())

            score = int(result.get("score", 5))
            score = max(1, min(10, score))
            summary = str(result.get("summary", "")).strip() or "Seam graded by AI Tailor."
            tips = result.get("tips", [])
            if not isinstance(tips, list) or len(tips) < 3:
                tips = _TAILOR_FALLBACK_TIPS
            tips = [str(t).strip() for t in tips[:3]]

            return {"score": score, "summary": summary, "tips": tips}

        except requests.exceptions.Timeout:
            logger.warning("Gemini timed out grading tailoring photo; using fallback.")
        except requests.exceptions.HTTPError as ex:
            logger.warning("Gemini HTTP error grading tailoring photo: %s; using fallback.", ex)
        except (json.JSONDecodeError, ValueError) as ex:
            logger.warning("Gemini response parsing failed for tailoring photo: %s; using fallback.", ex)
        except Exception as ex:
            logger.warning("Unexpected Gemini error grading tailoring photo: %s; using fallback.", ex)

    return _simulate_tailor_grade()


# ---------------------------------------------------------------------------
# Bayelsa Solar Calculator
# ---------------------------------------------------------------------------

# Average peak sun hours per month in Bayelsa, Nigeria (Yenagoa, ~4.5°N 6.3°E).
# Source: NASA POWER / PVGIS data for the Niger Delta region.
_BAYELSA_PEAK_SUN_HOURS_BY_MONTH = {
    1: 5.2,   # January   — harmattan, clear skies
    2: 5.5,   # February  — late harmattan, best irradiance
    3: 5.3,   # March     — transitional
    4: 4.8,   # April     — onset of rains
    5: 4.2,   # May       — rainy season begins
    6: 3.8,   # June      — peak rains
    7: 3.6,   # July      — peak rains
    8: 3.9,   # August    — rains ease slightly
    9: 4.1,   # September — late rains
    10: 4.5,  # October   — rains receding
    11: 5.0,  # November  — dry season onset
    12: 5.1,  # December  — harmattan dry season
}

# System design constants for Bayelsa's tropical off-grid context
_SYSTEM_EFFICIENCY = 0.80       # 80 % — accounts for wiring, inverter, and temperature losses
_PANEL_WATT_PEAK = 400          # Standard 400 Wp monocrystalline panel (widely available in Nigeria)
_BATTERY_VOLTAGE = 48           # 48 V battery bank (cost-effective at this scale)
_DEPTH_OF_DISCHARGE = 0.80      # 80 % DoD for lithium / lead-acid hybrid banks
_BATTERY_UNIT_KWH = 2.4         # 48 V × 50 Ah = 2.4 kWh per battery unit


def calculate_solar_requirements(daily_kwh: float, autonomy_days: float = 1.0) -> dict:
    """
    Calculate solar panel and battery requirements for a given daily energy demand
    using Bayelsa-specific peak sun hour data.

    Args:
        daily_kwh:      Daily energy consumption in kWh.
        autonomy_days:  Number of cloudy days the battery bank must cover (default 1).

    Returns a dict:
        {
            "panel_watts":    float,   # Total installed PV capacity in Watts
            "panel_count":    int,     # Number of 400 Wp panels required
            "battery_kwh":    float,   # Total usable battery capacity in kWh
            "battery_count":  int,     # Number of 2.4 kWh battery units required
            "peak_sun_hours": float,   # Bayelsa monthly average used for sizing
            "ai_summary":     str,     # Human-readable recommendation
        }
    """
    month = date.today().month
    peak_sun_hours = _BAYELSA_PEAK_SUN_HOURS_BY_MONTH.get(month, 4.5)

    # Panel sizing: daily_kwh / (PSH × efficiency) → total Wp needed
    panel_watts = (daily_kwh / (peak_sun_hours * _SYSTEM_EFFICIENCY)) * 1000
    panel_count = math.ceil(panel_watts / _PANEL_WATT_PEAK)
    actual_panel_watts = panel_count * _PANEL_WATT_PEAK

    # Battery sizing: daily_kwh × autonomy / DoD → usable kWh needed
    battery_kwh = (daily_kwh * autonomy_days) / _DEPTH_OF_DISCHARGE
    battery_count = math.ceil(battery_kwh / _BATTERY_UNIT_KWH)
    actual_battery_kwh = battery_count * _BATTERY_UNIT_KWH

    ai_summary = (
        f"For a {daily_kwh:.1f} kWh/day load in Bayelsa (peak sun: {peak_sun_hours} h), "
        f"you need {panel_count} × 400 Wp panel(s) ({actual_panel_watts} Wp total) and "
        f"{battery_count} × 2.4 kWh battery unit(s) ({actual_battery_kwh:.1f} kWh usable) "
        f"for {autonomy_days:.0f}-day autonomy. "
        "Install panels facing due south at a 5–10° tilt for best year-round yield in the Niger Delta."
    )

    return {
        "panel_watts": round(actual_panel_watts, 1),
        "panel_count": panel_count,
        "battery_kwh": round(actual_battery_kwh, 1),
        "battery_count": battery_count,
        "peak_sun_hours": peak_sun_hours,
        "ai_summary": ai_summary,
    }


def _simulate_ai_tutor(
    question: str,
    skill_title: Optional[str] = None,
    week_number: Optional[int] = None,
    chapter_topic: Optional[str] = None,
    reading_context: Optional[str] = None,
    mode: Optional[str] = "general",
    trade_category: Optional[str] = None,
) -> dict:
    """
    Expert rule-based vocational diagnostic & tutor engine.
    Provides root-cause diagnosis, step-by-step troubleshooting, safety warnings, and shop tips
    tailored for Nigerian and Niger Delta workshop apprentices.
    """
    q_lower = (question or "").lower()
    skill_lower = (skill_title or "").lower()
    topic_lower = (chapter_topic or "").lower()
    cat_lower = (trade_category or "").lower()

    # 1. Marine & Outboard Engine Troubleshooting
    if "marine" in skill_lower or "engine" in q_lower or "outboard" in q_lower or "boat" in q_lower or "yamaha" in q_lower:
        root_cause = "Fuel delivery blockage, ignition timing drift, or water pump impeller wear from sediment."
        if "tell-tale" in q_lower or "water" in q_lower or "overheat" in q_lower or "cooling" in q_lower:
            answer = (
                "Weak or absent cooling water tell-tale stream indicates a blocked indicator nozzle, salt/debris crusting in the water passages, or a worn rubber impeller. "
                "Do not continue running the powerhead without positive water flow to prevent cylinder head warping or piston seizure."
            )
            diag_steps = [
                "1. Clear tell-tale outlet nozzle with a flexible nylon wire or monofilament fishing line while idling in clean water.",
                "2. Inspect lower unit water intake grates for riverine silt, weeds, or plastic debris.",
                "3. If flow remains weak, drop the lower unit and inspect the rubber water pump impeller for cracked or stiffened vanes.",
                "4. Check thermostat opening temperature (typically 50–60°C) in a heated water bath.",
            ]
            tools = ["10mm & 12mm socket set", "Flexible nylon clearing wire", "Replacement neoprene impeller", "Marine waterproof grease"]
        elif "start" in q_lower or "crank" in q_lower or "spark" in q_lower or "flood" in q_lower:
            answer = (
                "Failure to start or hard starting usually stems from stale fuel, contaminated carburetor idle jets, incorrect fuel-to-oil mix ratio, or fouled spark plugs. "
                "In the Niger Delta's high humidity, fuel tank condensation frequently introduces water droplets into the float bowl."
            )
            diag_steps = [
                "1. Check fuel line primer bulb firmness and verify the fuel tank breather cap vent screw is open.",
                "2. Remove spark plugs and inspect gap (0.030 in / 0.75 mm); look for wet black fouling or electrode erosion.",
                "3. Drain carburetor float bowl screw to check for water separation or sediment.",
                "4. Test spark intensity with an inline tester (strong blue-white snap indicates good CDI/coil health).",
            ]
            tools = ["Spark plug socket (13/16 in or 21mm)", "Feeler gauge set", "Carburetor jet cleaning wire", "Fresh 50:1 2T marine premix"]
        else:
            answer = (
                f"For marine engine systems ({chapter_topic or 'two-stroke & four-stroke powerheads'}), "
                "troubleshooting follows systematic fuel, spark, compression, and cooling verification. "
                "Always adhere to the standard 50:1 TC-W3 2-stroke outboard oil premix ratio."
            )
            diag_steps = [
                "1. Verify fuel supply quality, filter cleanliness, and tank venting.",
                "2. Test spark plug electrode condition, gap (0.030 in), and CDI ignition pulses.",
                "3. Perform cylinder compression test (minimum 90–120 PSI across all cylinders with <10% variation).",
                "4. Inspect propeller shear pin and sacrificial zinc anodes for galvanic decay.",
            ]
            tools = ["Compression tester", "Spark plug wrench", "Multimeter for CDI test", "Grease gun with marine waterproof grease"]

        tips = [
            "Flush cooling passages with clean fresh water after operating in salt or brackish Delta waters.",
            "Inspect propeller shear pins and sacrificial zinc anodes monthly to prevent galvanic corrosion.",
            "Always secure fuel line quick-disconnect fittings and verify primer bulb firmness before starting.",
        ]
        safety = "Ensure engine kill-switch lanyard is securely fastened to operator and disconnect spark plug boots before inspecting or rotating the propeller."

    # 2. Solar PV & Inverter Systems
    elif "solar" in skill_lower or "inverter" in q_lower or "battery" in q_lower or "photovoltaic" in q_lower:
        root_cause = "Under-voltage battery cutoff, high ambient heat inverter throttling, or panel shading/soiling."
        if "overload" in q_lower or "alarm" in q_lower or "e0" in q_lower or "fault" in q_lower or "trip" in q_lower:
            answer = (
                "Inverter overload alarms and trip codes (e.g., E04/E07) occur when instantaneous surge loads (refrigerators, water pumps, power tools) exceed rated surge capacity, "
                "or when battery voltage sags below low-voltage disconnect (LVD) threshold under heavy load."
            )
            diag_steps = [
                "1. Disconnect high-inductive loads and restart inverter to verify whether the fault clears.",
                "2. Measure terminal DC voltage across the battery bank under load using a digital multimeter.",
                "3. Check for loose battery cable lugs, corroded terminals, or undersized DC cables causing excessive voltage drop.",
                "4. Inspect cooling fan vents for dust blockage in high-ambient workshop temperatures.",
            ]
            tools = ["Digital Multimeter (True RMS)", "DC Clamp Meter", "Torque wrench for terminal bolts", "Wire brush & petroleum jelly"]
        else:
            answer = (
                f"In solar power installations ({chapter_topic or 'system sizing & wiring'}), "
                "optimize daily energy yield by factoring in Bayelsa's high-humidity tropical cloud cover (average 4.5 peak sun hours) "
                "and setting panels at a 5–10° south-facing tilt for natural rainwater dust clearing."
            )
            diag_steps = [
                "1. Measure open-circuit voltage (Voc) and short-circuit current (Isc) of PV strings in full sunlight.",
                "2. Verify MPPT charge controller bulk/absorption/float charge voltage setpoints for the battery chemistry.",
                "3. Inspect DC surge protection device (SPD) status window and ensure solid grounding rod connection.",
                "4. Check for partial shading from overhanging tree branches or building rooflines.",
            ]
            tools = ["MC4 crimping tool & disconnect tool", "DC Clamp Meter (0-100A)", "Solar irradiance meter", "Digital Multimeter"]

        tips = [
            "Use MC4 waterproof connectors and UV-rated double-insulated solar cables for all outdoor runs.",
            "Install DC surge protectors and appropriately sized DC circuit breakers between panels and charge controller.",
            "Never mix lead-acid and lithium battery banks in parallel on the same charge bus.",
        ]
        safety = "Solar panel strings generate lethal DC voltages (>100V DC) even under overcast skies. Always isolate DC disconnect switches before touching terminal lugs."

    # 3. Welding & Metal Fabrication
    elif "weld" in skill_lower or "arc" in q_lower or "fabricat" in q_lower or "smaw" in q_lower or "gmaw" in q_lower:
        root_cause = "Incorrect arc length, damp electrodes, contaminated base metal, or incorrect travel angle."
        if "porosity" in q_lower or "hole" in q_lower or "bubble" in q_lower:
            answer = (
                "Weld porosity is caused by gas entrapment in the molten weld pool, most commonly due to moisture in electrode coatings, "
                "rust/oil/mill scale on the joint, or excessive arc length allowing atmospheric air contamination."
            )
            diag_steps = [
                "1. Clean joint bevel edges back to bright metal using an angle grinder with a flap disc (remove all rust and paint).",
                "2. Use dry electrodes stored in a heated rod oven at 70–100°C (especially for low-hydrogen E7018 rods).",
                "3. Shorten the arc length to approximately the diameter of the electrode core wire (2–3mm).",
                "4. Shield outdoor welding operations from Delta coastal breezes to maintain shielding gas / slag envelope.",
            ]
            tools = ["Angle grinder with wire brush & flap disc", "Chipping hammer", "Electrode drying oven", "Welding gauge for throat thickness"]
        else:
            answer = (
                f"For welding and fabrication ({chapter_topic or 'SMAW / GMAW joints'}), "
                "maintain correct electrode drag angle (10–15°) and steady travel speed to avoid slag inclusions and undercut. "
                "Set amperage to match electrode diameter (e.g., 90–110A for 3.2mm E6013)."
            )
            diag_steps = [
                "1. Calibrate welding machine current output on scrap plate before welding primary workpiece.",
                "2. Maintain a tight 2-3mm arc gap and observe weld pool freeze pattern.",
                "3. Thoroughly deslag each pass before laying subsequent root, hot, or cap beads.",
                "4. Inspect finished bead for uniform width, ripple consistency, and lack of undercut.",
            ]
            tools = ["Auto-darkening welding helmet (Shade 10-12)", "Chipping hammer & steel wire brush", "Fillet weld gauge", "Leather welding gloves"]

        tips = [
            "Preheat thick structural steel sections to 100°C in humid environments to minimize hydrogen-induced cracking.",
            "Thoroughly chip slag between multi-pass weld beads using a chipping hammer and wire brush.",
            "Store welding electrodes in a heated dry rod oven at 70°C to prevent moisture absorption.",
        ]
        safety = "Always wear shade 10-12 welding helmets, flame-retardant leather aprons, and ensure proper workshop cross-ventilation against toxic metal fumes."

    # 4. Professional Barbing & Grooming
    elif "barb" in skill_lower or "fade" in q_lower or "clipper" in q_lower or "haircut" in q_lower:
        root_cause = "Misaligned blade teeth, lack of lubrication, zero-gap blade overlap, or dull cutting blade."
        if "pull" in q_lower or "snag" in q_lower or "heat" in q_lower or "noise" in q_lower:
            answer = (
                "Clipper pulling or overheating occurs when blade teeth are dry, dirty, or misaligned, or when the magnetic motor power screw needs calibration. "
                "A hot blade causes client discomfort and accelerates motor wear."
            )
            diag_steps = [
                "1. Remove blade screws, clean hair debris from drive lever and sponge, and check moving blade sharpness.",
                "2. Apply 3 drops of clipper oil across blade teeth and 1 drop on each back rail; run for 10 seconds and wipe excess.",
                "3. Align the stationary blade 0.5mm to 1mm above the moving blade to ensure zero-gap without pinching skin.",
                "4. Adjust the right-side power screw clockwise until buzzing starts, then turn counter-clockwise 1/4 turn to optimal torque.",
            ]
            tools = ["Magnetic screwdriver", "Clipper oil & cleaning brush", "Blade alignment gauge / flat surface", "Disinfectant spray (Clippercide)"]
        else:
            answer = (
                f"For professional barbing and grooming ({chapter_topic or 'fades & clipper ergonomics'}), "
                "establish clean baseline guidelines with a zero-guard or trimmer. Utilize the clipper lever mechanism ('open', 'half', 'closed') "
                "to blend transitions seamlessly without creating harsh demarcation lines."
            )
            diag_steps = [
                "1. Disinfect tools with Barbicide or spray before every client interaction.",
                "2. Establish primary guideline with trimmer at temple or occipital bone.",
                "3. Open lever fully on 1-guard and create a 1/2-inch soft graduation zone.",
                "4. Use the clipper corner (3-4 teeth) with a flicking wrist motion to erase line demarcations.",
            ]
            tools = ["Adjustable lever clippers", "Magnetic guards #0.5 through #4", "Outliner trimmer", "Barber cape & neck strips"]

        tips = [
            "Disinfect clipper blades with hospital-grade Barbicide spray or Clippercide between every client.",
            "Use a 5-point oiling technique on clipper teeth after every 3 haircuts to prevent blade overheating.",
            "Hold clippers with relaxed wrist ergonomics to avoid repetitive strain injury.",
        ]
        safety = "Never reuse disposable razor blades. Immediately discard used blades into a puncture-proof biohazard sharps container."

    # 5. Tailoring & Garment Construction
    elif "tailor" in skill_lower or "fashion" in skill_lower or "sew" in q_lower or "stitch" in q_lower:
        root_cause = "Incorrect thread tension, bent/blunt sewing needle, incorrect bobbin winding, or dirty feed dog."
        if "skip" in q_lower or "bunch" in q_lower or "bird" in q_lower or "thread" in q_lower:
            answer = (
                "Skipped stitches and 'bird-nesting' (bunched thread underneath fabric) are almost always caused by upper thread threading errors, "
                "a bent or dull needle, or incorrect bobbin case tension. When thread bunches underneath, the issue is almost always in the upper tension disk."
            )
            diag_steps = [
                "1. Completely rethread the machine with the presser foot UP so the thread seats properly between tension disks.",
                "2. Replace needle with a new sharp needle of the correct size (e.g. Size 14/90 for cotton/ankara, Size 16/100 for denim/canvas).",
                "3. Check bobbin rotation direction (it should spin counter-clockwise as thread pulls through tension spring).",
                "4. Remove throat plate and clean lint buildup from feed dogs and hook race with a brush.",
            ]
            tools = ["Small flathead screwdriver", "Needle pack (Size 11, 14, 16)", "Machine lint brush & oil", "Fabric scrap for test stitches"]
        else:
            answer = (
                f"In tailoring and garment construction ({chapter_topic or 'pattern drafting & seam finishing'}), "
                "always press seams open with a steam iron immediately after sewing. Accurate body measurements and adding correct seam allowances (1.5 cm standard) "
                "prevent fitting discrepancies."
            )
            diag_steps = [
                "1. Test tension settings on fabric scrap before stitching main garment panels.",
                "2. Cut fabric along grainline and mark notch points accurately.",
                "3. Pin seam lines perpendicular to stitching direction.",
                "4. Press every seam immediately on a tailor's ham or flat ironing board.",
            ]
            tools = ["Fabric shears (dressmaking)", "Tailor's measuring tape & chalk", "Pressing iron & cloth", "Seam ripper"]

        tips = [
            "Test tension settings on fabric scrap before stitching main garment panels.",
            "Use sharp fabric shears exclusively for cloth to maintain blade edge alignment.",
            "Reinforce high-stress seams (crotch, armholes) with double stitching or French seams.",
        ]
        safety = "Keep finger guard in place on industrial lockstitch machines and unplug iron when unattended."

    # 6. Plumbing & Pipefitting
    elif "plumb" in skill_lower or "pipe" in q_lower or "irrigation" in q_lower or "ppr" in q_lower:
        root_cause = "Overheating / underheating during PPR fusion, improper pipe square cut, or lack of expansion allowance."
        answer = (
            f"For plumbing and pipe systems ({chapter_topic or 'PPR welding & pipe sizing'}), "
            "allow exact heating depth and fusion timing on PPR socket fusion machines (5-7 seconds at 260°C for 20mm/25mm pipes). "
            "Never rotate or twist pipes during joint insertion."
        )
        diag_steps = [
            "1. Cut pipe square using a dedicated ratchet pipe cutter and deburr inner edge.",
            "2. Mark insertion depth with a pencil (14mm for 20mm pipe, 16mm for 25mm pipe).",
            "3. Insert pipe and fitting into heated Teflon dies simultaneously without twisting.",
            "4. Hold joint firmly for 4–6 seconds cooling time before releasing.",
        ]
        tools = ["PPR socket fusion machine (260°C calibrated)", "Ratchet pipe cutter", "Pipe reamer/deburrer", "Pressure testing pump"]
        tips = [
            "Deburr inner pipe edges before joining to prevent flow turbulence and sediment buildup.",
            "Apply Teflon tape clockwise around male threaded fittings with 4-6 tight wraps.",
            "Pressure-test distribution lines at 1.5x operating pressure for 30 minutes before concealing in walls.",
        ]
        safety = "PPR fusion heating heads reach 260°C. Wear heat-resistant leather gloves and place tool on its safety stand between welds."

    # 7. Electrical & Generators
    elif "electr" in skill_lower or "generator" in q_lower or "wiring" in q_lower or "avr" in q_lower:
        root_cause = "Loose neutral connection, worn carbon brushes, blown Automatic Voltage Regulator (AVR), or grounding fault."
        answer = (
            f"When troubleshooting electrical and generator systems ({chapter_topic or 'distribution & protection'}), "
            "always verify supply voltage stability (220–240V AC 50Hz in Nigeria). A generator producing 0V or high surging voltage typically indicates AVR failure or carbon brush slip ring wear."
        )
        diag_steps = [
            "1. Inspect generator carbon brushes on the rotor slip ring for even wear and spring tension.",
            "2. Test output voltage with a True-RMS multimeter at generator breaker terminals.",
            "3. If voltage is erratic or absent, inspect AVR sensing wires and replace AVR module.",
            "4. Check earthing rod resistance in local soil (target < 5 ohms) and inspect Earth-Neutral bonding.",
        ]
        tools = ["Digital Multimeter (CAT III 600V)", "Insulated screwdriver set (1000V)", "Earth resistance clamp tester", "Replacement AVR unit"]
        tips = [
            "Always follow color codes: Brown/Red (Live), Blue/Black (Neutral), Green/Yellow (Earth).",
            "Use properly rated circuit breakers (MCBs) matching cable current carrying capacity.",
            "Install a surge protector before sensitive workshop machinery.",
        ]
        safety = "Always lockout/tagout electrical supplies and test for voltage absence with a calibrated meter before touching live busbars."

    # 8. General / Other Technical Tracks
    else:
        root_cause = "Calibration offset, tool wear, or deviation from standard procedural checklist."
        answer = (
            f"Regarding your question on {skill_title or 'Vocational Mastery'}"
            + (f" (Week {week_number}: {chapter_topic})" if chapter_topic else "")
            + ": Focus on systematic diagnostic methodology—identify symptoms, isolate variables, verify measurements against tolerances, and execute step-by-step corrective procedures."
        )
        diag_steps = [
            "1. Perform a visual pre-check of all mechanical connections, safety guards, and cables.",
            "2. Consult technical manual / blueprint specifications for correct operating tolerances.",
            "3. Isolate the affected component and test with standard measuring instruments.",
            "4. Execute corrective repair and conduct a full functional test run before customer delivery.",
        ]
        tools = ["Workshop measurement kit (calipers, tape measure)", "Standard hand tool set", "Personal Protective Equipment (PPE)"]
        tips = [
            "Maintain a daily practical shop journal documenting tools used, measurements, and tolerances.",
            "Always verify raw material specs and calibrate measuring instruments before cutting or assembling.",
            "Inspect safety guards, electrical cords, and emergency stop switches before operating machinery.",
        ]
        safety = "Wear personal protective equipment (PPE) appropriate for the trade at all times in the workshop."

    return {
        "answer": answer,
        "practical_tips": tips,
        "safety_warning": safety,
        "diagnostic_steps": diag_steps,
        "tools_required": tools,
        "root_cause": root_cause,
        "source": "expert_rules",
    }


def ask_gemini_tutor(
    question: str,
    skill_title: Optional[str] = None,
    week_number: Optional[int] = None,
    chapter_topic: Optional[str] = None,
    reading_context: Optional[str] = None,
    mode: Optional[str] = "general",
    trade_category: Optional[str] = None,
) -> dict:
    """
    Query the Gemini API as an expert vocational study assistant & diagnostic engineer.
    Provides practical explanations, actionable workshop tips, diagnostic steps, and safety protocols.
    Falls back to curated technical rules if the API is offline.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if gemini_key:
        try:
            context_block = ""
            if skill_title:
                context_block += f"Vocational Track: {skill_title}\n"
            if trade_category:
                context_block += f"Trade Category: {trade_category}\n"
            if week_number:
                context_block += f"Week Number: Week {week_number}\n"
            if chapter_topic:
                context_block += f"Chapter Topic / Module: {chapter_topic}\n"
            if reading_context:
                context_block += f"Relevant Workshop Excerpt: {reading_context[:500]}\n"

            prompt = (
                "You are the EduMinds Master Vocational Instructor and Senior Diagnostic Engineer, "
                "supporting vocational apprentices and craftsmen in Bayelsa and Nigeria. "
                "Provide an authoritative, clear, and highly actionable technical troubleshooting and study response.\n\n"
                f"{context_block}\n"
                f"Student's Query / Problem: {question}\n\n"
                "Return only a valid JSON object matching this exact schema (no markdown fences, no outer text):\n"
                "{\n"
                '  "answer": "Clear, direct, and supportive technical explanation (2-3 paragraphs) breaking down the concept or repair procedure step-by-step.",\n'
                '  "root_cause": "Brief summary of the most probable root cause of the fault or mistake.",\n'
                '  "diagnostic_steps": ["Step 1: Check ...", "Step 2: Inspect ...", "Step 3: Measure ...", "Step 4: Execute fix ..."],\n'
                '  "practical_tips": ["Pro shop tip 1", "Pro shop tip 2", "Pro shop tip 3"],\n'
                '  "tools_required": ["Tool/part 1", "Tool/part 2", "Tool/part 3"],\n'
                '  "safety_warning": "Critical safety precaution for this trade / procedure."\n'
                "}\n"
            )

            text = _call_gemini(prompt, gemini_key, timeout=25)
            json_match = re.search(r"\{.*\}", text, re.DOTALL)
            if json_match:
                parsed = json.loads(json_match.group())
                return {
                    "answer": parsed.get("answer", text),
                    "practical_tips": parsed.get("practical_tips", []),
                    "safety_warning": parsed.get("safety_warning"),
                    "diagnostic_steps": parsed.get("diagnostic_steps", []),
                    "tools_required": parsed.get("tools_required", []),
                    "root_cause": parsed.get("root_cause"),
                    "source": "gemini",
                }
            logger.warning("Gemini AI tutor response contained no JSON; falling back to rule simulation.")
        except Exception as exc:
            logger.warning("Gemini AI tutor call failed: %s; using rule simulation.", exc)

    return _simulate_ai_tutor(
        question=question,
        skill_title=skill_title,
        week_number=week_number,
        chapter_topic=chapter_topic,
        reading_context=reading_context,
        mode=mode,
        trade_category=trade_category,
    )


