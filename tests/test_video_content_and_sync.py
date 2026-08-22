"""
tests/test_video_content_and_sync.py

Tests for:
1. Rich video streaming and content metadata (stream_url, thumbnail_url, duration_seconds, transcript segments, workshop media resources).
2. Live student progress integration and interactive checklist toggles.
3. Real-time Gemini AI Study Assistant (POST /api/v1/ai/tutor) contextual integration with active chapter metadata.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models
from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def _create_verified_student(client: TestClient, username: str, email: str, password: str = "SecureStudent2026!"):
    reg_resp = client.post("/register", json={"username": username, "email": email, "password": password})
    assert reg_resp.status_code == 201, reg_resp.text
    token = reg_resp.json()["verification_token"]
    client.get(f"/verify-email?token={token}")

    login_resp = client.post("/token", data={"username": email, "password": password})
    assert login_resp.status_code == 200
    access_token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}


def test_rich_video_chapter_and_media_endpoints(client: TestClient, db: Session):
    # 1. Setup Skill with custom transcript and resources
    skill = models.VocationalSkill(
        title="Solar Power Systems & Inverters",
        category="Renewable Energy",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)

    custom_transcript = [
        {"id": "t1", "startSec": 0.0, "endSec": 30.0, "text": "Solar panel mounting fundamentals in Bayelsa."},
        {"id": "t2", "startSec": 30.0, "endSec": 90.0, "text": "Connecting MC4 waterproof connectors securely."},
    ]
    custom_resources = [
        {"title": "Inverter Wiring Diagram", "url": "/static/diagrams/solar_inverter_w1.svg", "type": "diagram", "size_kb": 140},
        {"title": "Solar Installation Safety Handbook", "url": "/static/handbooks/solar_safety.pdf", "type": "pdf", "size_kb": 320},
    ]

    ch1 = models.VideoChapter(
        vocational_skill_id=skill.id,
        title="Week 1: Photovoltaic Array Layout",
        week_number=1,
        video_url="https://example.com/solar_w1.mp4",
        stream_url="https://example.com/solar_w1/master.m3u8",
        thumbnail_url="https://example.com/solar_w1_thumb.jpg",
        duration_seconds=420.0,
        transcript_json=custom_transcript,
        resources_json=custom_resources,
        reading_material="Always ensure DC disconnect is open before wiring strings.",
        order_index=1,
    )
    db.add(ch1)
    db.commit()
    db.refresh(ch1)

    item1 = models.ChecklistItem(chapter_id=ch1.id, text="Verify open circuit voltage (Voc)", order_index=1)
    db.add(item1)
    db.commit()
    db.refresh(item1)

    # 2. Authenticate student and query chapters
    headers = _create_verified_student(client, "solar_student", "solar.student@eduminds.org")
    resp = client.get(f"/api/v1/chapters/{skill.id}", headers=headers)
    assert resp.status_code == 200, resp.text
    chapters = resp.json()
    assert len(chapters) >= 1

    ch_data = chapters[0]
    assert ch_data["title"] == "Week 1: Photovoltaic Array Layout"
    assert ch_data["stream_url"] == "https://example.com/solar_w1/master.m3u8"
    assert ch_data["thumbnail_url"] == "https://example.com/solar_w1_thumb.jpg"
    assert ch_data["duration_seconds"] == 420.0
    assert len(ch_data["transcript"]) == 2
    assert ch_data["transcript"][0]["text"] == "Solar panel mounting fundamentals in Bayelsa."
    assert len(ch_data["resources"]) == 2
    assert ch_data["resources"][0]["type"] == "diagram"
    assert ch_data["is_completed"] is False
    assert ch_data["checklist_items"][0]["is_checked"] is False

    # 3. Simulate Video Completion Milestone via /progress/update
    milestone_resp = client.post(
        "/api/v1/progress/update",
        json={
            "skill_id": skill.id,
            "chapter_id": ch1.id,
            "chapter_completed": True,
        },
        headers=headers,
    )
    assert milestone_resp.status_code == 200
    m_data = milestone_resp.json()
    assert m_data["is_chapter_completed"] is True
    assert m_data["completed_chapters_count"] >= 1

    # 4. Verify chapter reflects is_completed = True
    after_resp = client.get(f"/api/v1/chapters/{skill.id}", headers=headers)
    assert after_resp.status_code == 200
    assert after_resp.json()[0]["is_completed"] is True

    # 5. Query AI Study Assistant with active chapter context
    ai_resp = client.post(
        "/api/v1/ai/tutor",
        json={
            "question": "What is the correct tilt angle for solar panels in Yenagoa?",
            "chapter_id": ch1.id,
            "skill_id": skill.id,
        },
        headers=headers,
    )
    assert ai_resp.status_code == 200
    ai_data = ai_resp.json()
    assert "answer" in ai_data and len(ai_data["answer"]) > 10
    assert isinstance(ai_data["practical_tips"], list)
    assert ai_data["safety_warning"] is not None
    assert ai_data["topic"] == "Week 1: Photovoltaic Array Layout"
