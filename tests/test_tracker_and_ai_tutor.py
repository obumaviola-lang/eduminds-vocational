"""
tests/test_tracker_and_ai_tutor.py

Tests for:
1. Interactive Chapter & Checklist Tracker (GET /api/v1/chapters/{skill_id}, POST /api/v1/progress/update).
2. Per-student isolation of progress state.
3. Gemini AI Study Assistant (POST /api/v1/ai/tutor) with trade-specific contextual tutoring, safety warnings, and practical tips.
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


def _create_verified_student(client: TestClient, username: str, email: str, password: str = "SecurePass123!"):
    reg_resp = client.post("/register", json={"username": username, "email": email, "password": password})
    assert reg_resp.status_code == 201, reg_resp.text
    token = reg_resp.json()["verification_token"]
    client.get(f"/verify-email?token={token}")

    login_resp = client.post("/token", data={"username": email, "password": password})
    assert login_resp.status_code == 200
    access_token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}


def test_progress_tracking_and_chapters_flow(client: TestClient, db: Session):
    # 1. Setup a test vocational skill with 2 chapters and checklist items
    skill = models.VocationalSkill(
        title="Interactive Marine Engine Track",
        category="Technical",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)

    ch1 = models.VideoChapter(
        vocational_skill_id=skill.id,
        title="Week 1: Safety & Carburetor Basics",
        week_number=1,
        video_url="https://example.com/ch1.mp4",
        reading_material="Always clean carburetor jets with compressed air.",
        order_index=1,
    )
    ch2 = models.VideoChapter(
        vocational_skill_id=skill.id,
        title="Week 2: Spark Plugs & Fuel Filters",
        week_number=2,
        video_url="https://example.com/ch2.mp4",
        reading_material="Inspect spark plug gap (0.030 in).",
        order_index=2,
    )
    db.add_all([ch1, ch2])
    db.commit()
    db.refresh(ch1)
    db.refresh(ch2)

    item1 = models.ChecklistItem(chapter_id=ch1.id, text="Check fuel line connection", order_index=1)
    item2 = models.ChecklistItem(chapter_id=ch1.id, text="Wear protective safety goggles", order_index=2)
    item3 = models.ChecklistItem(chapter_id=ch2.id, text="Inspect zinc anode", order_index=1)
    db.add_all([item1, item2, item3])
    db.commit()
    db.refresh(item1)
    db.refresh(item2)
    db.refresh(item3)

    # 2. Verify unauthenticated requests return 401 Unauthorized
    assert client.get(f"/api/v1/chapters/{skill.id}").status_code == 401
    assert client.post("/api/v1/progress/update", json={"chapter_id": ch1.id}).status_code == 401

    # 3. Create Student A and Student B
    headers_a = _create_verified_student(client, "student_alpha", "student.alpha@eduminds.org")
    headers_b = _create_verified_student(client, "student_beta", "student.beta@eduminds.org")

    # 4. Student A inspects chapters initially -> all incomplete & unchecked
    resp_a = client.get(f"/api/v1/chapters/{skill.id}", headers=headers_a)
    assert resp_a.status_code == 200
    chapters_a = resp_a.json()
    assert len(chapters_a) == 2
    assert chapters_a[0]["is_completed"] is False
    assert all(chk["is_checked"] is False for chk in chapters_a[0]["checklist_items"])

    # 5. Student A updates progress: completes Chapter 1 and checks Item 1
    update_payload = {
        "skill_id": skill.id,
        "chapter_id": ch1.id,
        "chapter_completed": True,
        "checklist_item_id": item1.id,
        "checklist_checked": True,
    }
    update_resp = client.post("/api/v1/progress/update", json=update_payload, headers=headers_a)
    assert update_resp.status_code == 200
    upd_data = update_resp.json()
    assert upd_data["is_chapter_completed"] is True
    assert upd_data["is_checklist_checked"] is True
    assert upd_data["completed_chapters_count"] == 1
    assert upd_data["total_chapters_count"] == 2
    assert upd_data["completed_checklists_count"] == 1
    assert upd_data["total_checklists_count"] == 3
    assert upd_data["progress_percentage"] == 50.0

    # 6. Student A inspects chapters -> Chapter 1 is completed, Item 1 is checked, Item 2 is unchecked
    resp_a_after = client.get(f"/api/v1/chapters/{skill.id}", headers=headers_a)
    assert resp_a_after.status_code == 200
    ch_list_a = resp_a_after.json()
    assert ch_list_a[0]["is_completed"] is True
    assert ch_list_a[0]["checklist_items"][0]["is_checked"] is True
    assert ch_list_a[0]["checklist_items"][1]["is_checked"] is False
    assert ch_list_a[1]["is_completed"] is False

    # 7. Student B inspects chapters -> isolated, still completely incomplete
    resp_b = client.get(f"/api/v1/chapters/{skill.id}", headers=headers_b)
    assert resp_b.status_code == 200
    ch_list_b = resp_b.json()
    assert ch_list_b[0]["is_completed"] is False
    assert ch_list_b[0]["checklist_items"][0]["is_checked"] is False


def test_ai_study_assistant_endpoint(client: TestClient, db: Session):
    headers = _create_verified_student(client, "student_ai_tester", "student.ai@eduminds.org")

    # 1. Unauthenticated request -> 401
    unauth_resp = client.post("/api/v1/ai/tutor", json={"question": "How do I tune a 2-stroke outboard engine?"})
    assert unauth_resp.status_code == 401

    # 2. Empty question -> 400
    empty_resp = client.post("/api/v1/ai/tutor", json={"question": "   "}, headers=headers)
    assert empty_resp.status_code == 400

    # 3. Question on Marine Engine Troubleshooting
    marine_resp = client.post(
        "/api/v1/ai/tutor",
        json={
            "question": "How do I fix a flooding carburetor on a Yamaha outboard?",
            "topic": "Carburetor Rebuild",
            "week_number": 3,
        },
        headers=headers,
    )
    assert marine_resp.status_code == 200
    data = marine_resp.json()
    assert "answer" in data and len(data["answer"]) > 20
    assert isinstance(data["practical_tips"], list) and len(data["practical_tips"]) > 0
    assert data["safety_warning"] is not None

    # 4. Question with chapter_id context
    test_skill = models.VocationalSkill(
        title="Welding and Pipe Fabrication Track",
        category="Technical",
        bayelsa_focus=True,
    )
    db.add(test_skill)
    db.commit()
    db.refresh(test_skill)

    test_ch = models.VideoChapter(
        vocational_skill_id=test_skill.id,
        title="Week 4: SMAW Joint Fit-Up",
        week_number=4,
        video_url="https://example.com/weld.mp4",
        reading_material="Preheat thick structural steel sections to 100C.",
        order_index=1,
    )
    db.add(test_ch)
    db.commit()
    db.refresh(test_ch)

    ch_resp = client.post(
        "/api/v1/ai/tutor",
        json={
            "question": "What tools do I need for this week's workshop?",
            "chapter_id": test_ch.id,
        },
        headers=headers,
    )
    assert ch_resp.status_code == 200
    ch_data = ch_resp.json()
    assert ch_data["topic"] == test_ch.title
    assert len(ch_data["answer"]) > 10
    assert ch_data["skill_title"] == test_skill.title
