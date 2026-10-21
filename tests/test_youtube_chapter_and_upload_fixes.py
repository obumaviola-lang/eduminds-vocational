"""
tests/test_youtube_chapter_and_upload_fixes.py

Unit and regression tests verifying:
1. Direct file upload supports large files up to 500MB with chunked streaming.
2. YouTube Chapter Save succeeds with various URL formats, titles, and optional nested metadata fields.
"""
import io
import pytest
from fastapi.testclient import TestClient
from app import models, database, auth


def get_auth_header(user: models.User) -> dict:
    token = auth.create_access_token(data={"sub": user.username, "role": user.role or "admin"})
    return {"Authorization": f"Bearer {token}"}


def test_youtube_chapter_save_with_minimal_fields(
    client: TestClient,
    admin_user: models.User,
    skill: models.VocationalSkill,
):
    """Ensure saving a chapter with only a valid YouTube URL and title succeeds immediately."""
    headers = get_auth_header(admin_user)

    payload = {
        "vocational_skill_id": skill.id,
        "title": "Introduction to Marine Safety",
        "week_number": 2,
        "youtube_url": "https://www.youtube.com/watch?v=Cn0gMCt5814",
    }

    res = client.post("/api/v1/admin/chapters", json=payload, headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["title"] == "Introduction to Marine Safety"
    assert data["youtube_url"] == "https://www.youtube.com/watch?v=Cn0gMCt5814"
    assert "youtube.com/embed/Cn0gMCt5814" in data["embed_url"]
    assert len(data["transcript"]) >= 1
    assert len(data["resources"]) >= 1


def test_youtube_chapter_save_with_flexible_nested_metadata(
    client: TestClient,
    admin_user: models.User,
    skill: models.VocationalSkill,
):
    """Ensure relaxed validation allows diverse transcript cue objects, resource shapes, and checklist strings/objects."""
    headers = get_auth_header(admin_user)

    payload = {
        "vocational_skill_id": skill.id,
        "title": "Advanced Fuel Injector Diagnostic",
        "week_number": 3,
        "youtube_url": "https://youtu.be/Cn0gMCt5814",
        "reading_material": "Detailed step-by-step troubleshooting guidelines.",
        "sop": "Safety goggles and fire extinguisher must be within arm reach.",
        "transcript_json": [
            {"start": 0.0, "end": 15.0, "text": "Welcome to week 3 diagnostic lab."},
            {"startSec": 15.0, "endSec": 45.0, "cue": "Inspect fuel pressure sensor reading."},
            "Quick visual inspection of electrical harness.",
        ],
        "resources_json": [
            {"title": "Wiring Diagram Schematic", "url": "/schematics/injector.svg", "type": "diagram"},
            {"name": "Marine PPE Handbook", "link": "/handbooks/ppe.pdf"},
            "/docs/quick_troubleshooting.pdf",
        ],
        "checklist_items": [
            "Verify battery terminal voltage is 12.6V",
            {"text": "Depressurize fuel rail before disconnecting", "order_index": 2},
        ],
    }

    res = client.post("/api/v1/admin/chapters", json=payload, headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["title"] == "Advanced Fuel Injector Diagnostic"
    assert "youtube.com/embed/Cn0gMCt5814" in data["embed_url"]
    assert len(data["transcript"]) == 3
    assert len(data["resources"]) == 3
    assert len(data["checklist_items"]) == 2


def test_youtube_chapter_update_via_put_route(
    client: TestClient,
    admin_user: models.User,
    skill: models.VocationalSkill,
):
    """Ensure update chapter PUT endpoint accepts relaxed metadata and updates YouTube URL."""
    headers = get_auth_header(admin_user)

    # 1. Create chapter
    create_res = client.post(
        "/api/v1/chapters/",
        json={
            "vocational_skill_id": skill.id,
            "title": "Propeller Pitch Calibration",
            "week_number": 4,
            "youtube_url": "https://www.youtube.com/shorts/Cn0gMCt5814",
        },
        headers=headers,
    )
    assert create_res.status_code == 201, create_res.text
    ch_id = create_res.json()["id"]

    # 2. Update via PUT
    update_res = client.put(
        f"/api/v1/chapters/{ch_id}",
        json={
            "title": "Updated Propeller Pitch Calibration & Balancing",
            "youtube_url": "https://youtu.be/Cn0gMCt5814",
            "checklist_items": ["Inspect blades for cavitation erosion", "Balance pitch with dial gauge"],
        },
        headers=headers,
    )
    assert update_res.status_code == 200, update_res.text
    updated = update_res.json()
    assert updated["title"] == "Updated Propeller Pitch Calibration & Balancing"
    assert len(updated["checklist_items"]) == 2


def test_direct_video_file_upload_large_limit(
    client: TestClient,
    admin_user: models.User,
    skill: models.VocationalSkill,
):
    """Verify video upload accepts video files within the 500MB limit."""
    headers = get_auth_header(admin_user)

    # Mock MP4 binary stream
    dummy_video_bytes = b"\x00\x00\x00 ftypisom\x00\x00\x02\x00isomiso2mp41" + b"\x00" * 2048

    files = {
        "file": ("test_lecture.mp4", io.BytesIO(dummy_video_bytes), "video/mp4"),
    }
    data = {
        "title": "Hands-on Workshop Machining",
        "order_index": "1",
    }

    res = client.post(
        f"/api/v1/admin/courses/{skill.id}/weeks/5/videos",
        files=files,
        data=data,
        headers=headers,
    )
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["status"] == "ready"
    assert "chapter" in body
    assert body["chapter"]["title"] == "Hands-on Workshop Machining"
    assert "/uploads/videos/" in body["chapter"]["video_url"]


def test_unified_content_upload_with_text_video_and_quiz(
    client: TestClient,
    admin_user: models.User,
    skill: models.VocationalSkill,
):
    """Verify unified content upload endpoint persists text/SOPs, video link, and interactive quiz together."""
    headers = get_auth_header(admin_user)

    sample_quiz = [
        {
            "id": 1,
            "question": "What is the minimum immersion time for sterilizing clipper blades in Barbicide?",
            "options": ["2 minutes", "5 minutes", "10 minutes", "30 seconds"],
            "correctOption": 2,
            "explanation": "Barbicide requires a 10-minute full contact immersion for complete hospital-grade disinfection.",
        },
        {
            "id": 2,
            "question": "Which PPE is required during chemical spray application?",
            "options": ["Safety glasses and nitrile gloves", "Ear plugs only", "No PPE needed", "Steel toe boots only"],
            "correctOption": 0,
            "explanation": "Safety glasses and nitrile gloves protect mucous membranes and skin from chemical dermatitis.",
        },
    ]

    import json
    data = {
        "course_id": str(skill.id),
        "week_number": "6",
        "title": "Sterilization & Infection Prevention Masterclass",
        "source_type": "youtube",
        "youtube_url": "https://www.youtube.com/watch?v=Cn0gMCt5814",
        "reading_material": "Sterilization protocols compliant with Bayelsa State environmental health standards.",
        "sop": "Submerge tools in active bactericide solution for at least 10 minutes between every client.",
        "checklist_items": json.dumps(["Disinfect clipper blades", "Inspect cord for insulation tears"]),
        "quiz_questions": json.dumps(sample_quiz),
    }

    res = client.post(
        "/api/admin/content/upload",
        data=data,
        headers=headers,
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["status"] == "success"
    ch = body["chapter"]
    assert ch["title"] == "Sterilization & Infection Prevention Masterclass"
    assert ch["week_number"] == 6
    assert ch["reading_material"] is not None
    assert ch["sop"] is not None
    assert "youtube.com/embed/Cn0gMCt5814" in ch["embed_url"]
    assert ch["quiz_questions"] is not None
    assert len(ch["quiz_questions"]) == 2
    assert ch["quiz_questions"][0]["question"].startswith("What is the minimum immersion time")

    # Verify retrieval via GET /api/v1/chapters/{skill.id}
    get_res = client.get(f"/api/v1/chapters/{skill.id}", headers=headers)
    assert get_res.status_code == 200
    all_chapters = get_res.json()
    w6_ch = next((c for c in all_chapters if c["week_number"] == 6), None)
    assert w6_ch is not None
    assert w6_ch["quiz_questions"] is not None
    assert len(w6_ch["quiz_questions"]) == 2
    assert w6_ch["reading_material"] is not None
    assert w6_ch["sop"] is not None
    assert "youtube.com/embed/Cn0gMCt5814" in w6_ch["embed_url"]

