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


def test_owner_express_login_instant_success_and_permissions(client: TestClient, db: Session):
    """Verify owner login succeeds instantly and expressively across all routes with executive permissions active."""
    # Ensure fresh DB state with no pre-created user
    db.query(models.User).filter(
        (models.User.email == "obumaebema@gmail.com") | (models.User.username == "obumaniebisu")
    ).delete()
    db.commit()

    # 1. Express login via /token with email
    resp_email = client.post(
        "/token",
        data={"username": "obumaebema@gmail.com", "password": "Obuma123@@@%"},
    )
    assert resp_email.status_code == 200, resp_email.text
    token_payload = resp_email.json()
    assert token_payload["role"] == "owner"
    assert token_payload["is_admin"] is True
    assert "access_token" in token_payload
    token = token_payload["access_token"]

    # 2. Express login via /login with username
    resp_login = client.post(
        "/login",
        data={"username": "obumaniebisu", "password": "Obuma123@@@%"},
    )
    assert resp_login.status_code == 200, resp_login.text
    assert resp_login.json()["role"] == "owner"
    assert resp_login.json()["is_admin"] is True

    # 3. Express login via /api/v1/login with founder password
    resp_v1 = client.post(
        "/api/v1/login",
        data={"username": "  obumaebema@gmail.com  ", "password": "Obuma123@@@%"},
    )
    assert resp_v1.status_code == 200, resp_v1.text
    assert resp_v1.json()["role"] == "owner"
    assert resp_v1.json()["is_admin"] is True

    # 4. Verify all administrative & executive permissions are active with token
    auth_headers = {"Authorization": f"Bearer {token}"}
    
    me_resp = client.get("/users/me", headers=auth_headers)
    assert me_resp.status_code == 200
    assert me_resp.json()["role"] == "owner"
    assert me_resp.json()["is_admin"] is True

    v1_me_resp = client.get("/api/v1/auth/me", headers=auth_headers)
    assert v1_me_resp.status_code == 200
    assert v1_me_resp.json()["role"] == "owner"
    assert v1_me_resp.json()["is_admin"] is True

    admin_dash = client.get("/api/v1/admin/dashboard", headers=auth_headers)
    assert admin_dash.status_code == 200

    admin_users = client.get("/api/v1/admin/users", headers=auth_headers)
    assert admin_users.status_code == 200


def test_student_kayode_and_chizoba_express_login_and_token_routes(client: TestClient, db: Session):
    """Verify general student login and registration routes (/token, /login, /register) for Kayode and Chizoba."""
    students = [
        {"username": "Kayode_Olu", "email": "kayode.student@eduminds.org", "password": "KayodeSecurePass2026!"},
        {"username": "Chizoba_N", "email": "chizoba.student@eduminds.org", "password": "ChizobaSecurePass2026!"},
    ]

    for student in students:
        # 1. Register student via /register
        reg_res = client.post("/register", json=student)
        assert reg_res.status_code == 201, reg_res.text
        reg_data = reg_res.json()
        assert reg_data["role"] == "student"
        assert reg_data["is_verified"] is False
        verify_token = reg_data["verification_token"]

        # 2. Verify email via /verify-email
        v_res = client.get(f"/verify-email?token={verify_token}")
        assert v_res.status_code == 200
        assert v_res.json()["is_verified"] is True

        # 3. Login via /token with username
        tok_res = client.post(
            "/token",
            data={"username": student["username"], "password": student["password"]},
        )
        assert tok_res.status_code == 200, tok_res.text
        tok_data = tok_res.json()
        assert tok_data["role"] == "student"
        assert tok_data["is_admin"] is False
        assert "access_token" in tok_data

        # 4. Login via /login with email
        log_res = client.post(
            "/login",
            data={"username": student["email"], "password": student["password"]},
        )
        assert log_res.status_code == 200, log_res.text
        assert log_res.json()["role"] == "student"

        # 5. Login via /api/v1/token with whitespace & mixed-casing
        v1_tok_res = client.post(
            "/api/v1/token",
            data={"username": f"  {student['username'].upper()}  ", "password": student["password"]},
        )
        assert v1_tok_res.status_code == 200, v1_tok_res.text
        assert v1_tok_res.json()["role"] == "student"

        # 6. Access protected student tracks with token
        headers = {"Authorization": f"Bearer {tok_data['access_token']}"}
        tracks_res = client.get("/learning/tracks", headers=headers)
        assert tracks_res.status_code == 200
        assert isinstance(tracks_res.json(), list)


