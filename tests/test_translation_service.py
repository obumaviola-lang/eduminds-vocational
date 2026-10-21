"""
tests/test_translation_service.py — Test suite for NKENNEAi Nigerian Pidgin translation integration.
"""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.translation_service import translation_service, NKENNEAiTranslationService


def test_translation_service_direct_pidgin():
    """Verify that translation service translates vocational safety sentences to authentic Pidgin."""
    svc = NKENNEAiTranslationService()
    res = svc.translate_text("Ensure you disconnect power before starting to clean clipper blades")
    assert res["original"] == "Ensure you disconnect power before starting to clean clipper blades"
    assert "Make sure say you" in res["translated"]
    assert "commot light" in res["translated"]
    assert res["target_lang"] == "pcm"
    assert "NKENNEAi" in res["provider"]


def test_translation_service_sop_item():
    """Verify translating a technical SOP step with action and caution."""
    svc = NKENNEAiTranslationService()
    sop_item = {
        "stepNumber": 1,
        "title": "Clean and Sanitize Clipper Blades",
        "action": "Ensure that you inspect the blades carefully before starting work.",
        "caution": "Warning: High voltage or sharp blade hazard.",
        "standardMetric": "Zero-gap clearance 0.5mm",
    }
    translated = svc.translate_sop_item(sop_item)
    assert translated["stepNumber"] == 1
    assert "pidgin" in translated
    assert "original" in translated
    assert "wash and sterilize" in translated["pidgin"]["title"].lower() or "clean" in translated["pidgin"]["title"].lower()
    assert "make sure say you" in translated["pidgin"]["action"].lower()
    assert "standardMetric" in translated["pidgin"]


def test_translation_service_caching():
    """Verify in-memory caching saves latency and records hit stats."""
    svc = NKENNEAiTranslationService()
    text = "Key takeaways for catering kitchen safety and hygiene."
    res1 = svc.translate_text(text)
    assert res1["cached"] is False

    res2 = svc.translate_text(text)
    assert res2["cached"] is True
    assert res2["translated"] == res1["translated"]


def test_api_translate_endpoint():
    """Verify POST /api/v1/translate endpoint."""
    client = TestClient(app)
    resp = client.post(
        "/api/v1/translate",
        json={"text": "Wear personal protective equipment before practical work.", "target_lang": "pcm"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "translated" in data
    assert "safety gear" in data["translated"].lower()
    assert data["target_lang"] == "pcm"


def test_api_translate_sop_endpoint():
    """Verify POST /api/v1/translate/sop endpoint."""
    client = TestClient(app)
    resp = client.post(
        "/api/v1/translate/sop",
        json={
            "sops": [
                {
                    "stepNumber": 1,
                    "title": "Check Seam Allowance",
                    "action": "Ensure you verify blade angle and maintain steady pressure.",
                    "caution": "Do not rush the stitching process.",
                }
            ]
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "success"
    assert len(data["sops"]) == 1
    assert "pidgin" in data["sops"][0]


def test_api_translate_preview_endpoint():
    """Verify POST /api/v1/translate/preview endpoint for CMS Studio."""
    client = TestClient(app)
    resp = client.post(
        "/api/v1/translate/preview",
        json={
            "title": "Week 1: Barbing Fundamentals & Hygiene",
            "sop": "Ensure you sanitize clipper heads in Barbicide for 10 minutes.",
            "reading_material": "Learn how to disinfect your tools and prepare your workstation properly.",
            "custom_text": "Customer satisfaction is our priority.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "preview" in data
    assert data["preview"]["title_pidgin"] is not None
    assert data["preview"]["sop_pidgin"] is not None
    assert "barbicide" in data["preview"]["sop_pidgin"].lower()


def test_api_translate_status_endpoint():
    """Verify GET /api/v1/translate/status endpoint."""
    client = TestClient(app)
    resp = client.get("/api/v1/translate/status")
    assert resp.status_code == 200
    data = resp.json()
    assert data["provider"] == "NKENNEAi"
    assert data["status"] == "ready"
    assert any(lang["code"] == "pcm" for lang in data["supported_languages"])
