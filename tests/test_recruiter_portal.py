"""
tests/test_recruiter_portal.py

Automated tests for the Global Employer & Recruiter Portal:
1. Candidate Talent Directory search and multi-parameter filtering.
2. Secure Employer Certificate Verification lookup.
3. Recruiter Job Inquiry outreach submission.
4. Student Talent Profile management & availability toggling.
5. Platform-wide Recruiter and Workforce Statistics.
"""

from datetime import datetime, timezone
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


def test_talent_directory_and_filtering(client: TestClient, db: Session):
    headers1 = _create_test_student(client, "marine_tech_1", "marine.tech1@eduminds.org")
    headers2 = _create_test_student(client, "solar_tech_2", "solar.tech2@eduminds.org")

    user1 = db.query(models.User).filter(models.User.email == "marine.tech1@eduminds.org").first()
    user2 = db.query(models.User).filter(models.User.email == "solar.tech2@eduminds.org").first()

    skill_marine = models.VocationalSkill(title="Marine Engine Mechanics", category="Technical", bayelsa_focus=True)
    skill_solar = models.VocationalSkill(title="Solar PV & Inverter Tech", category="Renewables", bayelsa_focus=True)
    db.add_all([skill_marine, skill_solar])
    db.commit()
    db.refresh(skill_marine)
    db.refresh(skill_solar)

    # Issue certificates
    cert1 = models.Certificate(
        cert_id="EDM-MAR001",
        user_id=user1.id,
        skill_id=skill_marine.id,
        student_name="Tariere Ebimobowei",
        course_name="Marine Engine Mechanics",
        score=98.0,
        issue_date=datetime.now(timezone.utc),
        is_valid=True,
    )
    cert2 = models.Certificate(
        cert_id="EDM-SOL002",
        user_id=user2.id,
        skill_id=skill_solar.id,
        student_name="Ebiere Douglas",
        course_name="Solar PV & Inverter Tech",
        score=88.5,
        issue_date=datetime.now(timezone.utc),
        is_valid=True,
    )
    db.add_all([cert1, cert2])
    db.commit()

    # Create talent profiles
    prof1 = models.TalentProfile(
        user_id=user1.id,
        headline="Certified Marine Outboard Engine Technician",
        bio="Specialist in 2-stroke and 4-stroke powerheads and water pump diagnostics in the Niger Delta.",
        location="Yenagoa, Bayelsa",
        work_preference="onsite",
        is_available_for_hire=True,
    )
    prof2 = models.TalentProfile(
        user_id=user2.id,
        headline="Solar Array & Off-Grid Storage Installer",
        bio="Expert in MPPT charge controllers, lithium storage, and roof mounting.",
        location="Port Harcourt, Rivers",
        work_preference="remote",
        is_available_for_hire=True,
    )
    db.add_all([prof1, prof2])
    db.commit()

    # 1. Unfiltered Directory
    dir_resp = client.get("/api/v1/recruiter/talents")
    assert dir_resp.status_code == 200
    dir_data = dir_resp.json()
    assert dir_data["total"] >= 2
    talent_ids = [t["user_id"] for t in dir_data["talents"]]
    assert user1.id in talent_ids
    assert user2.id in talent_ids

    # 2. Filter by Minimum Score (>= 95.0) -> only user1
    score_resp = client.get("/api/v1/recruiter/talents?min_score=95")
    assert score_resp.status_code == 200
    score_data = score_resp.json()
    assert any(t["user_id"] == user1.id for t in score_data["talents"])
    assert not any(t["user_id"] == user2.id for t in score_data["talents"])

    # 3. Filter by Skill ID
    skill_resp = client.get(f"/api/v1/recruiter/talents?skill_id={skill_marine.id}")
    assert skill_resp.status_code == 200
    skill_data = skill_resp.json()
    assert any(t["user_id"] == user1.id for t in skill_data["talents"])
    assert not any(t["user_id"] == user2.id for t in skill_data["talents"])

    # 4. Search Query (q="outboard")
    search_resp = client.get("/api/v1/recruiter/talents?q=outboard")
    assert search_resp.status_code == 200
    search_data = search_resp.json()
    assert any(t["user_id"] == user1.id for t in search_data["talents"])
    assert not any(t["user_id"] == user2.id for t in search_data["talents"])

    # 5. Work Preference Filter
    pref_resp = client.get("/api/v1/recruiter/talents?work_preference=remote")
    assert pref_resp.status_code == 200
    pref_data = pref_resp.json()
    assert any(t["user_id"] == user2.id for t in pref_data["talents"])
    assert not any(t["user_id"] == user1.id for t in pref_data["talents"])


