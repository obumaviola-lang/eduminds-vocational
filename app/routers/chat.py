"""Chat router — /api/v1/chat — student ↔ mentor messaging bridge.

These endpoints are intentional aliases of the canonical /api/v1/messages
router, exposed under the /chat prefix so the problem-statement URLs work
without changing the existing messages integration.
"""

from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db
from app.routers.messages import send_message, get_chat_history

router = APIRouter(prefix="/api/v1/chat", tags=["Chat"])


@router.get("/{partner_id}", response_model=List[schemas.MessageOut])
async def chat_history(
    partner_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch the full message history between the current user and *partner_id*."""
    return get_chat_history(user_id=partner_id, current_user=current_user, db=db)


@router.post("/send", response_model=schemas.MessageSendResponse, status_code=status.HTTP_201_CREATED)
async def chat_send(
    payload: schemas.MessageCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a message to a mentor or peer (low-latency path for Bayelsa users)."""
    return await send_message(payload=payload, current_user=current_user, db=db)
