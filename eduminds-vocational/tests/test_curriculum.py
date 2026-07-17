"""Tests for GET /api/v1/curriculum/{skill_id} — EduMinds AI Curriculum endpoint."""

import pytest
from fastapi.testclient import TestClient

from tests.conftest import override_get_db
from app import models
from app.database import Base
from app.main import app
from app.schemas import CURRICULUM_SOURCES


@pytest.fixture
def vocational_skill(db):
    """Create a VocationalSkill record for testing."""
    skill = models.VocationalSkill(
        title="Solar Power Installation",
        category="Energy",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


def test_curriculum_returns_404_for_unknown_skill(client: TestClient):
    """Should return 404 when the vocational skill ID does not exist."""
    response = client.get("/api/v1/curriculum/99999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_curriculum_returns_4_weeks(client: TestClient, vocational_skill: models.VocationalSkill):
    """Should return a full 4-week curriculum with correct shape."""
    response = client.get(f"/api/v1/curriculum/{vocational_skill.id}")
    assert response.status_code == 200

    data = response.json()
    assert data["skill_id"] == vocational_skill.id
    assert data["skill_title"] == vocational_skill.title
    assert data["category"] == vocational_skill.category
    assert data["total_weeks"] == 4
    assert len(data["weeks"]) == 4


def test_curriculum_week_structure(client: TestClient, vocational_skill: models.VocationalSkill):
    """Each week should have required fields with non-empty content."""
    response = client.get(f"/api/v1/curriculum/{vocational_skill.id}")
    assert response.status_code == 200

    for week in response.json()["weeks"]:
        assert "week" in week
        assert "title" in week
        assert isinstance(week["objectives"], list) and len(week["objectives"]) > 0
        assert isinstance(week["activities"], list) and len(week["activities"]) > 0
        assert "resource" in week


def test_curriculum_includes_bayelsa_section(client: TestClient, vocational_skill: models.VocationalSkill):
    """Response should include a Bayelsa-localised resource section."""
    response = client.get(f"/api/v1/curriculum/{vocational_skill.id}")
    assert response.status_code == 200

    section = response.json()["bayelsa_section"]
    assert "headline" in section
    assert "workshops" in section
    assert isinstance(section["workshops"], list) and len(section["workshops"]) > 0
    assert "tip" in section


def test_curriculum_generated_by_field(client: TestClient, vocational_skill: models.VocationalSkill):
    """Response must include a generated_by field indicating the source."""
    response = client.get(f"/api/v1/curriculum/{vocational_skill.id}")
    assert response.status_code == 200

    generated_by = response.json().get("generated_by")
    assert generated_by in CURRICULUM_SOURCES, (
        f"generated_by must be one of {CURRICULUM_SOURCES}, got: {generated_by!r}"
    )


def test_curriculum_bayelsa_focus_flag(client: TestClient, db):
    """bayelsa_focus flag on the skill should be reflected in the curriculum."""
    skill = models.VocationalSkill(title="Catering", category="Hospitality", bayelsa_focus=False)
    db.add(skill)
    db.commit()
    db.refresh(skill)

    response = client.get(f"/api/v1/curriculum/{skill.id}")
    assert response.status_code == 200
    assert response.json()["bayelsa_focus"] is False
