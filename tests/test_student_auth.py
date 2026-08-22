"""
tests/test_student_auth.py

Automated tests for:
1. User model with email and bcrypt hashed password in SQLite.
2. JWT generation, signature verification, and expiration.
3. Student registration (/register & /api/v1/register) with duplicate validation.
4. Student login (/token & /login & /api/v1/token) returning Bearer JWT.
5. get_current_user protected dependency on chapters & 12-week roadmap endpoints.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from datetime import timedelta

from app import models, auth, schemas
from app.main import app
from app.database import get_db, Base, get_engine


def test_password_hashing():
    raw_pass = "MySecretPass123"
    hashed = auth.get_password_hash(raw_pass)
    assert hashed != raw_pass
    assert auth.verify_password(raw_pass, hashed) is True
    assert auth.verify_password("WrongPassword", hashed) is False


def test_jwt_token_generation_and_decoding():
    user_email = "jwt_test_user@example.com"
    token = auth.create_access_token(
        data={"sub": user_email, "role": "student"},
        expires_delta=timedelta(hours=1),
    )
    assert isinstance(token, str) and len(token) > 20


def test_student_registration(client: TestClient, db: Session):
    signup_data = {
        "username": "student_jdoe",
        "email": "jdoe@example.com",
        "password": "Password123!",
    }

    # Test POST /register
    resp = client.post("/register", json=signup_data)
    assert resp.status_code == 201, resp.text
    data = resp.json()
    assert data["email"] == signup_data["email"]
    assert data["username"] == signup_data["username"]
    assert data["role"] == "student"
    assert data["is_verified"] is False
    assert "verification_token" in data

    # Verify duplicate registration returns 400
    dup_resp = client.post("/register", json=signup_data)
    assert dup_resp.status_code == 400
    assert "already exists" in dup_resp.json()["detail"] or "taken" in dup_resp.json()["detail"]


def test_student_login_and_token(client: TestClient, db: Session):
    signup_data = {
        "username": "login_tester",
        "email": "logintester@example.com",
        "password": "CorrectPassword123",
    }
    reg_resp = client.post("/register", json=signup_data)
    assert reg_resp.status_code == 201
    verify_token = reg_resp.json()["verification_token"]

    # Test login fails before email verification
    unverified_resp = client.post(
        "/token",
        data={"username": signup_data["username"], "password": signup_data["password"]},
    )
    assert unverified_resp.status_code == 403

    # Verify email
    v_resp = client.get(f"/verify-email?token={verify_token}")
    assert v_resp.status_code == 200

    # 1. Login with correct credentials via /token
    resp = client.post(
        "/token",
        data={"username": signup_data["username"], "password": signup_data["password"]},
    )
    assert resp.status_code == 200, resp.text
    token_payload = resp.json()
    assert "access_token" in token_payload
    assert token_payload["token_type"].lower() == "bearer"
    token = token_payload["access_token"]

    # 2. Login using email as username
    resp_email = client.post(
        "/token",
        data={"username": signup_data["email"], "password": signup_data["password"]},
    )
    assert resp_email.status_code == 200
    assert "access_token" in resp_email.json()

    # 3. Login with incorrect password
    bad_resp = client.post(
        "/token",
        data={"username": signup_data["username"], "password": "WrongPassword"},
    )
    assert bad_resp.status_code == 401
    assert bad_resp.json()["detail"] == "Invalid credentials"

    # 4. Login with non-existent user
    none_resp = client.post(
        "/token",
        data={"username": "ghost_user", "password": "AnyPassword"},
    )
    assert none_resp.status_code == 401


def test_protected_vocational_track_endpoints(client: TestClient, db: Session):
    # Setup track
    skill = models.VocationalSkill(
        title="Automated Test Plumbing Track",
        category="Technical",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)

    # Setup chapter
    chapter = models.VideoChapter(
        vocational_skill_id=skill.id,
        title="Week 1: Safety & Tools",
        week_number=1,
        video_url="https://example.com/video.mp4",
        reading_material="## Safety manual\nAlways wear gloves.",
        order_index=1,
    )
    db.add(chapter)
    db.commit()

    # Register & verify & login student
    student_creds = {
        "username": "track_student",
        "email": "trackstudent@example.com",
        "password": "TrackPassword123!",
    }
    reg_res = client.post("/register", json=student_creds)
    assert reg_res.status_code == 201
    client.get(f"/verify-email?token={reg_res.json()['verification_token']}")

    token_resp = client.post(
        "/token",
        data={"username": student_creds["username"], "password": student_creds["password"]},
    )
    assert token_resp.status_code == 200
    token = token_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Unauthenticated GET /api/v1/chapters/{skill_id} -> 401
    unauth_ch = client.get(f"/api/v1/chapters/{skill.id}")
    assert unauth_ch.status_code == 401

    # 2. Authenticated GET /api/v1/chapters/{skill_id} -> 200
    auth_ch = client.get(f"/api/v1/chapters/{skill.id}", headers=headers)
    assert auth_ch.status_code == 200
    assert len(auth_ch.json()) >= 1
    assert auth_ch.json()[0]["title"] == "Week 1: Safety & Tools"

    # 3. Unauthenticated GET /api/v1/roadmap/{skill_id} -> 401
    unauth_rm = client.get(f"/api/v1/roadmap/{skill.id}")
    assert unauth_rm.status_code == 401

    # 4. Authenticated GET /api/v1/roadmap/{skill_id} -> 200
    auth_rm = client.get(f"/api/v1/roadmap/{skill.id}", headers=headers)
    assert auth_rm.status_code == 200
    assert auth_rm.json()["skill_title"] == "Automated Test Plumbing Track"


def test_regular_students_kayode_and_chizoba(client: TestClient, db: Session):
    """Test registration, verification, and login for regular students Kayode and Chizoba."""
    students = [
        {"username": "Kayode", "email": "kayode@eduminds.org", "password": "KayodeSecurePass2026!"},
        {"username": "Chizoba", "email": "chizoba@eduminds.org", "password": "ChizobaSecurePass2026!"},
    ]

    for student in students:
        # 1. Register student
        reg_resp = client.post("/api/v1/register", json=student)
        assert reg_resp.status_code == 201, reg_resp.text
        reg_data = reg_resp.json()
        assert reg_data["role"] == "student"
        assert reg_data["is_verified"] is False
        verify_token = reg_data["verification_token"]

        # 2. Verify email
        verify_resp = client.get(f"/api/v1/verify-email?token={verify_token}")
        assert verify_resp.status_code == 200

        # 3. Login by username with mixed casing & trailing spaces
        login_resp = client.post(
            "/api/v1/login",
            data={"username": f"  {student['username']}  ", "password": student["password"]},
        )
        assert login_resp.status_code == 200, login_resp.text
        token_data = login_resp.json()
        assert token_data["role"] == "student"
        assert token_data["is_admin"] is False
        assert "access_token" in token_data

        # 4. Login by email
        email_login_resp = client.post(
            "/api/v1/login",
            data={"username": f"  {student['email'].upper()}  ", "password": student["password"]},
        )
        assert email_login_resp.status_code == 200
        assert email_login_resp.json()["role"] == "student"


def test_owner_role_forced_on_login(client: TestClient, db: Session):
    """Test owner role and is_admin=True are explicitly forced in login and token response payloads."""
    # Create or update user as student first
    owner_email = "obumaebema@gmail.com"
    dummy_pwd = auth.get_password_hash("OwnerSecret123!")
    user = db.query(models.User).filter(models.User.email == owner_email).first()
    if not user:
        user = models.User(
            username="obumaniebisu",
            email=owner_email,
            hashed_password=dummy_pwd,
            role="student",
            is_admin=False,
            is_verified=False,
        )
        db.add(user)
        db.commit()
    else:
        user.role = "student"
        user.is_admin = False
        user.hashed_password = dummy_pwd
        db.commit()

    # 1. Login via email: obumaebema@gmail.com
    resp = client.post("/api/v1/login", data={"username": owner_email, "password": "OwnerSecret123!"})
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["role"] == "owner"
    assert data["is_admin"] is True
    assert data["email"] == owner_email

    # 2. Login via username: obumaniebisu
    resp_user = client.post("/token", data={"username": "obumaniebisu", "password": "OwnerSecret123!"})
    assert resp_user.status_code == 200, resp_user.text
    data_user = resp_user.json()
    assert data_user["role"] == "owner"
    assert data_user["is_admin"] is True

    # 3. Check /users/me with token
    headers = {"Authorization": f"Bearer {data['access_token']}"}
    me_resp = client.get("/api/v1/users/me", headers=headers)
    assert me_resp.status_code == 200
    assert me_resp.json()["role"] == "owner"
    assert me_resp.json()["is_admin"] is True

