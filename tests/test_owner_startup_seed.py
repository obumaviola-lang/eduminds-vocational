"""Tests for owner user (obumaebema@gmail.com / obumaniebisu) backend initialization and startup seeding."""

import pytest
from fastapi.testclient import TestClient
from jose import jwt
from sqlalchemy.orm import Session

from app import models, auth, database
from app.auth_utils import SECRET_KEY, ALGORITHM
from app.init_db import init_db
from app.main import app


def test_ensure_owner_user_creates_account(db: Session, client: TestClient):
    """Verify ensure_owner_user seeds owner account when not present."""
    # Ensure no pre-existing owner user
    existing = db.query(models.User).filter(models.User.username == "obumaniebisu").first()
    assert existing is None

    # Run startup routine
    owner = database.ensure_owner_user(db)
    assert owner is not None
    assert owner.username == "obumaniebisu"
    assert owner.email in ["obumaebema@gmail.com", "obumaniebisu@eduminds.com"]
    assert owner.role == "owner"
    assert owner.is_admin is True
    assert owner.is_verified is True
    assert auth.verify_password("Obuma123@@@%", owner.hashed_password) is True

    # Test login via username
    response = client.post("/token", data={"username": "obumaniebisu", "password": "Obuma123@@@%"})
    assert response.status_code == 200
    token_data = response.json()
    assert "access_token" in token_data
    payload = jwt.decode(token_data["access_token"], SECRET_KEY, algorithms=[ALGORITHM])
    assert payload["role"] == "owner"
    assert payload["is_admin"] is True

    # Test login via email
    response_email = client.post("/token", data={"username": owner.email, "password": "Obuma123@@@%"})
    assert response_email.status_code == 200
    token_data_email = response_email.json()
    payload_email = jwt.decode(token_data_email["access_token"], SECRET_KEY, algorithms=[ALGORITHM])
    assert payload_email["role"] == "owner"
    assert payload_email["is_admin"] is True


def test_ensure_owner_user_updates_obumaebema_email(db: Session, client: TestClient):
    """Verify ensure_owner_user finds a user with email obumaebema@gmail.com and sets role='owner' and is_admin=True."""
    dummy_pwd = auth.get_password_hash("mysecretpass123")
    user = models.User(
        username="obuma_custom_user",
        email="obumaebema@gmail.com",
        hashed_password=dummy_pwd,
        role="student",
        is_admin=False,
        is_verified=False,
    )
    db.add(user)
    db.commit()

    # Run startup routine via init_db
    owner = init_db(session=db)
    assert owner.email == "obumaebema@gmail.com"
    assert owner.role == "owner"
    assert owner.is_admin is True
    assert owner.is_verified is True

    # Test login with email to verify owner privileges
    response = client.post("/token", data={"username": "obumaebema@gmail.com", "password": "mysecretpass123"})
    assert response.status_code == 200
    token = response.json()["access_token"]
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    assert payload["role"] == "owner"
    assert payload["is_admin"] is True

    # Verify owner privileges with token across admin endpoints
    headers = {"Authorization": f"Bearer {token}"}
    
    # 1. /api/v1/auth/me
    me_resp = client.get("/api/v1/auth/me", headers=headers)
    assert me_resp.status_code == 200
    me_json = me_resp.json()
    assert me_json["email"] == "obumaebema@gmail.com"
    assert me_json["role"] == "owner"
    assert me_json["is_admin"] is True

    # 2. /api/v1/admin/dashboard
    dash_resp = client.get("/api/v1/admin/dashboard", headers=headers)
    assert dash_resp.status_code == 200

    # 3. /api/v1/admin/team
    team_resp = client.get("/api/v1/admin/team", headers=headers)
    assert team_resp.status_code == 200

    # 4. /api/v1/admin/users
    users_resp = client.get("/api/v1/admin/users", headers=headers)
    assert users_resp.status_code == 200

    # 5. /api/v1/admin/executive/summary
    summary_resp = client.get("/api/v1/admin/executive/summary", headers=headers)
    assert summary_resp.status_code == 200


def test_ensure_owner_user_updates_existing_account(db: Session, client: TestClient):
    """Verify ensure_owner_user upgrades role and is_admin if user already exists."""
    dummy_pwd = auth.get_password_hash("old_password")
    user = models.User(
        username="obumaniebisu",
        email="obumaniebisu@eduminds.com",
        hashed_password=dummy_pwd,
        role="student",
        is_admin=False,
        is_verified=False,
    )
    db.add(user)
    db.commit()

    # Run startup routine
    owner = database.ensure_owner_user(db)
    assert owner.role == "owner"
    assert owner.is_admin is True
    assert owner.is_verified is True

    # Query directly from DB
    refreshed = db.query(models.User).filter(models.User.username == "obumaniebisu").first()
    assert refreshed.role == "owner"
    assert refreshed.is_admin is True
    assert refreshed.is_verified is True

    # Test login via /api/v1/token
    login_resp = client.post("/api/v1/token", data={"username": "obumaniebisu", "password": "old_password"})
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    assert payload["role"] == "owner"
    assert payload["is_admin"] is True


