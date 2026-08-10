"""
Telemetry endpoint — lightweight learner analytics ingestion.

Designed to be compatible with ``navigator.sendBeacon()`` from the browser:
- Accepts POST with JSON body (no auth required, fire-and-forget).
- Returns a minimal JSON response with HTTP 200/201.
- Structured logging for debugging via the standard ``logging`` module.

Two endpoints are provided:

1. ``POST /api/v1/telemetry`` — single-event ingestion (``sendBeacon``
   compatible).  Kept for lightweight, drop-once fire-and-forget events.

2. ``POST /api/v1/telemetry/sync`` — batched ingestion used by the offline
   progress synchronization dispatcher.  The client buffers events in
   IndexedDB while offline and flushes them in a single batch when
   connectivity returns.  The batch is validated strictly via Pydantic and
   each event is logged for analysis.

Usage
-----
    POST /api/v1/telemetry/sync
    Content-Type: application/json

    {
        "batchId": "b3f2d1c0-...",
        "clientId": "device-abc-123",
        "clientSentAt": 1712345678000,
        "events": [
            {
                "userId": null,
                "trackKey": "marine-engine",
                "eventType": "PROGRESS_UPDATE",
                "metadata": { "chapterId": 42, "progressPercent": 65 },
                "timestamp": 1712345678000
            }
        ]
    }
"""

import hashlib
import json
import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models
from app.database import get_db

logger = logging.getLogger(__name__)

# ── Supported track keys ──────────────────────────────────────────────────────
TrackKey = Literal["marine-engine", "aquaculture", "welding"]

# ── Supported event types ─────────────────────────────────────────────────────
# Includes the learner-progress, quiz, and video-milestone events produced by
# the offline sync dispatcher, plus the legacy single-event types.
EventType = Literal[
    "PROGRESS_UPDATE",
    "QUIZ_SUBMIT",
    "VIDEO_MILESTONE",
    "CHAPTER_COMPLETE",
    "HANDBOOK_DOWNLOAD",
    "RESOURCE_VIEW",
]

# ── Pydantic models ───────────────────────────────────────────────────────────


class TelemetryEvent(BaseModel):
    """A single learner analytics event emitted by the client.

    ``timestamp`` is the epoch-milliseconds value recorded on the client when
    the event occurred.  ``metadata`` is a free-form bag that carries the
    event-specific detail (e.g. ``progressPercent`` for a progress update,
    ``quizScore`` for a quiz submit, ``videoPositionSec`` for a milestone).
    """

    userId: Optional[str] = Field(
        None,
        description="Anonymous or authenticated user identifier. "
        "May be null when the learner hasn't logged in yet.",
    )
    trackKey: TrackKey = Field(
        ...,
        description="Which vocational track the event relates to.",
    )
    eventType: EventType = Field(
        ...,
        description="The kind of interaction the learner performed.",
    )
    metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Free-form payload — e.g. chapter ID, watch time, quiz score.",
    )
    timestamp: int = Field(
        ...,
        description="Epoch milliseconds when the event occurred on the client.",
    )

    @field_validator("timestamp")
    @classmethod
    def _validate_timestamp(cls, value: int) -> int:
        """Reject implausible client timestamps (must be epoch milliseconds)."""
        # Allow a generous window: 2020-01-01 .. 2100-01-01 in epoch ms.
        if value < 1577836800000 or value > 4102444800000:
            raise ValueError(
                "timestamp must be epoch milliseconds in the range "
                "1577836800000..4102444800000 (2020..2100)"
            )
        return value


class SyncBatchRequest(BaseModel):
    """A batch of telemetry events delivered by the offline sync dispatcher."""

    batchId: str = Field(
        ...,
        min_length=1,
        max_length=128,
        description="Client-generated unique id for the batch (used for de-duplication).",
    )
    clientId: Optional[str] = Field(
        None,
        max_length=128,
        description="Optional device/session identifier. Useful for correlating "
        "events from the same client across multiple batches.",
    )
    clientSentAt: int = Field(
        ...,
        description="Epoch milliseconds when the client flushed the batch.",
    )
    events: List[TelemetryEvent] = Field(
        ...,
        min_length=1,
        max_length=500,
        description="The telemetry events to record. Batches are capped at 500 "
        "events to bound payload size on low-bandwidth Bayelsa connections.",
    )

    @field_validator("clientSentAt")
    @classmethod
    def _validate_client_sent_at(cls, value: int) -> int:
        if value < 1577836800000 or value > 4102444800000:
            raise ValueError(
                "clientSentAt must be epoch milliseconds in the range "
                "1577836800000..4102444800000 (2020..2100)"
            )
        return value


