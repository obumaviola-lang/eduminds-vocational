"""Offline progress sync router — batched learner progress ingestion.

Provides ``POST /api/v1/sync/progress`` which accepts a batch of progress
updates (completed weeks, quiz scores, checklist items) that were buffered in
the browser's IndexedDB while the learner was offline. The endpoint persists
them idempotently, echoing back how many were accepted, rejected, or detected
as duplicates so the client can clean up only the acknowledged records.

The batch format mirrors the telemetry sync endpoint and is designed for
low-bandwidth Bayelsa connections: the client sends a compact JSON payload of
up to 500 events in a single request.
"""

import hashlib
import json
import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/sync", tags=["Progress Sync"])

# ── Supported track keys (mirrors the frontend offlineSync.ts union) ─────────
TrackKey = Literal[
    "marine-engine",
    "aquaculture",
    "welding",
    "plumbing",
    "carpentry",
    "solar",
    "fashion",
    "modern-grooming",
]

# ── Supported progress event types ───────────────────────────────────────────
EventType = Literal[
    "WEEK_COMPLETE",
    "QUIZ_SUBMIT",
    "CHECKLIST_ITEM",
    "CHAPTER_COMPLETE",
    "VIDEO_MILESTONE",
]


# ── Pydantic models ──────────────────────────────────────────────────────────


class ProgressEvent(BaseModel):
    """A single progress update emitted by the offline sync layer.

    ``timestamp`` is the epoch-milliseconds value recorded on the client when
    the event occurred. ``metadata`` is a free-form bag carrying event-specific
    detail (e.g. ``progressPercent`` for a week completion, ``quizScore`` for a
    quiz submit, ``checklistText`` for a checklist check).
    """

    userId: Optional[str] = Field(None, description="User id (may be None when anonymous).")
    trackKey: TrackKey = Field(..., description="Which vocational track the update relates to.")
    eventType: EventType = Field(..., description="The kind of progress the learner made.")
    weekNumber: Optional[int] = Field(None, ge=1, le=60, description="Week number (1-60).")
    quizScore: Optional[float] = Field(None, ge=0.0, le=100.0, description="Quiz score 0-100.")
    checklistItem: Optional[str] = Field(None, max_length=400, description="Checklist item text.")
    chapterId: Optional[int] = Field(None, description="Optional chapter/skill id.")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Free-form payload.")
    timestamp: int = Field(..., description="Epoch milliseconds when the event occurred.")

    @field_validator("timestamp")
    @classmethod
    def _validate_timestamp(cls, value: int) -> int:
        """Reject implausible client timestamps (must be epoch milliseconds)."""
        if value < 1577836800000 or value > 4102444800000:
            raise ValueError(
                "timestamp must be epoch milliseconds in the range "
                "1577836800000..4102444800000 (2020..2100)"
            )
        return value


class ProgressSyncBatchRequest(BaseModel):
    """A batch of progress events delivered by the offline sync dispatcher."""

    batchId: str = Field(..., min_length=1, max_length=128, description="Client-generated batch id.")
    clientId: Optional[str] = Field(None, max_length=128, description="Optional device/session id.")
    clientSentAt: int = Field(..., description="Epoch ms when the client flushed the batch.")
    events: List[ProgressEvent] = Field(
        ...,
        min_length=1,
        max_length=500,
        description="Progress events to record (capped at 500 per batch).",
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


class ProgressSyncResponse(BaseModel):
    """Acknowledgement returned to the offline sync dispatcher.

    ``accepted`` counts newly persisted events, ``duplicates`` counts events
    already present (idempotent replay), and ``rejected`` counts events that
    failed validation. ``serverTimestamp`` is the epoch-ms server time.
    """

    batchId: str
    accepted: int
    duplicates: int = 0
    rejected: int = 0
    serverTimestamp: int
    status: str = "ok"


# ── Router ───────────────────────────────────────────────────────────────────


def _compute_dedup_key(
    client_id: Optional[str],
    event: ProgressEvent,
) -> str:
    """Build a stable SHA-256 dedup key for a progress event.

    Derived from the event's identity fields plus a canonical serialisation of
    its metadata. Two identical events transmitted in separate retries produce
    the same key so the unique constraint on ``dedup_key`` prevents duplicates.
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
            str(event.weekNumber or ""),
            str(event.quizScore or ""),
            event.checklistItem or "",
            str(event.chapterId or ""),
            str(event.timestamp),
            canonical_metadata,
        ]
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


@router.post(
    "/progress",
    response_model=ProgressSyncResponse,
    status_code=200,
    summary="Ingest a batch of offline progress updates",
    description=(
        "Accepts a batch of progress events buffered by the offline sync layer "
        "while the learner was offline. Each event is validated and persisted "
        "idempotently. Returns counts of accepted, duplicate, and rejected "
        "events so the client can remove only the acknowledged records."
    ),
)
def sync_progress_batch(
    payload: ProgressSyncBatchRequest,
    db: Session = Depends(get_db),
) -> ProgressSyncResponse:
    """
    Receive, validate, and idempotently persist a batch of progress updates.

    The request body is parsed and validated by FastAPI's model binding (a 422
    is returned automatically on invalid fields). Each event is assigned a
    deterministic SHA-256 dedup key and written to the ``progress_sync_log``
    table. A unique constraint on ``dedup_key`` makes re-transmission safe.
    """
    accepted = 0
    duplicates = 0
    rejected = 0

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
            ProgressEvent.model_validate(event.model_dump(), strict=True)
        except Exception as exc:  # pragma: no cover - defensive
            rejected += 1
            logger.warning(
                "PROGRESS-SYNC | batch=%s rejected event: %s (event=%s)",
                payload.batchId,
                exc,
                event.eventType,
            )
            continue

        if dedup_key in existing_keys:
            duplicates += 1
            logger.info(
                "PROGRESS-SYNC | batch=%s duplicate event (dedup_key=%s) — skipping",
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
            metadata_json={
                **event.metadata,
                "week_number": event.weekNumber,
                "quiz_score": event.quizScore,
                "checklist_item": event.checklistItem,
                "chapter_id": event.chapterId,
            },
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
            "PROGRESS-SYNC | batch=%s clientId=%s userId=%s trackKey=%s "
            "eventType=%s week=%s quizScore=%s checklist=%s timestamp=%d",
            payload.batchId,
            payload.clientId or "anonymous",
            event.userId or "anonymous",
            event.trackKey,
            event.eventType,
            event.weekNumber,
            event.quizScore,
            event.checklistItem,
            event.timestamp,
        )

    db.commit()

    logger.info(
        "PROGRESS-SYNC | batch=%s complete accepted=%d duplicates=%d rejected=%d",
        payload.batchId,
        accepted,
        duplicates,
        rejected,
    )

    return ProgressSyncResponse(
        batchId=payload.batchId,
        accepted=accepted,
        duplicates=duplicates,
        rejected=rejected,
        serverTimestamp=int(server_now.timestamp() * 1000),
        status="ok",
    )