def test_login_auto_promotes_owner_credentials_on_fly(db: Session, client: TestClient):
    """Verify that even if a user is created with student role, logging in with obumaebema@gmail.com auto-promotes to owner."""
    dummy_pwd = auth.get_password_hash("fly_secret")
    user = models.User(
        username="some_custom_handle",
        email="obumaebema@gmail.com",
        hashed_password=dummy_pwd,
        role="student",
        is_admin=False,
        is_verified=False,
    )
    db.add(user)
    db.commit()

    # Direct login without running ensure_owner_user first
    response = client.post("/token", data={"username": "obumaebema@gmail.com", "password": "fly_secret"})
    assert response.status_code == 200
    token = response.json()["access_token"]
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    assert payload["role"] == "owner"
    assert payload["is_admin"] is True

    # Check database was updated
    db.refresh(user)
    assert user.role == "owner"
    assert user.is_admin is True
    assert user.is_verified is True


def test_ensure_owner_user_idempotent(db: Session):
    """Verify running ensure_owner_user multiple times is safe and maintains owner role."""
    database.ensure_owner_user(db)
    database.ensure_owner_user(db)
    
    users = (
        db.query(models.User)
        .filter(
            (models.User.username == "obumaniebisu")
            | (models.User.email == "obumaebema@gmail.com")
        )
        .all()
    )
    assert len(users) >= 1
    for u in users:
        assert u.role == "owner"
        assert u.is_admin is True


def test_registration_with_obumaebema_email_yields_owner_role(db: Session, client: TestClient):
    """Verify registering with obumaebema@gmail.com directly grants owner privileges and verified status."""
    reg_resp = client.post(
        "/api/v1/register",
        json={
            "username": "obuma_founder_2026",
            "email": "obumaebema@gmail.com",
            "password": "supersecurefounderpass123",
        },
    )
    assert reg_resp.status_code == 201
    data = reg_resp.json()
    assert data["role"] == "owner"
    assert data["is_verified"] is True
    assert "owner" in data["message"].lower()

    # Login to verify JWT response payload and claims
    login_resp = client.post(
        "/api/v1/login",
        data={"username": "obumaebema@gmail.com", "password": "supersecurefounderpass123"},
    )
    assert login_resp.status_code == 200
    login_data = login_resp.json()
    assert login_data["role"] == "owner"
    assert login_data["is_admin"] is True

    payload = jwt.decode(login_data["access_token"], SECRET_KEY, algorithms=[ALGORITHM])
    assert payload["role"] == "owner"
    assert payload["is_admin"] is True


def test_registration_with_obumaniebisu_username_yields_owner_role(db: Session, client: TestClient):
    """Verify registering with username obumaniebisu directly grants owner privileges."""
    reg_resp = client.post(
        "/register",
        json={
            "username": "obumaniebisu",
            "email": "founder_custom_inbox@eduminds.org",
            "password": "foundersecretpass789",
        },
    )
    assert reg_resp.status_code == 201
    data = reg_resp.json()
    assert data["role"] == "owner"
    assert data["is_verified"] is True

    # Login via username
    login_resp = client.post(
        "/token",
        data={"username": "obumaniebisu", "password": "foundersecretpass789"},
    )
    assert login_resp.status_code == 200
    login_data = login_resp.json()
    assert login_data["role"] == "owner"
    assert login_data["is_admin"] is True

    payload = jwt.decode(login_data["access_token"], SECRET_KEY, algorithms=[ALGORITHM])
    assert payload["role"] == "owner"
    assert payload["is_admin"] is True


def test_cannot_demote_platform_owner_via_admin_api(db: Session, client: TestClient):
    """Verify attempting to demote owner via admin endpoints is strictly rejected with 403 Forbidden."""
    owner = database.ensure_owner_user(db)
    login_resp = client.post(
        "/token",
        data={"username": owner.email, "password": "Obuma123@@@%"},
    )
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Attempt to change role to student
    demote_resp = client.put(
        f"/api/v1/admin/users/{owner.id}/role",
        json={"role": "student"},
        headers=headers,
    )
    assert demote_resp.status_code == 403
    assert "cannot demote" in demote_resp.json()["detail"].lower()

