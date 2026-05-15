def test_seed_vocational_tracks_does_not_require_admin_auth(client, monkeypatch):
    monkeypatch.setattr("app.main._seed_12week_tracks_sync", lambda: None)

    response = client.post("/api/v1/internal/seed")

    assert response.status_code == 200
    assert response.json()["message"] == "Vocational skill tracks seeded successfully."


def test_seed_classroom_content_does_not_require_admin_auth(client):
    response = client.post("/api/v1/admin/seed-classroom")

    assert response.status_code == 200
    payload = response.json()
    assert "seeded" in payload
    assert isinstance(payload["seeded"], list)
    assert all("track" in item and "status" in item for item in payload["seeded"])
