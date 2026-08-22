#!/usr/bin/env python3
"""
scripts/verify_curriculum_seed.py

Automated verification script for EduMinds free vocational educational content.
Validates:
  1. Direct database tables in sql_app.db
  2. GET /api/v1/skills endpoint
  3. GET /api/v1/chapters/{skill_id} endpoint
  4. GET /api/v1/roadmap/{skill_id} endpoint
  5. Handbook PDF compilation service (ReportLab)
"""

import os
import sys
from pathlib import Path

# Setup paths and environment
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

# Safe UTF-8 console output
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Ensure test targets sql_app.db
if not os.getenv("DATABASE_URL"):
    os.environ["DATABASE_URL"] = f"sqlite:///{PROJECT_ROOT / 'sql_app.db'}"
os.environ["ROADMAP_SEED_DELAY_SECONDS"] = "0"

from fastapi.testclient import TestClient
from app.database import SessionLocal, get_engine
from app.models import (
    VocationalSkill,
    CurriculumMatrix,
    CurriculumMatrixWeek,
    CurriculumInsight,
    VideoChapter,
    ChecklistItem,
    User,
)
from app.main import app
from app.handbook_service import build_practical_handbook_pdf


def verify_database_records():
    print("\n--- [1/5] Verifying Database Records in sql_app.db ---")
    engine = get_engine()
    print(f"  Target DB Engine: {engine.url}")
    db = SessionLocal()
    try:
        skills = db.query(VocationalSkill).all()
        print(f"  * Total VocationalSkills in DB: {len(skills)}")
        assert len(skills) >= 8, f"Expected >= 8 skills, found {len(skills)}"

        matrices = db.query(CurriculumMatrix).all()
        print(f"  * Total CurriculumMatrices in DB: {len(matrices)}")
        assert len(matrices) >= 8, f"Expected >= 8 matrices, found {len(matrices)}"

        weeks = db.query(CurriculumMatrixWeek).all()
        print(f"  * Total CurriculumMatrixWeeks in DB: {len(weeks)}")
        assert len(weeks) >= 96, f"Expected >= 96 weeks, found {len(weeks)}"

        chapters = db.query(VideoChapter).all()
        print(f"  * Total VideoChapters in DB: {len(chapters)}")
        assert len(chapters) >= 96, f"Expected >= 96 chapters, found {len(chapters)}"

        checklists = db.query(ChecklistItem).all()
        print(f"  * Total ChecklistItems in DB: {len(checklists)}")
        assert len(checklists) >= 288, f"Expected >= 288 checklists, found {len(checklists)}"

        # Validate that chapters have video_url and reading_material
        sample_chapter = db.query(VideoChapter).filter(VideoChapter.video_url.isnot(None)).first()
        assert sample_chapter is not None, "No chapter with video_url found!"
        assert sample_chapter.video_url.startswith("http"), f"Invalid video_url: {sample_chapter.video_url}"
        assert len(sample_chapter.reading_material or "") > 50, "Reading material is empty or too short!"

        print("  [PASS] Database integrity checks passed successfully.")
    finally:
        db.close()


