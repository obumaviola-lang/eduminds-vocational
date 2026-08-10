"""Tests for the Telemetry sync endpoint (offline progress synchronization)."""

from fastapi.testclient import TestClient

VALID_TS = 1712345678000  # 2024-04-05 (epoch ms)


def _valid_event(**overrides):
    event = {
        "userId": None,
        "trackKey": "marine-engine",
        "eventType": "PROGRESS_UPDATE",
        "metadata": {"chapterId": 42, "progressPercent": 65},
        "timestamp": VALID_TS,
    }
    event.update(overrides)
    return event


def _batch(**overrides):
    batch = {
        "batchId": "batch-test-1",
        "clientId": "device-abc",
        "clientSentAt": VALID_TS,
        "events": [_valid_event()],
    }
    batch.update(overrides)
    return batch


def test_sync_accepts_valid_batch(client: TestClient):
    payload = _batch(
        events=[
            _valid_event(eventType="PROGRESS_UPDATE", timestamp=VALID_TS),
            _valid_event(eventType="QUIZ_SUBMIT", metadata={"quizScore": 80}),
            _valid_event(eventType="VIDEO_MILESTONE", metadata={"positionSec": 305}),
        ]
    )
    resp = client.post("/api/v1/telemetry/sync", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["batchId"] == "batch-test-1"
    assert body["accepted"] == 3
    assert body["duplicates"] == 0
    assert body["rejected"] == 0
    assert body["status"] == "ok"
    assert isinstance(body["serverTimestamp"], int)
    assert body["serverTimestamp"] > 0


def test_sync_rejects_invalid_event_type(client: TestClient):
    payload = _batch(events=[_valid_event(eventType="NOT_A_REAL_TYPE")])
    resp = client.post("/api/v1/telemetry/sync", json=payload)
    # Pydantic validation on the list field → 422
    assert resp.status_code == 422


def test_sync_rejects_invalid_track_key(client: TestClient):
    payload = _batch(events=[_valid_event(trackKey="space-flight")])
    resp = client.post("/api/v1/telemetry/sync", json=payload)
    assert resp.status_code == 422


def test_sync_rejects_implausible_timestamp(client: TestClient):
    payload = _batch(events=[_valid_event(timestamp=123)])  # not epoch ms
    resp = client.post("/api/v1/telemetry/sync", json=payload)
    assert resp.status_code == 422


def test_sync_rejects_empty_batch(client: TestClient):
    payload = _batch(events=[])
    resp = client.post("/api/v1/telemetry/sync", json=payload)
    assert resp.status_code == 422


def test_sync_rejects_missing_batch_id(client: TestClient):
    payload = _batch()
    del payload["batchId"]
    resp = client.post("/api/v1/telemetry/sync", json=payload)
    assert resp.status_code == 422


def test_single_event_endpoint_still_works(client: TestClient):
    resp = client.post("/api/v1/telemetry", json=_valid_event())
    assert resp.status_code == 201
    body = resp.json()
    assert body["status"] == "recorded"
    assert body["event"] == "PROGRESS_UPDATE"


def test_sync_is_idempotent_on_replayed_batch(client: TestClient):
    """Re-transmitting the same batch must detect all events as duplicates.

    Uses a unique timestamp so the events don't collide with events inserted
    by earlier tests (the ``client`` fixture shares one in-memory DB).
    """
    unique_ts = VALID_TS + 100
    payload = _batch(
        events=[
            _valid_event(eventType="PROGRESS_UPDATE", timestamp=unique_ts),
            _valid_event(eventType="QUIZ_SUBMIT", metadata={"quizScore": 99}),
        ]
    )

    # First send — both events accepted, no duplicates.
    resp1 = client.post("/api/v1/telemetry/sync", json=payload)
    assert resp1.status_code == 200
    body1 = resp1.json()
    assert body1["accepted"] == 2
    assert body1["duplicates"] == 0

    # Replay the exact same payload → both events are duplicates.
    resp2 = client.post("/api/v1/telemetry/sync", json=payload)
    assert resp2.status_code == 200
    body2 = resp2.json()
    assert body2["accepted"] == 0
    assert body2["duplicates"] == 2
    assert body2["rejected"] == 0


def test_sync_partial_replay_counts_only_new_events(client: TestClient):
    """A batch mixing new and already-seen events is handled correctly."""
    unique_ts = VALID_TS + 200
    first = _batch(
        batchId="batch-a",
        events=[_valid_event(eventType="PROGRESS_UPDATE", timestamp=unique_ts)],
    )
    client.post("/api/v1/telemetry/sync", json=first)

    # Second batch: one new event + one duplicate of the first batch's event.
    second = _batch(
        batchId="batch-b",
        events=[
            _valid_event(eventType="PROGRESS_UPDATE", timestamp=unique_ts),
            _valid_event(eventType="VIDEO_MILESTONE", metadata={"positionSec": 100}),
        ],
    )
    resp = client.post("/api/v1/telemetry/sync", json=second)
    assert resp.status_code == 200
    body = resp.json()
    assert body["accepted"] == 1
    assert body["duplicates"] == 1
    assert body["rejected"] == 0
