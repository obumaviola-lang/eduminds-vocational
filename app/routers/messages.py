"""Messaging router — POST /api/v1/messages/send and GET /api/v1/messages/{user_id}.

Low-Connectivity Check: if the database write does not complete within
10 seconds (network timeout to Azure PostgreSQL), the endpoint returns
status="queued_locally" so the frontend can retry later without losing
the message payload.
"""

import asyncio
import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/messages", tags=["messages"])

# Maximum seconds to wait for the DB write before signalling the frontend
# to queue the message locally and retry.
_SEND_TIMEOUT_SECONDS = 10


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

    If the database write does not complete within 10 seconds, returns
    ``status="queued_locally"`` with HTTP 202 so the frontend knows to
    retry the request later (low-bandwidth / connectivity resilience for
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
    except (asyncio.TimeoutError, Exception) as exc:
        logger.warning("Message send timed out or failed for user %s: %s", current_user.id, exc)
        from fastapi.responses import JSONResponse

        return JSONResponse(
            status_code=status.HTTP_202_ACCEPTED,
            content={"status": "queued_locally", "detail": "Message could not reach the server in time. It will be retried."},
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
    chat UI.  Only the two participants may access this conversation.
    """
    if current_user.id != user_id and not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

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
