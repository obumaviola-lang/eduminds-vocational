"""
tests/test_admin_signups_user_list.py

Verification test suite ensuring that newly registered student signups 
immediately show up in the EduMinds Owner & Admin Control Panel user list.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from datetime import timedelta

from app import models, auth


@pytest.fixture
def owner_token(client: TestClient, db: Session):
    """Ensure platform founder account exists and return owner JWT token."""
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
    return token


def test_new_test_signup_shows_up_in_admin_user_list(client: TestClient, db: Session, owner_token: str):
    """Verify that when a test user registers, they immediately appear in the admin users list."""
    # 1. Register a new student via the signup endpoint
    signup_payload = {
        "username": "test_vocational_student_2026",
        "email": "test_student_2026@bayelsa-eduminds.org",
        "password": "SecurePassword123!",
    }
    reg_res = client.post("/api/v1/register", json=signup_payload)
    assert reg_res.status_code == 201, reg_res.text
    reg_data = reg_res.json()
    assert reg_data["username"] == "test_vocational_student_2026"
    assert reg_data["email"] == "test_student_2026@bayelsa-eduminds.org"
    assert reg_data["role"] == "student"
    assert reg_data["is_verified"] is False
    new_user_id = reg_data["id"]

    # 2. Query the Owner & Admin Control Panel user list
    headers = {"Authorization": f"Bearer {owner_token}"}
    users_res = client.get("/api/v1/admin/users", headers=headers)
    assert users_res.status_code == 200, users_res.text
    users_list = users_res.json()
    assert isinstance(users_list, list)

    # 3. Confirm newly registered student is present in the list
    matching_user = next((u for u in users_list if u["id"] == new_user_id), None)
    assert matching_user is not None, f"User ID {new_user_id} was not found in admin users list: {users_list}"
    assert matching_user["username"] == "test_vocational_student_2026"
    assert matching_user["email"] == "test_student_2026@bayelsa-eduminds.org"
    assert matching_user["role"] == "student"
    assert matching_user["is_verified"] is False
    assert matching_user["email_verified"] is False
    assert matching_user["status"] == "pending"
    assert matching_user["is_admin"] is False


def test_admin_user_search_and_filters_for_new_signups(client: TestClient, db: Session, owner_token: str):
    """Verify that search query and role/status filters correctly locate newly registered students."""
    headers = {"Authorization": f"Bearer {owner_token}"}

    # Register unique student
    signup_payload = {
        "username": "solar_trainee_doubra",
        "email": "doubra.solar@bayelsa.gov.ng",
        "password": "SolarPassword123!",
    }
    reg_res = client.post("/api/v1/register", json=signup_payload)
    assert reg_res.status_code == 201
    user_id = reg_res.json()["id"]

    # Search by exact username
    res_search_uname = client.get("/api/v1/admin/users?query=solar_trainee_doubra", headers=headers)
    assert res_search_uname.status_code == 200
    results = res_search_uname.json()
    assert any(u["id"] == user_id for u in results)

    # Search by partial email with case insensitivity
    res_search_email = client.get("/api/v1/admin/users?query=DOUBRA.SOLAR", headers=headers)
    assert res_search_email.status_code == 200
    results = res_search_email.json()
    assert any(u["id"] == user_id for u in results)

    # Filter by role=student
    res_role_student = client.get("/api/v1/admin/users?role=student", headers=headers)
    assert res_role_student.status_code == 200
    results = res_role_student.json()
    assert any(u["id"] == user_id for u in results)

    # Filter by status=pending (since new signups are unverified pending)
    res_status_pending = client.get("/api/v1/admin/users?status=pending", headers=headers)
    assert res_status_pending.status_code == 200
    results = res_status_pending.json()
    assert any(u["id"] == user_id for u in results)


def test_dashboard_analytics_counts_new_signups(client: TestClient, db: Session, owner_token: str):
    """Verify that platform analytics telemetry reflects new student signups in total_students."""
    headers = {"Authorization": f"Bearer {owner_token}"}

    # Get initial student count
    initial_res = client.get("/api/v1/admin/dashboard", headers=headers)
    assert initial_res.status_code == 200
    initial_count = initial_res.json()["total_students"]

    # Register 2 new students
    client.post("/api/v1/register", json={"username": "trainee_marine_1", "email": "marine1@eduminds.org", "password": "Pass123!"})
    client.post("/api/v1/register", json={"username": "trainee_marine_2", "email": "marine2@eduminds.org", "password": "Pass123!"})

    # Verify updated student count
    updated_res = client.get("/api/v1/admin/dashboard", headers=headers)
    assert updated_res.status_code == 200
    updated_count = updated_res.json()["total_students"]
    assert updated_count >= initial_count + 2
