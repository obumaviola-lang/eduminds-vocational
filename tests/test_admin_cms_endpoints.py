"""
tests/test_admin_cms_endpoints.py

Unit & Integration tests for Course Content Management System (CMS) endpoints:
- GET /api/v1/admin/courses
- POST /api/v1/admin/courses
- POST /api/v1/admin/courses/{course_id}/modules
- PUT /api/v1/admin/update-video
- Student portal reflection via GET /api/v1/chapters/{skill_id}
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import auth, models


def test_admin_cms_courses_crud(client: TestClient, admin_user: models.User, student_user: models.User, db: Session):
    admin_token = auth.create_access_token(data={"sub": admin_user.username, "role": "admin"})
    student_token = auth.create_access_token(data={"sub": student_user.username, "role": "student"})
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    student_headers = {"Authorization": f"Bearer {student_token}"}

    # 1. Unauthorized student attempt
    resp = client.post(
        "/api/v1/admin/courses",
        headers=student_headers,
        json={"title": "Unauthorized Course", "category": "Technical"},
    )
    assert resp.status_code == 403

    # 2. Admin creates new course
    resp = client.post(
        "/api/v1/admin/courses",
        headers=admin_headers,
        json={
            "title": "Precision Agriculture & Drone Systems",
            "category": "Agriculture",
            "bayelsa_focus": True,
        },
    )
    assert resp.status_code == 201
    course_data = resp.json()
    assert course_data["title"] == "Precision Agriculture & Drone Systems"
    course_id = course_data["id"]

    # 3. Admin lists courses
    resp = client.get("/api/v1/admin/courses", headers=admin_headers)
    assert resp.status_code == 200
    courses_list = resp.json()
    assert any(c["id"] == course_id for c in courses_list)

    # 4. Admin adds Module / Chapter for Week 1
    resp = client.post(
        f"/api/v1/admin/courses/{course_id}/modules",
        headers=admin_headers,
        json={
            "week_number": 1,
            "title": "Week 1: Drone Calibration & Flight Safety Protocols",
            "description": "Standard operating guidelines for pre-flight multirotor calibration.",
            "video_url": "https://youtu.be/Cn0gMCt5814",
            "duration_seconds": 720.0,
            "checklist_items": [
                "Check battery voltage levels",
                "Calibrate compass & IMU sensors",
                "Verify return-to-home GPS lock",
            ],
        },
    )
    assert resp.status_code == 200
    module_data = resp.json()
    assert module_data["week_number"] == 1
    assert module_data["embed_url"] == "https://www.youtube.com/embed/Cn0gMCt5814"
    assert len(module_data["checklist_items"]) == 3

    # 5. Student queries chapters endpoint
    resp = client.get(f"/api/v1/chapters/{course_id}", headers=student_headers)
    assert resp.status_code == 200
    chapters = resp.json()
    assert len(chapters) == 1
    assert chapters[0]["week_number"] == 1
    assert chapters[0]["embed_url"] == "https://www.youtube.com/embed/Cn0gMCt5814"
    assert chapters[0]["title"] == "Week 1: Drone Calibration & Flight Safety Protocols"

    # 6. Admin updates video URL via PUT /api/v1/admin/update-video
    resp = client.put(
        "/api/v1/admin/update-video",
        headers=admin_headers,
        json={
            "course_id": course_id,
            "week_number": 1,
            "video_url": "https://www.youtube.com/watch?v=1La4QzGeaaQ",
        },
    )
    assert resp.status_code == 200
    updated_data = resp.json()
    assert updated_data["embed_url"] == "https://www.youtube.com/embed/1La4QzGeaaQ"

    # 7. Student checks chapters again
    resp = client.get(f"/api/v1/chapters/{course_id}", headers=student_headers)
    assert resp.status_code == 200
    chapters = resp.json()
    assert chapters[0]["embed_url"] == "https://www.youtube.com/embed/1La4QzGeaaQ"
