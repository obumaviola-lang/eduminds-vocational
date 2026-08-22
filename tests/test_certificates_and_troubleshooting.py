"""
tests/test_certificates_and_troubleshooting.py

Tests for:
1. Automated PDF Certificate Generation, DB persistence, and Verification.
2. Track completion detection and automatic certificate issuance.
3. Enhanced Gemini AI Study Assistant with specialized vocational troubleshooting logic across trades.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models
from app.main import app


def _create_test_student(client: TestClient, username: str, email: str, password: str = "SecurePass123!"):
    reg_resp = client.post("/register", json={"username": username, "email": email, "password": password})
    assert reg_resp.status_code == 201
    token = reg_resp.json()["verification_token"]
    client.get(f"/verify-email?token={token}")

    login_resp = client.post("/token", data={"username": email, "password": password})
    assert login_resp.status_code == 200
    access_token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}


def test_certificate_issuance_and_verification_flow(client: TestClient, db: Session):
    headers = _create_test_student(client, "cert_student_1", "cert.student1@eduminds.org")

    # 1. Issue a certificate
    issue_payload = {
        "student_name": "Tariere Ebimobowei",
        "course_name": "Marine & Outboard Engine Mechanics",
        "score": 96.5,
    }
    issue_resp = client.post("/api/v1/certificates/issue", json=issue_payload, headers=headers)
    assert issue_resp.status_code == 200
    assert issue_resp.headers["content-type"] == "application/pdf"
    assert "attachment" in issue_resp.headers.get("content-disposition", "")
    assert len(issue_resp.content) > 1000  # valid PDF bytes

    cert_id = issue_resp.headers.get("x-certificate-id")
    assert cert_id is not None
    assert cert_id.startswith("EDM-")

    # 2. Public verification endpoint
    verify_resp = client.get(f"/api/v1/certificates/verify/{cert_id}")
    assert verify_resp.status_code == 200
    verify_data = verify_resp.json()
    assert verify_data["found"] is True
    assert verify_data["certificate"]["student_name"] == "Tariere Ebimobowei"
    assert verify_data["certificate"]["course_name"] == "Marine & Outboard Engine Mechanics"
    assert verify_data["certificate"]["cert_id"] == cert_id
    assert verify_data["certificate"]["is_valid"] is True

    # 3. Student can view their certificates
    my_certs_resp = client.get("/api/v1/certificates/my-certificates", headers=headers)
    assert my_certs_resp.status_code == 200
    my_certs = my_certs_resp.json()
    assert my_certs["total_certificates"] >= 1
    assert any(c["cert_id"] == cert_id for c in my_certs["certificates"])

    # 4. Download endpoint
    download_resp = client.get(f"/api/v1/certificates/download/{cert_id}")
    assert download_resp.status_code == 200
    assert download_resp.headers["content-type"] == "application/pdf"
    assert len(download_resp.content) > 1000


def test_track_completion_auto_issues_certificate(client: TestClient, db: Session):
    headers = _create_test_student(client, "cert_auto_student", "cert.auto@eduminds.org")

    # Create a 2-chapter vocational track
    skill = models.VocationalSkill(
        title="Solar PV & Off-Grid Inverter Track",
        category="Renewables",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)

    ch1 = models.VideoChapter(
        vocational_skill_id=skill.id,
        title="Solar Week 1: Monocrystalline Panel Sizing",
        week_number=1,
        order_index=1,
    )
    ch2 = models.VideoChapter(
        vocational_skill_id=skill.id,
        title="Solar Week 2: Inverter Fault Codes & Batteries",
        week_number=2,
        order_index=2,
    )
    db.add_all([ch1, ch2])
    db.commit()
    db.refresh(ch1)
    db.refresh(ch2)

    # Initial check -> not completed
    track_resp_1 = client.get(f"/api/v1/certificates/track/{skill.id}", headers=headers)
    assert track_resp_1.status_code == 200
    assert track_resp_1.json()["completed"] is False

    # Complete Chapter 1
    upd1 = client.post(
        "/api/v1/progress/update",
        json={"skill_id": skill.id, "chapter_id": ch1.id, "chapter_completed": True},
        headers=headers,
    )
    assert upd1.status_code == 200
    assert upd1.json()["is_track_completed"] is False
    assert upd1.json()["certificate_issued"] is False

    # Complete Chapter 2 -> triggers 100% completion & certificate auto-issuance
    upd2 = client.post(
        "/api/v1/progress/update",
        json={"skill_id": skill.id, "chapter_id": ch2.id, "chapter_completed": True},
        headers=headers,
    )
    assert upd2.status_code == 200
    upd2_data = upd2.json()
    assert upd2_data["is_track_completed"] is True
    assert upd2_data["certificate_issued"] is True
    assert upd2_data["certificate_id"] is not None
    assert upd2_data["certificate_id"].startswith("EDM-")

    # Re-checking track certificate endpoint returns certificate
    track_resp_2 = client.get(f"/api/v1/certificates/track/{skill.id}", headers=headers)
    assert track_resp_2.status_code == 200
    t2_data = track_resp_2.json()
    assert t2_data["completed"] is True
    assert t2_data["certificate"]["cert_id"] == upd2_data["certificate_id"]


def test_ai_study_assistant_troubleshooting_logic(client: TestClient, db: Session):
    headers = _create_test_student(client, "troubleshooter_student", "troubleshoot@eduminds.org")

    # 1. Marine Outboard tell-tale troubleshooting
    marine_resp = client.post(
        "/api/v1/ai/tutor",
        json={
            "question": "My Yamaha 40HP outboard has no water coming out of the tell-tale hole. What should I check?",
            "topic": "Water Pump & Tell-Tale Diagnostics",
            "mode": "troubleshoot",
        },
        headers=headers,
    )
    assert marine_resp.status_code == 200
    m_data = marine_resp.json()
    assert "tell-tale" in m_data["answer"].lower() or "impeller" in m_data["answer"].lower()
    assert m_data["diagnostic_steps"] is not None and len(m_data["diagnostic_steps"]) >= 2
    assert m_data["tools_required"] is not None and len(m_data["tools_required"]) >= 1
    assert m_data["root_cause"] is not None
    assert m_data["safety_warning"] is not None

    # 2. Solar Inverter Overload Fault
    solar_resp = client.post(
        "/api/v1/ai/tutor",
        json={
            "question": "Inverter is beeping and displaying E04 overload alarm when freezer turns on.",
            "topic": "Inverter Alarms & Battery Sizing",
            "mode": "troubleshoot",
        },
        headers=headers,
    )
    assert solar_resp.status_code == 200
    s_data = solar_resp.json()
    assert "overload" in s_data["answer"].lower() or "surge" in s_data["answer"].lower() or "voltage" in s_data["answer"].lower()
    assert len(s_data["diagnostic_steps"]) >= 2
    assert "Multimeter" in str(s_data["tools_required"]) or "Clamp" in str(s_data["tools_required"])

    # 3. Welding Porosity Fault
    weld_resp = client.post(
        "/api/v1/ai/tutor",
        json={
            "question": "Why am I getting porosity and pinholes on my SMAW butt joint?",
            "topic": "Weld Defects & Quality Control",
            "mode": "troubleshoot",
        },
        headers=headers,
    )
    assert weld_resp.status_code == 200
    w_data = weld_resp.json()
    assert "porosity" in w_data["answer"].lower() or "moisture" in w_data["answer"].lower()
    assert len(w_data["diagnostic_steps"]) >= 2

    # 4. Barbing Clipper Pulling Hair
    barb_resp = client.post(
        "/api/v1/ai/tutor",
        json={
            "question": "Clipper is pulling client hair and blade is getting very hot after 5 minutes.",
            "topic": "Clipper Maintenance & Blade Alignment",
            "mode": "troubleshoot",
        },
        headers=headers,
    )
    assert barb_resp.status_code == 200
    b_data = barb_resp.json()
    assert "blade" in b_data["answer"].lower() or "oil" in b_data["answer"].lower() or "clipper" in b_data["answer"].lower()
    assert len(b_data["practical_tips"]) >= 1

    # 5. Tailoring Skipped Stitches / Bird-nesting
    sew_resp = client.post(
        "/api/v1/ai/tutor",
        json={
            "question": "Sewing machine is skipping stitches on ankara fabric and bird nesting underneath.",
            "topic": "Tension & Needle Troubleshooting",
            "mode": "troubleshoot",
        },
        headers=headers,
    )
    assert sew_resp.status_code == 200
    t_data = sew_resp.json()
    assert "tension" in t_data["answer"].lower() or "needle" in t_data["answer"].lower() or "thread" in t_data["answer"].lower()
