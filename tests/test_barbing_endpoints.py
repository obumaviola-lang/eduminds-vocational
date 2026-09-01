"""
tests/test_barbing_endpoints.py

Comprehensive tests for Barbing field guide and curriculum endpoints.
Validates:
- GET /api/v1/curriculum/barbing (200 OK with 8-week breakdown)
- GET /api/v1/curriculum/{id} (200 OK with 8-week breakdown)
- GET /api/v1/tracks/barbing/field-guide (200 OK)
- GET /api/v1/tracks/modern-grooming/field-guide (200 OK)
- GET /tracks/barbing/field-guide (200 OK)
- GET /api/v1/tracks/barbing/handbook.pdf (200 OK, application/pdf)
"""

import pytest
from fastapi.testclient import TestClient
from app import models


@pytest.fixture
def barbing_skill(db):
    """Create a VocationalSkill record for Barbing in test db."""
    skill = models.VocationalSkill(
        id=4,
        title="Professional Barbing",
        category="Personal Services",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


def test_get_curriculum_by_slug_barbing(client, barbing_skill):
    response = client.get("/api/v1/curriculum/barbing")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    data = response.json()
    assert "weeks" in data
    assert len(data["weeks"]) >= 4
    assert "skill_title" in data
    assert "bayelsa_section" in data
    assert "Sanitation" in data["weeks"][0]["title"]


def test_get_curriculum_by_numeric_id(client, barbing_skill):
    response = client.get(f"/api/v1/curriculum/{barbing_skill.id}")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    data = response.json()
    assert data["skill_id"] == barbing_skill.id
    assert len(data["weeks"]) >= 4


def test_get_field_guide_barbing_slug(client):
    response = client.get("/api/v1/tracks/barbing/field-guide")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    data = response.json()
    assert data["track_slug"] == "modern-grooming"
    assert "steps" in data
    assert len(data["steps"]) >= 4
    assert data["available"] is True


def test_get_field_guide_modern_grooming(client):
    response = client.get("/api/v1/tracks/modern-grooming/field-guide")
    assert response.status_code == 200
    data = response.json()
    assert data["track_slug"] == "modern-grooming"
    assert len(data["steps"]) >= 4


def test_get_field_guide_direct_route(client):
    response = client.get("/tracks/barbing/field-guide")
    assert response.status_code == 200
    data = response.json()
    assert data["track_slug"] == "modern-grooming"


def test_get_barbing_handbook_pdf(client, barbing_skill):
    response = client.get("/api/v1/tracks/barbing/handbook.pdf")
    assert response.status_code == 200
    assert response.headers.get("content-type") == "application/pdf"
    assert len(response.content) > 1000
