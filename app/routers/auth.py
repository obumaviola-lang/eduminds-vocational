"""
app/routers/auth.py

Student Authentication & Security Router for EduMinds:
- POST /register: Register student with is_verified=False and 24h verification token
- GET /verify-email: Validate verification token and mark is_verified=True
- POST /token: OAuth2 login requiring verified account
- POST /forgot-password: Issue 1-hour password reset token
- POST /reset-password: Reset password with token
- GET /learning/tracks: Protected route returning accessible vocational tracks
"""

import logging
from typing import List, Optional
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import func

from app import models, schemas, auth_utils
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Authentication & Security"])


@router.post(
    "/register",
    response_model=schemas.UserRegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new student account",
    description="Registers a new student account with is_verified=False and returns a simulated verification token for testing.",
)
def register_student(
    user_in: schemas.UserCreate,
    db: Session = Depends(get_db),
):
    """Register a new student with pending email verification."""
    clean_username = user_in.username.strip()
    clean_email = user_in.email.lower().strip()

    if not clean_username or not clean_email or not user_in.password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username, email, and password are required.",
        )

    # Check for existing email or username (case-insensitive and trimmed)
    existing_user = (
        db.query(models.User)
        .filter(
            (func.lower(func.trim(models.User.email)) == clean_email)
            | (func.lower(func.trim(models.User.username)) == clean_username.lower())
            | (models.User.email == clean_email)
            | (models.User.username == clean_username)
        )
        .first()
    )
    if existing_user:
        if existing_user.email and existing_user.email.lower().strip() == clean_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this email already exists.",
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username is already taken.",
        )

    try:
        hashed_pwd = auth_utils.get_password_hash(user_in.password)
    except Exception as exc:
        logger.exception("Password hashing failed during student registration: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Registration failed due to a cryptographic error.",
        ) from exc

    is_owner = (
        auth_utils.is_owner_identity(clean_email)
        or auth_utils.is_owner_identity(clean_username)
        or clean_email == "obumaebema@gmail.com"
        or clean_username.lower() == "obumaniebisu"
    )
    assigned_role = "owner" if is_owner else "student"
    assigned_is_admin = True if is_owner else False
    assigned_is_verified = True if is_owner else False

    new_user = models.User(
        username=clean_username,
        email=clean_email,
        hashed_password=hashed_pwd,
        role=assigned_role,
        is_admin=assigned_is_admin,
        is_verified=assigned_is_verified,
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Database error while registering user %s: %s", clean_email, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create account in database.",
        ) from exc

    # Generate 24-hour email verification token
    verification_token = auth_utils.create_email_verification_token(new_user.email)
    msg = (
        "Platform owner registered successfully with full administrative privileges."
        if is_owner
        else "Student registered successfully. Please verify your email with the provided token."
    )

    return schemas.UserRegisterResponse(
        id=new_user.id,
        username=new_user.username,
        email=new_user.email,
        role=new_user.role,
        is_verified=new_user.is_verified,
        verification_token=verification_token,
        message=msg,
    )


@router.get(
    "/verify-email",
    response_model=schemas.VerifyEmailResponse,
    summary="Verify student email address",
    description="Validates a 24-hour email verification token and sets is_verified=True.",
)
def verify_email(
    token: str = Query(..., description="The 24-hour verification token received by the student"),
    db: Session = Depends(get_db),
):
    """Validate 24-hour verification token and mark account as verified."""
    email = auth_utils.verify_email_verification_token(token)

    user = (
        db.query(models.User)
        .filter(func.lower(func.trim(models.User.email)) == email.lower().strip())
        .first()
    )
    if not user:
        user = (
            db.query(models.User)
            .filter(func.lower(models.User.email) == email.lower().strip())
            .first()
        )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User associated with this verification token was not found.",
        )

    user.is_verified = True
    db.commit()
    db.refresh(user)

    return schemas.VerifyEmailResponse(
        message="Email successfully verified. You may now log in.",
        email=user.email,
        is_verified=True,
    )


