"""
tests/test_cofounder_and_executive_controls.py

Automated tests for:
1. Co-Founder Special Entry Point & Summary (/api/v1/admin/cofounder/summary)
2. Executive Suspension & Removal Controls (Owner-Only)
   - PATCH /api/v1/admin/team/{id}/status
   - DELETE /api/v1/admin/team/{id}
3. Workshop Sandbox save/load endpoints (/api/v1/workshop/save, /api/v1/workshop/load)
4. Gamification model aliases (total_xp, current_streak) and new badges (solar_expert, master_troubleshooter)
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models
from app.main import app
from app.services import gamification_service


def _create_user(client: TestClient, db: Session, username: str, email: str, role: str = "student", is_admin: bool = False):
    password = "SecurePass123!"
    reg_resp = client.post("/register", json={"username": username, "email": email, "password": password})
    assert reg_resp.status_code == 201
    token = reg_resp.json()["verification_token"]
    client.get(f"/verify-email?token={token}")

    user = db.query(models.User).filter(models.User.email == email).first()
    user.role = role
    user.is_admin = is_admin
    db.commit()
    db.refresh(user)

    login_resp = client.post("/token", data={"username": email, "password": password})
    assert login_resp.status_code == 200
    access_token = login_resp.json()["access_token"]
    return user, {"Authorization": f"Bearer {access_token}"}


# ── 1. Co-Founder Portal & Summary Tests ──────────────────────────────────────

def test_cofounder_portal_summary_access(client: TestClient, db: Session):
    owner, owner_headers = _create_user(client, db, "obumaniebisu", "obumaniebisu@eduminds.com", role="owner", is_admin=True)
    cofounder, cofounder_headers = _create_user(client, db, "tariere_exec", "tariere.exec@eduminds.com", role="cofounder", is_admin=True)
    student, student_headers = _create_user(client, db, "reg_student", "reg.student@eduminds.com", role="student", is_admin=False)

    # 1. Owner can access cofounder summary
    res_owner = client.get("/api/v1/admin/cofounder/summary", headers=owner_headers)
    assert res_owner.status_code == 200
    data_owner = res_owner.json()
    assert "cap_table" in data_owner
    assert "track_enrollment_breakdown" in data_owner
    assert "regional_impact_metrics" in data_owner
    assert data_owner["cap_table"]["owner_equity_percentage"] >= 50.0

    # 2. Co-Founder can access cofounder summary
    res_co = client.get("/api/v1/admin/cofounder/summary", headers=cofounder_headers)
    assert res_co.status_code == 200

    # 3. Regular student is rejected
    res_stu = client.get("/api/v1/admin/cofounder/summary", headers=student_headers)
    assert res_stu.status_code == 403


# ── 2. Executive Suspension & Removal Controls (Owner-Only) ───────────────────

def test_executive_founder_suspension_and_removal(client: TestClient, db: Session):
    owner, owner_headers = _create_user(client, db, "obuma_boss", "obumaebema@gmail.com", role="owner", is_admin=True)
    cofounder_user, cofounder_headers = _create_user(client, db, "partner_tariere", "partner.tariere@eduminds.com", role="cofounder", is_admin=True)
    student_user, student_headers = _create_user(client, db, "random_student", "random.student@eduminds.com", role="student")

    # Add team member record for partner
    member = models.TeamMember(
        user_id=cofounder_user.id,
        name="Tariere Executive",
        email=cofounder_user.email,
        role_title="Co-Founder & CTO",
        role="cofounder",
        equity_percentage=20.0,
        cliff_months=12,
        vesting_months=48,
        status="active",
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    # 1. Non-owner (co-founder) cannot suspend another co-founder
    res_unauth = client.patch(
        f"/api/v1/admin/team/{member.id}/status",
        json={"status": "suspended", "reason": "Unauthorized attempt"},
        headers=cofounder_headers,
    )
    assert res_unauth.status_code == 403

    # 2. Owner can suspend co-founder
    res_suspend = client.patch(
        f"/api/v1/admin/team/{member.id}/status",
        json={"status": "suspended", "reason": "Contract dispute"},
        headers=owner_headers,
    )
    assert res_suspend.status_code == 200
    assert res_suspend.json()["status"] == "suspended"

    # Verify linked user account has been demoted and locked out of admin
    db.refresh(cofounder_user)
    assert cofounder_user.role == "student"
    assert cofounder_user.is_admin is False

    # 3. Owner can reactivate co-founder
    res_reactivate = client.patch(
        f"/api/v1/admin/team/{member.id}/status",
        json={"status": "active"},
        headers=owner_headers,
    )
    assert res_reactivate.status_code == 200
    assert res_reactivate.json()["status"] == "active"

    # Verify linked user account has been restored
    db.refresh(cofounder_user)
    assert cofounder_user.role == "cofounder"
    assert cofounder_user.is_admin is True

    # 4. Owner cannot suspend themselves
    owner_member = db.query(models.TeamMember).filter(models.TeamMember.role == "owner").first()
    if owner_member:
        res_self = client.patch(
            f"/api/v1/admin/team/{owner_member.id}/status",
            json={"status": "suspended"},
            headers=owner_headers,
        )
        assert res_self.status_code == 400

    # 5. Owner can revoke and remove co-founder
    res_delete = client.delete(f"/api/v1/admin/team/{member.id}", headers=owner_headers)
    assert res_delete.status_code == 200
    del_data = res_delete.json()
    assert "reallocated_equity_percentage" in del_data
    assert del_data["reallocated_equity_percentage"] == 20.0

    # Verify record is deleted
    check_del = db.query(models.TeamMember).filter(models.TeamMember.id == member.id).first()
    assert check_del is None


# ── 3. Workshop Sandbox Save/Load Endpoints ───────────────────────────────────

def test_workshop_sandbox_save_and_load(client: TestClient, db: Session):
    student, student_headers = _create_user(client, db, "sandbox_dev", "sandbox.dev@eduminds.com")

    payload = {
        "title": "Solar DC Distribution Board",
        "description": "5kVA Inverter + 60A MPPT + LiFePO4 battery schematic",
        "track_category": "Electrical & Solar",
        "diagram_data": {
            "nodes": [{"id": "n1", "type": "solar_panel", "label": "450W PV", "category": "solar", "x": 50, "y": 50, "properties": {}, "ports": []}],
            "wires": [],
        },
        "is_public": False,
    }

    # 1. Save via /api/v1/workshop/save
    res_save = client.post("/api/v1/workshop/save", json=payload, headers=student_headers)
    assert res_save.status_code == 201
    save_data = res_save.json()
    assert save_data["title"] == "Solar DC Distribution Board"
    assert save_data["id"] is not None

    # 2. Load via /api/v1/workshop/load
    res_load = client.get("/api/v1/workshop/load", headers=student_headers)
    assert res_load.status_code == 200
    load_data = res_load.json()
    assert len(load_data) >= 1
    assert any(d["id"] == save_data["id"] for d in load_data)


# ── 4. Gamification Aliases & Badges ───────────────────────────────────────────

def test_gamification_user_aliases_and_badges(client: TestClient, db: Session):
    student, student_headers = _create_user(client, db, "gamer_student", "gamer.student@eduminds.com")

    # 1. Test User property aliases (total_xp and current_streak)
    student.total_xp = 450
    student.current_streak = 5
    db.commit()
    db.refresh(student)

    assert student.xp == 450
    assert student.total_xp == 450
    assert student.streak_days == 5
    assert student.current_streak == 5

    # 2. Verify new platform badges exist
    badge_ids = [b["id"] for b in gamification_service.PLATFORM_BADGES]
    assert "solar_expert" in badge_ids
    assert "master_troubleshooter" in badge_ids

    # 3. Test badge evaluation
    new_badges = gamification_service.evaluate_badges(student, db)
    unlocked_ids = [b["id"] for b in new_badges]
    assert "first_spark" in student.gamification_badges
    assert "streak_3" in student.gamification_badges