class TelemetryPayload(BaseModel):
    """Inbound single learner analytics event (legacy ``sendBeacon`` path)."""

    userId: Optional[str] = Field(
        None,
        description="Anonymous or authenticated user identifier. "
        "May be null when the learner hasn't logged in yet.",
    )
    trackKey: TrackKey = Field(
        ...,
        description="Which vocational track the event relates to.",
    )
    eventType: EventType = Field(
        ...,
        description="The kind of interaction the learner performed.",
    )
    metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Free-form payload — e.g. chapter ID, watch time, quiz score.",
    )
    timestamp: int = Field(
        ...,
        description="Epoch milliseconds when the event occurred on the client.",
    )


class TelemetryResponse(BaseModel):
    """Minimal acknowledgement returned to the client."""

    status: str = "recorded"
    event: str


class SyncBatchResponse(BaseModel):
    """Acknowledgement returned to the offline sync dispatcher.

    ``accepted`` counts newly persisted events, ``duplicates`` counts events
    that were already present (idempotent replay), and ``rejected`` counts
    events that failed validation. ``serverTimestamp`` is the epoch-milliseconds
    server time when the batch was processed.
    """

    batchId: str
    accepted: int
    duplicates: int = 0
    rejected: int = 0
    serverTimestamp: int
    status: str = "ok"


# ── Router ────────────────────────────────────────────────────────────────────

router = APIRouter(prefix="/api/v1", tags=["Telemetry"])


