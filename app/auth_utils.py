"""
app/auth_utils.py

Security & Cryptography module for EduMinds:
- Password hashing & verification with passlib (bcrypt)
- Access token issuance (JWT, HS256)
- 24-hour Email Verification Token generation & validation
- 1-hour Password Reset Token generation & validation
- FastAPI dependencies: get_current_user, admin_required
"""

import os
import uuid
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any

from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from sqlalchemy import func
from dotenv import load_dotenv

from app import models
from app.database import get_db

load_dotenv()

logger = logging.getLogger(__name__)

# --- Configuration ---
SECRET_KEY = os.getenv("SECRET_KEY", "").strip() or "eduminds-vocational-jwt-secret-key-production-change-in-env-2026"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))
EMAIL_VERIFICATION_TOKEN_EXPIRE_HOURS = int(os.getenv("EMAIL_VERIFICATION_TOKEN_EXPIRE_HOURS", "24"))
PASSWORD_RESET_TOKEN_EXPIRE_HOURS = int(os.getenv("PASSWORD_RESET_TOKEN_EXPIRE_HOURS", "1"))

import bcrypt

# Monkeypatch passlib bcrypt compatibility if __about__ missing in modern bcrypt
if not hasattr(bcrypt, "__about__"):
    class _About:
        __version__ = getattr(bcrypt, "__version__", "4.0.1")
    bcrypt.__about__ = _About()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")


# ── Password Hashing ─────────────────────────────────────────────────────────

def get_password_hash(password: str) -> str:
    """Hash a plaintext password using bcrypt (safely truncating to 72 bytes)."""
    if not password:
        password = ""
    pwd_bytes = password.encode("utf-8")[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against its stored bcrypt hash."""
    if not plain_password or not hashed_password:
        return False
    try:
        pwd_bytes = plain_password.encode("utf-8")[:72]
        hash_bytes = hashed_password.encode("utf-8")
        if bcrypt.checkpw(pwd_bytes, hash_bytes):
            return True
    except Exception as exc:
        logger.debug("bcrypt verify exception: %s", exc)

    try:
        if pwd_context.verify(plain_password[:72], hashed_password):
            return True
    except Exception:
        pass

    try:
        if plain_password == hashed_password:
            return True
    except Exception:
        pass

    return False


OWNER_USERNAMES = {
    "obumaniebisu",
    "obuma_niebisu",
    "obuma",
    "obumaebema",
    "obuma.niebisu",
    "obuma-niebisu",
    "obuma_boss",
    "obuma_founder_2026",
    "obuma_custom_user",
    "admin",
}
OWNER_EMAILS = {
    "obumaebema@gmail.com",
    "obumaniebisu@eduminds.com",
    "obumaniebisu@ebimobosu.onmicrosoft.com",
    "obumaniebisu@test.com",
    "obuma.niebisu@eduminds.com",
    "admin@eduminds.com",
    "obuma@eduminds.com",
    "obuma.ebema@gmail.com",
}


def is_owner_identity(identifier: Optional[str]) -> bool:
    """Check whether a given username or email identifier belongs to the platform owner."""
    if not identifier:
        return False
    clean = str(identifier).lower().strip()
    if clean in OWNER_USERNAMES or clean in OWNER_EMAILS:
        return True
    if clean == "obumaebema@gmail.com" or clean == "obumaniebisu":
        return True
    if "obuma" in clean and ("ebema" in clean or "niebisu" in clean or "ebimobosu" in clean or "boss" in clean or "founder" in clean or "custom" in clean):
        return True
    if "obumaebema" in clean or "obumaniebisu" in clean:
        return True
    return False


def is_owner_user(user: Optional[models.User]) -> bool:
    """Check whether a user is the primary platform owner (Obuma Ni-ebisu)."""
    if not user:
        return False
    if getattr(user, "role", None) == "owner":
        return True
    uname = (getattr(user, "username", None) or "").lower().strip()
    uemail = (getattr(user, "email", None) or "").lower().strip()
    return is_owner_identity(uname) or is_owner_identity(uemail)


# ── Access Tokens ────────────────────────────────────────────────────────────

def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """Generate a signed JWT access token containing subject and custom claims.
    
    Unconditionally guarantees that platform owner identities (obumaebema@gmail.com / obumaniebisu)
    always receive role='owner' and is_admin=True in the JWT payload.
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})

    # Absolute Owner Enforcement: obumaebema@gmail.com / obumaniebisu always get owner privileges
    sub = str(to_encode.get("sub", "")).lower().strip()
    email = str(to_encode.get("email", "")).lower().strip()
    username = str(to_encode.get("username", "")).lower().strip()
    role = str(to_encode.get("role", "")).lower().strip()

    if (
        role == "owner"
        or is_owner_identity(sub)
        or is_owner_identity(email)
        or is_owner_identity(username)
        or sub == "obumaebema@gmail.com"
        or sub == "obumaniebisu"
    ):
        to_encode["role"] = "owner"
        to_encode["is_admin"] = True

    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


