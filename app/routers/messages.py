"""Messaging router — POST /api/v1/messages/send and GET /api/v1/messages/{user_id}.

Low-Connectivity Check: if the database write does not complete within
SEND_TIMEOUT_SECONDS (default 10, configurable via the SEND_TIMEOUT_SECONDS
env var), the endpoint returns status="queued_locally" so the frontend can
retry later without losing the message payload.
"""

import asyncio
import logging
import os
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