def _compute_dedup_key(client_id: Optional[str], event: TelemetryEvent) -> str:
    """Build a stable SHA-256 dedup key for an event.

    The key is derived from the event's identity fields (client id, user id,
    track key, event type, and client timestamp) plus a canonical serialisation
    of the metadata bag. Two identical events transmitted in separate retries
    produce the same key, so the unique constraint on ``dedup_key`` prevents
    duplicate rows.
    """
    canonical_metadata = json.dumps(
        event.metadata,
        sort_keys=True,
        separators=(",", ":"),
        default=str,
    )
    raw = "|".join(
        [
            client_id or "",
            event.userId or "",
            event.trackKey,
            event.eventType,
            str(event.timestamp),
            canonical_metadata,
        ]
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


@router.post(
    "/telemetry/sync",
    response_model=SyncBatchResponse,
    status_code=200,
    summary="Ingest a batch of telemetry events (offline sync)",
    description=(
        "Accepts a batch of telemetry events produced by the offline progress "
        "synchronization dispatcher. The payload is validated strictly via "
        "Pydantic. Each event is logged for later analysis. Returns counts of "
        "accepted, duplicate, and rejected events so the client can clean up "
        "only the records that were successfully persisted."
    ),
)
def sync_telemetry_batch(
    payload: SyncBatchRequest,
    db: Session = Depends(get_db),
) -> SyncBatchResponse:
    """
    Receive, validate, and idempotently persist a batch of telemetry events.

    The request body is parsed and validated by FastAPI's request model
    binding. If validation fails a 422 is returned automatically with details
    about the offending field(s); the client should then leave those events
    in the queue for a later retry after a schema upgrade.

    Idempotency: each event is assigned a deterministic ``dedup_key`` (a SHA-256
    hash of its identity fields). Events whose key already exists in the
    ``telemetry_event_log`` table are counted as duplicates and not re-inserted,
    so re-transmitting a batch due to intermittent network retries never
    produces duplicate records. A unique constraint on ``dedup_key`` provides a
    final race-safe guard.
    """
    accepted = 0
    duplicates = 0
    rejected = 0

    # Pre-compute dedup keys for every event so we can bulk-query existing rows.
    dedup_keys = [
        _compute_dedup_key(payload.clientId, event) for event in payload.events
    ]
    existing_keys: set = set()
    if dedup_keys:
        existing_rows = (
            db.query(models.TelemetryEventLog.dedup_key)
            .filter(models.TelemetryEventLog.dedup_key.in_(dedup_keys))
            .all()
        )
        existing_keys = {row[0] for row in existing_rows}

    server_now = datetime.now(timezone.utc)

    for event, dedup_key in zip(payload.events, dedup_keys):
        # Defensive re-validation (list-level validation already ran).
        try:
            TelemetryEvent.model_validate(event.model_dump(), strict=True)
        except Exception as exc:  # pragma: no cover - defensive
            rejected += 1
            logger.warning(
                "TELEMETRY-SYNC | batch=%s rejected event: %s (event=%s)",
                payload.batchId,
                exc,
                event.eventType,
            )
            continue

        if dedup_key in existing_keys:
            duplicates += 1
            logger.info(
                "TELEMETRY-SYNC | batch=%s duplicate event (dedup_key=%s) — "
                "skipping re-insert",
                payload.batchId,
                dedup_key,
            )
            continue

        row = models.TelemetryEventLog(
            dedup_key=dedup_key,
            client_id=payload.clientId,
            user_id=event.userId,
            track_key=event.trackKey,
            event_type=event.eventType,
            client_timestamp=event.timestamp,
            metadata_json=event.metadata,
            batch_id=payload.batchId,
        )
        db.add(row)
        try:
            db.flush()
        except IntegrityError:
            # Race-safe: another concurrent request inserted the same key.
            db.rollback()
            duplicates += 1
            continue

        existing_keys.add(dedup_key)
        accepted += 1

        logger.info(
            "TELEMETRY-SYNC | batch=%s clientId=%s userId=%s trackKey=%s "
            "eventType=%s timestamp=%d metadata=%s",
            payload.batchId,
            payload.clientId or "anonymous",
            event.userId or "anonymous",
            event.trackKey,
            event.eventType,
            event.timestamp,
            event.metadata,
        )

    db.commit()

    logger.info(
        "TELEMETRY-SYNC | batch=%s complete accepted=%d duplicates=%d rejected=%d",
        payload.batchId,
        accepted,
        duplicates,
        rejected,
    )

    return SyncBatchResponse(
        batchId=payload.batchId,
        accepted=accepted,
        duplicates=duplicates,
        rejected=rejected,
        serverTimestamp=int(server_now.timestamp() * 1000),
        status="ok",
    )


@router.post(
    "/telemetry",
    response_model=TelemetryResponse,
    status_code=201,
    summary="Ingest a learner analytics event",
    description=(
        "Fire-and-forget endpoint compatible with ``navigator.sendBeacon``. "
        "Accepts a JSON body describing the learner's action (chapter complete, "
        "quiz submit, handbook download, resource view) and logs it for later "
        "analysis. No authentication is required so events are never dropped "
        "due to expired tokens."
    ),
)
async def ingest_telemetry(request: Request) -> TelemetryResponse:
    """
    Receive a telemetry event — either parsed Pydantic body or raw JSON
    fallback (for ``sendBeacon`` compatibility where content-type may be
    ``text/plain``).
    """
    # ── Attempt to parse the body as JSON ──────────────────────────────────
    # navigator.sendBeacon sends text/plain by default, so we must read the
    # raw body and parse it manually rather than relying on FastAPI's
    # automatic JSON parsing.
    raw_body: bytes = await request.body()

    try:
        data: dict = await request.json()
    except Exception:
        # Fallback: parse the raw body manually (handles sendBeacon text/plain).
        import json as json_mod

        try:
            data = json_mod.loads(raw_body.decode("utf-8", errors="replace"))
        except (json_mod.JSONDecodeError, UnicodeDecodeError) as exc:
            logger.warning(
                "Telemetry: failed to parse request body as JSON — %s",
                exc,
            )
            data = {}

    # ── Validate via Pydantic ──────────────────────────────────────────────
    try:
        payload = TelemetryPayload(**data)
    except Exception as exc:
        logger.warning("Telemetry: invalid payload — %s", exc)
        # Return 200 anyway so the client never sees an error (fire-and-forget).
        return TelemetryResponse(status="recorded", event="unknown")

    # ── Structured logging ─────────────────────────────────────────────────
    logger.info(
        "TELEMETRY | userId=%s trackKey=%s eventType=%s timestamp=%d metadata=%s",
        payload.userId or "anonymous",
        payload.trackKey,
        payload.eventType,
        payload.timestamp,
        payload.metadata,
    )

    # ── Return acknowledgement ─────────────────────────────────────────────
    return TelemetryResponse(status="recorded", event=payload.eventType)
