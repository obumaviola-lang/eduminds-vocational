"""Messaging router — POST /api/v1/messages/send and GET /api/v1/messages/{user_id}.

Low-Connectivity Check: if the database write does not complete within
SEND_TIMEOUT_SECONDS (default 10, configurable via the SEND_TIMEOUT_SECONDS
env var), the endpoint returns status="queued_locally" so the frontend can
retry later without losing the message payload.

Offline-First Queue: POST /api/v1/messages/queue persists a message to the
``message_queue`` table immediately (cheap write).  POST /api/v1/messages/sync
flushes all ``pending`` rows from the queue into the canonical ``messages``
table so the conversation history is complete once connectivity is stable.
"""

import asyncio
import logging
import os
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/messages", tags=["messages"])

# Maximum seconds to wait for the DB write before signalling the frontend
# to queue the message locally and retry.  Configurable to accommodate
# real-world Azure North Europe latency from Bayelsa, Nigeria.
_SEND_TIMEOUT_SECONDS: int = int(os.getenv("SEND_TIMEOUT_SECONDS", "10"))


def _persist_message(db: Session, sender_id: int, receiver_id: int, content: str) -> models.Message:
    """Write a new Message row and return the persisted instance."""
    msg = models.Message(
        sender_id=sender_id,
        receiver_id=receiver_id,
        content=content,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


@router.post("/send", response_model=schemas.MessageSendResponse, status_code=status.HTTP_201_CREATED)
async def send_message(
    payload: schemas.MessageCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a message to a mentor or peer.

    If the database write does not complete within ``SEND_TIMEOUT_SECONDS``
    (default 10 s), returns HTTP 202 with ``status="queued_locally"`` so the
    frontend can retry later (low-bandwidth / connectivity resilience for
    Bayelsa users).
    """
    if not db.query(models.User).filter(models.User.id == payload.receiver_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Receiver not found")

    loop = asyncio.get_event_loop()
    try:
        msg = await asyncio.wait_for(
            loop.run_in_executor(
                None,
                _persist_message,
                db,
                current_user.id,
                payload.receiver_id,
                payload.content,
            ),
            timeout=_SEND_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError:
        logger.warning(
            "Message send timed out after %ss for user %s",
            _SEND_TIMEOUT_SECONDS,
            current_user.id,
        )
        return JSONResponse(
            status_code=status.HTTP_202_ACCEPTED,
            content={
                "status": "queued_locally",
                "detail": (
                    "Message could not reach the server in time. "
                    "It has been queued locally and will be retried."
                ),
            },
        )

    return schemas.MessageSendResponse(status="sent", message=schemas.MessageOut.model_validate(msg))


@router.post(
    "/queue",
    response_model=schemas.MessageQueueOut,
    status_code=status.HTTP_201_CREATED,
    summary="Enqueue a message for offline-first delivery",
)
def enqueue_message(
    payload: schemas.MessageQueueCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Persist a message to the ``message_queue`` table immediately.

    This write is intentionally lightweight — no FK look-ups, no heavy
    processing.  The frontend calls this endpoint first so the user sees an
    optimistic "Syncing…" bubble, then calls ``/sync`` when network conditions
    allow to promote the queued messages into the canonical ``messages`` table.
    """
    if not db.query(models.User).filter(models.User.id == payload.receiver_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Receiver not found")

    ts = payload.client_timestamp or datetime.now(timezone.utc)
    queued_msg = models.MessageQueue(
        sender_id=current_user.id,
        receiver_id=payload.receiver_id,
        content=payload.content,
        client_timestamp=ts,
        status="pending",
    )
    db.add(queued_msg)
    db.commit()
    db.refresh(queued_msg)
    return queued_msg


@router.post(
    "/sync",
    response_model=schemas.MessageSyncResponse,
    summary="Flush pending queued messages into the messages table",
)
def sync_queued_messages(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Promote all ``pending`` rows owned by the current user from
    ``message_queue`` into the canonical ``messages`` table.

    Each successfully promoted row is marked ``synced``; rows whose FK
    targets no longer exist are marked ``failed``.  Returns counts and the
    newly created ``Message`` objects so the frontend can update its local
    state.
    """
    pending = (
        db.query(models.MessageQueue)
        .filter(
            models.MessageQueue.sender_id == current_user.id,
            models.MessageQueue.status == "pending",
        )
        .order_by(models.MessageQueue.client_timestamp.asc())
        .all()
    )

    synced_messages: list[models.Message] = []
    synced_count = 0
    failed_count = 0

    # Pre-fetch all unique receiver IDs in a single query to avoid N+1 lookups.
    receiver_ids = {q.receiver_id for q in pending}
    valid_receiver_ids = {
        row[0]
        for row in db.query(models.User.id).filter(models.User.id.in_(receiver_ids)).all()
    }

    for queued in pending:
        if queued.receiver_id not in valid_receiver_ids:
            queued.status = "failed"
            failed_count += 1
            continue

        msg = models.Message(
            sender_id=queued.sender_id,
            receiver_id=queued.receiver_id,
            content=queued.content,
            timestamp=queued.client_timestamp,
        )
        db.add(msg)
        db.flush()  # get msg.id before commit

        queued.status = "synced"
        queued.synced_at = datetime.now(timezone.utc)
        synced_messages.append(msg)
        synced_count += 1

    db.commit()
    for msg in synced_messages:
        db.refresh(msg)

    logger.info(
        "Sync completed for user %s: %d synced, %d failed",
        current_user.id,
        synced_count,
        failed_count,
    )

    return schemas.MessageSyncResponse(
        synced=synced_count,
        failed=failed_count,
        messages=[schemas.MessageOut.model_validate(m) for m in synced_messages],
    )


@router.get("/{user_id}", response_model=List[schemas.MessageOut])
def get_chat_history(
    user_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve the full chat history between the authenticated user and *user_id*.

    Results are ordered oldest-first for straightforward rendering in a
    chat UI.  The query already scopes results to the two participants so
    users can only ever see their own conversations.
    """
    messages = (
        db.query(models.Message)
        .filter(
            (
                (models.Message.sender_id == current_user.id) & (models.Message.receiver_id == user_id)
            )
            | (
                (models.Message.sender_id == user_id) & (models.Message.receiver_id == current_user.id)
            )
        )
        .order_by(models.Message.timestamp.asc())
        .all()
    )
    return messages
