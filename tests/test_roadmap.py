from fastapi.testclient import TestClient

from app import models


def test_roadmap_returns_static_exported_curriculum(client: TestClient, db):
    skill = models.VocationalSkill(
        title="Marine Engine Repair",
        category="Technical",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)

    response = client.get(f"/api/v1/roadmap/{skill.id}")

    assert response.status_code == 200
    payload = response.json()
    assert payload["skill_id"] == skill.id
    assert payload["total_weeks"] == 12
    assert len(payload["weeks"]) == 12
    assert payload["weeks"][0]["title"] == "Introduction to Marine Engines"
    assert "Brass LGA" in payload["bayelsa_insights"][0]
    for week in payload["weeks"]:
        assert isinstance(week["objectives"], list) and week["objectives"]
        assert isinstance(week["activities"], list) and week["activities"]
        assert week["resource"]
        assert week["bayelsa_insight"]