def verify_api_endpoints():
    print("\n--- [2/5] Verifying FastAPI Endpoints with TestClient ---")
    client = TestClient(app)

    # 1. Test /api/v1/skills (Public directory of vocational tracks)
    print("  Testing GET /api/v1/skills...")
    resp = client.get("/api/v1/skills")
    assert resp.status_code == 200, f"/api/v1/skills returned {resp.status_code}: {resp.text}"
    skills = resp.json()
    assert isinstance(skills, list) and len(skills) >= 8, f"Expected >= 8 skills, got {len(skills)}"
    print(f"  [PASS] /api/v1/skills returned {len(skills)} skills.")

    # 2. Test Student Registration and Login Authentication Flow
    print("\n--- [2b/5] Verifying Student Auth Flow (/register and /token) ---")
    test_user_payload = {
        "username": "student_verifier",
        "email": "student.verifier@eduminds.org",
        "password": "SecureStudentPass123!",
    }
    # Attempt registration
    reg_resp = client.post("/register", json=test_user_payload)
    if reg_resp.status_code == 201:
        verify_token = reg_resp.json()["verification_token"]
        v_resp = client.get(f"/verify-email?token={verify_token}")
        assert v_resp.status_code == 200, f"/verify-email failed: {v_resp.text}"
    elif reg_resp.status_code == 400:
        # User exists, ensure is_verified is True in DB
        db = SessionLocal()
        u = db.query(User).filter(User.email == test_user_payload["email"]).first()
        if u:
            u.is_verified = True
            db.commit()
        db.close()
    else:
        assert False, f"/register failed: {reg_resp.status_code} - {reg_resp.text}"

    # Log in to obtain JWT access token
    token_resp = client.post(
        "/token",
        data={"username": test_user_payload["username"], "password": test_user_payload["password"]},
    )
    assert token_resp.status_code == 200, f"/token login failed: {token_resp.status_code} - {token_resp.text}"
    auth_token = token_resp.json()["access_token"]
    auth_headers = {"Authorization": f"Bearer {auth_token}"}
    print("  [PASS] Student authentication succeeded, JWT token issued.")

    # 3. Test /api/v1/chapters/{skill_id} across all 8 seeded vocational tracks (Protected)
    print("\n--- [3/5] Verifying /api/v1/chapters/{skill_id} Protection & Content ---")
    seeded_track_titles = {
        "Marine Engine Repair",
        "Sustainable Aquaculture",
        "Welding & Fabrication",
        "Professional Barbing",
        "Plumbing & Irrigation Systems",
        "Modern Carpentry & Furniture Joinery",
        "Solar Power Installation & Maintenance",
        "Tailoring & Fashion Design",
    }
    curated_skills = [s for s in skills if s["title"] in seeded_track_titles]
    assert len(curated_skills) == 8, f"Expected 8 curated skills, found {len(curated_skills)}"

    # Test unauthenticated access is rejected with 401
    unauth_resp = client.get(f"/api/v1/chapters/{curated_skills[0]['id']}")
    assert unauth_resp.status_code == 401, f"Expected 401 for unauthenticated chapters access, got {unauth_resp.status_code}"
    print("  [PASS] Unauthenticated access to chapters correctly returned 401 Unauthorized.")

    for s in curated_skills:
        s_id = s["id"]
        s_title = s["title"]
        c_resp = client.get(f"/api/v1/chapters/{s_id}", headers=auth_headers)
        assert c_resp.status_code == 200, f"Failed chapters for {s_title} (ID {s_id}): {c_resp.text}"
        chapters_data = c_resp.json()
        assert len(chapters_data) >= 12, f"Skill '{s_title}' has only {len(chapters_data)} chapters!"
        
        # Check first chapter structure
        first_ch = chapters_data[0]
        assert "video_url" in first_ch and first_ch["video_url"], f"Missing video_url in chapter for {s_title}"
        assert "reading_material" in first_ch and len(first_ch["reading_material"] or "") > 30, f"Missing reading_material in {s_title}"
        assert "checklist_items" in first_ch and len(first_ch["checklist_items"]) >= 1, f"Missing checklists in {s_title}"
        
        print(f"  * Skill '{s_title}' (ID {s_id}): {len(chapters_data)} chapters, verified video & reading material.")
    print("  [PASS] Chapter endpoints verified with JWT authentication for all 8 tracks.")

    # 4. Test /api/v1/roadmap/{skill_id} across all 8 seeded tracks (Protected)
    print("\n--- [4/5] Verifying /api/v1/roadmap/{skill_id} Protection & Content ---")
    # Test unauthenticated access is rejected with 401
    unauth_rm_resp = client.get(f"/api/v1/roadmap/{curated_skills[0]['id']}")
    assert unauth_rm_resp.status_code == 401, f"Expected 401 for unauthenticated roadmap access, got {unauth_rm_resp.status_code}"
    print("  [PASS] Unauthenticated access to roadmap correctly returned 401 Unauthorized.")

    for s in curated_skills:
        s_id = s["id"]
        s_title = s["title"]
        r_resp = client.get(f"/api/v1/roadmap/{s_id}", headers=auth_headers)
        assert r_resp.status_code == 200, f"Failed roadmap for {s_title} (ID {s_id}): {r_resp.text}"
        roadmap = r_resp.json()
        assert "weeks" in roadmap and len(roadmap["weeks"]) == 12, f"Roadmap for {s_title} has {len(roadmap.get('weeks', []))} weeks (expected 12)"
        assert "bayelsa_insights" in roadmap and len(roadmap["bayelsa_insights"]) >= 1, f"Roadmap for {s_title} missing Bayelsa insights"
        
        w1 = roadmap["weeks"][0]
        assert "objectives" in w1 and len(w1["objectives"]) >= 2, f"Week 1 missing objectives in {s_title}"
        assert "activities" in w1 and len(w1["activities"]) >= 2, f"Week 1 missing activities in {s_title}"
        print(f"  * Skill '{s_title}' (ID {s_id}): 12 weeks roadmap verified (Objectives, Activities, Bayelsa Insights).")
    print("  [PASS] Roadmap endpoints verified with JWT authentication for all 8 tracks.")


def verify_handbook_generation():
    print("\n--- [5/5] Verifying Practical Handbook PDF Generation Service ---")
    sample_skill_title = "Tailoring & Fashion Design"
    sample_roadmap = {
        "weeks": [
            {"week": 1, "title": "Sewing Machine Anatomy & Safety", "objectives": ["Identify parts", "Follow safety"], "activities": ["Thread machine", "Test stitch"], "resource": "Singer Heavy Duty manual", "bayelsa_insight": "Common in Yenagoa markets"},
            {"week": 2, "title": "Body Measurement & Garment Sizing", "objectives": ["Measure chest & waist", "Calculate seam allowances"], "activities": ["Draft basic bodice block", "Fit sample muslin"], "resource": "Pattern drafting guide", "bayelsa_insight": "Traditional fitting standards"},
        ],
        "bayelsa_insights": ["High demand in maritime and Yenagoa urban sectors"]
    }
    sample_reading = {
        1: "## Week 1 Reading Guide\n\nLearn machine mechanics.",
        2: "## Week 2 Reading Guide\n\nAccurate tape measurements.",
    }
    
    pdf_buffer, filename = build_practical_handbook_pdf(
        skill_title=sample_skill_title,
        category="Creative & Fashion",
        roadmap_data=sample_roadmap,
        reading_by_week=sample_reading,
    )
    pdf_bytes = pdf_buffer.getvalue()
    assert pdf_bytes is not None and len(pdf_bytes) > 1000, f"Generated PDF is invalid or too small ({len(pdf_bytes)} bytes)"
    print(f"  * Successfully generated PDF handbook ({len(pdf_bytes):,} bytes) with ReportLab.")
    print("  [PASS] Handbook PDF service verification passed.")


def main():
    print("=" * 70)
    print("EduMinds Free Vocational Content - Automated Verification")
    print("=" * 70)
    verify_database_records()
    verify_api_endpoints()
    verify_handbook_generation()
    print("\n" + "=" * 70)
    print("[ALL CHECKS PASSED] Free vocational content seeding & API endpoints verified 100%!")
    print("=" * 70 + "\n")


if __name__ == "__main__":
    main()
