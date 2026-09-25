"""
tests/test_admin_learners_analytics.py

Automated tests for Founder & Executive Dashboard:
1. GET /api/v1/admin/learners (Protected endpoint fetching registered learners and visitor analytics)
2. GET /admin/learners (Direct alias)
3. GET /api/admin/learners (API prefix alias)
4. Role permissions check (Founder/Co-Founder/Admin vs regular Student)
"""

import pytest
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models, auth
from app.main import app
from app.database import get_db


@pytest.fixture
def founder_token_and_user(client: TestClient, db: Session):
    """Creates or retrieves founder user and returns a founder access token."""
    founder = (
        db.query(models.User)
        .filter(
            (models.User.username == "obumaniebisu")
            | (models.User.email == "obumaebema@gmail.com")
            | (models.User.role == "owner")
        )
        .first()
    )
    if not founder:
        founder = models.User(
            username="obumaniebisu",
            email="obumaebema@gmail.com",
            hashed_password=auth.get_password_hash("Obuma123@@@%"),
            role="owner",
            is_admin=True,
            is_verified=True,
        )
        db.add(founder)
        db.commit()
        db.refresh(founder)
    else:
        founder.role = "owner"
        founder.is_admin = True
        founder.is_verified = True
        db.commit()
        db.refresh(founder)

    token = auth.create_access_token(
        data={
            "sub": founder.email,
            "email": founder.email,
            "username": founder.username,
            "role": "owner",
            "is_admin": True,
            "tier": "founder",
        },
        expires_delta=timedelta(days=7),
    )
    return token, founder


@pytest.fixture
def student_token_and_user(client: TestClient, db: Session):
    """Creates a regular student and returns student access token."""
    uname = "student_analytics_test"
    email = "student_analytics@test.com"
    stu = db.query(models.User).filter(models.User.email == email).first()
    if not stu:
        stu = models.User(
            username=uname,
            email=email,
            hashed_password=auth.get_password_hash("Pass12345!"),
            role="student",
            is_admin=False,
            is_verified=True,
            xp=150,
            level=2,
            streak_days=3,
            total_tasks_completed=4,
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


def test_get_learners_and_visitor_analytics_unauthorized(client: TestClient):
    """Accessing /api/v1/admin/learners without token returns 401."""
    res = client.get("/api/v1/admin/learners")
    assert res.status_code == 401


def test_get_learners_and_visitor_analytics_student_forbidden(client: TestClient, student_token_and_user):
    """Accessing /api/v1/admin/learners as student returns 403 Forbidden."""
    token, _ = student_token_and_user
    res = client.get(
        "/api/v1/admin/learners",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 403
    assert "access required" in res.json().get("detail", "").lower()


def test_get_learners_and_visitor_analytics_success(client: TestClient, db: Session, founder_token_and_user, student_token_and_user):
    """Founder successfully retrieves registered learners and visitor analytics."""
    founder_token, _ = founder_token_and_user
    _, student_user = student_token_and_user

    # Add visitor telemetry records
    v1 = models.VisitorLog(
        ip_address="192.168.1.10",
        user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        path="/classroom",
        referrer="https://google.com",
        visited_at=datetime.now(timezone.utc),
    )
    v2 = models.VisitorLog(
        ip_address="192.168.1.11",
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)",
        path="/recruiter",
        referrer="https://linkedin.com",
        visited_at=datetime.now(timezone.utc) - timedelta(hours=2),
    )
    db.add(v1)
    db.add(v2)
    db.commit()

    res = client.get(
        "/api/v1/admin/learners",
        headers={"Authorization": f"Bearer {founder_token}"},
    )
    assert res.status_code == 200
    data = res.json()

    assert "total_learners_count" in data
    assert "active_learners_count" in data
    assert "learners" in data
    assert "visitor_stats" in data

    assert data["total_learners_count"] >= 1
    learners = data["learners"]
    assert any(l["email"] == student_user.email for l in learners)
    
    # Check student fields
    target_learner = next(l for l in learners if l["email"] == student_user.email)
    assert target_learner["username"] == student_user.username
    assert target_learner["email"] == student_user.email
    assert target_learner["role"] == "student"
    assert "created_at" in target_learner
    assert target_learner["xp"] == 150
    assert target_learner["level"] == 2
    assert target_learner["streak_days"] == 3

    # Check visitor stats structure
    vstats = data["visitor_stats"]
    assert "total_pageviews" in vstats
    assert vstats["total_pageviews"] >= 2
    assert "unique_visitors" in vstats
    assert "today_visits" in vstats
    assert "top_paths" in vstats
    assert "daily_trends" in vstats
    assert "recent_visitors" in vstats
    assert "conversion_rate_percentage" in vstats
    assert len(vstats["daily_trends"]) == 7


def test_get_learners_alias_routes(client: TestClient, founder_token_and_user):
    """Direct alias routes /admin/learners and /api/admin/learners return 200."""
    founder_token, _ = founder_token_and_user

    res1 = client.get(
        "/admin/learners",
        headers={"Authorization": f"Bearer {founder_token}"},
    )
    assert res1.status_code == 200
    assert "learners" in res1.json()

    res2 = client.get(
        "/api/admin/learners",
        headers={"Authorization": f"Bearer {founder_token}"},
    )
    assert res2.status_code == 200
    assert "learners" in res2.json()
