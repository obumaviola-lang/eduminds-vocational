"""
tests/test_admin_governance_and_visitors.py

Automated tests for Owner Governance & Visitor Tracking:
1. POST /api/v1/admin/visitors/track (Visitor logging)
2. GET /api/v1/admin/visitors (Owner-protected visitor telemetry)
3. GET /api/v1/admin/users (Owner-protected user roster with roles and status)
4. DELETE /api/v1/admin/users/{user_id} (Owner user deletion with cascade & owner protection)
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from datetime import timedelta

from app import models, auth
from app.main import app
from app.database import get_db


@pytest.fixture
def owner_token_and_user(client: TestClient, db: Session):
    """Creates/retrieves the platform founder user and issues an owner access token."""
    owner_user = (
        db.query(models.User)
        .filter(
            (models.User.username == "obumaniebisu")
            | (models.User.email == "obumaebema@gmail.com")
            | (models.User.role == "owner")
        )
        .first()
    )
    if not owner_user:
        owner_user = models.User(
            username="obumaniebisu",
            email="obumaebema@gmail.com",
            hashed_password=auth.get_password_hash("Obuma123@@@%"),
            role="owner",
            is_admin=True,
            is_verified=True,
        )
        db.add(owner_user)
        db.commit()
        db.refresh(owner_user)
    else:
        owner_user.role = "owner"
        owner_user.is_admin = True
        owner_user.is_verified = True
        db.commit()
        db.refresh(owner_user)

    token = auth.create_access_token(
        data={
            "sub": owner_user.email,
            "email": owner_user.email,
            "username": owner_user.username,
            "role": "owner",
            "is_admin": True,
            "tier": "founder",
        },
        expires_delta=timedelta(days=7),
    )
    return token, owner_user


@pytest.fixture
def student_token_and_user(client: TestClient, db: Session):
    """Creates a regular student and issues a student token."""
    uname = "test_student_governance"
    email = "student_gov@example.com"
    stu = db.query(models.User).filter(models.User.email == email).first()
    if not stu:
        stu = models.User(
            username=uname,
            email=email,
            hashed_password=auth.get_password_hash("StudentPass123!"),
            role="student",
            is_admin=False,
            is_verified=True,
        )
        db.add(stu)
        db.commit()
        db.refresh(stu)

    token = auth.create_access_token(
        data={
            "sub": stu.email,
            "email": stu.email,
            "username": stu.username,
            "role": "student",
            "is_admin": False,
            "tier": "student",
        },
        expires_delta=timedelta(days=7),
    )
    return token, stu


def test_track_visitor_endpoint(client: TestClient, db: Session):
    """Test POST /api/v1/admin/visitors/track logs visitors correctly."""
    # 1. Track via JSON payload
    resp = client.post(
        "/api/v1/admin/visitors/track",
        json={
            "ip_address": "192.168.1.100",
            "user_agent": "Mozilla/5.0 Pytest Browser",
            "path": "/courses/solar",
            "referrer": "https://google.com",
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["status"] == "tracked"
    assert "id" in data

    # 2. Track via query params
    resp2 = client.post(
        "/api/v1/admin/visitors/track?ip_address=10.0.0.1&path=/landing"
    )
    assert resp2.status_code == 200
    assert resp2.json()["status"] == "tracked"


def test_get_visitors_owner_protection(
    client: TestClient, db: Session, owner_token_and_user, student_token_and_user
):
    """Test GET /api/v1/admin/visitors is owner-protected."""
    owner_token, _ = owner_token_and_user
    student_token, _ = student_token_and_user

    # Seed a visitor log
    client.post(
        "/api/v1/admin/visitors/track",
        json={"ip_address": "127.0.0.1", "path": "/landing", "user_agent": "Pytest"},
    )

    # 1. Unauthenticated request -> 401
    resp_unauth = client.get("/api/v1/admin/visitors")
    assert resp_unauth.status_code == 401

    # 2. Student request -> 403 Forbidden
    resp_student = client.get(
        "/api/v1/admin/visitors",
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert resp_student.status_code == 403

    # 3. Owner request -> 200 OK with visitor list
    resp_owner = client.get(
        "/api/v1/admin/visitors",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert resp_owner.status_code == 200, resp_owner.text
    visitors = resp_owner.json()
    assert isinstance(visitors, list)
    assert len(visitors) >= 1
    assert "visited_at" in visitors[0]


def test_get_all_registered_users_and_delete(
    client: TestClient, db: Session, owner_token_and_user, student_token_and_user
):
    """Test owner & admin viewing registered users (with email, role, email_verified, status) and deleting an account."""
    owner_token, owner_user = owner_token_and_user
    student_token, student_user = student_token_and_user

    # Create an admin user to test admin access
    admin_user = models.User(
        username="governance_admin_user",
        email="gov_admin@example.com",
        hashed_password=auth.get_password_hash("AdminPass123!"),
        role="admin",
        is_admin=True,
        is_verified=True,
    )
    db.add(admin_user)

    # Create a disposable user to test deletion
    disposable_user = models.User(
        username="user_to_delete_99",
        email="delete_me_99@example.com",
        hashed_password=auth.get_password_hash("TempPass123!"),
        role="student",
        is_admin=False,
        is_verified=True,
    )
    db.add(disposable_user)
    db.commit()
    db.refresh(admin_user)
    db.refresh(disposable_user)
    disp_id = disposable_user.id

    admin_token = auth.create_access_token(
        data={
            "sub": admin_user.email,
            "email": admin_user.email,
            "username": admin_user.username,
            "role": "admin",
            "is_admin": True,
            "tier": "cofounder",
        },
        expires_delta=timedelta(days=7),
    )

    # 1. Unauthenticated request -> 401
    resp_unauth = client.get("/api/v1/admin/users")
    assert resp_unauth.status_code == 401

    # 2. Student request -> 403 Forbidden
    resp_stu = client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert resp_stu.status_code == 403

    # 3. Admin request -> 200 OK
    resp_admin = client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert resp_admin.status_code == 200, resp_admin.text
    admin_users = resp_admin.json()
    assert isinstance(admin_users, list)

    # 4. List users as owner & check required fields: email, role, email_verified, status
    resp = client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert resp.status_code == 200, resp.text
    users = resp.json()
    assert isinstance(users, list)
    user_ids = [u["id"] for u in users]
    assert disp_id in user_ids

    # Verify payload format contains required governance attributes
    target_entry = next(u for u in users if u["id"] == disp_id)
    assert target_entry["email"] == "delete_me_99@example.com"
    assert target_entry["role"] == "student"
    assert target_entry["email_verified"] is True
    assert target_entry["status"] == "active"
    assert target_entry["is_verified"] is True

    # 5. Search query filtering
    resp_search = client.get(
        "/api/v1/admin/users?query=user_to_delete_99",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert resp_search.status_code == 200
    search_results = resp_search.json()
    assert len(search_results) == 1
    assert search_results[0]["id"] == disp_id

    # 6. Delete disposable user as student -> 403 Forbidden
    resp_del_stu = client.delete(
        f"/api/v1/admin/users/{disp_id}",
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert resp_del_stu.status_code == 403

    # 7. Attempt to delete platform owner as owner -> 403 Forbidden
    resp_del_owner = client.delete(
        f"/api/v1/admin/users/{owner_user.id}",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert resp_del_owner.status_code == 403
    assert "platform founder" in resp_del_owner.json()["detail"].lower() or "owner" in resp_del_owner.json()["detail"].lower()

    # 8. Delete disposable user as owner -> 200 OK
    resp_del_ok = client.delete(
        f"/api/v1/admin/users/{disp_id}",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert resp_del_ok.status_code == 200, resp_del_ok.text
    del_data = resp_del_ok.json()
    assert del_data["deleted_user_id"] == disp_id

    # Verify user is gone from DB
    check_u = db.query(models.User).filter(models.User.id == disp_id).first()
    assert check_u is None

