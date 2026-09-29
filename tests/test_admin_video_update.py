"""
tests/test_admin_video_update.py

Unit and integration tests for Admin Video Management and smart YouTube embed conversion:
- PUT /api/v1/admin/update-chapter-video authentication & authorization
- Smart YouTube link parser (short URL, watch URL, shorts, raw IDs)
- Dynamic chapter update & retrieval
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models, auth
from app.services.video_transcoder import normalize_youtube_embed_url, extract_youtube_video_id


def test_youtube_url_normalizer():
    """Verify smart YouTube embed URL parser across diverse link formats."""
    raw_id = "Cn0gMCt5814"
    expected_embed = f"https://www.youtube.com/embed/{raw_id}"

    assert extract_youtube_video_id("https://youtu.be/Cn0gMCt5814") == raw_id
    assert extract_youtube_video_id("https://www.youtube.com/watch?v=Cn0gMCt5814") == raw_id
    assert extract_youtube_video_id("https://www.youtube.com/embed/Cn0gMCt5814") == raw_id
    assert extract_youtube_video_id("https://youtube.com/shorts/Cn0gMCt5814") == raw_id
    assert extract_youtube_video_id("Cn0gMCt5814") == raw_id

    assert normalize_youtube_embed_url("https://youtu.be/Cn0gMCt5814") == expected_embed
    assert normalize_youtube_embed_url("https://www.youtube.com/watch?v=Cn0gMCt5814&t=10s") == expected_embed
    assert normalize_youtube_embed_url("Cn0gMCt5814") == expected_embed


def test_update_chapter_video_unauthorized(client: TestClient):
    """Ensure unauthenticated users cannot update chapter video URLs."""
    response = client.put(
        "/api/v1/admin/update-chapter-video",
        json={"week_number": 1, "video_url": "https://youtu.be/Cn0gMCt5814"},
    )
    assert response.status_code in [401, 403]


def test_update_chapter_video_admin_success(client: TestClient, admin_user: models.User, db: Session):
    """Ensure admins can dynamically update chapter video URLs with smart YouTube conversion."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Update Barbing Week 1 with short YouTube URL
    response = client.put(
        "/api/v1/admin/update-chapter-video",
        headers=headers,
        json={
            "week_number": 1,
            "video_url": "https://youtu.be/Cn0gMCt5814",
            "course_slug": "barbing",
            "title": "Week 1: Sanitation, Sterilization, and Tool Safety",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["week_number"] == 1
    assert data["video_url"] == "https://www.youtube.com/embed/Cn0gMCt5814"
    assert data["embed_url"] == "https://www.youtube.com/embed/Cn0gMCt5814"

    # 2. Update Barbing Week 2 with full watch URL
    response2 = client.put(
        "/api/v1/admin/update-chapter-video",
        headers=headers,
        json={
            "week_number": 2,
            "video_url": "https://www.youtube.com/watch?v=Cn0gMCt5814",
            "course_slug": "barbing",
        },
    )
    assert response2.status_code == 200
    data2 = response2.json()
    assert data2["week_number"] == 2
    assert data2["video_url"] == "https://www.youtube.com/embed/Cn0gMCt5814"

    # 3. Update Catering track using /api/v1/admin/update-video alias and course_id
    catering_skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.title.ilike("%catering%")).first()
    if catering_skill:
        response3 = client.put(
            "/api/v1/admin/update-video",
            headers=headers,
            json={
                "course_id": catering_skill.id,
                "week_number": 1,
                "video_url": "https://youtu.be/Cn0gMCt5814",
                "title": "Catering Week 1 Masterclass",
            },
        )
        assert response3.status_code == 200
        data3 = response3.json()
        assert data3["status"] == "success"
        assert data3["skill_id"] == catering_skill.id
        assert data3["embed_url"] == "https://www.youtube.com/embed/Cn0gMCt5814"

    # 4. Query Week 1 videos list to ensure the update is reflected
    list_res = client.get("/api/v1/admin/courses/barbing/week1/videos", headers=headers)
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert len(list_data["videos"]) >= 1
    w1_vid = next(v for v in list_data["videos"] if v["week_number"] == 1)
    assert "https://www.youtube.com/embed/Cn0gMCt5814" in (w1_vid["embed_url"] or w1_vid["video_url"])
