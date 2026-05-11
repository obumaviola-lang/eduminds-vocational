from app import auth, models
from app.main import Enrollment, _TWELVE_WEEK_ROADMAPS, app


def test_dashboard_returns_course_progress_with_next_lesson(client, db, student_user):
    course = models.Skill(
        name="Solar Power Installation Basics",
        description="Hands-on solar track",
        is_free=True,
        price_ngn=0.0,
        price_usd=0.0,
    )
    db.add(course)
    db.commit()
    db.refresh(course)

    enrollment = Enrollment(
        user_id=student_user.id,
        course_id=course.id,
        progress_percentage=25,
        completed=False,
    )
    db.add(enrollment)
    db.commit()

    app.dependency_overrides[auth.get_current_user] = lambda: student_user
    try:
        response = client.get(f"/api/v1/dashboard/{student_user.id}")
    finally:
        app.dependency_overrides.pop(auth.get_current_user, None)

    assert response.status_code == 200
    payload = response.json()
    assert payload["user_id"] == student_user.id
    assert len(payload["enrolled_courses"]) == 1

    course_progress = payload["enrolled_courses"][0]
    assert course_progress["course_title"] == "Solar Power Installation Basics"
    assert course_progress["completed_weeks"] == 3
    assert course_progress["progress_percentage"] == 25
    expected_next_lesson = _TWELVE_WEEK_ROADMAPS["solar"]["weeks"][3]["title"]
    assert course_progress["next_lesson_title"] == expected_next_lesson


def test_dashboard_forbids_access_to_another_users_dashboard(client, student_user, another_student_user):
    app.dependency_overrides[auth.get_current_user] = lambda: student_user
    try:
        response = client.get(f"/api/v1/dashboard/{another_student_user.id}")
    finally:
        app.dependency_overrides.pop(auth.get_current_user, None)

    assert response.status_code == 403
