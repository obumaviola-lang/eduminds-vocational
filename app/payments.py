import os
import requests

PAYSTACK_SECRET_KEY = os.getenv("PAYSTACK_SECRET_KEY")
CLEVA_API_KEY = os.getenv("CLEVA_API_KEY")
CLEVA_PUBLIC_KEY = os.getenv("CLEVA_PUBLIC_KEY")


def paystack_initialize_payment(email: str, amount_ngn: int, reference: str):
    """Initialize Paystack payment for African users."""
    if not PAYSTACK_SECRET_KEY:
        raise ValueError("PAYSTACK_SECRET_KEY must be configured in environment variables")

    url = "https://api.paystack.co/transaction/initialize"
    headers = {
        "Authorization": f"Bearer {PAYSTACK_SECRET_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "email": email,
        "amount": amount_ngn * 100,
        "reference": reference,
    }
    response = requests.post(url, json=payload, headers=headers, timeout=20)
    response.raise_for_status()
    return response.json()


def paystack_verify_transaction(reference: str):
    if not PAYSTACK_SECRET_KEY:
        raise ValueError("PAYSTACK_SECRET_KEY must be configured in environment variables")

    url = f"https://api.paystack.co/transaction/verify/{reference}"
    headers = {"Authorization": f"Bearer {PAYSTACK_SECRET_KEY}"}
    response = requests.get(url, headers=headers, timeout=20)
    response.raise_for_status()
    return response.json()


def cleva_initialize_payout(email: str, amount_usd: float, reference: str, callback_url: str = ""):
    """Initialize Cleva virtual dollar account payment for global students."""
    CLEVA_API_KEY = os.getenv("CLEVA_API_KEY")
    CLEVA_PUBLIC_KEY = os.getenv("CLEVA_PUBLIC_KEY")

    if not CLEVA_API_KEY or not CLEVA_PUBLIC_KEY:
        raise ValueError("CLEVA_API_KEY and CLEVA_PUBLIC_KEY must be configured in environment variables")

    url = "https://api.cleva.com/v1/virtual-dollar-account/initialize"
    headers = {
        "Authorization": f"Bearer {CLEVA_API_KEY}",
        "Content-Type": "application/json",
        "x-cleva-public-key": CLEVA_PUBLIC_KEY,
    }

    payload = {
        "email": email,
        "amount": round(float(amount_usd), 2),
        "currency": "USD",
        "reference": reference,
        "description": "EduMinds Global Skill payment",
        "callback_url": callback_url,
    }

    response = requests.post(url, json=payload, headers=headers, timeout=20)
    response.raise_for_status()
    return response.json()


def cleva_verify_transaction(reference: str):
    """Verify Cleva transaction by reference and return verification state."""
    CLEVA_API_KEY = os.getenv("CLEVA_API_KEY")
    CLEVA_PUBLIC_KEY = os.getenv("CLEVA_PUBLIC_KEY")

    if not CLEVA_API_KEY or not CLEVA_PUBLIC_KEY:
        raise ValueError("CLEVA_API_KEY and CLEVA_PUBLIC_KEY must be configured in environment variables")

    url = f"https://api.cleva.com/v1/virtual-dollar-account/{reference}"
    headers = {
        "Authorization": f"Bearer {CLEVA_API_KEY}",
        "Content-Type": "application/json",
        "x-cleva-public-key": CLEVA_PUBLIC_KEY,
    }

    response = requests.get(url, headers=headers, timeout=20)
    response.raise_for_status()
    data = response.json()

    # Expected data structure:
    # {"status": "received", "amount": 100.0, "currency": "USD", "reference":"xyz"}
    received = data.get("status") in ["received", "success", "completed"]
    amount = float(data.get("amount", 0)) if data.get("amount") is not None else 0.0
    currency = data.get("currency", "").upper()

    return {
        "verified": received and currency == "USD" and amount > 0,
        "status": data.get("status"),
        "amount": amount,
        "currency": currency,
        "detail": data,
    }


def choose_payment_processor(preferred_language: str = "en", currency: str = "NGN"):
    """Select local or global gateway depending on user preference."""
    if preferred_language and preferred_language.lower() in ["en", "es", "fr", "ha"]:
        # For this app, global flow via Cleva for USD; local NGN via Paystack
        if currency.upper() == "USD":
            return "cleva"
        return "paystack"
    return "paystack"


def initialize_payment(email: str, amount: float, currency: str, reference: str, callback_url: str = ""):
    processor = choose_payment_processor(currency=currency)
    if processor == "cleva":
        result = cleva_initialize_payout(email=email, amount_usd=amount, reference=reference, callback_url=callback_url)
        checkout_url = result.get("data", {}).get("authorization_url") or result.get("authorization_url") or result.get("checkout_url")
        return {
            "checkout_url": checkout_url,
            "reference_id": result.get("data", {}).get("reference") or result.get("reference"),
            "provider": "cleva",
            "raw": result,
        }

    # Paystack.
    result = paystack_initialize_payment(email=email, amount_ngn=int(amount), reference=reference)
    data_payload = result.get("data", {})
    checkout_url = data_payload.get("authorization_url") or data_payload.get("checkout_url")
    return {
        "checkout_url": checkout_url,
        "reference_id": data_payload.get("reference") or result.get("reference"),
        "provider": "paystack",
        "raw": result,
    }

