# app/routers/payments.py
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from typing import Literal, Optional
import hashlib
import hmac
import json
import logging
import os
from uuid import uuid4

from app import auth, models
from app.database import get_db
from app.payments import (
    initialize_payment as initialize_provider_payment,
    paystack_verify_transaction,
    cleva_verify_transaction,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/payments", tags=["payments"])


class PaymentInitRequest(BaseModel):
    """Payment session initialisation payload.

    Supports two modes:
    - Provider-agnostic (simulated) mode using ``track_key`` + ``amount_ngn``.
    - Legacy DB-backed checkout mode using ``skill_id`` + ``amount`` + ``currency``
      (kept so the existing frontend checkout flow keeps working).
    """

    user_id: Optional[str] = None
    amount_ngn: Optional[float] = Field(None, gt=0)
    track_key: Optional[str] = None
    provider: Literal["paystack", "flutterwave", "opay", "cleva"] = "paystack"
    email: Optional[str] = None
    phone_number: Optional[str] = None

    # Legacy DB-backed checkout fields.
    skill_id: Optional[int] = None
    amount: Optional[float] = None
    currency: Optional[str] = "NGN"


class PaymentVerifyRequest(BaseModel):
    reference: str
    provider: str


@router.post("/initialize")
async def initialize_payment(
    payload: PaymentInitRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    """Initialises a payment session.

    For Nigerian bank transfers (Paystack/Flutterwave), OPay wallets, or Cleva
    cross-border settlement.

    When ``skill_id`` is supplied the legacy DB-backed checkout flow is used — a
    ``Transaction`` row is persisted and the real provider checkout URL returned.
    Otherwise a simulated gateway checkout is returned for local testing / free tier.
    """
    # ── Legacy DB-backed checkout flow ─────────────────────────────────────
    if payload.skill_id is not None:
        skill = db.query(models.Skill).filter(models.Skill.id == payload.skill_id).first()
        if not skill:
            raise HTTPException(status_code=404, detail="Skill not found")

        currency = (payload.currency or "NGN").upper()
        amount = payload.amount or payload.amount_ngn or 0.0
        reference_id = f"{current_user.id}-{payload.skill_id}-{uuid4().hex}"
        processor = "cleva" if currency == "USD" else "paystack"

        transaction = models.Transaction(
            user_id=current_user.id,
            skill_id=payload.skill_id,
            amount=amount,
            currency=currency,
            reference=reference_id,
            status="pending",
            provider=processor,
        )
        db.add(transaction)
        db.commit()
        db.refresh(transaction)

        payment_result = initialize_provider_payment(
            email=current_user.email,
            amount=amount,
            currency=currency,
            reference=reference_id,
            callback_url="",
        )

        if not payment_result.get("checkout_url"):
            raise HTTPException(status_code=500, detail="Could not obtain checkout URL")

        return {
            "status": "success",
            "checkout_url": payment_result.get("checkout_url"),
            "reference": payment_result.get("reference_id") or reference_id,
            "reference_id": payment_result.get("reference_id") or reference_id,
            "amount_ngn": amount,
            "provider": processor,
            "transaction_id": transaction.id,
            "message": f"Payment session initialized via {processor.upper()}",
        }

    # ── Simulated provider-agnostic flow ───────────────────────────────────
    if not payload.track_key or not payload.amount_ngn:
        raise HTTPException(
            status_code=400,
            detail="Either skill_id (DB checkout) or track_key + amount_ngn (simulated) is required",
        )

    reference = f"EDM-{payload.track_key.upper()}-{os.urandom(4).hex()}"

    # In production, call Paystack/Flutterwave/OPay APIs here.
    # For local testing/free tier, return simulated gateway checkout metadata.
    checkout_url = ""
    if payload.provider in ["paystack", "flutterwave", "opay"]:
        checkout_url = f"https://checkout.gateway.ng/pay/{reference}"
    elif payload.provider == "cleva":
        checkout_url = f"https://getcleva.com/pay/eduminds-{reference}"

    return {
        "status": "success",
        "reference": reference,
        "amount_ngn": payload.amount_ngn,
        "provider": payload.provider,
        "checkout_url": checkout_url,
        "message": f"Payment session initialized via {payload.provider.upper()}",
    }


@router.post("/webhook")
async def payment_webhook(
    request: Request,
    db: Session = Depends(get_db),
):
    """Secured webhook endpoint for settlement confirmations.

    Validates the Paystack-style ``x-paystack-signature`` HMAC-SHA512 header
    when ``PAYSTACK_SECRET_KEY`` is configured, updates the persisted
    ``Transaction`` row, and activates the student's ``UserSkillAccess``
    enrollment on a confirmed payment.
    """
    raw_body = await request.body()
    if not raw_body:
        raise HTTPException(status_code=400, detail="Empty webhook body")

    paystack_key = os.getenv("PAYSTACK_SECRET_KEY")
    signature = request.headers.get("x-paystack-signature")
    if paystack_key and signature:
        expected = hmac.new(paystack_key.encode(), raw_body, hashlib.sha512).hexdigest()
        if not hmac.compare_digest(expected, signature):
            raise HTTPException(status_code=400, detail="Invalid webhook signature")

    try:
        body = json.loads(raw_body)
    except (json.JSONDecodeError, ValueError):
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    event_type = body.get("event") or body.get("status")

    if event_type in ["charge.success", "successful", "completed"]:
        data = body.get("data", body)
        reference = data.get("reference") or data.get("tx_ref") or body.get("reference")
        provider = (body.get("provider") or data.get("provider") or "paystack").lower()
        amount = data.get("amount")

        verified = False
        if paystack_key and provider == "paystack":
            try:
                verify_data = paystack_verify_transaction(reference)
                verified = verify_data.get("data", {}).get("status") == "success"
            except Exception as exc:
                logger.warning("Paystack webhook verification failed for %s: %s", reference, exc)
                verified = False
        elif os.getenv("CLEVA_API_KEY") and provider == "cleva":
            try:
                verify_data = cleva_verify_transaction(reference)
                verified = verify_data.get("verified") is True
            except Exception as exc:
                logger.warning("Cleva webhook verification failed for %s: %s", reference, exc)
                verified = False
        else:
            # No live credentials configured — trust the signed webhook (simulation mode).
            verified = True

        if reference:
            transaction = db.query(models.Transaction).filter(models.Transaction.reference == reference).first()
            if transaction:
                transaction.status = "completed" if verified else "pending"
                if verified:
                    access = db.query(models.UserSkillAccess).filter(
                        models.UserSkillAccess.user_id == transaction.user_id,
                        models.UserSkillAccess.skill_id == transaction.skill_id,
                    ).first()
                    if not access:
                        access = models.UserSkillAccess(
                            user_id=transaction.user_id,
                            skill_id=transaction.skill_id,
                            active=True,
                        )
                        db.add(access)
                db.commit()

        return {"status": "acknowledged", "reference": reference, "verified": verified}

    return {"status": "ignored", "event": event_type}

