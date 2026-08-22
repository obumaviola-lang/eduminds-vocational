"""
tests/test_sandbox_showcase_gamification.py

Automated tests for:
1. Interactive Workshop Sandbox (CRUD diagram persistence, starter templates, XP integration)
2. Peer Showcase Gallery (S3-compatible uploads, community feed, upvoting, comments)
3. Gamification Engine (daily streaks, XP leveling, milestone badge awards, leaderboard)
"""

import io
from datetime import datetime, date, timedelta, timezone
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models
from app.main import app
from app.services import gamification_service


def _create_test_student(client: TestClient, username: str, email: str, password: str = "SecurePass123!"):
    reg_resp = client.post("/register", json={"username": username, "email": email, "password": password})
    assert reg_resp.status_code == 201
    token = reg_resp.json()["verification_token"]
    client.get(f"/verify-email?token={token}")

    login_resp = client.post("/token", data={"username": email, "password": password})
    assert login_resp.status_code == 200
    access_token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}


# ── 1. Interactive Workshop Sandbox Tests ─────────────────────────────────────

def test_workshop_sandbox_crud_and_templates(client: TestClient, db: Session):
    headers = _create_test_student(client, "sandbox_student_1", "sandbox.student1@eduminds.org")
    user = db.query(models.User).filter(models.User.email == "sandbox.student1@eduminds.org").first()
    initial_xp = user.xp or 0

    # 1. Get preset templates
    tmpl_resp = client.get("/api/v1/sandbox/templates")
    assert tmpl_resp.status_code == 200
    templates = tmpl_resp.json()
    assert len(templates) >= 3
    template_ids = [t["id"] for t in templates]
    assert "solar_offgrid_5kva" in template_ids
    assert "marine_dual_battery" in template_ids

    # 2. Create and save a new diagram
    diagram_payload = {
        "title": "5kVA Solar Inverter Circuit",
        "description": "4x 450W Mono PV array into 60A MPPT and 48V LiFePO4 battery bank.",
        "track_category": "Electrical & Solar",
        "diagram_data": {
            "nodes": [
                {
                    "id": "pv1",
                    "type": "pv_panel",
                    "label": "450W PV Panel",
                    "category": "solar",
                    "x": 100,
                    "y": 100,
                    "properties": {"voc": "49.5V"},
                    "ports": [{"id": "p_pos", "name": "PV+", "type": "electrical", "polarity": "positive"}],
                }
            ],
            "wires": [],
            "metadata": {"version": 1},
        },
        "is_public": True,
    }

    create_resp = client.post("/api/v1/sandbox/diagrams", json=diagram_payload, headers=headers)
    assert create_resp.status_code == 201
    created_data = create_resp.json()
    diagram_id = created_data["id"]
    assert created_data["title"] == "5kVA Solar Inverter Circuit"
    assert created_data["track_category"] == "Electrical & Solar"
    assert len(created_data["diagram_data"]["nodes"]) == 1

    # Verify XP was awarded (+75 XP)
    db.refresh(user)
    assert user.xp == initial_xp + 75

    # 3. List student's diagrams
    list_resp = client.get("/api/v1/sandbox/diagrams", headers=headers)
    assert list_resp.status_code == 200
    diagrams = list_resp.json()
    assert len(diagrams) >= 1
    assert any(d["id"] == diagram_id for d in diagrams)

    # 4. Get specific diagram by ID
    get_resp = client.get(f"/api/v1/sandbox/diagrams/{diagram_id}", headers=headers)
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == diagram_id

    # 5. Update diagram
    update_payload = {
        "title": "5kVA Solar Inverter Circuit (Updated v2)",
        "track_category": "Renewable Energy",
    }
    put_resp = client.put(f"/api/v1/sandbox/diagrams/{diagram_id}", json=update_payload, headers=headers)
    assert put_resp.status_code == 200
    assert put_resp.json()["title"] == "5kVA Solar Inverter Circuit (Updated v2)"

    # 6. Delete diagram
    del_resp = client.delete(f"/api/v1/sandbox/diagrams/{diagram_id}", headers=headers)
    assert del_resp.status_code == 204

    # Verify it is deleted
    get_del_resp = client.get(f"/api/v1/sandbox/diagrams/{diagram_id}", headers=headers)
    assert get_del_resp.status_code == 404


# ── 2. Peer Showcase Gallery Tests ───────────────────────────────────────────