def test_recruiter_certificate_verification(client: TestClient, db: Session):
    headers = _create_test_student(client, "verify_student_1", "verify.student1@eduminds.org")
    user = db.query(models.User).filter(models.User.email == "verify.student1@eduminds.org").first()

    skill = models.VocationalSkill(title="Marine Engine Mechanics", category="Technical", bayelsa_focus=True)
    db.add(skill)
    db.commit()
    db.refresh(skill)

    cert = models.Certificate(
        cert_id="EDM-VER001",
        user_id=user.id,
        skill_id=skill.id,
        student_name="Tariere Ebimobowei",
        course_name="Marine Engine Mechanics",
        score=98.0,
        issue_date=datetime.now(timezone.utc),
        is_valid=True,
    )
    db.add(cert)
    db.commit()

    # Valid certificate
    verify_resp = client.get("/api/v1/recruiter/verify/EDM-VER001")
    assert verify_resp.status_code == 200
    v_data = verify_resp.json()
    assert v_data["verified"] is True
    assert v_data["cert_id"] == "EDM-VER001"
    assert v_data["student_name"] == "Tariere Ebimobowei"
    assert v_data["course_name"] == "Marine Engine Mechanics"
    assert v_data["score"] == 98.0
    assert "Verified Graduate" in v_data["talent_badges"]

    # Invalid certificate -> 404
    invalid_resp = client.get("/api/v1/recruiter/verify/EDM-NONEXISTENT")
    assert invalid_resp.status_code == 404


def test_recruiter_contact_inquiry(client: TestClient, db: Session):
    headers = _create_test_student(client, "contact_student_1", "contact.student1@eduminds.org")
    user = db.query(models.User).filter(models.User.email == "contact.student1@eduminds.org").first()
    assert user is not None

    payload = {
        "talent_user_id": user.id,
        "recruiter_name": "Captain David Briggs",
        "recruiter_email": "david.briggs@deltamarine.ng",
        "company_name": "Delta Marine Logistics & Transport",
        "job_title": "Lead Outboard Engine Mechanic",
        "job_location": "Yenagoa & Brass Terminal, Bayelsa",
        "job_type": "Full-time",
        "salary_range": "₦300,000 - ₦450,000 / month",
        "message": "We reviewed your verified 98% score in Marine Engine Mechanics and would like to invite you for a practical shop interview.",
    }

    resp = client.post("/api/v1/recruiter/contact", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["success"] is True
    assert "inquiry_id" in data
    assert data["candidate_email"] == "contact.student1@eduminds.org"

    # Verify contact record saved in database
    contact_record = db.query(models.RecruiterContact).filter(models.RecruiterContact.id == data["inquiry_id"]).first()
    assert contact_record is not None
    assert contact_record.recruiter_name == "Captain David Briggs"
    assert contact_record.company_name == "Delta Marine Logistics & Transport"
    assert contact_record.status == "pending"


def test_student_talent_profile_management(client: TestClient, db: Session):
    headers = _create_test_student(client, "profile_student_1", "profile.student1@eduminds.org")

    # 1. Get profile (creates default if not exists)
    get_resp = client.get("/api/v1/recruiter/profile/me", headers=headers)
    assert get_resp.status_code == 200
    p_data = get_resp.json()
    assert p_data["email"] == "profile.student1@eduminds.org"
    assert p_data["is_available_for_hire"] is True

    # 2. Update profile
    update_payload = {
        "headline": "Senior Industrial Welder & Pipefitter",
        "bio": "Certified in 6G pipe welding and SMAW fabrication.",
        "location": "Yenagoa, Bayelsa",
        "work_preference": "onsite",
        "years_of_experience": 3,
        "phone": "+2348012345678",
        "whatsapp": "+2348012345678",
        "linkedin_url": "https://linkedin.com/in/welder-test",
        "is_available_for_hire": True,
    }
    post_resp = client.post("/api/v1/recruiter/profile/me", json=update_payload, headers=headers)
    assert post_resp.status_code == 200
    upd_data = post_resp.json()
    assert upd_data["headline"] == "Senior Industrial Welder & Pipefitter"
    assert upd_data["years_of_experience"] == 3
    assert upd_data["phone"] == "+2348012345678"


def test_recruiter_portal_stats(client: TestClient, db: Session):
    headers = _create_test_student(client, "stats_student_1", "stats.student1@eduminds.org")
    user = db.query(models.User).filter(models.User.email == "stats.student1@eduminds.org").first()

    skill = models.VocationalSkill(title="Welding & Fabrication", category="Technical", bayelsa_focus=True)
    db.add(skill)
    db.commit()
    db.refresh(skill)

    cert = models.Certificate(
        cert_id="EDM-STA001",
        user_id=user.id,
        skill_id=skill.id,
        student_name="Stats Graduate",
        course_name="Welding & Fabrication",
        score=94.0,
        issue_date=datetime.now(timezone.utc),
        is_valid=True,
    )
    db.add(cert)
    db.commit()

    stats_resp = client.get("/api/v1/recruiter/stats")
    assert stats_resp.status_code == 200
    stats = stats_resp.json()
    assert stats["total_talents"] >= 1
    assert stats["total_certificates"] >= 1
    assert stats["average_score"] > 0
    assert "top_tracks" in stats
