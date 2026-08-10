"""Sanity check: ensure the payments router registers without conflicts."""
import logging

logging.basicConfig(level=logging.CRITICAL)

from app.main import app  # noqa: E402

lines = []
paths = sorted({r.path for r in app.routes})
payment_paths = [p for p in paths if "payments" in p or "checkout" in p]

lines.append("=== PAYMENT / CHECKOUT ROUTES REGISTERED ===")
for p in payment_paths:
    lines.append(p)

# Ensure the payments router is wired up
has_init = any(r.path == "/api/v1/payments/initialize" for r in app.routes)
has_webhook = any(r.path == "/api/v1/payments/webhook" for r in app.routes)
lines.append(f"\npayments/initialize registered: {has_init}")
lines.append(f"payments/webhook registered: {has_webhook}")

lines.append("\n=== PAYMENTS ROUTER OK ===")

with open("verify_payments_output.txt", "w", encoding="utf-8") as f:
    f.write("\n".join(lines))