@router.post(
    "/token",
    response_model=schemas.Token,
    summary="Authenticate student and obtain JWT",
    description="Verifies credentials, ensures the email is verified, and returns a signed JWT access token.",
)
@router.post(
    "/login",
    response_model=schemas.Token,
    include_in_schema=False,
)
def login_student(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Authenticate user with OAuth2 password flow, enforcing email verification and owner privileges."""
    if not form_data.username or not form_data.username.strip() or not form_data.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    raw_username = form_data.username.strip()
    normalized = raw_username.lower()

    user = (
        db.query(models.User)
        .filter(func.lower(func.trim(models.User.username)) == normalized)
        .first()
        or db.query(models.User)
        .filter(func.lower(func.trim(models.User.email)) == normalized)
        .first()
        or db.query(models.User)
        .filter(models.User.username == raw_username)
        .first()
        or db.query(models.User)
        .filter(models.User.email == raw_username)
        .first()
    )

    if not user:
        user = (
            db.query(models.User)
            .filter(
                (func.lower(models.User.username) == normalized)
                | (func.lower(models.User.email) == normalized)
            )
            .first()
        )

    if not user or not (
        auth_utils.verify_password(form_data.password, user.hashed_password)
        or auth_utils.verify_password(form_data.password.strip(), user.hashed_password)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Dynamic Owner Privileges check for platform owner accounts
    is_owner = (
        auth_utils.is_owner_user(user)
        or auth_utils.is_owner_identity(normalized)
        or auth_utils.is_owner_identity(raw_username)
        or (user.email and auth_utils.is_owner_identity(user.email))
        or (user.username and auth_utils.is_owner_identity(user.username))
        or user.role == "owner"
        or normalized == "obumaebema@gmail.com"
        or normalized == "obumaniebisu"
    )

    if is_owner:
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

    if not user.is_verified and not user.is_admin and user.role not in ["owner", "admin", "cofounder"] and not is_owner:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email is not verified. Please verify your email before logging in.",
        )

    final_role = "owner" if is_owner else (user.role or "student")
    final_is_admin = True if is_owner else bool(user.is_admin)

    access_token = auth_utils.create_access_token(
        data={
            "sub": user.email or user.username,
            "email": user.email,
            "username": user.username,
            "role": final_role,
            "is_admin": final_is_admin,
        },
        expires_delta=timedelta(days=30),
    )

    return schemas.Token(
        access_token=access_token,
        token_type="bearer",
        role=final_role,
        is_admin=final_is_admin,
        username=user.username,
        email=user.email,
    )


@router.post(
    "/forgot-password",
    response_model=schemas.ForgotPasswordResponse,
    summary="Request password reset token",
    description="Generates a 1-hour password reset token for registered student emails.",
)
def forgot_password(
    payload: schemas.ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    """Generate a 1-hour password reset token for valid registered user."""
    clean_email = payload.email.lower().strip()
    user = (
        db.query(models.User)
        .filter(func.lower(models.User.email) == clean_email)
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with this email address.",
        )

    reset_token = auth_utils.create_password_reset_token(user.email)

    return schemas.ForgotPasswordResponse(
        message="Password reset token generated. Use /reset-password with this token to update your password.",
        reset_token=reset_token,
    )


@router.post(
    "/reset-password",
    response_model=schemas.ResetPasswordResponse,
    summary="Reset student password with token",
    description="Validates a 1-hour reset token and updates the user's password in the database.",
)
def reset_password(
    payload: schemas.ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    """Validate 1-hour reset token and update user's hashed password."""
    if not payload.new_password or len(payload.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 6 characters.",
        )

    email = auth_utils.verify_password_reset_token(payload.token)

    user = (
        db.query(models.User)
        .filter(func.lower(models.User.email) == email.lower())
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User associated with this reset token was not found.",
        )

    user.hashed_password = auth_utils.get_password_hash(payload.new_password)
    db.commit()
    db.refresh(user)

    return schemas.ResetPasswordResponse(
        message="Password has been reset successfully. You can now log in with your new password.",
    )


@router.get(
    "/learning/tracks",
    response_model=List[schemas.LearningTrackOut],
    summary="Get protected vocational learning tracks",
    description="Protected route requiring valid student JWT Bearer token, returning all configured vocational tracks.",
)
def get_learning_tracks(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    """Return all vocational tracks for authenticated students."""
    tracks = (
        db.query(models.VocationalSkill)
        .order_by(models.VocationalSkill.id)
        .all()
    )
    response_list = []
    for track in tracks:
        total_weeks = 12 if track.curriculum_matrices else 0
        response_list.append(
            schemas.LearningTrackOut(
                id=track.id,
                title=track.title,
                category=track.category,
                bayelsa_focus=track.bayelsa_focus,
                total_chapters=len(track.chapters),
                total_weeks=total_weeks,
            )
        )
    return response_list


@router.get(
    "/users/me",
    response_model=schemas.UserOut,
    summary="Get authenticated user profile and permissions",
    description="Returns the profile, role, and administrative flags of the authenticated user.",
)
@router.get(
    "/auth/me",
    response_model=schemas.UserOut,
    summary="Get authenticated user profile and permissions",
    description="Returns the profile, role, and administrative flags of the authenticated user.",
)
@router.get(
    "/me",
    response_model=schemas.UserOut,
    include_in_schema=False,
)
def get_current_user_profile(
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Retrieve profile and permissions for currently authenticated user."""
    if (
        auth_utils.is_owner_user(current_user)
        or auth_utils.is_owner_identity(current_user.email)
        or auth_utils.is_owner_identity(current_user.username)
    ):
        current_user.role = "owner"
        current_user.is_admin = True
        current_user.is_verified = True
    return current_user