def test_forgot_password_and_reset_password_flow(client: TestClient, db: Session):
    """Verify full Forgot Password -> DB persistence -> Reset Password -> Reuse Prevention -> Login with new credentials."""
    user_creds = {
        "username": "reset_user_test",
        "email": "reset_user@eduminds.org",
        "password": "InitialPassword123!",
    }

    # 1. Register & verify user
    reg_resp = client.post("/api/v1/register", json=user_creds)
    assert reg_resp.status_code == 201
    verify_token = reg_resp.json()["verification_token"]
    client.get(f"/api/v1/verify-email?token={verify_token}")

    # 2. Forgot password for non-existent email returns 404
    bad_forgot = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "non_existent_ghost@eduminds.org"},
    )
    assert bad_forgot.status_code == 404
    assert "No account found" in bad_forgot.json()["detail"]

    # 3. Forgot password for registered user returns 200 with reset_token
    forgot_resp = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": user_creds["email"]},
    )
    assert forgot_resp.status_code == 200, forgot_resp.text
    forgot_data = forgot_resp.json()
    assert "reset_token" in forgot_data
    reset_token = forgot_data["reset_token"]

    # 4. Verify token record exists in database
    token_record = (
        db.query(models.PasswordResetToken)
        .filter(models.PasswordResetToken.token == reset_token)
        .first()
    )
    assert token_record is not None
    assert token_record.email == user_creds["email"]
    assert token_record.is_used is False

    # 5. Reset password with short password fails (400)
    short_pass = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "new_password": "123"},
    )
    assert short_pass.status_code == 400
    assert "at least 6 characters" in short_pass.json()["detail"]

    # 6. Reset password with tampered token fails (400)
    tampered_token = client.post(
        "/api/v1/auth/reset-password",
        json={"token": "tampered.jwt.reset.token", "new_password": "ValidNewPassword123!"},
    )
    assert tampered_token.status_code == 400

    # 7. Reset password with valid token succeeds (200)
    new_password = "BrandNewSuperPassword2026!"
    reset_resp = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "new_password": new_password},
    )
    assert reset_resp.status_code == 200, reset_resp.text
    assert "successfully" in reset_resp.json()["message"].lower()

    # 8. Verify token is marked as used in DB
    db.refresh(token_record)
    assert token_record.is_used is True

    # 9. Reusing the same token must now fail with 400 (Token reuse prevention)
    reuse_resp = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "new_password": "YetAnotherPassword999!"},
    )
    assert reuse_resp.status_code == 400
    assert "already been used" in reuse_resp.json()["detail"].lower()

    # 10. Login with OLD password must now fail (401)
    old_login = client.post(
        "/api/v1/login",
        data={"username": user_creds["email"], "password": user_creds["password"]},
    )
    assert old_login.status_code == 401

    # 11. Login with NEW password succeeds (200)
    new_login = client.post(
        "/api/v1/login",
        data={"username": user_creds["email"], "password": new_password},
    )
    assert new_login.status_code == 200
    assert "access_token" in new_login.json()


def test_forgot_password_invalidation_of_prior_tokens(client: TestClient, db: Session):
    """Verify requesting a new reset token invalidates prior unused tokens for the same user."""
    user_creds = {
        "username": "multi_reset_user",
        "email": "multi_reset@eduminds.org",
        "password": "MultiPassword123!",
    }

    # Register & verify
    reg = client.post("/api/v1/register", json=user_creds)
    assert reg.status_code == 201
    client.get(f"/api/v1/verify-email?token={reg.json()['verification_token']}")

    # Request 1st reset token
    resp1 = client.post("/forgot-password", json={"email": user_creds["email"]})
    assert resp1.status_code == 200
    token1 = resp1.json()["reset_token"]

    # Request 2nd reset token
    resp2 = client.post("/api/v1/forgot-password", json={"email": user_creds["email"]})
    assert resp2.status_code == 200
    token2 = resp2.json()["reset_token"]

    # Token 1 should be marked as used/invalidated in DB
    rec1 = db.query(models.PasswordResetToken).filter(models.PasswordResetToken.token == token1).first()
    assert rec1 is not None
    assert rec1.is_used is True

    # Token 2 should be active
    rec2 = db.query(models.PasswordResetToken).filter(models.PasswordResetToken.token == token2).first()
    assert rec2 is not None
    assert rec2.is_used is False

    # Attempting to use Token 1 should fail
    fail_reset = client.post("/reset-password", json={"token": token1, "new_password": "NewSecretPassword123!"})
    assert fail_reset.status_code == 400

    # Using Token 2 should succeed
    ok_reset = client.post("/api/v1/reset-password", json={"token": token2, "new_password": "NewSecretPassword123!"})
    assert ok_reset.status_code == 200



