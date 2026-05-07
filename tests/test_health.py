from fastapi.testclient import TestClient


def test_health_returns_plain_ok(client: TestClient):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.text == "OK"
    assert response.headers["content-type"].startswith("text/plain")
