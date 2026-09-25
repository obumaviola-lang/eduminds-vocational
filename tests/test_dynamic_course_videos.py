"""
tests/test_dynamic_course_videos.py

Unit and integration tests for dynamic course and multi-week video upload,
FFmpeg web-transcoding pipeline, and curriculum management across all vocational tracks.
"""

import io
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models, auth


def test_list_all_available_courses(client: TestClient, admin_user: models.User):
    """Test listing all vocational courses available for video management."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/v1/admin/courses/tracks", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_tracks"] >= 5
    slugs = [t["slug"] for t in data["tracks"]]
    assert "barbing" in slugs or "catering" in slugs or "solar" in slugs


def test_upload_catering_week2_video(client: TestClient, admin_user: models.User, db: Session):
    """Test dynamic video upload & transcoding for Catering - Week 2."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    fake_video = io.BytesIO(b"dummy catering week 2 video bytes")
    response = client.post(
        "/api/v1/admin/courses/catering/weeks/2/videos",
        headers=headers,
        files={"file": ("knife_skills_practical.mp4", fake_video, "video/mp4")},
        data={
            "title": "Mastering Commercial Knife Skills & Julienne Cuts",
            "sop": "Sharpen high-carbon chef knives to 20-degree angle. Maintain claw grip on all prep cutting boards.",
            "reading_material": "Culinary knife safety manual for professional commercial kitchens in Bayelsa.",
            "order_index": "1",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["status"] == "ready"
    assert data["course"]["week_number"] == 2
    assert "Knife Skills" in data["chapter"]["title"]
    assert "/uploads/videos/" in data["chapter"]["video_url"]
    assert "catering" in data["chapter"]["video_url"]
    assert data["encoding_specs"]["container"] == "mp4"
    assert data["encoding_specs"]["resolution"] == "1920x1080"
    assert data["encoding_specs"]["frame_rate"] == "30fps"
    assert data["encoding_specs"]["faststart_moov_header"] is True

    chapter_id = data["chapter"]["id"]
    db_ch = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    assert db_ch is not None
    assert db_ch.week_number == 2


def test_upload_hairdressing_week3_video(client: TestClient, admin_user: models.User, db: Session):
    """Test dynamic video upload & transcoding for Hairdressing - Week 3."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    fake_video = io.BytesIO(b"dummy hairdressing video bytes")
    response = client.post(
        "/api/v1/admin/courses/hairdressing/weeks/3/videos",
        headers=headers,
        files={"file": ("braiding_techniques.mp4", fake_video, "video/mp4")},
        data={
            "title": "Knotless Braiding & Scalp Tension Management",
            "sop": "Sanitize sectioning combs between clients. Apply water-based edge control to reduce hairline tension.",
            "reading_material": "Advanced braiding techniques for natural and relaxed hair types.",
            "order_index": "1",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["course"]["week_number"] == 3
    assert "Braiding" in data["chapter"]["title"]


def test_list_and_delete_course_week_videos(client: TestClient, admin_user: models.User, db: Session):
    """Test listing and deleting video chapters for dynamic course and week."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    # Upload to Solar Week 4
    fake_video = io.BytesIO(b"dummy solar video")
    res = client.post(
        "/api/v1/admin/courses/solar/weeks/4/videos",
        headers=headers,
        files={"file": ("solar_inverter_wiring.mp4", fake_video, "video/mp4")},
        data={"title": "Hybrid Inverter Synchronization & Battery Bank Wiring"},
    )
    ch_id = res.json()["chapter"]["id"]

    # List Week 4
    list_res = client.get("/api/v1/admin/courses/solar/weeks/4/videos", headers=headers)
    assert list_res.status_code == 200
    assert list_res.json()["total_videos"] >= 1

    # List All Weeks for Solar
    all_res = client.get("/api/v1/admin/courses/solar/videos", headers=headers)
    assert all_res.status_code == 200
    assert any(v["id"] == ch_id for v in all_res.json()["videos"])

    # Add checklist item
    chk_res = client.post(
        f"/api/v1/admin/courses/solar/weeks/4/videos/{ch_id}/checklist",
        headers=headers,
        data={"text": "Measure DC bus voltage before connecting main inverter switch."},
    )
    assert chk_res.status_code == 201

    # Delete
    del_res = client.delete(f"/api/v1/admin/courses/solar/weeks/4/videos/{ch_id}", headers=headers)
    assert del_res.status_code == 200

    # Ensure removed
    deleted_ch = db.query(models.VideoChapter).filter(models.VideoChapter.id == ch_id).first()
    assert deleted_ch is None
