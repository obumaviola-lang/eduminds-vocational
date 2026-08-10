# app/routers/checkout.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Literal, Optional
import os

router = APIRouter(prefix="/api/v1/checkout", tags=["checkout"])

class CheckoutInitRequest(BaseModel):
    user_id: str
    amount_ngn: float = Field(..., gt=0)
    track_key: str
    provider: Literal["paystack", "flutterwave", "opay", "cleva"]
    email: str
    phone_number: Optional[str] = None

@router.post("/initialize")
async def initialize_checkout(payload: CheckoutInitRequest):
    """
    Initializes a transaction for Nigerian bank rails, OPay mobile wallets,
    or Cleva cross-border settlement.

    For local testing / free tier this returns simulated gateway checkout
    metadata (no live provider call). Point the provider mapping at the real
    gateway SDKs/APIs in production.
    """
    reference = f"EDM-{payload.track_key.upper()}-{os.urandom(4).hex()}"

    checkout_urls = {
        "paystack": f"https://checkout.paystack.com/{reference}",
        "flutterwave": f"https://checkout.flutterwave.com/v3/{reference}",
        "opay": f"https://checkout.opayweb.com/pay/{reference}",
        "cleva": f"https://getcleva.com/pay/eduminds-{reference}",
    }

    return {
        "status": "success",
        "reference": reference,
        "amount_ngn": payload.amount_ngn,
        "provider": payload.provider,
        "checkout_url": checkout_urls.get(
            payload.provider, f"https://gateway.ng/pay/{reference}"
        ),
        "message": f"Payment session initialized via {payload.provider.upper()}",
    }