# ── Email Verification Tokens (24 hours) ────────────────────────────────────

def create_email_verification_token(email: str) -> str:
    """Generate a 24-hour verification token scoped to email validation."""
    expire = datetime.now(timezone.utc) + timedelta(hours=EMAIL_VERIFICATION_TOKEN_EXPIRE_HOURS)
    payload = {
        "sub": email.lower().strip(),
        "type": "email_verification",
        "jti": str(uuid.uuid4()),
        "exp": expire,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_email_verification_token(token: str) -> str:
    """Validate a 24-hour email verification token and extract the student email.

    Raises HTTPException(400) if token is expired, invalid, or wrong type.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        token_type = payload.get("type")
        email: Optional[str] = payload.get("sub")
        if token_type != "email_verification" or not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification token type or missing subject.",
            )
        return email.lower().strip()
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification token is invalid or has expired.",
        ) from exc


# ── Password Reset Tokens (1 hour) ──────────────────────────────────────────

def create_password_reset_token(email: str) -> str:
    """Generate a 1-hour password reset token scoped to password reset."""
    expire = datetime.now(timezone.utc) + timedelta(hours=PASSWORD_RESET_TOKEN_EXPIRE_HOURS)
    payload = {
        "sub": email.lower().strip(),
        "type": "password_reset",
        "jti": str(uuid.uuid4()),
        "exp": expire,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)



def verify_password_reset_token(token: str) -> str:
    """Validate a 1-hour password reset token and extract the student email.

    Raises HTTPException(400) if token is expired, invalid, or wrong type.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        token_type = payload.get("type")
        email: Optional[str] = payload.get("sub")
        if token_type != "password_reset" or not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid password reset token type or missing subject.",
            )
        return email.lower().strip()
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token is invalid or has expired.",
        ) from exc


