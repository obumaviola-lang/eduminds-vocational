"""
app/auth.py

Re-exports from app.auth_utils for backwards compatibility.
"""

from app.auth_utils import (
    SECRET_KEY,
    ALGORITHM,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    EMAIL_VERIFICATION_TOKEN_EXPIRE_HOURS,
    PASSWORD_RESET_TOKEN_EXPIRE_HOURS,
    pwd_context,
    oauth2_scheme,
    get_password_hash,
    verify_password,
    create_access_token,
    create_email_verification_token,
    verify_email_verification_token,
    create_password_reset_token,
    verify_password_reset_token,
    get_current_user,
    get_current_user_optional,
    admin_required,
    owner_required,
    cofounder_or_owner_required,
    is_owner_user,
    is_owner_identity,
    get_user_tier,
    OWNER_USERNAMES,
    OWNER_EMAILS,
)

__all__ = [
    "SECRET_KEY",
    "ALGORITHM",
    "ACCESS_TOKEN_EXPIRE_MINUTES",
    "EMAIL_VERIFICATION_TOKEN_EXPIRE_HOURS",
    "PASSWORD_RESET_TOKEN_EXPIRE_HOURS",
    "pwd_context",
    "oauth2_scheme",
    "get_password_hash",
    "verify_password",
    "create_access_token",
    "create_email_verification_token",
    "verify_email_verification_token",
    "create_password_reset_token",
    "verify_password_reset_token",
    "get_current_user",
    "get_current_user_optional",
    "admin_required",
    "owner_required",
    "cofounder_or_owner_required",
    "is_owner_user",
    "is_owner_identity",
    "get_user_tier",
    "OWNER_USERNAMES",
    "OWNER_EMAILS",
]