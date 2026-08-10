"""Tests for the Progress batch sync endpoint (offline progress synchronization).

Exercises ``POST /api/v1/progress/sync`` which ingests and idempotently persists
batched offline progress telemetry (completed weeks, checklist items, quiz
scores, and video watch milestones) into ``TelemetryEventLog``.
"""

from fastapi.testclient import TestClient

VALID_TS = 1712345678000  # 2024-04-05 (epoch ms)


def _valid_event(**overrides):
    event = {
        "userId": None,
        "trackKey": "marine-engine",
        "eventType": "WEEK_COMPLETE",
        "weekNumber": 3,
        "metadata": {"progressPercent": 25},
        "timestamp": VALID_TS,
    }
    event.update(overrides)
    return event


def _batch(**overrides):
    batch = {
        "batchId": "progress-batch-1",
        "clientId": "device-abc",
        "clientSentAt": VALID_TS,
        "events": [_valid_event()],
    }
    batch.update(overrides)
    return batch


def test_sync_accepts_valid_batch(client: TestClient):
    """A batch of week, quiz, checklist, and video milestone events is accepted."""
    payload = _batch(
        events=[
            _valid_event(eventType="WEEK_COMPLETE", weekNumber=1, timestamp=VALID_TS),
            _valid_event(eventType="QUIZ_SUBMIT", quizScore=85, timestamp=VALID_TS),
            _valid_event(
                eventType="CHECKLIST_ITEM",
                checklistItem="Helmet shade confirmed",
                timestamp=VALID_TS,
            ),
            _valid_event(
                eventType="VIDEO_MILESTONE",
                chapterId=7,
                metadata={"positionSec": 305},
                timestamp=VALID_TS,
            ),
        ]
    )
    resp = client.post("/api/v1/progress/sync", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["batchId"] == "progress-batch-1"
    assert body["accepted"] == 4
    assert body["duplicates"] == 0
    assert body["rejected"] == 0
    assert body["status"] == "ok"
    assert isinstance(body["serverTimestamp"], int)
    assert body["serverTimestamp"] > 0


def test_sync_rejects_invalid_event_type(client: TestClient):
    payload = _batch(events=[_valid_event(eventType="NOT_A_REAL_TYPE")])
    resp = client.post("/api/v1/progress/sync", json=payload)
    assert resp.status_code == 422


def test_sync_rejects_invalid_track_key(client: TestClient):
    payload = _batch(events=[_valid_event(trackKey="space-flight")])
    resp = client.post("/api/v1/progress/sync", json=payload)
    assert resp.status_code == 422


def test_sync_rejects_implausible_timestamp(client: TestClient):
    payload = _batch(events=[_valid_event(timestamp=123)])  # not epoch ms
    resp = client.post("/api/v1/progress/sync", json=payload)
    assert resp.status_code == 422


def test_sync_rejects_empty_batch(client: TestClient):
    payload = _batch(events=[])
    resp = client.post("/api/v1/progress/sync", json=payload)
    assert resp.status_code == 422


def test_sync_rejects_missing_batch_id(client: TestClient):
    payload = _batch()
    del payload["batchId"]
    resp = client.post("/api/v1/progress/sync", json=payload)
    assert resp.status_code == 422


def test_sync_is_idempotent_on_replayed_batch(client: TestClient):
    """Re-transmitting the same batch must detect all events as duplicates."""
    unique_ts = VALID_TS + 100
    payload = _batch(
        batchId="progress-batch-2",
        events=[
            _valid_event(eventType="WEEK_COMPLETE", timestamp=unique_ts),
            _valid_event(eventType="QUIZ_SUBMIT", quizScore=99, timestamp=unique_ts),
        ],
    )

    resp1 = client.post("/api/v1/progress/sync", json=payload)
    assert resp1.status_code == 200
    assert resp1.json()["accepted"] == 2
    assert resp1.json()["duplicates"] == 0

    resp2 = client.post("/api/v1/progress/sync", json=payload)
    assert resp2.status_code == 200
    body2 = resp2.json()
    assert body2["accepted"] == 0
    assert body2["duplicates"] == 2
    assert body2["rejected"] == 0


def test_sync_partial_replay_counts_only_new_events(client: TestClient):
    """A batch mixing new and already-seen events is handled correctly."""
    unique_ts = VALID_TS + 200
    first = _batch(
        batchId="progress-batch-3a",
        events=[_valid_event(eventType="WEEK_COMPLETE", timestamp=unique_ts)],
    )
    client.post("/api/v1/progress/sync", json=first)

    second = _batch(
        batchId="progress-batch-3b",
        events=[
            _valid_event(eventType="WEEK_COMPLETE", timestamp=unique_ts),
            _valid_event(
                eventType="VIDEO_MILESTONE",
                metadata={"positionSec": 100},
                timestamp=unique_ts,
            ),
        ],
    )
    resp = client.post("/api/v1/progress/sync", json=second)
    assert resp.status_code == 200
    body = resp.json()
    assert body["accepted"] == 1
    assert body["duplicates"] == 1
    assert body["rejected"] == 0


def test_sync_accepts_video_milestone(client: TestClient):
    """Video watch milestones are a supported progress event type."""
    payload = _batch(
        events=[
            _valid_event(
                eventType="VIDEO_MILESTONE",
                chapterId=12,
                metadata={"positionSec": 420, "durationSec": 600},
            )
        ]
    )
    resp = client.post("/api/v1/progress/sync", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["accepted"] == 1
    assert body["rejected"] == 0