def test_showcase_gallery_upload_and_interactions(client: TestClient, db: Session):
    headers1 = _create_test_student(client, "showcase_author_1", "showcase.author1@eduminds.org")
    headers2 = _create_test_student(client, "showcase_peer_2", "showcase.peer2@eduminds.org")

    user1 = db.query(models.User).filter(models.User.email == "showcase.author1@eduminds.org").first()
    initial_xp_user1 = user1.xp or 0

    skill = models.VocationalSkill(title="Marine Outboard Mechanics", category="Technical", bayelsa_focus=True)
    db.add(skill)
    db.commit()
    db.refresh(skill)

    # 1. Upload mock image
    fake_image = io.BytesIO(b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x01\x00`\x00`\x00\x00\xff\xdb\x00C\x00")
    files = {"file": ("powerhead_teardown.jpg", fake_image, "image/jpeg")}
    upload_resp = client.post("/api/v1/showcase/upload", files=files, headers=headers1)
    assert upload_resp.status_code == 201
    upload_data = upload_resp.json()
    assert "url" in upload_data
    assert upload_data["storage_type"] in ["local", "s3"]
    media_url = upload_data["url"]

    # 2. Create showcase post (+80 XP)
    post_payload = {
        "skill_id": skill.id,
        "title": "Yamaha 200HP V6 Outboard Powerhead Rebuild",
        "description": "Completed full gasket replacement, reed valve inspection, and torque sequence in Yenagoa.",
        "image_url": media_url,
        "media_type": "image",
        "tags": ["marine", "yamaha", "bayelsa", "outboard"],
    }
    create_post_resp = client.post("/api/v1/showcase/posts", json=post_payload, headers=headers1)
    assert create_post_resp.status_code == 201
    post_data = create_post_resp.json()
    post_id = post_data["id"]
    assert post_data["title"] == "Yamaha 200HP V6 Outboard Powerhead Rebuild"
    assert post_data["track_title"] == "Marine Outboard Mechanics"

    db.refresh(user1)
    assert user1.xp == initial_xp_user1 + 80

    # 3. Get showcase feed
    feed_resp = client.get("/api/v1/showcase/posts?sort_by=newest", headers=headers2)
    assert feed_resp.status_code == 200
    feed = feed_resp.json()
    assert feed["total"] >= 1
    assert any(p["id"] == post_id for p in feed["posts"])

    # 4. Filter by skill_id
    filtered_resp = client.get(f"/api/v1/showcase/posts?skill_id={skill.id}")
    assert filtered_resp.status_code == 200
    assert len(filtered_resp.json()["posts"]) >= 1

    # 5. Upvote post by peer (+10 XP to peer)
    user2 = db.query(models.User).filter(models.User.email == "showcase.peer2@eduminds.org").first()
    initial_xp_user2 = user2.xp or 0

    upvote_resp = client.post(f"/api/v1/showcase/posts/{post_id}/upvote", headers=headers2)
    assert upvote_resp.status_code == 200
    assert upvote_resp.json()["upvoted"] is True
    assert upvote_resp.json()["upvotes_count"] == 1

    db.refresh(user2)
    assert user2.xp == initial_xp_user2 + 10

    # Toggle upvote off
    un_upvote_resp = client.post(f"/api/v1/showcase/posts/{post_id}/upvote", headers=headers2)
    assert un_upvote_resp.status_code == 200
    assert un_upvote_resp.json()["upvoted"] is False
    assert un_upvote_resp.json()["upvotes_count"] == 0

    # 6. Add comment (+15 XP to peer)
    comment_payload = {"content": "Clean torque pattern! Did you use Loctite 574 on the crankcase mating surface?"}
    comment_resp = client.post(f"/api/v1/showcase/posts/{post_id}/comments", json=comment_payload, headers=headers2)
    assert comment_resp.status_code == 201
    assert comment_resp.json()["content"] == comment_payload["content"]

    # 7. Get single post detail
    detail_resp = client.get(f"/api/v1/showcase/posts/{post_id}", headers=headers2)
    assert detail_resp.status_code == 200
    detail = detail_resp.json()
    assert detail["comments_count"] == 1
    assert len(detail["recent_comments"]) == 1


# ── 3. Gamification Engine Tests ─────────────────────────────────────────────

def test_gamification_streaks_xp_and_badges(client: TestClient, db: Session):
    headers = _create_test_student(client, "game_student_1", "game.student1@eduminds.org")
    user = db.query(models.User).filter(models.User.email == "game.student1@eduminds.org").first()

    # 1. Initial status check
    status_resp = client.get("/api/v1/gamification/status", headers=headers)
    assert status_resp.status_code == 200
    status_data = status_resp.json()
    assert status_data["level"] == 1
    assert status_data["level_title"] == "Apprentice"
    assert status_data["streak_days"] >= 1
    assert "badges" in status_data

    # 2. Record multiple activities to trigger level progression
    # Award 350 XP -> should reach Level 3 (Journeyman Technician)
    act_resp = client.post(
        "/api/v1/gamification/activity",
        json={"activity_type": "practical_submitted", "custom_xp": 350},
        headers=headers,
    )
    assert act_resp.status_code == 200
    act_data = act_resp.json()
    assert act_data["success"] is True
    assert act_data["new_level"] == 3
    assert act_data["level_up"] is True

    # 3. Check unlocked badges
    db.refresh(user)
    assert "first_spark" in (user.gamification_badges or [])

    # 4. Check Streak Logic (consecutive vs broken)
    today = date.today()
    yesterday = today - timedelta(days=1)
    three_days_ago = today - timedelta(days=3)

    # Test streak increment when last active was yesterday
    user.last_active_date = yesterday.isoformat()
    user.streak_days = 2
    streak_val, inc = gamification_service.update_streak(user, today_date=today)
    assert streak_val == 3
    assert inc is True

    # Test streak reset when last active was 3 days ago
    user.last_active_date = three_days_ago.isoformat()
    user.streak_days = 5
    streak_val, inc = gamification_service.update_streak(user, today_date=today)
    assert streak_val == 1

    # 5. Check Leaderboard
    leaderboard_resp = client.get("/api/v1/gamification/leaderboard", headers=headers)
    assert leaderboard_resp.status_code == 200
    lb_data = leaderboard_resp.json()
    assert len(lb_data["leaderboard"]) >= 1
    assert lb_data["total_participants"] >= 1

    # 6. Check Badges List
    badges_resp = client.get("/api/v1/gamification/badges", headers=headers)
    assert badges_resp.status_code == 200
    badges_list = badges_resp.json()
    assert len(badges_list) == len(gamification_service.PLATFORM_BADGES)
