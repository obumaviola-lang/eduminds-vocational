"""
tests/test_video_management_e2e.py

Comprehensive End-to-End Integration Tests for Multi-Course Video Management:
- Tests PUT /api/v1/admin/update-video with full authentication and validation across all 9 vocational tracks.
- Verifies week selection (1 to 12) and automatic YouTube embed normalization.
- Verifies database persistence and student portal GET /api/v1/chapters/{skill_id} responses.
- Ensures no 502/500 errors and verified embed playback URLs for student portals.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import auth, models

ACTIVE_COURSES = [
    {"slug": "barbing", "name": "Barbing & Modern Grooming", "test_url": "https://youtu.be/Cn0gMCt5814", "expected_embed": "https://www.youtube.com/embed/Cn0gMCt5814"},
    {"slug": "catering", "name": "Catering & Culinary Arts", "test_url": "https://www.youtube.com/watch?v=1La4QzGeaaQ", "expected_embed": "https://www.youtube.com/embed/1La4QzGeaaQ"},
    {"slug": "hairdressing", "name": "Hairdressing & Cosmetology", "test_url": "https://www.youtube.com/watch?v=0uB1m52sZmw", "expected_embed": "https://www.youtube.com/embed/0uB1m52sZmw"},
    {"slug": "tailoring", "name": "Fashion Design & Tailoring", "test_url": "https://www.youtube.com/watch?v=2vjPBrBU-TM", "expected_embed": "https://www.youtube.com/embed/2vjPBrBU-TM"},
    {"slug": "solar", "name": "Solar Energy Installation", "test_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "expected_embed": "https://www.youtube.com/embed/dQw4w9WgXcQ"},
    {"slug": "marine-engine", "name": "Marine Engine Maintenance", "test_url": "https://www.youtube.com/watch?v=oHg5SJYRHA0", "expected_embed": "https://www.youtube.com/embed/oHg5SJYRHA0"},
    {"slug": "aquaculture", "name": "Aquaculture & Fish Farming", "test_url": "https://www.youtube.com/watch?v=J7e9wE2k9fE", "expected_embed": "https://www.youtube.com/embed/J7e9wE2k9fE"},
    {"slug": "welding", "name": "Welding & Fabrication", "test_url": "https://www.youtube.com/watch?v=CevxZvSJLk8", "expected_embed": "https://www.youtube.com/embed/CevxZvSJLk8"},
    {"slug": "plumbing", "name": "Plumbing & Pipefitting", "test_url": "https://www.youtube.com/watch?v=3JZ_D3ELwOQ", "expected_embed": "https://www.youtube.com/embed/3JZ_D3ELwOQ"},
]


def test_update_video_across_all_nine_tracks(client: TestClient, admin_user: models.User, student_user: models.User, db: Session):
    """Test deploying video updates to all 9 vocational courses and verifying student reflection."""
    admin_token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    student_token = auth.create_access_token(data={"sub": student_user.username, "role": "student"})
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    student_headers = {"Authorization": f"Bearer {student_token}"}

    for course in ACTIVE_COURSES:
        payload = {
            "course_slug": course["slug"],
            "course_name": course["name"],
            "week_number": 1,
            "title": f"{course['name']} - Week 1 Core Fundamentals",
            "video_url": course["test_url"],
        }

        # 1. Admin updates video
        resp = client.put("/api/v1/admin/update-video", json=payload, headers=admin_headers)
        assert resp.status_code == 200, f"Failed for {course['name']}: {resp.text}"
        data = resp.json()

        assert data["status"] == "success"
        assert data["week_number"] == 1
        assert data["embed_url"] == course["expected_embed"]
        assert "youtube.com/embed/" in data["video_url"]
        skill_id = data["skill_id"]

        # 2. Student queries chapters endpoint
        chap_resp = client.get(f"/api/v1/chapters/{skill_id}", headers=student_headers)
        assert chap_resp.status_code == 200
        chapters = chap_resp.json()
        assert len(chapters) > 0

        w1 = next((c for c in chapters if c["week_number"] == 1), None)
        assert w1 is not None
        assert w1["embed_url"] == course["expected_embed"]


def test_update_video_week_twelve(client: TestClient, admin_user: models.User, db: Session):
    """Verify updating week 12 for an advanced curriculum module."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    payload = {
        "course_slug": "solar",
        "week_number": 12,
        "title": "Solar Capstone Commissioning & Inspection",
        "video_url": "https://youtu.be/L_LUpnjgPso",
    }
    resp = client.put("/api/v1/admin/update-video", json=payload, headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["week_number"] == 12
    assert data["embed_url"] == "https://www.youtube.com/embed/L_LUpnjgPso"
