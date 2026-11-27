"""Tests for reusable multi-track Week >= 2 practical assessments & Founder review queue."""

from fastapi.testclient import TestClient


def test_task_config_all_core_tracks_and_fallbacks(client: TestClient):
    """Config map returns tailored task_title, task_instructions, and proof_guidance for core tracks + fallbacks."""
    core_slugs = [
        "barbing-modern-grooming",
        "marine-engine-repair",
        "sustainable-aquaculture",
        "welding",
    ]
    for slug in core_slugs:
        res = client.get(
            "/api/practical-submissions/config",
            params={"course_slug": slug, "week_number": 2},
        )
        assert res.status_code == 200, res.text
        data = res.json()
        assert data["course_slug"] == slug
        assert data["week_number"] == 2
        assert data["task_title"]
        assert data["task_instructions"]
        assert data["proof_guidance"]
        assert data["is_fallback"] is False

    # Alias normalization (legacy UI slug -> canonical slug)
    alias_res = client.get(
        "/api/practical-submissions/config",
        params={"course_slug": "modern-grooming", "week_number": 2},
    )
    assert alias_res.status_code == 200
    assert alias_res.json()["course_slug"] == "barbing-modern-grooming"

    # Fallback default for brand-new track
    fallback_res = client.get(
        "/api/practical-submissions/config",
        params={"course_slug": "drone-agriculture", "week_number": 2},
    )
    assert fallback_res.status_code == 200
    fb = fallback_res.json()
    assert fb["course_slug"] == "drone-agriculture"
    assert fb["week_number"] == 2
    assert "Drone Agriculture" in fb["task_title"]
    assert fb["task_instructions"]
    assert fb["proof_guidance"]
    assert fb["is_fallback"] is True

    # Week < 2 is rejected
    bad_week = client.get(
        "/api/practical-submissions/config",
        params={"course_slug": "welding", "week_number": 1},
    )
    assert bad_week.status_code == 422


def test_learner_submission_and_founder_review_queue_flow(
    client: TestClient,
    student_user,
    student_auth_headers,
    admin_auth_headers,
):
    """Learners submit against active course_slug & week_number; Founder reviews with trainer_feedback."""
    # 1. Submit Marine Engine Repair Week 2 via JSON
    res_marine = client.post(
        "/api/practical-submissions",
        json={
            "course_slug": "marine-engine-repair",
            "week_number": 2,
            "proof_url": "https://drive.google.com/file/d/marine-w2-compression-log",
            "learner_notes": "Recorded 125 PSI on both cylinders; gear oil clear.",
        },
        headers=student_auth_headers,
    )
    assert res_marine.status_code == 201, res_marine.text
    marine_sub = res_marine.json()
    assert marine_sub["course_slug"] == "marine-engine-repair"
    assert marine_sub["week_number"] == 2
    assert "Compression" in marine_sub["task_title"]
    assert marine_sub["proof_url"] == "https://drive.google.com/file/d/marine-w2-compression-log"
    assert marine_sub["status"] == "pending"
    assert marine_sub["trainer_feedback"] is None
    assert marine_sub["learner_username"] == student_user.username
    assert marine_sub["learner_email"] == student_user.email

    # 2. Submit Sustainable Aquaculture Week 2 via multipart file upload
    res_aqua = client.post(
        "/api/practical-submissions",
        data={
            "course_slug": "sustainable-aquaculture",
            "week_number": 2,
            "learner_notes": "pH 7.1, DO 6.4 mg/L, TAN < 0.02 mg/L",
        },
        files={"file": ("pond_test.jpg", b"fake-jpeg-bytes-1234", "image/jpeg")},
        headers=student_auth_headers,
    )
    assert res_aqua.status_code == 201, res_aqua.text
    aqua_sub = res_aqua.json()
    assert aqua_sub["course_slug"] == "sustainable-aquaculture"
    assert aqua_sub["week_number"] == 2
    assert aqua_sub["proof_url"].startswith("/uploads/practical-submissions/sustainable-aquaculture/week-2/")

    # 3. Submit Welding Week 3 & Fallback New Track Week 4
    res_weld = client.post(
        "/api/practical-submissions",
        json={
            "course_slug": "welding",
            "week_number": 3,
            "proof_url": "https://youtu.be/welding-2f-demo",
        },
        headers=student_auth_headers,
    )
    assert res_weld.status_code == 201
    assert res_weld.json()["course_slug"] == "welding"
    assert res_weld.json()["week_number"] == 3

    res_new_track = client.post(
        "/api/practical-submissions",
        json={
            "course_slug": "cold-chain-refrigeration",
            "week_number": 4,
            "proof_url": "https://example.com/coldchain-week4.pdf",
        },
        headers=student_auth_headers,
    )
    assert res_new_track.status_code == 201
    assert res_new_track.json()["course_slug"] == "cold-chain-refrigeration"
    assert "Week 4" in res_new_track.json()["task_title"]

    # 4. Reject Week 1 submission
    res_week1 = client.post(
        "/api/practical-submissions",
        json={
            "course_slug": "barbing-modern-grooming",
            "week_number": 1,
            "proof_url": "https://example.com/week1.jpg",
        },
        headers=student_auth_headers,
    )
    assert res_week1.status_code == 422

    # 5. Learner cannot access Founder review queue
    forbidden = client.get(
        "/api/practical-submissions/review-queue",
        headers=student_auth_headers,
    )
    assert forbidden.status_code == 403

    # 6. Founder review queue returns all submissions with required fields
    queue_res = client.get(
        "/api/practical-submissions/review-queue",
        headers=admin_auth_headers,
    )
    assert queue_res.status_code == 200, queue_res.text
    queue = queue_res.json()
    assert len(queue) == 4
    slugs_in_queue = {item["course_slug"] for item in queue}
    assert slugs_in_queue == {
        "marine-engine-repair",
        "sustainable-aquaculture",
        "welding",
        "cold-chain-refrigeration",
    }
    for item in queue:
        assert "course_slug" in item
        assert "week_number" in item
        assert "task_title" in item
        assert "learner_username" in item
        assert "learner_email" in item
        assert "proof_url" in item
        assert "status" in item
        assert "trainer_feedback" in item

    # 7. Founder approves marine submission with trainer_feedback
    review_res = client.patch(
        f"/api/practical-submissions/{marine_sub['id']}/review",
        json={
            "status": "approved",
            "trainer_feedback": "Clean compression delta (<5% variance) and thorough gear lube inspection.",
        },
        headers=admin_auth_headers,
    )
    assert review_res.status_code == 200, review_res.text
    reviewed = review_res.json()
    assert reviewed["status"] == "approved"
    assert reviewed["trainer_feedback"] == "Clean compression delta (<5% variance) and thorough gear lube inspection."

    # 8. Learner sees updated status and trainer_feedback when querying their active course_slug & week_number
    my_marine = client.get(
        "/api/practical-submissions/me",
        params={"course_slug": "marine-engine-repair", "week_number": 2},
        headers=student_auth_headers,
    )
    assert my_marine.status_code == 200
    rows = my_marine.json()
    assert len(rows) == 1
    assert rows[0]["status"] == "approved"
    assert "Clean compression delta" in rows[0]["trainer_feedback"]
