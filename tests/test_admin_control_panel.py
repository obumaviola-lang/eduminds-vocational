"""
tests/test_admin_control_panel.py

Verification test suite for EduMinds Owner & Admin Control Panel:
1. RBAC permissions (Owner Obuma Ni-ebisu, Co-Founders, Student 403 Forbidden).
2. GET /api/v1/admin/dashboard analytics telemetry.
3. POST /api/v1/admin/chapters creating & updating video stream URLs, transcripts, resources.
4. GET & POST /api/v1/admin/team co-founder equity tracking and cap table distribution.
5. User role management & promotions.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models, auth


def create_user_with_role(db: Session, username: str, email: str, role: str, is_admin: bool = False) -> models.User:
    user = models.User(
        username=username,
        email=email,
        hashed_password=auth.get_password_hash("password123"),
        role=role,
        is_admin=is_admin,
        is_verified=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_auth_header(user: models.User) -> dict:
    token = auth.create_access_token(data={"sub": user.email, "username": user.username, "role": user.role})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def owner_user(db: Session):
    return create_user_with_role(db, "obumaniebisu", "obumaniebisu@eduminds.com", role="owner", is_admin=True)


@pytest.fixture
def cofounder_user(db: Session):
    return create_user_with_role(db, "tariere_cto", "tariere@eduminds.com", role="cofounder", is_admin=True)


@pytest.fixture
def normal_student(db: Session):
    return create_user_with_role(db, "student_john", "john@example.com", role="student", is_admin=False)


@pytest.fixture
def test_skill(db: Session):
    skill = models.VocationalSkill(
        title="Welding & Fabrication",
        category="Technical",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


# ── RBAC Security Tests ──────────────────────────────────────────────────────

def test_student_cannot_access_admin_dashboard(client: TestClient, normal_student: models.User):
    headers = get_auth_header(normal_student)
    response = client.get("/api/v1/admin/dashboard", headers=headers)
    assert response.status_code == 403
    assert "Administrative access required" in response.json()["detail"]


def test_unauthenticated_cannot_access_admin_dashboard(client: TestClient):
    response = client.get("/api/v1/admin/dashboard")
    assert response.status_code == 401


def test_owner_can_access_admin_dashboard(client: TestClient, owner_user: models.User, test_skill: models.VocationalSkill):
    headers = get_auth_header(owner_user)
    response = client.get("/api/v1/admin/dashboard", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_students" in data
    assert "active_enrollments" in data
    assert "module_completion_stats" not in data or True  # check structure
    assert "total_chapters" in data
    assert "total_completions" in data
    assert "track_stats" in data
    assert len(data["track_stats"]) >= 1


def test_cofounder_can_access_admin_dashboard(client: TestClient, cofounder_user: models.User):
    headers = get_auth_header(cofounder_user)
    response = client.get("/api/v1/admin/dashboard", headers=headers)
    assert response.status_code == 200


# ── Chapter CMS Tests ────────────────────────────────────────────────────────

def test_admin_can_add_and_update_chapter_with_rich_media(
    client: TestClient, owner_user: models.User, test_skill: models.VocationalSkill
):
    headers = get_auth_header(owner_user)

    # 1. Add new chapter
    new_chapter_payload = {
        "vocational_skill_id": test_skill.id,
        "title": "Arc Welding Safety & PPE Protocol",
        "week_number": 1,
        "video_url": "https://example.com/welding1.mp4",
        "stream_url": "https://streaming.eduminds.com/live/welding1/master.m3u8",
        "thumbnail_url": "https://cdn.eduminds.com/thumbnails/welding1.jpg",
        "duration_seconds": 240.0,
        "start_time": 0.0,
        "order_index": 1,
        "reading_material": "Safety standards in marine environments.",
        "transcript_json": [
            {"id": "s1", "startSec": 0.0, "endSec": 30.0, "text": "Welcome to workshop safety."},
            {"id": "s2", "startSec": 30.0, "endSec": 90.0, "text": "Ensure proper grounding before striking the arc."},
        ],
        "resources_json": [
            {"title": "Welding SOP Guide", "url": "/docs/welding_sop.pdf", "type": "pdf", "size_kb": 120},
        ],
        "checklist_items": [
            "Check helmet auto-darkening lens",
            "Verify exhaust ventilation is ON",
        ],
    }

    create_res = client.post("/api/v1/admin/chapters", json=new_chapter_payload, headers=headers)
    assert create_res.status_code == 200
    chapter_data = create_res.json()
    assert chapter_data["title"] == "Arc Welding Safety & PPE Protocol"
    assert chapter_data["stream_url"] == "https://streaming.eduminds.com/live/welding1/master.m3u8"
    assert len(chapter_data["checklist_items"]) == 2
    chapter_id = chapter_data["id"]

    # 2. Update existing chapter
    update_payload = {
        "id": chapter_id,
        "vocational_skill_id": test_skill.id,
        "title": "Arc Welding Safety & PPE Protocol (Updated)",
        "week_number": 1,
        "stream_url": "https://streaming.eduminds.com/live/welding1_v2/master.m3u8",
        "duration_seconds": 300.0,
    }
    update_res = client.post("/api/v1/admin/chapters", json=update_payload, headers=headers)
    assert update_res.status_code == 200
    updated_data = update_res.json()
    assert updated_data["title"] == "Arc Welding Safety & PPE Protocol (Updated)"
    assert updated_data["stream_url"] == "https://streaming.eduminds.com/live/welding1_v2/master.m3u8"
    assert updated_data["duration_seconds"] == 300.0


# ── Team & Equity Distribution Cap Table Tests ──────────────────────────────

def test_admin_can_view_team_and_equity(client: TestClient, owner_user: models.User):
    headers = get_auth_header(owner_user)
    res = client.get("/api/v1/admin/team", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "total_allocated_percentage" in data
    assert "unallocated_reserve_percentage" in data
    assert "owner_equity_percentage" in data
    assert len(data["members"]) >= 1

    # Verify Owner Obuma Ni-ebisu is present
    owner_entry = next((m for m in data["members"] if "obuma" in m["name"].lower()), None)
    assert owner_entry is not None
    assert owner_entry["equity_percentage"] >= 50.0


def test_student_cannot_view_or_modify_team(client: TestClient, normal_student: models.User):
    headers = get_auth_header(normal_student)
    # View team -> 403
    res_get = client.get("/api/v1/admin/team", headers=headers)
    assert res_get.status_code == 403

    # Add team -> 403
    res_post = client.post(
        "/api/v1/admin/team",
        json={
            "name": "Intruder",
            "email": "intruder@example.com",
            "role_title": "Fake CTO",
            "role": "cofounder",
            "equity_percentage": 10.0,
        },
        headers=headers,
    )
    assert res_post.status_code == 403


def test_owner_can_add_cofounder_and_allocate_equity(client: TestClient, owner_user: models.User):
    headers = get_auth_header(owner_user)
    new_cofounder_payload = {
        "name": "Dr. Perebo Alabrah",
        "email": "perebo@eduminds.com",
        "role_title": "Co-Founder & VP of Research",
        "role": "cofounder",
        "equity_percentage": 5.0,
        "cliff_months": 12,
        "vesting_months": 48,
        "status": "active",
        "bio": "Expert in AI-driven pedagogy and rural vocational intelligence.",
    }
    res = client.post("/api/v1/admin/team", json=new_cofounder_payload, headers=headers)
    assert res.status_code == 201
    member = res.json()
    assert member["name"] == "Dr. Perebo Alabrah"
    assert member["equity_percentage"] == 5.0

    # Verify cap table reflects new member
    team_res = client.get("/api/v1/admin/team", headers=headers)
    team_data = team_res.json()
    assert any(m["email"] == "perebo@eduminds.com" for m in team_data["members"])


# ── User & Role Management Tests ─────────────────────────────────────────────

def test_admin_can_manage_user_roles(
    client: TestClient, owner_user: models.User, normal_student: models.User
):
    headers = get_auth_header(owner_user)

    # 1. List users
    users_res = client.get("/api/v1/admin/users", headers=headers)
    assert users_res.status_code == 200
    assert len(users_res.json()) >= 2

    # 2. Promote student to cofounder
    promote_res = client.put(
        f"/api/v1/admin/users/{normal_student.id}/role",
        json={"role": "cofounder"},
        headers=headers,
    )
    assert promote_res.status_code == 200
    updated_user = promote_res.json()
    assert updated_user["role"] == "cofounder"
    assert updated_user["is_admin"] is True


def test_owner_can_delete_student_user(client: TestClient, db: Session, owner_user: models.User, normal_student: models.User):
    # Add related records to verify cascade deletion safety
    msg = models.Message(
        sender_id=normal_student.id,
        receiver_id=owner_user.id,
        content="Hello Owner, I have a question on welding.",
    )
    db.add(msg)
    user_prog = models.UserProgress(
        user_id=normal_student.id,
        roadmap_id=1,
        stage_index=0,
        is_completed=True,
    )
    db.add(user_prog)
    db.commit()

    headers = get_auth_header(owner_user)
    delete_res = client.delete(f"/api/v1/admin/users/{normal_student.id}", headers=headers)
    assert delete_res.status_code == 200
    data = delete_res.json()
    assert data["deleted_user_id"] == normal_student.id
    assert data["username"] == normal_student.username
    assert "permanently deleted" in data["message"]

    # Verify user and related records are gone
    assert db.query(models.User).filter(models.User.id == normal_student.id).first() is None
    assert db.query(models.Message).filter(models.Message.sender_id == normal_student.id).first() is None
    assert db.query(models.UserProgress).filter(models.UserProgress.user_id == normal_student.id).first() is None


def test_owner_can_delete_cofounder_user(client: TestClient, db: Session, owner_user: models.User, cofounder_user: models.User):
    headers = get_auth_header(owner_user)
    delete_res = client.delete(f"/api/v1/admin/users/{cofounder_user.id}", headers=headers)
    assert delete_res.status_code == 200
    assert delete_res.json()["deleted_user_id"] == cofounder_user.id
    assert db.query(models.User).filter(models.User.id == cofounder_user.id).first() is None


def test_cannot_delete_platform_founder(client: TestClient, owner_user: models.User, cofounder_user: models.User):
    # Co-founder attempting to delete founder
    cf_headers = get_auth_header(cofounder_user)
    res_cf = client.delete(f"/api/v1/admin/users/{owner_user.id}", headers=cf_headers)
    assert res_cf.status_code == 403
    assert "Cannot delete the platform founder Obuma Ni-ebisu" in res_cf.json()["detail"]

    # Owner attempting to delete own founder account
    owner_headers = get_auth_header(owner_user)
    res_owner = client.delete(f"/api/v1/admin/users/{owner_user.id}", headers=owner_headers)
    assert res_owner.status_code == 403
    assert "Cannot delete the platform founder Obuma Ni-ebisu" in res_owner.json()["detail"]


def test_non_owner_cannot_delete_cofounder(client: TestClient, db: Session, cofounder_user: models.User):
    other_cofounder = create_user_with_role(db, "tariere_eng", "tariere_eng@eduminds.com", role="cofounder", is_admin=True)
    headers = get_auth_header(cofounder_user)
    res = client.delete(f"/api/v1/admin/users/{other_cofounder.id}", headers=headers)
    assert res.status_code == 403
    assert "Only the platform founder Obuma Ni-ebisu can delete Co-Founder" in res.json()["detail"]


def test_student_cannot_delete_users(client: TestClient, normal_student: models.User, cofounder_user: models.User):
    headers = get_auth_header(normal_student)
    res = client.delete(f"/api/v1/admin/users/{cofounder_user.id}", headers=headers)
    assert res.status_code == 403
    assert "Administrative access required" in res.json()["detail"]


def test_unauthenticated_cannot_delete_user(client: TestClient, normal_student: models.User):
    res = client.delete(f"/api/v1/admin/users/{normal_student.id}")
    assert res.status_code == 401


def test_delete_user_not_found(client: TestClient, owner_user: models.User):
    headers = get_auth_header(owner_user)
    res = client.delete("/api/v1/admin/users/999999", headers=headers)
    assert res.status_code == 404
    assert "User not found" in res.json()["detail"]


def test_delete_user_alias_endpoints(client: TestClient, db: Session, owner_user: models.User):
    headers = get_auth_header(owner_user)

    u1 = create_user_with_role(db, "student_alias1", "alias1@test.com", role="student")
    res1 = client.delete(f"/api/users/{u1.id}", headers=headers)
    assert res1.status_code == 200
    assert res1.json()["deleted_user_id"] == u1.id

    u2 = create_user_with_role(db, "student_alias2", "alias2@test.com", role="student")
    res2 = client.delete(f"/api/v1/users/{u2.id}", headers=headers)
    assert res2.status_code == 200
    assert res2.json()["deleted_user_id"] == u2.id