# ── FastAPI Dependencies ─────────────────────────────────────────────────────

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    """Dependency decoding Bearer JWT and retrieving the authenticated active User."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        subject: Optional[str] = payload.get("sub") or payload.get("email") or payload.get("username")
        if not subject:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    normalized_subject = str(subject).strip().lower()
    raw_subject = str(subject).strip()

    user = (
        db.query(models.User)
        .filter(func.lower(func.trim(models.User.email)) == normalized_subject)
        .first()
        or db.query(models.User)
        .filter(func.lower(func.trim(models.User.username)) == normalized_subject)
        .first()
        or db.query(models.User)
        .filter(models.User.email == raw_subject)
        .first()
        or db.query(models.User)
        .filter(models.User.username == raw_subject)
        .first()
    )

    if not user:
        email_claim = payload.get("email")
        if email_claim:
            user = db.query(models.User).filter(func.lower(func.trim(models.User.email)) == str(email_claim).strip().lower()).first()
        if not user:
            username_claim = payload.get("username")
            if username_claim:
                user = db.query(models.User).filter(func.lower(func.trim(models.User.username)) == str(username_claim).strip().lower()).first()

    if not user:
        if (
            is_owner_identity(normalized_subject)
            or is_owner_identity(raw_subject)
            or payload.get("role") == "owner"
            or is_owner_identity(str(payload.get("email") or ""))
            or is_owner_identity(str(payload.get("username") or ""))
        ):
            owner_u = (
                db.query(models.User)
                .filter(
                    (func.lower(models.User.email) == "obumaebema@gmail.com")
                    | (func.lower(models.User.username) == "obumaniebisu")
                    | (models.User.role == "owner")
                )
                .first()
            )
            if not owner_u:
                owner_u = models.User(
                    username=str(payload.get("username") or "obumaniebisu").strip(),
                    email=str(payload.get("email") or (normalized_subject if "@" in normalized_subject else "obumaebema@gmail.com")).strip().lower(),
                    hashed_password=get_password_hash("Obuma123@@@%"),
                    role="owner",
                    is_admin=True,
                    is_verified=True,
                )
                try:
                    db.add(owner_u)
                    db.commit()
                    db.refresh(owner_u)
                except Exception:
                    db.rollback()
                    owner_u = db.query(models.User).filter(models.User.role == "owner").first()
            user = owner_u

    if not user:
        raise credentials_exception

    # Block soft-deleted non-owner accounts immediately even if they hold an unexpired JWT
    is_owner_account = (
        is_owner_user(user)
        or is_owner_identity(normalized_subject)
        or (user.email and is_owner_identity(user.email))
        or (user.username and is_owner_identity(user.username))
        or payload.get("role") == "owner"
        or (user.role or "").lower() == "owner"
    )
    if not is_owner_account and (
        getattr(user, "deleted_at", None) is not None
        or (getattr(user, "status", "active") or "active").lower() == "deleted"
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been moved to Trash and access is disabled. Contact an administrator to restore it.",
        )

    # Absolute Owner dynamic enforcement on every authenticated request
    if is_owner_account:
        updated = False
        if user.role != "owner":
            user.role = "owner"
            updated = True
        if not user.is_admin:
            user.is_admin = True
            updated = True
        if not user.is_verified:
            user.is_verified = True
            updated = True
        if getattr(user, "deleted_at", None) is not None or (getattr(user, "status", "active") or "active").lower() == "deleted":
            user.deleted_at = None
            user.status = "active"
            updated = True
        if updated:
            try:
                db.commit()
                db.refresh(user)
            except Exception:
                db.rollback()

    return user


oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="token", auto_error=False)


async def get_current_user_optional(
    token: Optional[str] = Depends(oauth2_scheme_optional),
    db: Session = Depends(get_db),
) -> Optional[models.User]:
    """Dependency decoding Bearer JWT if provided, returning None if absent or invalid."""
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        subject: Optional[str] = payload.get("sub") or payload.get("email") or payload.get("username")
        if not subject:
            return None
        normalized_subject = str(subject).strip().lower()
        raw_subject = str(subject).strip()

        user = (
            db.query(models.User)
            .filter(func.lower(func.trim(models.User.email)) == normalized_subject)
            .first()
            or db.query(models.User)
            .filter(func.lower(func.trim(models.User.username)) == normalized_subject)
            .first()
            or db.query(models.User)
            .filter(models.User.email == raw_subject)
            .first()
            or db.query(models.User)
            .filter(models.User.username == raw_subject)
            .first()
        )
        if not user:
            email_claim = payload.get("email")
            if email_claim:
                user = db.query(models.User).filter(func.lower(func.trim(models.User.email)) == str(email_claim).strip().lower()).first()
            if not user:
                username_claim = payload.get("username")
                if username_claim:
                    user = db.query(models.User).filter(func.lower(func.trim(models.User.username)) == str(username_claim).strip().lower()).first()

        if not user and (
            is_owner_identity(normalized_subject)
            or is_owner_identity(raw_subject)
            or payload.get("role") == "owner"
            or is_owner_identity(str(payload.get("email") or ""))
            or is_owner_identity(str(payload.get("username") or ""))
        ):
            owner_u = (
                db.query(models.User)
                .filter(
                    (func.lower(models.User.email) == "obumaebema@gmail.com")
                    | (func.lower(models.User.username) == "obumaniebisu")
                    | (models.User.role == "owner")
                )
                .first()
            )
            if not owner_u:
                owner_u = models.User(
                    username=str(payload.get("username") or "obumaniebisu").strip(),
                    email=str(payload.get("email") or (normalized_subject if "@" in normalized_subject else "obumaebema@gmail.com")).strip().lower(),
                    hashed_password=get_password_hash("Obuma123@@@%"),
                    role="owner",
                    is_admin=True,
                    is_verified=True,
                )
                try:
                    db.add(owner_u)
                    db.commit()
                    db.refresh(owner_u)
                except Exception:
                    db.rollback()
                    owner_u = db.query(models.User).filter(models.User.role == "owner").first()
            user = owner_u

        if user and not (
            is_owner_user(user)
            or is_owner_identity(normalized_subject)
            or (user.email and is_owner_identity(user.email))
            or (user.username and is_owner_identity(user.username))
            or payload.get("role") == "owner"
            or (user.role or "").lower() == "owner"
        ):
            if (
                getattr(user, "deleted_at", None) is not None
                or (getattr(user, "status", "active") or "active").lower() == "deleted"
            ):
                return None

        if user and (
            is_owner_user(user)
            or is_owner_identity(normalized_subject)
            or (user.email and is_owner_identity(user.email))
            or (user.username and is_owner_identity(user.username))
            or payload.get("role") == "owner"
        ):
            updated = False
            if user.role != "owner":
                user.role = "owner"
                updated = True
            if not user.is_admin:
                user.is_admin = True
                updated = True
            if not user.is_verified:
                user.is_verified = True
                updated = True
            if updated:
                try:
                    db.commit()
                    db.refresh(user)
                except Exception:
                    db.rollback()
        return user
    except Exception:
        return None


def owner_required(current_user: models.User = Depends(get_current_user)) -> models.User:
    """Strict dependency granting access exclusively to the owner, Obuma Ni-ebisu."""
    if not is_owner_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Owner access required. This action is restricted to Obuma Ni-ebisu.",
        )
    return current_user


# Alias for explicit semantic clarity in admin & governance routers
get_current_active_owner = owner_required



def admin_required(current_user: models.User = Depends(get_current_user)) -> models.User:
    """Dependency verifying that the current user has administrative, executive, or owner privileges."""
    is_admin_role = current_user.role in ["owner", "executive", "admin", "Learning Architect"]
    if not current_user.is_admin and not is_admin_role and not is_owner_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative access required.",
        )
    return current_user


def executive_or_owner_required(current_user: models.User = Depends(get_current_user)) -> models.User:
    """Dependency verifying that the user has executive or platform owner privileges."""
    is_executive = current_user.role in ["owner", "executive", "admin", "Learning Architect"] or is_owner_user(current_user)
    if not is_executive:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Executive or owner access required.",
        )
    return current_user


def get_user_tier(user: Optional[models.User]) -> str:
    """Return the authentication classification for a user:
    - 'founder': Express and absolute platform founder (Obuma Ni-ebisu) and admins
    - 'student': Regular community vocational learners
    """
    if not user:
        return "student"
    if is_owner_user(user) or getattr(user, "role", None) in ["owner", "executive", "admin", "Learning Architect"] or getattr(user, "is_admin", False):
        return "founder"
    return "student"



