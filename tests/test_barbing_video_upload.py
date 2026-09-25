"""
tests/test_barbing_video_upload.py

Unit and integration tests for Barbing Course - Week 1 Video Upload & Management module.
Tests:
- Admin authorization enforcement
- Video file upload and web-transcoding pipeline
- Barbing Week 1 database linkage
- Listing Week 1 videos
- Deleting Week 1 video chapters
- Adding checklist items
"""

import io
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models, auth


def test_barbing_week1_upload_unauthorized(client: TestClient):
    """Ensure non-admin/unauthenticated requests cannot upload videos."""
    fake_video = io.BytesIO(b"dummy video content")
    response = client.post(
        "/api/v1/admin/courses/barbing/week1/videos",
        files={"file": ("test_sanitation.mp4", fake_video, "video/mp4")},
        data={"title": "Tool Sanitation & Disinfection"},
    )
    assert response.status_code in [401, 403]


def test_barbing_week1_upload_success(client: TestClient, admin_user: models.User, db: Session):
    """Test successful upload, transcoding metadata, and database linkage."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    fake_video = io.BytesIO(b"dummy mp4 video bytes for testing")
    response = client.post(
        "/api/v1/admin/courses/barbing/week1/videos",
        headers=headers,
        files={"file": ("week1_sanitation_practical.mp4", fake_video, "video/mp4")},
        data={
            "title": "Hospital-Grade Tool Sanitation & 5-Point Clipper Lubrication",
            "sop": "Immerse all detachable blades in bactericidal solution for 10 minutes. Apply 5 drops clipper oil.",
            "reading_material": "Comprehensive hygiene standard for Bayelsa barbershop environments.",
            "order_index": "1",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["status"] == "ready"
    assert data["course"]["week_number"] == 1
    assert "Sanitation" in data["chapter"]["title"]
    assert data["chapter"]["video_url"].startswith("/uploads/videos/barbing/week1/")
    assert data["encoding_specs"]["container"] == "mp4"
    assert data["encoding_specs"]["resolution"] == "1920x1080"
    assert data["encoding_specs"]["frame_rate"] == "30fps"
    assert data["encoding_specs"]["faststart_moov_header"] is True

    chapter_id = data["chapter"]["id"]

    # Verify Chapter exists in DB
    db_chapter = db.query(models.VideoChapter).filter(models.VideoChapter.id == chapter_id).first()
    assert db_chapter is not None
    assert db_chapter.week_number == 1
    assert db_chapter.sop is not None


def test_barbing_week1_list_videos(client: TestClient, admin_user: models.User, db: Session):
    """Test listing all Week 1 videos."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    # Upload a video
    fake_video = io.BytesIO(b"video bytes")
    client.post(
        "/api/v1/admin/courses/barbing/week1/videos",
        headers=headers,
        files={"file": ("clipper_maintenance.mp4", fake_video, "video/mp4")},
        data={"title": "Clipper Disassembly & Maintenance", "order_index": "2"},
    )

    # List
    list_res = client.get("/api/v1/admin/courses/barbing/week1/videos", headers=headers)
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert list_data["week_number"] == 1
    assert list_data["total_videos"] >= 1
    assert any("Clipper Disassembly" in v["title"] for v in list_data["videos"])


def test_barbing_week1_delete_video(client: TestClient, admin_user: models.User, db: Session):
    """Test deleting a Week 1 video."""
    token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    headers = {"Authorization": f"Bearer {token}"}

    # Upload
    fake_video = io.BytesIO(b"video to delete")
    res = client.post(
        "/api/v1/admin/courses/barbing/week1/videos",
        headers=headers,
        files={"file": ("to_delete.mp4", fake_video, "video/mp4")},
        data={"title": "Temporary Video to Delete"},
    )
    ch_id = res.json()["chapter"]["id"]

    # Delete
    del_res = client.delete(f"/api/v1/admin/courses/barbing/week1/videos/{ch_id}", headers=headers)
    assert del_res.status_code == 200

    # Ensure deleted
    deleted_ch = db.query(models.VideoChapter).filter(models.VideoChapter.id == ch_id).first()
    assert deleted_ch is None
