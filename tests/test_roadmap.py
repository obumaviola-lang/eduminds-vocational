from fastapi.testclient import TestClient
from datetime import timedelta

from app import models, auth
from app.main import _TWELVE_WEEK_ROADMAPS


def test_roadmap_returns_static_exported_curriculum(client: TestClient, db):
    user = models.User(
        username="roadmap_learner",
        email="roadmap@eduminds.org",
        hashed_password=auth.get_password_hash("Pass123!"),
        role="student",
        is_verified=True,
    )
    db.add(user)
    db.commit()
    token = auth.create_access_token(data={"sub": user.email, "role": user.role}, expires_delta=timedelta(days=1))

    skill = models.VocationalSkill(
        title="Marine Engine Repair",
        category="Technical",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)

    response = client.get(f"/api/v1/roadmap/{skill.id}", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    payload = response.json()
    assert payload["skill_id"] == skill.id
    assert payload["total_weeks"] == 12
    assert len(payload["weeks"]) == 12
    assert "Marine Engines" in payload["weeks"][0]["title"] or "Powerhead" in payload["weeks"][0]["title"]
    assert "Brass" in payload["bayelsa_insights"][0]
    for week in payload["weeks"]:
        assert isinstance(week["objectives"], list) and week["objectives"]
        assert isinstance(week["activities"], list) and week["activities"]
        assert week["resource"]
        assert week["bayelsa_insight"]


def test_roadmap_data_includes_solar_and_fashion_tracks():
    assert "solar" in _TWELVE_WEEK_ROADMAPS
    assert "fashion" in _TWELVE_WEEK_ROADMAPS

    solar = _TWELVE_WEEK_ROADMAPS["solar"]
    fashion = _TWELVE_WEEK_ROADMAPS["fashion"]

    assert len(solar["weeks"]) == 12
    assert len(fashion["weeks"]) == 12

    solar_titles = " ".join(w["title"].lower() for w in solar["weeks"])
    fashion_titles = " ".join(w["title"].lower() for w in fashion["weeks"])
    assert "load assessment" in solar_titles or "load calculation" in solar_titles
    assert "battery" in solar_titles
    assert "mounting" in solar_titles
    assert "pattern drafting" in fashion_titles
    assert "garment construction" in fashion_titles
    assert "corsetry" in fashion_titles or "seam" in fashion_titles or "traditional" in fashion_titles or "costing" in fashion_titles

