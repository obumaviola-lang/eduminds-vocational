"""
tests/test_complete_auth_module.py

Comprehensive tests for the complete EduMinds student authentication & security module:
1. User model with id, email, hashed_password, and is_verified boolean.
2. auth_utils cryptography: passlib (bcrypt), access tokens, 24h email verification tokens, 1h password reset tokens.
3. POST /register with is_verified=False and verification token.
4. GET /verify-email validating token and updating is_verified=True.
5. POST /token requiring verified account and issuing JWT access token.
6. POST /forgot-password issuing 1h reset token.
7. POST /reset-password validating reset token and updating password.
8. GET /learning/tracks protected by get_current_user dependency.
"""

from datetime import timedelta
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models, auth_utils, schemas
from app.main import app
from app.database import Base, get_engine


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_password_hashing_and_verification():
    """Verify passlib bcrypt hashing and verification."""
    password = "MySecurePassword123!"
    hashed = auth_utils.get_password_hash(password)
    assert hashed != password
    assert auth_utils.verify_password(password, hashed) is True
    assert auth_utils.verify_password("WrongPassword!", hashed) is False


def test_token_lifecycles_and_types():
    """Verify access, 24h email verification, and 1h password reset tokens."""
    email = "token_tester@eduminds.org"

    # 1. Access Token
    access_tok = auth_utils.create_access_token({"sub": email, "role": "student"})
    assert isinstance(access_tok, str) and len(access_tok) > 20

    # 2. Email Verification Token (24 hours)
    verify_tok = auth_utils.create_email_verification_token(email)
    extracted_email = auth_utils.verify_email_verification_token(verify_tok)
    assert extracted_email == email

    # 3. Password Reset Token (1 hour)
    reset_tok = auth_utils.create_password_reset_token(email)
    extracted_reset_email = auth_utils.verify_password_reset_token(reset_tok)
    assert extracted_reset_email == email

    # 4. Token type isolation: verify_email_token should reject password_reset token
    with pytest.raises(Exception):
        auth_utils.verify_email_verification_token(reset_tok)

    with pytest.raises(Exception):
        auth_utils.verify_password_reset_token(verify_tok)


def test_full_student_auth_lifecycle(client: TestClient, db: Session):
    """Test full end-to-end authentication lifecycle:

    Register -> Unverified Login Blocked -> Verify Email -> Login -> Forgot Password -> Reset Password -> Protected Route
    """
    student_payload = {
        "username": "ada_lovelace",
        "email": "ada.lovelace@eduminds.org",
        "password": "AdaSecretPass2026!",
    }

    # 1. POST /register
    reg_resp = client.post("/register", json=student_payload)
    assert reg_resp.status_code == 201, reg_resp.text
    reg_data = reg_resp.json()
    assert reg_data["email"] == student_payload["email"]
    assert reg_data["username"] == student_payload["username"]
    assert reg_data["is_verified"] is False
    assert "verification_token" in reg_data
    verification_token = reg_data["verification_token"]

    # 2. POST /token before verification must be blocked with 403 Forbidden
    unverified_login = client.post(
        "/token",
        data={"username": student_payload["email"], "password": student_payload["password"]},
    )
    assert unverified_login.status_code == 403
    assert "not verified" in unverified_login.json()["detail"].lower()

    # 3. GET /verify-email with invalid token fails
    invalid_verify = client.get("/verify-email?token=invalid.jwt.token")
    assert invalid_verify.status_code == 400

    # 4. GET /verify-email with valid token marks is_verified=True
    valid_verify = client.get(f"/verify-email?token={verification_token}")
    assert valid_verify.status_code == 200
    verify_data = valid_verify.json()
    assert verify_data["is_verified"] is True
    assert verify_data["email"] == student_payload["email"]

    # 5. POST /token after email verification succeeds
    login_resp = client.post(
        "/token",
        data={"username": student_payload["email"], "password": student_payload["password"]},
    )
    assert login_resp.status_code == 200, login_resp.text
    token_data = login_resp.json()
    assert "access_token" in token_data
    assert token_data["token_type"].lower() == "bearer"
    access_token = token_data["access_token"]
    headers = {"Authorization": f"Bearer {access_token}"}

    # 6. GET /learning/tracks without token is rejected (401)
    unauth_tracks = client.get("/learning/tracks")
    assert unauth_tracks.status_code == 401

    # 7. GET /learning/tracks with Bearer token succeeds (200)
    auth_tracks = client.get("/learning/tracks", headers=headers)
    assert auth_tracks.status_code == 200
    tracks_list = auth_tracks.json()
    assert isinstance(tracks_list, list)

    # 8. POST /forgot-password
    forgot_resp = client.post("/forgot-password", json={"email": student_payload["email"]})
    assert forgot_resp.status_code == 200
    forgot_data = forgot_resp.json()
    assert "reset_token" in forgot_data
    reset_token = forgot_data["reset_token"]

    # 9. POST /reset-password
    new_password = "BrandNewPassword2026!"
    reset_resp = client.post(
        "/reset-password",
        json={"token": reset_token, "new_password": new_password},
    )
    assert reset_resp.status_code == 200
    assert "successfully" in reset_resp.json()["message"].lower()

    # 10. Login with OLD password must now fail (401)
    old_login = client.post(
        "/token",
        data={"username": student_payload["email"], "password": student_payload["password"]},
    )
    assert old_login.status_code == 401

    # 11. Login with NEW password succeeds (200)
    new_login = client.post(
        "/token",
        data={"username": student_payload["email"], "password": new_password},
    )
    assert new_login.status_code == 200
    assert "access_token" in new_login.json()
