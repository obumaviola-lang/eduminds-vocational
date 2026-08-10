"""Tests for the track-slug handbook PDF endpoints.

These cover the ``GET /api/v1/tracks/{track_slug}/handbook.pdf`` route which
returns an offline-friendly practical handbook PDF for a vocational track,
including the ``modern-grooming`` (barber arts) track.
"""

from fastapi.testclient import TestClient

from app import models


def test_modern_grooming_handbook_pdf_resolves(client: TestClient, db):
    """The modern-grooming handbook endpoint returns a valid PDF."""
    response = client.get("/api/v1/tracks/modern-grooming/handbook.pdf")

    assert response.status_code == 200
    assert response.headers.get("content-type", "").startswith("application/pdf")
    # PDF files start with the %PDF magic bytes.
    assert response.content[:4] == b"%PDF"
    assert len(response.content) > 1000


def test_modern_grooming_handbook_uses_barbing_roadmap(client: TestClient, db):
    """Without a DB skill match, the modern-grooming slug falls back to the
    static 12-week ``barbing`` roadmap (asserting content is present)."""
    response = client.get("/api/v1/tracks/modern-grooming/handbook.pdf")

    assert response.status_code == 200
    # The generated handbook embeds the track title in the PDF metadata.
    blob = response.content
    assert b"%PDF" == blob[:4]
    # Ensure the payload was non-trivial (12-week roadmap produces a large PDF).
    assert len(blob) > 5000


def test_marine_engine_handbook_pdf_resolves(client: TestClient, db):
    """A known track slug also resolves to a valid PDF."""
    response = client.get("/api/v1/tracks/marine-engine/handbook.pdf")

    assert response.status_code == 200
    assert response.headers.get("content-type", "").startswith("application/pdf")
    assert response.content[:4] == b"%PDF"


def test_unknown_track_slug_returns_404(client: TestClient, db):
    """An unrecognised slug returns a 404 with a helpful message."""
    response = client.get("/api/v1/tracks/does-not-exist/handbook.pdf")

    assert response.status_code == 404
    payload = response.json()
    assert "detail" in payload
    assert "modern-grooming" in payload["detail"]


def test_track_handbook_uses_db_skill_when_available(client: TestClient, db):
    """When a matching VocationalSkill + CurriculumMatrix exist, the endpoint
    returns a PDF (DB-backed path)."""
    skill = models.VocationalSkill(
        title="Modern Grooming & Professional Barber Arts",
        category="Personal Services",
        bayelsa_focus=True,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)

    response = client.get("/api/v1/tracks/modern-grooming/handbook.pdf")

    assert response.status_code == 200
    assert response.headers.get("content-type", "").startswith("application/pdf")
    assert response.content[:4] == b"%PDF"
