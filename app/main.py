import asyncio
import hashlib
import hmac
import json
import os
import io
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
import shutil
from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks, Request, Header, Form, UploadFile, File
from fastapi.responses import HTMLResponse, StreamingResponse, FileResponse, PlainTextResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.routing import APIRoute
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import jwt
from pydantic import BaseModel, Field
from fastapi.templating import Jinja2Templates
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import Column, Integer, Boolean, String, ForeignKey, DateTime, UniqueConstraint, text
from sqlalchemy.orm import Session, relationship
from sqlalchemy.sql import func
from typing import List, Optional
from uuid import uuid4
import logging
from app import models, schemas, auth, database, storage, notifications
from app.routers import messages as messages_router
from app.routers import progress as progress_router
from app.routers import chat as chat_router
from app.routers import catering as catering_router
from app.routers import barbing as barbing_router
from app.routers import tailoring as tailoring_router
from app.routers import solar as solar_router
from app.routers import analytics as analytics_router
from app.routers import mentor_reviews as mentor_reviews_router
from app.routers import portfolio as portfolio_router
from app.routers import chapters as chapters_router
from app.ai_service import evaluate_submission, generate_skill_roadmap, generate_4week_curriculum
from app.certificates import email_certificate, generate_skill_certificate, generate_student_certificate
from app.payments import initialize_payment, paystack_verify_transaction, cleva_verify_transaction
from app.weather_service import fetch_bayelsa_weather

load_dotenv()


# Tracks whether the background DB schema init has completed successfully.
_db_ready: bool = False
_ROADMAP_SEED_DELAY_SECONDS: int = max(
    0,
    int(os.getenv("ROADMAP_SEED_DELAY_SECONDS", "120")),
)
_DELAYED_12WEEK_TRACKS = [
    {"title": "Marine Engine Repair", "category": "Technical"},
    {"title": "Aquaculture", "category": "Agriculture"},
    {"title": "Welding", "category": "Technical"},
    {"title": "Sustainable Aquaculture & Fish Farming", "category": "Agriculture"},
    {"title": "Welding & Industrial Fabrications", "category": "Technical"},
    {"title": "Plumbing & Irrigation Systems", "category": "Technical"},
    {"title": "Fashion Design & Garment Production", "category": "Creative"},
]


async def _init_database_background() -> None:
    """Initialize DB schema in a thread pool so the event loop is never blocked.

    Sets the module-level ``_db_ready`` flag to ``True`` on success so that the
    ``/ready`` readiness probe can report accurate status.
    """
    global _db_ready
    loop = asyncio.get_event_loop()
    try:
        await loop.run_in_executor(
            None, lambda: database.Base.metadata.create_all(bind=database.get_engine())
        )
        _db_ready = True
        logger.info("[STARTUP-BG] Database schema ensured via create_all")
        print("[STARTUP-BG] Database initialization complete")
    except Exception as e:  # pragma: no cover
        print(
            f"[STARTUP-BG-WARNING] Database initialization failed: {e}. "
            "The application is running but DB-dependent endpoints will return errors "
            "until the database is reachable. Check DATABASE_URL and network connectivity."
        )
        logger.warning(
            "Background DB init failed — app is live but DB-dependent routes will error: %s", e
        )


def _seed_12week_tracks_sync() -> None:
    """Upsert VocationalSkill tracks used by the static 12-week roadmaps."""
    db = database.get_session()
    try:
        created = 0
        for track in _DELAYED_12WEEK_TRACKS:
            existing = (
                db.query(models.VocationalSkill)
                .filter(models.VocationalSkill.title == track["title"])
                .first()
            )
            if existing:
                continue
            db.add(
                models.VocationalSkill(
                    title=track["title"],
                    category=track["category"],
                    bayelsa_focus=True,
                )
            )
            created += 1
        db.commit()
        logger.info("[STARTUP-BG] Delayed 12-week track seeding complete (created=%s)", created)
    except SQLAlchemyError:
        db.rollback()
        raise
    finally:
        db.close()


async def _seed_twelve_week_tracks_after_delay(delay_seconds: int = _ROADMAP_SEED_DELAY_SECONDS) -> None:
    """Wait for app liveness, then seed 12-week track rows in the background."""
    try:
        await asyncio.sleep(delay_seconds)
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, _seed_12week_tracks_sync)
    except SQLAlchemyError:  # pragma: no cover
        logger.exception("Delayed 12-week track seeding failed")


def _print_registered_routes(app_instance: FastAPI) -> None:
    """Print every registered route at startup for deployment debugging."""
    print("[STARTUP] Registered routes:")
    logger.info("[STARTUP] Registered routes:")
    for route in sorted(app_instance.routes, key=lambda r: r.path):
        methods = sorted(route.methods) if isinstance(route, APIRoute) and route.methods else []
        methods_text = ",".join(methods) if methods else "N/A"
        route_line = f"[ROUTE] {methods_text} {route.path} -> {route.name}"
        print(route_line)
        logger.info(route_line)


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    print("[STARTUP] FastAPI lifespan startup beginning...")
    _print_registered_routes(app_instance)
    # Defer heavy DB work so the app starts accepting requests immediately.
    # The health probe must respond before create_all finishes on a cold DB.
    asyncio.create_task(_init_database_background())
    # Delay 12-week track seed so startup remains fast on constrained Azure plans.
    asyncio.create_task(_seed_twelve_week_tracks_after_delay())
    print("[STARTUP] App ready — DB schema init running in background")
    try:
        yield
    finally:
        print("[SHUTDOWN] FastAPI lifespan shutdown complete")


app = FastAPI(title="EduMinds API", lifespan=lifespan)

logger = logging.getLogger(__name__)


@app.get("/health")
def health_check():
    """
    Liveness probe — returns immediately without touching the database.
    Azure App Service uses this route to determine whether the container is alive.
    """
    return PlainTextResponse("OK")


templates = Jinja2Templates(directory="templates")

oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="api/v1/token", auto_error=False)

BOOTSTRAP_ADMIN_USERNAME = "obumaniebisu"


class Enrollment(database.Base):
    __tablename__ = "enrollments"
    __table_args__ = (UniqueConstraint("user_id", "course_id", name="uq_enrollment_user_course"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    progress_percentage = Column(Integer, default=0, nullable=False)
    completed = Column(Boolean, default=False, nullable=False)
    certificate_uuid = Column(String(64), unique=True, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship("User")
    course = relationship("Skill")


class CourseCreateRequest(BaseModel):
    name: str
    description: Optional[str] = None
    is_free: bool = True
    is_featured: bool = False
    price_ngn: float = 0.0
    price_usd: float = 0.0


class EnrollmentProgressUpdateRequest(BaseModel):
    progress_percentage: int = Field(ge=0, le=100)


def _apply_enrollment_completion_gate(enrollment: Enrollment) -> None:
    if enrollment.progress_percentage >= 100:
        enrollment.progress_percentage = 100
        enrollment.completed = True
        if not enrollment.certificate_uuid:
            enrollment.certificate_uuid = str(uuid4())
    else:
        enrollment.completed = False

async def get_current_user_optional(token: Optional[str] = Depends(oauth2_scheme_optional), db: Session = Depends(database.get_db)):
    if not token:
        return None
    try:
        return await auth.get_current_user(token=token, db=db)
    except HTTPException:
        return None

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://happy-mushroom-072277610.7.azurestaticapps.net",
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(messages_router.router)
app.include_router(progress_router.router)
app.include_router(chat_router.router)
app.include_router(catering_router.router)
app.include_router(barbing_router.router)
app.include_router(tailoring_router.router)
app.include_router(solar_router.router)
app.include_router(analytics_router.router)
app.include_router(mentor_reviews_router.router)
app.include_router(portfolio_router.router)
app.include_router(chapters_router.router)


@app.get("/ready")
def readiness_check():
    """
    Readiness probe — reports whether background DB initialisation has completed.

    Returns HTTP 200 with ``{"ready": true}`` once the database schema is set up,
    or HTTP 503 with ``{"ready": false}`` while initialisation is still in progress.
    Use this endpoint in monitoring dashboards to confirm the app is fully
    operational before sending production traffic.
    """
    if _db_ready:
        return {"ready": True}
    from fastapi.responses import JSONResponse
    return JSONResponse(status_code=503, content={"ready": False, "detail": "Database initialization in progress"})


@app.get("/health/details")
def health_check_details():
    """
    Detailed health probe.

    Checks:
    - api:      The application process is running and accepting requests.
    - database: A live round-trip SELECT 1 succeeds against Azure PostgreSQL.
    - ssl:      The database URL is configured to enforce SSL (sslmode=require).

    HTTP 200 is returned in all cases so monitoring tools can always read the
    payload; inspect the individual ``status`` fields to determine degradation.
    """
    db_ok = False
    db_error: Optional[str] = None

    # Confirm SSL by inspecting the connect_args actually wired to the engine.
    engine = database.get_engine()
    engine_connect_args = engine.dialect.create_connect_args(engine.url)[1] if hasattr(engine.dialect, "create_connect_args") else {}
    ssl_active = engine_connect_args.get("sslmode") == "require"

    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception as exc:
        db_error = "Database ping failed"
        logger.warning("Health check – database ping failed: %s", exc)

    return {
        "api": {"status": "ok"},
        "database": {
            "status": "ok" if db_ok else "error",
            **({"error": db_error} if db_error else {}),
        },
        "ssl": {
            "status": "active" if ssl_active else "inactive",
            "note": "sslmode=require enforced for Azure PostgreSQL" if ssl_active else "SSL not required for this database backend",
        },
    }


@app.get("/", response_class=HTMLResponse)
def landing_page(request: Request, db: Session = Depends(database.get_db)):
    skills = db.query(models.Skill).order_by(models.Skill.is_featured.desc(), models.Skill.is_free.desc(), models.Skill.name.asc()).all()
    return templates.TemplateResponse("index.html", {"request": request, "skills": skills})

def _evaluate_video_submission_background(submission_id: int, video_url: str, user_lang: str = "en"):
    db = database.get_session()
    try:
        submission = db.query(models.VideoSubmission).filter(models.VideoSubmission.id == submission_id).first()
        if not submission:
            return

        results = evaluate_submission(video_url, user_lang)
        submission.ai_score = results.get("ai_score")
        submission.ai_feedback = results.get("ai_feedback")

        status = results.get("status")
        if status in ["approved", "rejected", "pending"]:
            submission.status = status
        elif results.get("ai_approved") is True:
            submission.status = "approved"
        elif results.get("ai_approved") is False:
            submission.status = "rejected"

        db.commit()
    finally:
        db.close()


@app.post("/api/v1/register", response_model=schemas.UserOut)
def register_user(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    try:
        hashed_pwd = auth.get_password_hash(user.password)
    except Exception as e:
        print(f"[REGISTRATION-ERROR]: {str(e)}")
        logger.exception("Registration password hashing failed for email %s", user.email)
        raise HTTPException(status_code=500, detail="Registration failed due to password hashing error.") from e

    new_user = models.User(username=user.username.lower().strip(), email=user.email.lower().strip(), hashed_password=hashed_pwd)
    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
    except SQLAlchemyError as exc:
        db.rollback()
        sqlite_error = getattr(exc, "orig", exc)
        print(f"[REGISTRATION-DB-ERROR]: {sqlite_error}")
        logger.exception("Registration database write failed for email %s | sqlite_error=%s", user.email, sqlite_error)
        raise HTTPException(status_code=500, detail="Registration failed due to a database write error.") from exc
    except Exception as e:
        db.rollback()
        print(f"[REGISTRATION-ERROR]: {str(e)}")
        logger.exception("Registration failed with unexpected error for email %s", user.email)
        raise HTTPException(status_code=500, detail="Registration failed due to an unexpected server error.") from e
    return new_user


@app.post("/api/v1/internal/bootstrap/promote-admin")
def bootstrap_promote_admin(
    user_id: Optional[int] = None,
    x_bootstrap_key: Optional[str] = Header(None, alias="X-Bootstrap-Key"),
    db: Session = Depends(database.get_db),
):
    bootstrap_enabled = os.getenv("BOOTSTRAP_ADMIN_ENABLED", "false").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }
    if not bootstrap_enabled:
        raise HTTPException(status_code=404, detail="Not Found")

    expected_key = os.getenv("BOOTSTRAP_ADMIN_KEY", None)
    if not expected_key:
        raise HTTPException(status_code=503, detail="Bootstrap admin key is not configured")
    if not x_bootstrap_key or not hmac.compare_digest(x_bootstrap_key, expected_key):
        raise HTTPException(status_code=403, detail="Forbidden")

    if user_id is not None:
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail=f"User id '{user_id}' not found")
    else:
        user = db.query(models.User).filter(models.User.username == BOOTSTRAP_ADMIN_USERNAME).first()
        if not user:
            raise HTTPException(status_code=404, detail=f"User '{BOOTSTRAP_ADMIN_USERNAME}' not found")

    # One-time safety lock: once promoted, refuse all future bootstrap attempts.
    if user.is_admin and user.role == "admin":
        raise HTTPException(
            status_code=410,
            detail="Bootstrap promotion already completed; endpoint is now disabled for this user",
        )

    user.is_admin = True
    user.role = "admin"
    db.commit()
    db.refresh(user)

    return {
        "message": "Bootstrap admin promotion complete",
        "user_id": user.id,
        "username": user.username,
        "role": user.role,
        "is_admin": user.is_admin,
    }


@app.post(
    "/api/v1/internal/seed",
    tags=["Internal"],
    summary="Seed vocational skill tracks",
    description="Admin-only endpoint: triggers on-demand seeding of the 12-week vocational skill tracks (Marine Engine Repair, Welding, Aquaculture, etc.).",
)
def seed_vocational_tracks(
    admin_user: models.User = Depends(auth.admin_required),
):
    """Seed VocationalSkill rows for 12-week tracks on demand."""
    try:
        _seed_12week_tracks_sync()
    except SQLAlchemyError as exc:
        logger.exception("On-demand vocational track seeding failed")
        raise HTTPException(status_code=500, detail="Seeding failed — check server logs.") from exc
    return {
        "message": "Vocational skill tracks seeded successfully.",
        "tracks": [t["title"] for t in _DELAYED_12WEEK_TRACKS],
    }


@app.post("/api/v1/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    if not form_data.username or not form_data.username.strip():
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # Normalize to lowercase so iOS auto-capitalize does not break login.
    # Use func.lower() for case-insensitive matching to handle accounts
    # that may have been registered with mixed-case email or username.
    normalized = form_data.username.lower().strip()
    user = (
        db.query(models.User).filter(func.lower(models.User.username) == normalized).first()
        or db.query(models.User).filter(func.lower(models.User.email) == normalized).first()
    )

    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    expire = datetime.now(timezone.utc) + timedelta(days=30)
    token_payload = {
        "sub": user.email,
        "username": user.username,
        "role": user.role,
        "exp": expire,
    }
    token = jwt.encode(token_payload, auth.SECRET_KEY, algorithm=auth.ALGORITHM)

    return {"access_token": token, "token_type": "bearer"}


@app.post("/api/v1/token", response_model=schemas.Token)
def token_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    return login(form_data=form_data, db=db)


def _broadcast_to_dict(broadcast: models.InstructorBroadcast, is_read: bool = False) -> dict:
    return {
        "id": broadcast.id,
        "skill_id": broadcast.skill_id,
        "title": broadcast.title,
        "content": broadcast.content,
        "video_url": broadcast.video_url,
        "created_at": broadcast.created_at.isoformat() if broadcast.created_at else None,
        "is_read": is_read,
    }


@app.post("/api/v1/admin/broadcast")
def create_broadcast(
    skill_id: int = Form(...),
    title: str = Form(...),
    content: str = Form(...),
    video_url: Optional[str] = Form(None),
    _: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    skill = db.query(models.Skill).filter(models.Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    broadcast = models.InstructorBroadcast(
        skill_id=skill_id,
        title=title,
        content=content,
        video_url=video_url or None,
    )
    db.add(broadcast)
    db.commit()
    db.refresh(broadcast)
    return _broadcast_to_dict(broadcast)


@app.post("/api/v1/admin/broadcast/{broadcast_id}/edit")
def edit_broadcast(
    broadcast_id: int,
    skill_id: int = Form(...),
    title: str = Form(...),
    content: str = Form(...),
    video_url: Optional[str] = Form(None),
    _: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    broadcast = db.query(models.InstructorBroadcast).filter(models.InstructorBroadcast.id == broadcast_id).first()
    if not broadcast:
        raise HTTPException(status_code=404, detail="Broadcast not found")

    skill = db.query(models.Skill).filter(models.Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    broadcast.skill_id = skill_id
    broadcast.title = title
    broadcast.content = content
    broadcast.video_url = video_url or None
    db.commit()
    db.refresh(broadcast)
    return _broadcast_to_dict(broadcast)


@app.post("/api/v1/admin/broadcast/{broadcast_id}/delete")
def delete_broadcast(
    broadcast_id: int,
    _: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    broadcast = db.query(models.InstructorBroadcast).filter(models.InstructorBroadcast.id == broadcast_id).first()
    if not broadcast:
        raise HTTPException(status_code=404, detail="Broadcast not found")

    db.delete(broadcast)
    db.commit()
    return {"status": "deleted", "id": broadcast_id}


@app.post("/api/v1/broadcast/{broadcast_id}/read")
def mark_broadcast_read(
    broadcast_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    broadcast = db.query(models.InstructorBroadcast).filter(models.InstructorBroadcast.id == broadcast_id).first()
    if not broadcast:
        raise HTTPException(status_code=404, detail="Broadcast not found")

    access = db.query(models.UserSkillAccess).filter(
        models.UserSkillAccess.user_id == current_user.id,
        models.UserSkillAccess.skill_id == broadcast.skill_id,
        models.UserSkillAccess.active == True,
    ).first()
    if not access and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not enrolled in this skill")

    existing = db.query(models.BroadcastReadStatus).filter(
        models.BroadcastReadStatus.broadcast_id == broadcast_id,
        models.BroadcastReadStatus.user_id == current_user.id,
    ).first()
    if existing:
        return {"status": "already_read"}

    status_row = models.BroadcastReadStatus(broadcast_id=broadcast_id, user_id=current_user.id)
    db.add(status_row)
    db.commit()
    return {"status": "read"}


@app.get("/api/v1/broadcasts")
def list_broadcasts(
    page: int = 1,
    limit: int = 10,
    unread_only: bool = False,
    sort_by: str = "newest",
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    skill_ids = [
        row.skill_id
        for row in db.query(models.UserSkillAccess).filter(
            models.UserSkillAccess.user_id == current_user.id,
            models.UserSkillAccess.active == True,
        ).all()
    ]
    if not skill_ids:
        return {"broadcasts": [], "page": page, "limit": limit, "total": 0}

    query = db.query(models.InstructorBroadcast).filter(models.InstructorBroadcast.skill_id.in_(skill_ids))
    if sort_by == "newest":
        query = query.order_by(models.InstructorBroadcast.created_at.desc(), models.InstructorBroadcast.id.desc())
    else:
        query = query.order_by(models.InstructorBroadcast.created_at.asc(), models.InstructorBroadcast.id.asc())

    broadcasts = query.all()
    broadcast_ids = [b.id for b in broadcasts]
    read_ids = set()
    if broadcast_ids:
        read_ids = {
            row.broadcast_id
            for row in db.query(models.BroadcastReadStatus).filter(
                models.BroadcastReadStatus.user_id == current_user.id,
                models.BroadcastReadStatus.broadcast_id.in_(broadcast_ids),
            ).all()
        }

    payload = [_broadcast_to_dict(item, is_read=item.id in read_ids) for item in broadcasts]
    if unread_only:
        payload = [item for item in payload if not item["is_read"]]

    start = max(0, (page - 1) * limit)
    end = start + limit
    paged = payload[start:end]
    return {"broadcasts": paged, "page": page, "limit": limit, "total": len(payload)}


@app.get("/api/v1/broadcast/{broadcast_id}/analytics")
def broadcast_analytics(
    broadcast_id: int,
    _: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    broadcast = db.query(models.InstructorBroadcast).filter(models.InstructorBroadcast.id == broadcast_id).first()
    if not broadcast:
        raise HTTPException(status_code=404, detail="Broadcast not found")

    enrolled_user_ids = {
        row.user_id
        for row in db.query(models.UserSkillAccess).filter(
            models.UserSkillAccess.skill_id == broadcast.skill_id,
            models.UserSkillAccess.active == True,
        ).all()
    }
    total_enrolled = len(enrolled_user_ids)

    if total_enrolled == 0:
        return {"total_enrolled": 0, "total_reads": 0, "read_rate": 0}

    reads = db.query(models.BroadcastReadStatus).filter(
        models.BroadcastReadStatus.broadcast_id == broadcast_id,
        models.BroadcastReadStatus.user_id.in_(list(enrolled_user_ids)),
    ).all()
    total_reads = len({row.user_id for row in reads})
    read_rate = round((total_reads / total_enrolled) * 100, 1)
    return {
        "total_enrolled": total_enrolled,
        "total_reads": total_reads,
        "read_rate": read_rate,
    }


@app.post("/api/v1/courses", status_code=201)
def create_course(
    payload: CourseCreateRequest,
    admin_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    existing = db.query(models.Skill).filter(models.Skill.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=409, detail="Course already exists")

    course = models.Skill(
        name=payload.name,
        description=payload.description,
        is_free=payload.is_free,
        is_featured=payload.is_featured,
        price_ngn=payload.price_ngn,
        price_usd=payload.price_usd,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return {
        "id": course.id,
        "name": course.name,
        "description": course.description,
        "is_free": course.is_free,
        "is_featured": course.is_featured,
        "price_ngn": course.price_ngn,
        "price_usd": course.price_usd,
        "created_by": admin_user.username,
    }


@app.put("/api/v1/admin/courses/{course_id}/pricing")
def update_course_pricing(
    course_id: int,
    price_ngn: float,
    price_usd: float,
    current_admin: models.User = Depends(auth.admin_required),
):
    return {
        "status": "success",
        "course_id": course_id,
        "new_prices": {"ngn": price_ngn, "usd": price_usd},
    }


@app.post("/api/v1/courses/{course_id}/enroll")
def enroll_in_course(
    course_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    course = db.query(models.Skill).filter(models.Skill.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    enrollment = db.query(Enrollment).filter(
        Enrollment.user_id == current_user.id,
        Enrollment.course_id == course_id,
    ).first()
    if enrollment:
        return {
            "enrollment_id": enrollment.id,
            "course_id": course_id,
            "progress_percentage": enrollment.progress_percentage,
            "completed": enrollment.completed,
            "certificate_uuid": enrollment.certificate_uuid,
            "message": "Already enrolled",
        }

    enrollment = Enrollment(user_id=current_user.id, course_id=course_id)
    _apply_enrollment_completion_gate(enrollment)
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)

    return {
        "enrollment_id": enrollment.id,
        "course_id": course_id,
        "progress_percentage": enrollment.progress_percentage,
        "completed": enrollment.completed,
        "certificate_uuid": enrollment.certificate_uuid,
        "message": "Enrolled successfully",
    }


@app.put("/api/v1/courses/{course_id}/progress")
def update_course_progress(
    course_id: int,
    payload: EnrollmentProgressUpdateRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    enrollment = db.query(Enrollment).filter(
        Enrollment.user_id == current_user.id,
        Enrollment.course_id == course_id,
    ).first()
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")

    enrollment.progress_percentage = payload.progress_percentage
    _apply_enrollment_completion_gate(enrollment)
    db.commit()
    db.refresh(enrollment)

    return {
        "enrollment_id": enrollment.id,
        "course_id": enrollment.course_id,
        "progress_percentage": enrollment.progress_percentage,
        "completed": enrollment.completed,
        "certificate_uuid": enrollment.certificate_uuid,
    }


@app.get("/api/v1/my-certificates")
def get_my_certificates(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    earned = db.query(Enrollment).filter(
        Enrollment.user_id == current_user.id,
        Enrollment.completed == True,
        Enrollment.certificate_uuid.isnot(None),
    ).all()

    return [
        {
            "certificate_uuid": row.certificate_uuid,
            "course_id": row.course_id,
            "course_name": row.course.name if row.course else None,
            "progress_percentage": row.progress_percentage,
            "completed": row.completed,
        }
        for row in earned
    ]

@app.post("/api/v1/uploads/generate-url", response_model=schemas.UploadURLResponse)
def generate_upload_url(
    payload: schemas.UploadURLRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    # Validate the skill exists
    skill = db.query(models.Skill).filter(models.Skill.id == payload.skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    # Build blob path using skill and uuid to avoid collisions
    clean_name = payload.file_name.replace(' ', '_')
    blob_name = f"skills/{payload.skill_id}/{uuid4().hex}_{clean_name}"

    upload_url = storage.generate_upload_sas(blob_name, expiry_minutes=30)

    return schemas.UploadURLResponse(
        skill_id=payload.skill_id,
        blob_name=blob_name,
        upload_url=upload_url,
        container_name=storage.CONTAINER_NAME,
    )


UPLOADS_DIR = os.path.abspath(
    os.getenv("EDUMINDS_UPLOADS_DIR", os.path.join(os.path.dirname(__file__), "..", "uploads"))
)
os.makedirs(UPLOADS_DIR, exist_ok=True)

ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov"}
MAX_UPLOAD_BYTES = 200 * 1024 * 1024  # 200 MB

# ── Track-specific feedback banks for the AI analysis mockup ─────────────────

_TRACK_FEEDBACK: dict = {
    "solar": [
        ("Great panel alignment and cable management — your tilting angle maximises energy harvest. "
         "Ensure all wire terminations use heat-shrink insulation to prevent corrosion in humid Bayelsa weather."),
        ("Excellent grounding technique and charge-controller wiring. "
         "Focus on tightening your MC4 connector crimps; a loose connection under load can arc and cause fire."),
        ("Your battery bank wiring is clean and symmetrical. "
         "Next step: practice calculating the correct fuse rating for each sub-circuit to meet IEC 62109 standards."),
    ],
    "barbing": [
        ("Outstanding fade transition and clean edge-up lines — your razor control is world-class. "
         "Work on blending your mid-skin fade seamlessly; consistent guard changes are the hallmark of a master barber."),
        ("Excellent client consultation and scalp preparation technique. "
         "Focus on your scissor-over-comb rhythm on the top section — even tension produces uniform length throughout."),
        ("Your taper on the neckline is precise and professional. "
         "Practice your beard shaping technique next — symmetrical cheek lines and a crisp jaw outline elevate any style."),
    ],
    "tailoring": [
        ("Your seam allowances are consistent and your stitching lines are perfectly straight — a sign of real discipline. "
         "Work on your pattern-matching at the seams; aligned prints are the difference between amateur and couture work."),
        ("Excellent fabric cutting precision and grain-line alignment. "
         "Focus on your finishing techniques — French seams and flat-felled edges extend garment life and add a luxury feel."),
        ("Your hand-stitching on the hem is neat and almost invisible — outstanding craftsmanship. "
         "Practice your dart placement next; accurate darts create the professional fit that separates a good tailor from a great one."),
    ],
}

_DEFAULT_FEEDBACK = (
    "Your practical submission demonstrates a solid foundational understanding. "
    "Focus on refining your technique, double-checking safety protocols, and maintaining consistent quality "
    "throughout the entire task — these are the hallmarks of a world-class tradesperson."
)


def analyze_practical_video(video_path: str, track: str) -> dict:
    """
    Mock AI analysis of a practical-skills video submission.

    Returns a dict with:
      - score (int 0–100)
      - feedback (str)  — world-class-instructor language
      - status ("Passed" | "Needs Review")
    """
    # Derive a deterministic but varied score from the file path so repeated
    # calls on the same file always return the same result (idempotent mock).
    digest = int(hashlib.sha256(video_path.encode()).hexdigest(), 16)

    # Map digest to a score in the realistic 55–97 range
    score = 55 + (digest % 43)

    # Pick feedback from the track bank (or fall back to generic).
    # Match by exact key first, then by substring so full titles like
    # "Professional Barbing" resolve to the "barbing" feedback bank.
    # Keys are checked longest-first to prevent short keys matching prematurely.
    normalised_track = track.lower().strip()
    bank = _TRACK_FEEDBACK.get(normalised_track)
    if bank is None:
        for key in sorted(_TRACK_FEEDBACK, key=len, reverse=True):
            if key in normalised_track:
                bank = _TRACK_FEEDBACK[key]
                break
    if bank:
        feedback = bank[digest % len(bank)]
    else:
        feedback = _DEFAULT_FEEDBACK

    status = "Passed" if score >= 70 else "Needs Review"

    logger.info(
        "analyze_practical_video | path=%s track=%s score=%d status=%s",
        video_path, track, score, status,
    )
    return {"score": score, "feedback": feedback, "status": status}


@app.post("/api/v1/upload-video")
async def upload_video(
    file: UploadFile = File(...),
    track: str = Form(default="general"),
    current_user: models.User = Depends(auth.get_current_user),
):
    """Receive a practical video upload, save it, and run AI analysis."""
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_VIDEO_EXTENSIONS)}",
        )

    safe_filename = f"{uuid4().hex}{ext}"
    dest_path = os.path.join(UPLOADS_DIR, safe_filename)

    try:
        with open(dest_path, "wb") as out_file:
            bytes_written = 0
            chunk_size = 1024 * 1024  # 1 MB chunks
            while True:
                chunk = await file.read(chunk_size)
                if not chunk:
                    break
                bytes_written += len(chunk)
                if bytes_written > MAX_UPLOAD_BYTES:
                    out_file.close()
                    os.remove(dest_path)
                    raise HTTPException(
                        status_code=413,
                        detail=f"File exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit.",
                    )
                out_file.write(chunk)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Video upload failed for user %s", current_user.id)
        raise HTTPException(status_code=500, detail="Video upload failed. Please try again.") from exc
    finally:
        await file.close()

    # Trigger AI analysis immediately after a successful upload
    ai_result = analyze_practical_video(dest_path, track)

    logger.info(
        "Video uploaded and analyzed: %s by user %s | score=%s status=%s",
        safe_filename, current_user.id, ai_result["score"], ai_result["status"],
    )
    return {
        "filename": safe_filename,
        "original_filename": file.filename,
        "message": "Video uploaded successfully.",
        "ai_analysis": ai_result,
    }


@app.get("/api/v1/users/me", response_model=schemas.UserOut)
def get_my_profile(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

@app.put("/api/v1/users/me", response_model=schemas.UserOut)
def update_profile(update_data: schemas.UserUpdate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    if update_data.password:
        current_user.hashed_password = auth.get_password_hash(update_data.password)
    if update_data.email:
        current_user.email = update_data.email
    if update_data.username:
        current_user.username = update_data.username
    db.commit()
    db.refresh(current_user)
    return current_user

@app.post("/api/v1/video-submissions", response_model=schemas.VideoSubmissionOut)
def create_video_submission(
    submission: schemas.VideoSubmissionCreate,
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    # Validate skill
    skill = db.query(models.Skill).filter(models.Skill.id == submission.skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    # Validate lesson
    lesson = db.query(models.Lesson).filter(models.Lesson.id == submission.lesson_id, models.Lesson.skill_id == submission.skill_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found for this skill")

    video_submission = models.VideoSubmission(
        user_id=current_user.id,
        skill_id=submission.skill_id,
        lesson_id=submission.lesson_id,
        blob_name=submission.blob_name,
        video_url=submission.video_url,
        preferred_language=submission.preferred_language or "en",
        status="pending"
    )
    db.add(video_submission)
    db.commit()
    db.refresh(video_submission)

    background_tasks.add_task(
        _evaluate_video_submission_background,
        submission_id=video_submission.id,
        video_url=video_submission.video_url,
        user_lang=video_submission.preferred_language or "en"
    )

    return video_submission

@app.get("/api/v1/video-submissions", response_model=List[schemas.VideoSubmissionOut])
def list_video_submissions(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    return db.query(models.VideoSubmission).filter(models.VideoSubmission.user_id == current_user.id).all()


@app.get("/api/v1/video-submissions/{submission_id}/stream")
def stream_video_submission(
    submission_id: int,
    range_header: Optional[str] = Header(None, alias="Range"),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    submission = db.query(models.VideoSubmission).filter(models.VideoSubmission.id == submission_id, models.VideoSubmission.user_id == current_user.id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")

    blob_client = storage.blob_service_client.get_blob_client(container=storage.CONTAINER_NAME, blob=submission.blob_name)
    props = blob_client.get_blob_properties()
    total_size = props.size

    if range_header:
        try:
            units, payload = range_header.split("=", 1)
            if units.strip().lower() != "bytes":
                raise ValueError("Only bytes range supported")
            start_str, end_str = payload.split("-")
            start = int(start_str) if start_str else 0
            end = int(end_str) if end_str else total_size - 1
            if end >= total_size:
                end = total_size - 1
            if start > end or start >= total_size:
                raise HTTPException(status_code=416, detail="Range not satisfiable")
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid Range header")

        length = end - start + 1
        stream = blob_client.download_blob(offset=start, length=length).chunks()
        headers = {
            "Content-Range": f"bytes {start}-{end}/{total_size}",
            "Accept-Ranges": "bytes",
            "Content-Length": str(length),
            "Cache-Control": "no-cache"
        }
        return StreamingResponse(stream, status_code=206, headers=headers, media_type="video/mp4")

    stream = blob_client.download_blob().chunks()
    headers = {
        "Accept-Ranges": "bytes",
        "Content-Length": str(total_size),
        "Cache-Control": "no-cache"
    }
    return StreamingResponse(stream, status_code=200, headers=headers, media_type="video/mp4")


@app.post("/api/v1/payments/initialize", response_model=schemas.PaymentInitializeResponse, summary="Initialize payment and return checkout_url")
def initialize_payment_route(
    payload: schemas.TransactionCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    skill = db.query(models.Skill).filter(models.Skill.id == payload.skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    currency = payload.currency.upper()
    reference_id = f"{current_user.id}-{payload.skill_id}-{uuid4().hex}"
    processor = "cleva" if currency == "USD" else "paystack"

    transaction = models.Transaction(
        user_id=current_user.id,
        skill_id=payload.skill_id,
        amount=payload.amount,
        currency=currency,
        reference=reference_id,
        status="pending",
        provider=processor,
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    payment_result = initialize_payment(
        email=current_user.email,
        amount=payload.amount,
        currency=currency,
        reference=reference_id,
        callback_url="",
    )

    if not payment_result.get("checkout_url"):
        raise HTTPException(status_code=500, detail="Could not obtain checkout URL")

    return {
        "checkout_url": payment_result.get("checkout_url"),
        "reference_id": payment_result.get("reference_id"),
        "transaction_id": transaction.id,
    }


@app.post("/api/v1/payments/webhook")
def payments_webhook(
    payload: dict,
    db: Session = Depends(database.get_db),
):
    reference = payload.get("reference")
    provider = payload.get("provider")

    if not reference or not provider:
        raise HTTPException(status_code=400, detail="reference and provider are required")

    transaction = db.query(models.Transaction).filter(models.Transaction.reference == reference).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    verified = False
    if provider == "paystack":
        verify_data = paystack_verify_transaction(reference)
        status_value = verify_data.get("data", {}).get("status")
        verified = status_value == "success"
    elif provider == "cleva":
        verify_data = cleva_verify_transaction(reference)
        verified = verify_data.get("verified") is True
    else:
        raise HTTPException(status_code=400, detail="Unsupported provider")

    if verified:
        transaction.status = "completed"

        access = db.query(models.UserSkillAccess).filter(
            models.UserSkillAccess.user_id == transaction.user_id,
            models.UserSkillAccess.skill_id == transaction.skill_id,
        ).first()
        if not access:
            access = models.UserSkillAccess(user_id=transaction.user_id, skill_id=transaction.skill_id, active=True)
            db.add(access)
    else:
        transaction.status = "pending"

    db.commit()

    return {"status": transaction.status, "verified": verified}


@app.put("/api/v1/admin/video-submissions/{submission_id}/status", response_model=schemas.VideoSubmissionOut)
def update_video_submission_status(
    submission_id: int,
    payload: schemas.VideoSubmissionStatusUpdate,
    admin_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db)
):
    submission = db.query(models.VideoSubmission).filter(models.VideoSubmission.id == submission_id).first()
    if not submission:   
        raise HTTPException(status_code=404, detail="Submission not found")
    if payload.status not in ["approved", "rejected", "pending"]:
        raise HTTPException(status_code=400, detail="Status must be 'approved', 'rejected', or 'pending'")

    submission.status = payload.status
    db.commit()
    db.refresh(submission)

    # Send notification email to user
    user = db.query(models.User).filter(models.User.id == submission.user_id).first()
    skill = db.query(models.Skill).filter(models.Skill.id == submission.skill_id).first()
    lesson = db.query(models.Lesson).filter(models.Lesson.id == submission.lesson_id).first()
    if user and skill and lesson:
        notifications.send_submission_status_email(
            user_email=user.email,
            submission_id=submission.id,
            status=payload.status,
            skill_name=skill.name,
            lesson_title=lesson.title,
        )

        if payload.status == "approved":
            try:
                email_certificate(
                    user_email=user.email,
                    user_full_name=user.username,
                    skill_name=skill.name,
                    submission_id=submission.id,
                )
            except Exception as e:
                print(f"Certificate email sending failed: {e}")

    return submission


@app.get("/api/v1/skills/{skill_id}/progress", response_model=schemas.SkillProgress)
def get_skill_progress(skill_id: int, admin_user: models.User = Depends(auth.admin_required), db: Session = Depends(database.get_db)):
    skill = db.query(models.Skill).filter(models.Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    lessons = db.query(models.Lesson).filter(models.Lesson.skill_id == skill_id).all()
    progress_items = []

    for lesson in lessons:
        subs = db.query(models.VideoSubmission).filter(models.VideoSubmission.lesson_id == lesson.id)
        total = subs.count()
        approved = subs.filter(models.VideoSubmission.status == "approved").count()
        rejected = subs.filter(models.VideoSubmission.status == "rejected").count()
        pending = subs.filter(models.VideoSubmission.status == "pending").count()

        progress_items.append(schemas.LessonProgress(
            lesson_id=lesson.id,
            lesson_title=lesson.title,
            total_submissions=total,
            approved=approved,
            pending=pending,
            rejected=rejected,
        ))

    return schemas.SkillProgress(skill_id=skill.id, skill_name=skill.name, lessons=progress_items)


@app.get("/api/v1/users/me/progress", response_model=List[schemas.LessonProgress])
def get_user_progress(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    submissions = db.query(models.VideoSubmission).filter(models.VideoSubmission.user_id == current_user.id).all()
    lessons_by_id = {lesson.id: lesson for lesson in db.query(models.Lesson).all()}

    stats = {}
    for submission in submissions:
        l = lessons_by_id.get(submission.lesson_id)
        if not l:
            continue
        key = (submission.lesson_id, l.title)
        if key not in stats:
            stats[key] = {"total": 0, "approved": 0, "rejected": 0, "pending": 0}

        stats[key]["total"] += 1
        stats[key][submission.status] += 1

    return [
        schemas.LessonProgress(
            lesson_id=lesson_id,
            lesson_title=lesson_title,
            total_submissions=value["total"],
            approved=value["approved"],
            pending=value["pending"],
            rejected=value["rejected"],
        )
        for (lesson_id, lesson_title), value in stats.items()
    ]


@app.get("/dashboard", response_class=HTMLResponse)
def dashboard(request: Request, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    # Serve the mobile-first student dashboard
    return templates.TemplateResponse("student_dashboard.html", {
        "request": request,
        "user": current_user,
    })


@app.get("/upload-practical", response_class=HTMLResponse)
def upload_practical_page(
    request: Request,
    current_user: models.User = Depends(auth.get_current_user),
):
    """Serve the practical video upload page."""
    return templates.TemplateResponse("upload_practical.html", {
        "request": request,
        "user": current_user,
    })


@app.get("/my-mastery", response_class=HTMLResponse)
def my_mastery_page(
    request: Request,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Serve the student portfolio / mastery page."""
    # Fetch graded skill-access records to populate the Recent Submissions list
    skill_accesses = (
        db.query(models.UserSkillAccess)
        .filter(
            models.UserSkillAccess.user_id == current_user.id,
            models.UserSkillAccess.active == True,
        )
        .order_by(models.UserSkillAccess.created_at.desc())
        .all()
    )
    return templates.TemplateResponse("my_mastery.html", {
        "request": request,
        "user": current_user,
        "skill_accesses": skill_accesses,
    })


@app.get("/skills/{skill_id}", response_class=HTMLResponse)
def skill_detail(skill_id: int, request: Request, db: Session = Depends(database.get_db), current_user: Optional[models.User] = Depends(get_current_user_optional)):
    skill = db.query(models.Skill).filter(models.Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    enrolled = False
    if current_user:
        access = db.query(models.UserSkillAccess).filter(models.UserSkillAccess.user_id == current_user.id, models.UserSkillAccess.skill_id == skill.id, models.UserSkillAccess.active == True).first()
        enrolled = bool(access)

    skill_progress = []
    if current_user:
        skill_progress = db.query(models.VideoSubmission).filter(models.VideoSubmission.user_id == current_user.id, models.VideoSubmission.skill_id == skill_id).all()

    return templates.TemplateResponse("skill_detail.html", {
        "request": request,
        "skill": skill,
        "enrolled": enrolled,
        "progress": skill_progress,
        "current_user": current_user,
    })


@app.get("/api/v1/skills/{skill_id}/enroll")
def enroll_skill(skill_id: int, request: Request, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    skill = db.query(models.Skill).filter(models.Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    # Check if already enrolled
    existing_access = db.query(models.UserSkillAccess).filter(models.UserSkillAccess.user_id == current_user.id, models.UserSkillAccess.skill_id == skill.id, models.UserSkillAccess.active == True).first()
    if existing_access:
        return templates.TemplateResponse("dashboard.html", {
            "request": request,
            "user": current_user,
            "skills": [ua.skill for ua in db.query(models.UserSkillAccess).filter(models.UserSkillAccess.user_id == current_user.id, models.UserSkillAccess.active == True).all()],
            "progress": [],
            "message": "You are already enrolled in this course.",
        })

    if skill.is_free:
        # Create access
        access = models.UserSkillAccess(user_id=current_user.id, skill_id=skill.id, active=True)
        db.add(access)
        db.commit()

        # Redirect to dashboard with success
        return templates.TemplateResponse("dashboard.html", {
            "request": request,
            "user": current_user,
            "skills": [ua.skill for ua in db.query(models.UserSkillAccess).filter(models.UserSkillAccess.user_id == current_user.id, models.UserSkillAccess.active == True).all()],
            "progress": [],
            "message": f"Successfully enrolled in {skill.name}!",
        })
    else:
        # Redirect to checkout
        return templates.TemplateResponse("checkout.html", {
            "request": request,
            "skill": skill,
            "user": current_user,
        })


@app.get("/api/v1/courses")
def api_courses(db: Session = Depends(database.get_db)):
    skills = db.query(models.Skill).order_by(models.Skill.is_featured.desc(), models.Skill.name.asc()).all()
    return [
        {
            "id": s.id,
            "name": s.name,
            "description": s.description,
            "is_free": s.is_free,
            "is_featured": s.is_featured,
            "price_ngn": s.price_ngn,
            "price_usd": s.price_usd,
        }
        for s in skills
    ]


@app.get("/api/v1/my-assignments")
def get_my_assignments(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    """Get all assignments for the current user with their status and feedback."""
    # Get all user's skill accesses (enrolled courses)
    assignments = db.query(models.UserSkillAccess).filter(
        models.UserSkillAccess.user_id == current_user.id,
        models.UserSkillAccess.active == True
    ).all()
    
    result = []
    for assignment in assignments:
        skill = assignment.skill
        result.append({
            "id": assignment.id,
            "skill_id": skill.id,
            "skill_name": skill.name,
            "status": assignment.status,  # not_started, Awaiting AI Grade, graded, needs_revision
            "ai_score": assignment.ai_score,
            "ai_feedback": assignment.ai_feedback,
            "assignment_video_url": assignment.assignment_video_url,
            "graded_at": assignment.graded_at.isoformat() if assignment.graded_at else None,
        })
    
    return result



@app.get("/api/v1/certificates/download/{user_skill_id}")
def download_certificate(
    user_skill_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    """
    Download a certificate for a completed skill.
    
    Requirements:
    - The user_skill_id must belong to the logged-in user
    - The status must be 'completed' (or 'graded') and ai_score >= 70
    """
    # Get the UserSkillAccess record
    user_skill_access = db.query(models.UserSkillAccess).filter(
        models.UserSkillAccess.id == user_skill_id,
        models.UserSkillAccess.user_id == current_user.id
    ).first()
    
    if not user_skill_access:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    # Check if the assignment is completed with passing score
    if user_skill_access.status not in ["completed", "graded"]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot download certificate. Status is '{user_skill_access.status}'. Must be completed."
        )
    
    if user_skill_access.ai_score is None or user_skill_access.ai_score < 70:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot download certificate. Score is {user_skill_access.ai_score}. Minimum required: 70%"
        )
    
    # Ensure the certificate hash is stored so public verification can validate the QR code
    if not user_skill_access.certificate_hash:
        user_skill_access.certificate_hash = uuid4().hex[:8]
        db.commit()
        db.refresh(user_skill_access)

    certificate_id = f"CERT-{user_skill_access.id}-{user_skill_access.certificate_hash}"

    # Generate the certificate PDF
    skill = user_skill_access.skill
    try:
        pdf_buffer = generate_student_certificate(
            user_name=current_user.username,
            skill_name=skill.name,
            score=user_skill_access.ai_score,
            date=user_skill_access.graded_at or datetime.now(),
            unique_id=certificate_id
        )
        
        # Return as file response
        filename = f"EduMinds_Certificate_{skill.name.replace(' ', '_')}.pdf"
        return FileResponse(
            pdf_buffer,
            media_type="application/pdf",
            filename=filename
        )
    except Exception as e:
        logger.error(f"Failed to generate certificate for user {current_user.id}, skill {skill.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate certificate")



@app.post("/api/v1/payments/paystack/initialize")
def initialize_paystack_payment(payload: dict, current_user: models.User = Depends(auth.get_current_user)):
    from app.payments import paystack_initialize_payment
    email = current_user.email
    amount = payload.get("amount_ngn")
    reference = payload.get("reference")
    if not amount or not reference:
        raise HTTPException(status_code=400, detail="amount_ngn and reference are required")
    return paystack_initialize_payment(email=email, amount_ngn=int(amount), reference=reference)


@app.get("/api/v1/payments/paystack/verify/{reference}")
def verify_paystack(reference: str, current_user: models.User = Depends(auth.get_current_user)):
    from app.payments import paystack_verify_transaction
    return paystack_verify_transaction(reference=reference)


@app.post("/api/v1/payments/stripe/checkout")
def stripe_checkout(payload: dict, current_user: models.User = Depends(auth.get_current_user)):
    from app.payments import stripe_create_checkout_session
    return stripe_create_checkout_session(
        amount_usd=float(payload.get("amount_usd", 0)),
        currency=payload.get("currency", "usd"),
        success_url=payload.get("success_url", ""),
        cancel_url=payload.get("cancel_url", ""),
    )


@app.get("/api/v1/admin/dashboard")
def admin_only_route(admin: models.User = Depends(auth.admin_required)):
    return {"message": f"Welcome, Manager {admin.username}. You have full access."}


@app.post(
    "/api/v1/architect/generate",
    response_model=schemas.SkillRoadmapResponse,
    tags=["AI Architect"],
    summary="Generate & persist a vocational skill roadmap",
    description=(
        "Uses Gemini AI (with a built-in fallback) to produce a structured, "
        "stage-by-stage learning roadmap for any vocational skill. "
        "The generated plan is saved to Azure PostgreSQL and the persisted "
        "record (including its database ``id``) is returned."
    ),
)
def generate_roadmap(payload: schemas.SkillRoadmapRequest, db: Session = Depends(database.get_db)):
    """Generate and persist an AI-produced skill learning roadmap."""
    roadmap_data = generate_skill_roadmap(payload.skill_name)

    record = models.SkillRoadmap(
        skill_name=payload.skill_name,
        roadmap=json.dumps(roadmap_data),
    )
    try:
        db.add(record)
        db.commit()
        db.refresh(record)
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Failed to save roadmap for skill '%s': %s", payload.skill_name, exc)
        raise HTTPException(status_code=500, detail="Failed to save roadmap to database.") from exc

    return schemas.SkillRoadmapResponse(
        id=record.id,
        skill_name=record.skill_name,
        roadmap=roadmap_data,
        created_at=record.created_at,
    )


BASE_ROADMAP_TEMPLATE = [
    {
        "step": 1,
        "title": "Foundation & Safety",
        "description": "Learn the core principles, safety rules, and essential tools required for the skill.",
    },
    {
        "step": 2,
        "title": "Basic Techniques",
        "description": "Practice the fundamental hands-on techniques under guided supervision.",
    },
    {
        "step": 3,
        "title": "Intermediate Projects",
        "description": "Apply your skills by completing real-world mini-projects with increasing complexity.",
    },
    {
        "step": 4,
        "title": "Advanced Mastery",
        "description": "Tackle complex scenarios, refine your craft, and meet professional standards.",
    },
    {
        "step": 5,
        "title": "Certification & Career Launch",
        "description": "Complete your EduMinds assessment, earn your certificate, and build your portfolio.",
    },
]


@app.post(
    "/api/v1/generate-roadmap",
    response_model=schemas.SkillRoadmapResponse,
    tags=["AI Roadmap"],
    summary="Generate a 5-step vocational skill roadmap",
    description=(
        "Accepts a ``skill_name`` and returns a structured 5-step learning roadmap. "
        "The plan is saved to Azure PostgreSQL so students can revisit it later."
    ),
)
def generate_roadmap_hardcoded(
    payload: schemas.SkillRoadmapRequest,
    db: Session = Depends(database.get_db),
):
    """Return a hardcoded 5-step roadmap for the given skill and persist it."""
    roadmap_data = {
        "skill_name": payload.skill_name,
        "stages": [
            {**step, "title": f"{step['title']} for {payload.skill_name}"}
            for step in BASE_ROADMAP_TEMPLATE
        ],
        "total_duration": "10 weeks",
        "certification": f"EduMinds Certified {payload.skill_name.title()} Practitioner",
    }

    record = models.SkillRoadmap(
        skill_name=payload.skill_name,
        roadmap=json.dumps(roadmap_data),
    )
    try:
        db.add(record)
        db.commit()
        db.refresh(record)
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception(
            "Failed to save roadmap for skill '%s': %s", payload.skill_name, exc
        )
        raise HTTPException(
            status_code=500, detail="Failed to save roadmap to database."
        ) from exc

    return schemas.SkillRoadmapResponse(
        id=record.id,
        skill_name=record.skill_name,
        roadmap=roadmap_data,
        created_at=record.created_at,
    )


@app.get(
    "/api/v1/weather/bayelsa",
    response_model=schemas.WeatherResponse,
    tags=["Weather & Learning"],
    summary="Yenagoa/Bayelsa weather with AI Vocational Focus",
    description=(
        "Returns the current weather conditions for Yenagoa, Bayelsa (Nigeria) "
        "together with a Gemini-generated 'Vocational Focus' tip tailored to the "
        "day's weather. Weather data is sourced from OpenWeatherMap when "
        "``OPENWEATHER_API_KEY`` is configured; a sensible mock reading is used "
        "as fallback so the endpoint always responds successfully."
    ),
)
def get_bayelsa_weather():
    """Return current weather for Yenagoa/Bayelsa and an AI vocational tip."""
    return fetch_bayelsa_weather()


@app.get(
    "/api/v1/skills",
    response_model=List[schemas.VocationalSkillOut],
    tags=["Vocational Skills"],
    summary="List vocational skills",
    description="Returns vocational tracks with optional filtering by category and/or bayelsa_focus.",
)
def list_vocational_skills(
    category: Optional[str] = None,
    bayelsa_focus: Optional[bool] = None,
    db: Session = Depends(database.get_db),
):
    """Return vocational skills, optionally filtered by category or Bayelsa focus."""
    query = db.query(models.VocationalSkill)
    if category is not None:
        query = query.filter(models.VocationalSkill.category == category)
    if bayelsa_focus is not None:
        query = query.filter(models.VocationalSkill.bayelsa_focus == bayelsa_focus)
    return query.all()


@app.post(
    "/api/v1/skills",
    response_model=schemas.VocationalSkillOut,
    status_code=201,
    tags=["Vocational Skills"],
    summary="Create a vocational skill",
    description="Add a new vocational track. Restricted to admin users.",
)
def create_vocational_skill(
    payload: schemas.VocationalSkillCreate,
    admin_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Create and persist a new vocational skill track."""
    existing = db.query(models.VocationalSkill).filter(
        models.VocationalSkill.title == payload.title
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="A vocational skill with this title already exists.")

    skill = models.VocationalSkill(
        title=payload.title,
        category=payload.category,
        bayelsa_focus=payload.bayelsa_focus,
    )
    try:
        db.add(skill)
        db.commit()
        db.refresh(skill)
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Failed to create vocational skill '%s': %s", payload.title, exc)
        raise HTTPException(status_code=500, detail="Failed to save vocational skill.") from exc
    return skill


@app.get(
    "/api/v1/curriculum/{skill_id}",
    response_model=schemas.CurriculumResponse,
    tags=["Vocational Skills"],
    summary="Get 4-week curriculum for a vocational skill",
    description=(
        "Uses AI agent logic to fetch or generate a 4-week structured curriculum for the "
        "given vocational track, including a Bayelsa Focus section with local workshops."
    ),
)
def get_curriculum(
    skill_id: int,
    db: Session = Depends(database.get_db),
):
    """Return a 4-week AI-generated curriculum for a vocational skill."""
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found.")

    curriculum = generate_4week_curriculum(
        skill_title=skill.title,
        category=skill.category,
        bayelsa_focus=skill.bayelsa_focus,
    )

    # Inject the database skill_id so the response schema is satisfied
    curriculum["skill_id"] = skill.id
    return curriculum


# ─── 12-Week Mastery Roadmap ──────────────────────────────────────────────────

# Static 12-week roadmaps for the 5 featured vocational tracks
_TWELVE_WEEK_ROADMAPS: dict = {
    "marine": {
        "weeks": [
            {"week": 1, "title": "Introduction to Marine Engines", "objectives": ["Identify outboard vs inboard engines", "Learn safety protocols"], "activities": ["Engine identification walk-around", "Safety briefing quiz"], "resource": "Marine Engine Manual Vol.1", "bayelsa_insight": "Visit Brass LGA waterfront for live engine demos"},
            {"week": 2, "title": "Engine Disassembly Basics", "objectives": ["Remove and catalogue engine components", "Identify wear patterns"], "activities": ["Guided disassembly of a practice engine", "Parts cataloguing exercise"], "resource": "Disassembly Guide PDF", "bayelsa_insight": "Okrika Marine spare-parts market, Rivers State — 2h drive from Yenagoa"},
            {"week": 3, "title": "Fuel Systems", "objectives": ["Understand carburettor operation", "Diagnose fuel flow issues"], "activities": ["Carburettor cleaning lab", "Fuel-flow pressure test"], "resource": "Fuel System Diagnostics Handbook", "bayelsa_insight": "Otuoke community boats use 40HP Yamaha outboards — practise on them"},
            {"week": 4, "title": "Ignition & Electrical Systems", "objectives": ["Test spark plugs and coils", "Read wiring diagrams"], "activities": ["Spark-plug gap measurement", "Continuity tests with multimeter"], "resource": "Marine Electrical Wiring Guide", "bayelsa_insight": "Local part suppliers in Amarata Market, Yenagoa stock NGK spark plugs"},
            {"week": 5, "title": "Cooling Systems", "objectives": ["Describe freshwater vs saltwater cooling", "Flush cooling passages"], "activities": ["Impeller replacement lab", "Thermostat testing"], "resource": "Cooling System Maintenance Guide", "bayelsa_insight": "Saltwater corrosion is common on Ijaw canoe motors — weekly flushing is essential"},
            {"week": 6, "title": "Propeller & Drive Systems", "objectives": ["Match propeller pitch to engine rating", "Diagnose cavitation"], "activities": ["Propeller pitch measurement", "Lower-unit gear oil change"], "resource": "Propeller Selection Chart", "bayelsa_insight": "Okpoama and Twon-Brass fishermen need propeller repairs weekly — a big opportunity"},
            {"week": 7, "title": "Diagnostics & Fault Tracing", "objectives": ["Use diagnostic tools", "Follow fault-tree analysis"], "activities": ["Simulated engine fault diagnosis", "Error code lookup workshop"], "resource": "Marine Diagnostics Manual", "bayelsa_insight": "NIMASA-certified workshops in Port Harcourt accept interns from Bayelsa"},
            {"week": 8, "title": "Engine Reassembly & Torque Specs", "objectives": ["Reassemble engine to spec", "Apply correct torque values"], "activities": ["Timed reassembly exercise", "Torque-wrench calibration lab"], "resource": "Engine Reassembly Checklist", "bayelsa_insight": "Agip/ENI oilfield support vessels dock at Brass Terminal — job placements available"},
            {"week": 9, "title": "Engine Tuning & Performance", "objectives": ["Adjust idle speed and timing", "Optimise fuel mixture"], "activities": ["Idle-speed tuning session", "Performance road-test on the creek"], "resource": "Performance Tuning Guide", "bayelsa_insight": "Ijaw Youth Council sponsors quarterly boat-racing events — tune for competition"},
            {"week": 10, "title": "Preventive Maintenance Schedules", "objectives": ["Create a maintenance log", "Advise clients on service intervals"], "activities": ["Develop a 6-month service plan", "Client advisory roleplay"], "resource": "Maintenance Schedule Template", "bayelsa_insight": "Fishermen in Ogbia LGA lose 30% income to preventable engine failures — you can help"},
            {"week": 11, "title": "Business Skills for Marine Mechanics", "objectives": ["Price a repair job", "Manage a repair shop workflow"], "activities": ["Costing exercise", "Simulated customer intake form"], "resource": "Small Business Basics for Artisans", "bayelsa_insight": "Bayelsa State Technical College runs a cooperative for marine mechanics — join it"},
            {"week": 12, "title": "Final Assessment & Certification Prep", "objectives": ["Pass a full engine servicing assessment", "Demonstrate fault diagnosis"], "activities": ["Timed practical exam", "Portfolio review"], "resource": "NIMASA Competency Standards", "bayelsa_insight": "NIMASA Yenagoa office awards Grade D Engineer certificates for competent mechanics"},
        ],
        "bayelsa_insights": [
            "Brass LGA has the highest density of fishing boats in Bayelsa — your primary market.",
            "Amarata Market, Yenagoa is the main hub for marine spare parts.",
            "NIMASA offers certification that unlocks oilfield support-vessel contracts.",
            "Ogbia LGA fish-farming clusters need reliable engine maintenance partnerships.",
        ],
    },
    "aquaculture": {
        "weeks": [
            {"week": 1, "title": "Introduction to Aquaculture", "objectives": ["Describe pond vs cage farming", "Identify common fish species in Bayelsa"], "activities": ["Site visit to Okolobiri Fish Farm", "Species identification quiz"], "resource": "Aquaculture Starter Guide", "bayelsa_insight": "Ogbia LGA hosts the largest freshwater fish farms in Bayelsa"},
            {"week": 2, "title": "Water Quality Management", "objectives": ["Test pH, DO, and temperature", "Interpret water-quality results"], "activities": ["Water sampling lab", "pH adjustment exercise"], "resource": "Water Quality Testing Manual", "bayelsa_insight": "Creek water in Yenagoa averages pH 6.8 — slight liming may be needed"},
            {"week": 3, "title": "Fish Nutrition & Feed Management", "objectives": ["Calculate feed conversion ratio", "Design a daily feeding schedule"], "activities": ["Feed formulation workshop", "FCR calculation exercise"], "resource": "Catfish Nutrition Handbook", "bayelsa_insight": "Coppens fish feed is sold at Agric Supply stores in Swali Market, Yenagoa"},
            {"week": 4, "title": "Pond Construction & Site Selection", "objectives": ["Select a good farm site", "Supervise basic pond construction"], "activities": ["Site assessment field trip", "Earthwork calculation exercise"], "resource": "Pond Construction Manual", "bayelsa_insight": "Bayelsa State ATASC office provides subsidised land for aquaculture projects"},
            {"week": 5, "title": "Fingerling Procurement & Stocking", "objectives": ["Source healthy fingerlings", "Calculate stocking density"], "activities": ["Fingerling quality assessment", "Stocking density calculation"], "resource": "Fingerling Sourcing Directory", "bayelsa_insight": "NASC-certified hatchery in Agenebode, Edo State is 3h from Yenagoa by road"},
            {"week": 6, "title": "Disease Prevention & Biosecurity", "objectives": ["Identify common catfish diseases", "Implement biosecurity protocols"], "activities": ["Disease symptom identification lab", "Biosecurity checklist audit"], "resource": "Fish Disease Management Guide", "bayelsa_insight": "Columnaris outbreaks are common in Ogbia creeks after heavy rain — act quickly"},
            {"week": 7, "title": "Cage & Tank Aquaculture", "objectives": ["Set up a floating cage", "Compare cage vs pond economics"], "activities": ["Cage assembly practical", "Cost-benefit analysis exercise"], "resource": "Cage Aquaculture Setup Guide", "bayelsa_insight": "Kaiama LGA river system supports cage farming — Ijaw community groups welcome partners"},
            {"week": 8, "title": "Harvest & Post-Harvest Handling", "objectives": ["Plan a harvest operation", "Apply correct post-harvest handling"], "activities": ["Mock harvest exercise", "Ice-and-transport logistics plan"], "resource": "Harvest Management Guide", "bayelsa_insight": "Swali Fish Market in Yenagoa processes over 2 tonnes of catfish per day"},
            {"week": 9, "title": "Smoking & Preservation Techniques", "objectives": ["Operate a traditional kiln smoker", "Extend shelf life to 3+ weeks"], "activities": ["Smoking technique demo", "Shelf-life testing experiment"], "resource": "Traditional Fish Smoking Manual", "bayelsa_insight": "Women's cooperatives in Okpoama smoke-process fish for export to Lagos markets"},
            {"week": 10, "title": "Marketing & Value Chain", "objectives": ["Map the Bayelsa fish value chain", "Negotiate fair prices at market"], "activities": ["Value-chain mapping workshop", "Roleplay market negotiation"], "resource": "Agricultural Marketing Basics", "bayelsa_insight": "Online platforms like TradeDepot connect Bayelsa farmers directly to buyers in Lagos"},
            {"week": 11, "title": "Record Keeping & Farm Finance", "objectives": ["Maintain a farm ledger", "Calculate profit per cycle"], "activities": ["Spreadsheet farm records exercise", "Profitability analysis workshop"], "resource": "Farm Finance Template", "bayelsa_insight": "Bank of Agriculture Yenagoa branch offers loans for registered aquaculture cooperatives"},
            {"week": 12, "title": "Final Practical & Certification", "objectives": ["Complete a full production cycle assessment", "Present a farm business plan"], "activities": ["End-of-cycle farm audit", "Business plan presentation"], "resource": "FIIRO Aquaculture Certification Standards", "bayelsa_insight": "Bayelsa State Ministry of Agriculture issues aquaculture practitioner certificates"},
        ],
        "bayelsa_insights": [
            "Ogbia LGA fish farm clusters produce 40% of Bayelsa's freshwater fish supply.",
            "Swali Market in Yenagoa is the central hub for fish trading in the region.",
            "Bank of Agriculture Yenagoa offers targeted loans for aquaculture startups.",
            "Surrounding creeks and rivers provide natural advantages unavailable to landlocked states.",
        ],
    },
    "welding": {
        "weeks": [
            {"week": 1, "title": "Welding Safety & PPE", "objectives": ["Identify all welding hazards", "Select and fit correct PPE"], "activities": ["PPE fitting exercise", "Hazard identification walkthrough"], "resource": "AWS Safety Standards Handbook", "bayelsa_insight": "Yenagoa Industrial Market stocks Lincoln Electric PPE at competitive prices"},
            {"week": 2, "title": "Arc Welding (SMAW) Basics", "objectives": ["Set up a SMAW machine", "Strike and maintain a stable arc"], "activities": ["Machine setup and bead running on flat plate", "Electrode selection exercise"], "resource": "SMAW Beginner's Manual", "bayelsa_insight": "Tombia Junction, Yenagoa has 6 established welding workshops where you can apprentice"},
            {"week": 3, "title": "Weld Joint Design", "objectives": ["Identify butt, fillet, and lap joints", "Select the correct joint for a given application"], "activities": ["Joint identification quiz", "Joint preparation exercise"], "resource": "Weld Joint Design Guide", "bayelsa_insight": "Boat builders along the Nun River use extensive fillet welding for hull construction"},
            {"week": 4, "title": "Positional Welding", "objectives": ["Weld in flat, horizontal, and vertical positions", "Adjust parameters for each position"], "activities": ["3-position welding competition", "Parameter log exercise"], "resource": "Positional Welding Techniques", "bayelsa_insight": "Offshore fabrication yards at Ologbo require welders certified in 3G and 4G positions"},
            {"week": 5, "title": "MIG/MAG Welding (GMAW)", "objectives": ["Set wire feed rate and voltage", "Weld thin-gauge mild steel"], "activities": ["MIG machine setup lab", "Thin-sheet metal practice"], "resource": "GMAW Operating Manual", "bayelsa_insight": "Auto-body repair shops in Yenagoa are upgrading from SMAW to MIG — get ahead of the curve"},
            {"week": 6, "title": "TIG Welding (GTAW) Introduction", "objectives": ["Set up TIG torch and gas flow", "Complete a root pass on pipe"], "activities": ["TIG torch and filler selection", "Root-pass pipe welding"], "resource": "GTAW Fundamentals Guide", "bayelsa_insight": "Stainless-steel TIG welders earn N25,000-N40,000 per job in Bayelsa oil fabrication"},
            {"week": 7, "title": "Reading Welding Symbols & Drawings", "objectives": ["Interpret welding symbols on engineering drawings", "Communicate weld requirements"], "activities": ["Drawing interpretation exercises", "Weld symbol quiz"], "resource": "AWS A2.4 Welding Symbols Chart", "bayelsa_insight": "NDDC infrastructure contracts require welders who can read engineering drawings"},
            {"week": 8, "title": "Cutting Techniques", "objectives": ["Operate oxy-fuel and plasma cutting equipment", "Achieve clean, straight cuts"], "activities": ["Plasma cutting lab", "Oxy-fuel cutting practice"], "resource": "Thermal Cutting Methods Guide", "bayelsa_insight": "Plasma cutters are increasingly affordable — Yenagoa workshops now rent them hourly"},
            {"week": 9, "title": "Weld Inspection & Quality Control", "objectives": ["Perform visual weld inspection", "Identify common defects"], "activities": ["Visual inspection lab", "Defect classification exercise"], "resource": "AWS D1.1 Visual Inspection Guide", "bayelsa_insight": "COREN-certified weld inspectors are in short supply in Bayelsa — a premium specialisation"},
            {"week": 10, "title": "Structural Welding Applications", "objectives": ["Weld structural steel frames", "Apply correct pre-heat for thick sections"], "activities": ["Structural frame welding project", "Pre-heat calculation workshop"], "resource": "Structural Welding Code (AWS D1.1)", "bayelsa_insight": "Bayelsa State Housing Authority has an ongoing construction programme needing welders"},
            {"week": 11, "title": "Pipeline & Pressure Vessel Welding", "objectives": ["Describe ASME B31.3 process piping standards", "Complete a pipe coupon in 2G position"], "activities": ["Pipe coupon welding assessment", "Standards reading exercise"], "resource": "ASME B31.3 Process Piping Overview", "bayelsa_insight": "Oil & gas pipeline maintenance in Ogbia and Nembe LGAs creates constant welder demand"},
            {"week": 12, "title": "Certification & Career Development", "objectives": ["Prepare a welder qualification record (WQR)", "Pass a 3G fillet weld test"], "activities": ["Mock welder qualification test", "Portfolio and CV preparation"], "resource": "AWS QC1 Certification Guide", "bayelsa_insight": "SON and COREN offices in Yenagoa manage welder certification — book your test early"},
        ],
        "bayelsa_insights": [
            "Tombia Junction, Yenagoa is the welding hub — over 6 established workshops.",
            "Oil & gas fabrication yards at Ologbo and offshore platforms create steady demand.",
            "Structural welding for NDDC infrastructure contracts is a reliable income source.",
            "COREN-certified welders command premium rates on pipeline contracts.",
        ],
    },
    "plumbing": {
        "weeks": [
            {"week": 1, "title": "Introduction to Plumbing Systems", "objectives": ["Identify supply and drainage systems", "Read a basic plumbing schematic"], "activities": ["Building plumbing tour", "Schematic reading exercise"], "resource": "Plumbing Systems Overview Manual", "bayelsa_insight": "Yenagoa rapid urban expansion means hundreds of new plumbing installations monthly"},
            {"week": 2, "title": "Pipe Materials & Fittings", "objectives": ["Compare PVC, CPVC, GI, and copper pipes", "Select the correct pipe for each application"], "activities": ["Pipe materials identification lab", "Fitting compatibility exercise"], "resource": "Pipe Materials Selection Guide", "bayelsa_insight": "Swali Hardware Market stocks all major pipe brands — buy local for lower freight costs"},
            {"week": 3, "title": "Pipe Cutting, Threading & Jointing", "objectives": ["Cut and thread GI pipe to tolerance", "Solder a copper joint"], "activities": ["Threading machine operation lab", "Copper soldering practical"], "resource": "Pipe Fabrication Techniques Manual", "bayelsa_insight": "GI pipe threading machines are available for rent at Tombia Junction workshop hub"},
            {"week": 4, "title": "Water Supply System Installation", "objectives": ["Install a domestic cold-water supply system", "Pressure test the installation"], "activities": ["Supply system installation project", "Pressure test with gauge"], "resource": "Water Supply Installation Code", "bayelsa_insight": "Bayelsa government's BSIWS supply gaps mean most homes need private borehole systems"},
            {"week": 5, "title": "Sanitary Fixture Installation", "objectives": ["Install a WC, basin, and shower"], "activities": ["Mock bathroom fitting installation", "Leak-test on completed installation"], "resource": "Sanitary Ware Installation Manual", "bayelsa_insight": "Building contractors in GRA Yenagoa typically pay N15,000 per bathroom fit-out"},
            {"week": 6, "title": "Drainage & Waste Systems", "objectives": ["Design a gravity drainage layout", "Install a soil-and-vent stack"], "activities": ["Drainage layout design exercise", "Mock soil-stack installation"], "resource": "Drainage Design Guide", "bayelsa_insight": "Flood-prone Yenagoa LGA requires elevated floor drainage — a specialist skill in demand"},
            {"week": 7, "title": "Hot Water Systems", "objectives": ["Commission a solar water heater", "Connect an electric geyser safely"], "activities": ["Solar heater installation lab", "Geyser wiring and commissioning"], "resource": "Hot Water Systems Manual", "bayelsa_insight": "Solar water heaters are gaining traction in new builds in Onopa estate, Yenagoa"},
            {"week": 8, "title": "Pump Installation & Maintenance", "objectives": ["Install a submersible borehole pump", "Diagnose common pump faults"], "activities": ["Pump installation exercise", "Fault-finding on a faulty pump"], "resource": "Pump Installation & Service Guide", "bayelsa_insight": "Every borehole owner in Bayelsa needs annual pump servicing — guaranteed repeat income"},
            {"week": 9, "title": "Irrigation Systems", "objectives": ["Design a drip irrigation layout for a small farm", "Commission a simple irrigation system"], "activities": ["Drip system design workshop", "System installation and commissioning"], "resource": "Irrigation Design Manual", "bayelsa_insight": "Aquaculture and vegetable farms in Southern Ijaw LGA need simple irrigation setups"},
            {"week": 10, "title": "Fault Finding & Emergency Repairs", "objectives": ["Diagnose burst pipes, leaking valves, and blocked drains", "Carry out emergency repairs to code"], "activities": ["Simulated fault scenarios", "Timed emergency repair exercise"], "resource": "Emergency Plumbing Procedures", "bayelsa_insight": "24-hour plumbing services are virtually non-existent in Yenagoa — fill the gap"},
            {"week": 11, "title": "Estimating & Costing", "objectives": ["Prepare a bill of quantities for a plumbing project", "Calculate labour and materials cost"], "activities": ["BOQ preparation exercise", "Site visit and costing competition"], "resource": "Plumbing Cost Estimating Guide", "bayelsa_insight": "COREN-registered plumbers can tender for government contracts worth N500k+"},
            {"week": 12, "title": "Final Practical & Trade Test", "objectives": ["Complete a full bathroom installation within time", "Pass a theory exam on regulations"], "activities": ["Timed bathroom installation assessment", "Theory and schematic reading exam"], "resource": "NiMechE Trade Test Standards", "bayelsa_insight": "COREN and NiMechE affiliate offices in Yenagoa administer the national trade test"},
        ],
        "bayelsa_insights": [
            "Yenagoa's building boom means 200+ plumbing jobs per month in the GRA alone.",
            "Swali Hardware Market is the central supply hub for all pipe and fitting needs.",
            "Borehole pump servicing provides reliable repeat income from every homeowner.",
            "COREN registration unlocks government infrastructure contracts worth millions.",
        ],
    },
    "carpentry": {
        "weeks": [
            {"week": 1, "title": "Carpentry Safety & Workshop Setup", "objectives": ["Identify and use PPE correctly", "Organise a safe workshop"], "activities": ["Workshop safety audit", "PPE selection exercise"], "resource": "Carpentry Safety Manual", "bayelsa_insight": "Tombia carpentry workshops run apprenticeships — apply in week 1 for hands-on access"},
            {"week": 2, "title": "Timber Species & Properties", "objectives": ["Identify Iroko, Sapele, and Pine", "Match species to application"], "activities": ["Timber identification lab", "Species comparison chart"], "resource": "West African Timber Species Guide", "bayelsa_insight": "Iroko and Sapele are locally sourced from Ondo State sawmills via Warri — cost-effective"},
            {"week": 3, "title": "Measuring, Marking & Cutting", "objectives": ["Set out joints accurately to +-1mm", "Use hand and power saws safely"], "activities": ["Precision marking exercise", "Guided rip-saw and cross-cut practice"], "resource": "Workshop Practice Manual", "bayelsa_insight": "Yenagoa craftsmen prefer Sapele for furniture due to its natural termite resistance"},
            {"week": 4, "title": "Joinery Fundamentals", "objectives": ["Cut and fit mortise-and-tenon and dovetail joints", "Assess joint strength"], "activities": ["Hand-cut mortise-and-tenon workshop", "Dovetail joint practice"], "resource": "Joinery Techniques Manual", "bayelsa_insight": "Bespoke joinery for government office furniture is a lucrative contract source in Yenagoa"},
            {"week": 5, "title": "Door & Window Frame Construction", "objectives": ["Frame a standard door opening", "Fit and hang a door"], "activities": ["Door frame construction project", "Door hanging and adjustment"], "resource": "Door & Window Installation Guide", "bayelsa_insight": "Housing projects in Onopa and Okaka estates require hundreds of door frames each"},
            {"week": 6, "title": "Furniture Construction — Chairs & Tables", "objectives": ["Construct a dining chair using dowel and glue joints", "Apply correct finishing"], "activities": ["Chair construction project", "Sanding and finishing lab"], "resource": "Furniture Design & Construction Manual", "bayelsa_insight": "Restaurants and offices in GRA Yenagoa pay N30,000-N80,000 per bespoke furniture piece"},
            {"week": 7, "title": "Cabinet Making", "objectives": ["Construct a kitchen wall cabinet", "Install hinges and handles accurately"], "activities": ["Cabinet carcass construction", "Hardware fitting exercise"], "resource": "Cabinet Making Guide", "bayelsa_insight": "New kitchen cabinet installations are in high demand as Yenagoa middle class expands"},
            {"week": 8, "title": "Wood Finishing Techniques", "objectives": ["Apply stain, sanding sealer, and lacquer", "Match colour to client spec"], "activities": ["Sample board finishing lab", "Colour-matching exercise"], "resource": "Wood Finishing Manual", "bayelsa_insight": "High-quality finishing is a rare skill in Bayelsa — premium pricing is justified"},
            {"week": 9, "title": "Roofing Carpentry", "objectives": ["Set out and cut common rafter profiles", "Erect a simple roof structure"], "activities": ["Rafter calculation and cutting", "Roof erection team project"], "resource": "Roof Carpentry Manual", "bayelsa_insight": "Corrugated roofing is being replaced by tile and metal sheet — framing skills are critical"},
            {"week": 10, "title": "Flooring Installation", "objectives": ["Lay engineered wood and parquet flooring", "Prepare concrete subfloor"], "activities": ["Subfloor preparation exercise", "Flooring installation project"], "resource": "Flooring Installation Guide", "bayelsa_insight": "Engineered wood flooring is a status symbol in Yenagoa GRA — high-value market"},
            {"week": 11, "title": "Business Skills & Estimating", "objectives": ["Prepare a BOQ for a furniture job", "Market carpentry services online"], "activities": ["Costing competition", "Social media marketing workshop"], "resource": "Small Business Guide for Artisans", "bayelsa_insight": "WhatsApp Business and Instagram are driving carpentry leads in Yenagoa — use them"},
            {"week": 12, "title": "Final Project & Portfolio Review", "objectives": ["Complete a commissioned furniture piece", "Compile a portfolio of work"], "activities": ["Final furniture project", "Portfolio photography and review"], "resource": "NABTEB Carpentry Competency Standards", "bayelsa_insight": "NABTEB Yenagoa exam centre tests woodworking competency for national certification"},
        ],
        "bayelsa_insights": [
            "Tombia carpentry cluster has 10+ established workshops offering apprenticeship slots.",
            "New housing estates in Onopa, Okaka, and GRA Yenagoa provide a constant pipeline of work.",
            "Iroko and Sapele timber from Ondo/Edo sawmills is the most cost-effective local option.",
            "NABTEB certification opens doors to government furniture contracts.",
        ],
    },
}


def _match_roadmap_key(title: str) -> Optional[str]:
    """Match a VocationalSkill title to a roadmap key."""
    lower = title.lower()
    for key in _TWELVE_WEEK_ROADMAPS:
        if key in lower:
            return key
    mapping = {
        "engine": "marine",
        "boat": "marine",
        "aqua": "aquaculture",
        "fish": "aquaculture",
        "weld": "welding",
        "plumb": "plumbing",
        "irrig": "plumbing",
        "carp": "carpentry",
        "furniture": "carpentry",
        "wood": "carpentry",
    }
    for kw, roadmap_key in mapping.items():
        if kw in lower:
            return roadmap_key
    return None


@app.get("/api/v1/roadmap/{skill_id}", response_model=schemas.RoadmapResponse)
def get_12week_roadmap(
    skill_id: int,
    db: Session = Depends(database.get_db),
):
    """Return the 12-week mastery roadmap for a vocational skill."""
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")

    key = _match_roadmap_key(skill.title)
    if key is None:
        raise HTTPException(status_code=404, detail="No 12-week roadmap available for this skill")

    data = _TWELVE_WEEK_ROADMAPS[key]
    return schemas.RoadmapResponse(
        skill_id=skill.id,
        skill_title=skill.title,
        category=skill.category,
        total_weeks=12,
        weeks=[schemas.RoadmapWeek(**w) for w in data["weeks"]],
        bayelsa_insights=data["bayelsa_insights"],
    )


@app.get("/api/v1/handbook/{skill_id}/pdf")
def generate_handbook_pdf(
    skill_id: int,
    week: Optional[int] = None,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Generate a downloadable PDF handbook for a 12-week vocational track.

    Pass an optional ``week`` query parameter (1-12) to generate a single-week
    lesson PDF for offline study of that specific week.
    """
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable

    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")

    key = _match_roadmap_key(skill.title)
    if key is None:
        raise HTTPException(status_code=404, detail="No 12-week roadmap available for this skill")

    data = _TWELVE_WEEK_ROADMAPS[key]
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=2 * cm, rightMargin=2 * cm,
        topMargin=2 * cm, bottomMargin=2 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("title", parent=styles["Title"], fontSize=20, textColor=colors.HexColor("#1a365d"), spaceAfter=6)
    sub_style = ParagraphStyle("sub", parent=styles["Normal"], fontSize=12, textColor=colors.HexColor("#4a5568"), spaceAfter=12)
    h2_style = ParagraphStyle("h2", parent=styles["Heading2"], fontSize=14, textColor=colors.HexColor("#2d3748"), spaceBefore=12, spaceAfter=4)
    body_style = ParagraphStyle("body", parent=styles["Normal"], fontSize=10, leading=14)
    insight_style = ParagraphStyle("insight", parent=styles["Normal"], fontSize=10, leading=14, textColor=colors.HexColor("#276749"), leftIndent=10)
    bullet_style = ParagraphStyle("bullet", parent=styles["Normal"], fontSize=10, leading=14, leftIndent=15, bulletIndent=5)

    # Filter to a single week if requested
    weeks_to_render = data["weeks"]
    if week is not None:
        weeks_to_render = [w for w in data["weeks"] if w["week"] == week]
        if not weeks_to_render:
            raise HTTPException(status_code=404, detail=f"Week {week} not found in this roadmap")

    # Build a lookup of DB reading_material by week_number for enrichment
    db_chapters = (
        db.query(models.VideoChapter)
        .filter(models.VideoChapter.vocational_skill_id == skill_id)
        .all()
    )
    db_reading_by_week: dict = {
        ch.week_number: ch.reading_material
        for ch in db_chapters
        if ch.week_number is not None and ch.reading_material
    }

    story = []
    if week is not None:
        story.append(Paragraph(f"{skill.title}", title_style))
        story.append(Paragraph(f"Week {week} Lesson — EduMinds Vocational Platform", sub_style))
    else:
        story.append(Paragraph(f"{skill.title}", title_style))
        story.append(Paragraph("12-Week Mastery Roadmap — EduMinds Vocational Platform", sub_style))
    story.append(Paragraph(f"Category: {skill.category} | Bayelsa-focused vocational training", sub_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0")))
    story.append(Spacer(1, 0.3 * cm))

    for wk in weeks_to_render:
        story.append(Paragraph(f"Week {wk['week']}: {wk['title']}", h2_style))
        story.append(Paragraph("<b>Objectives:</b>", body_style))
        for obj in wk["objectives"]:
            story.append(Paragraph(f"• {obj}", bullet_style))
        story.append(Paragraph("<b>Activities:</b>", body_style))
        for act in wk["activities"]:
            story.append(Paragraph(f"• {act}", bullet_style))
        story.append(Paragraph(f"<b>Resource:</b> {wk['resource']}", body_style))
        if wk.get("bayelsa_insight"):
            story.append(Paragraph(f"<b>Bayelsa Insight:</b> {wk['bayelsa_insight']}", insight_style))
        # Include DB reading material if available for this week
        rm = db_reading_by_week.get(wk["week"])
        if rm:
            story.append(Spacer(1, 0.15 * cm))
            story.append(Paragraph("<b>Reading Material:</b>", body_style))
            for line in rm.split("\n"):
                stripped = line.strip()
                if stripped:
                    story.append(Paragraph(stripped, body_style))
        story.append(Spacer(1, 0.2 * cm))

    if week is None:
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0")))
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph("Bayelsa Industry Insights", h2_style))
        for insight in data["bayelsa_insights"]:
            story.append(Paragraph(f"• {insight}", bullet_style))

    doc.build(story)
    buffer.seek(0)

    import re as _re
    safe_title = _re.sub(r'[^A-Za-z0-9_\-]', '_', skill.title)[:80]
    if week is not None:
        filename = f"{safe_title}_Week{week}_Lesson.pdf"
    else:
        filename = f"{safe_title}_12week_handbook.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# ─── Admin Classroom Content Seed ──────────────────────────────────────────

_CLASSROOM_SEED: list = [
    {
        "track_keywords": ["welding"],
        "weeks": [
            {
                "week": 1,
                "title": "Welding Safety & PPE",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 1: Welding Safety & PPE\n\n"
                    "### Core Concepts\n"
                    "Welding produces intense UV/IR radiation, toxic fumes, and electrical hazards. "
                    "Correct PPE is non-negotiable before you strike your first arc.\n\n"
                    "### Required PPE Checklist\n"
                    "- Auto-darkening welding helmet (shade 9–13 for SMAW)\n"
                    "- Flame-resistant leather gloves\n"
                    "- Leather apron or FR coverall\n"
                    "- Steel-toed safety boots\n"
                    "- Ear protection (85 dB+)\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Yenagoa Industrial Market stocks Lincoln Electric PPE at competitive prices. "
                    "Compare prices at Tombia Junction before buying — 6 established workshops "
                    "offer bulk PPE at lower cost for apprentices."
                ),
                "checklist_items": [
                    {"text": "Helmet shade level confirmed (9–13)", "order_index": 0},
                    {"text": "Leather gloves worn — no synthetic fibres", "order_index": 1},
                    {"text": "FR apron or coverall fitted", "order_index": 2},
                    {"text": "Steel-toed boots checked", "order_index": 3},
                    {"text": "Ventilation area confirmed (min 10 ACH)", "order_index": 4},
                ],
            },
            {
                "week": 2,
                "title": "Arc Welding (SMAW) Basics",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 2: Arc Welding (SMAW) Basics\n\n"
                    "### What is SMAW?\n"
                    "Shielded Metal Arc Welding (SMAW), also called 'stick welding', uses a consumable "
                    "electrode coated in flux. The arc melts both the electrode and the base metal, "
                    "forming a weld pool protected by the flux shielding gas.\n\n"
                    "### Machine Setup Steps\n"
                    "1. Set amperage to match electrode diameter (rule of thumb: 1 mm → ~40 A)\n"
                    "2. Attach earth clamp as close to the weld zone as possible\n"
                    "3. Select E6013 electrode for mild steel practice plates\n"
                    "4. Strike arc with a scratching or tapping motion\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Tombia Junction, Yenagoa has 6 established welding workshops where you can "
                    "apprentice. Arrive early — slots fill by 7 AM."
                ),
                "checklist_items": [
                    {"text": "Amperage set correctly for chosen electrode", "order_index": 0},
                    {"text": "Earth clamp secured near weld zone", "order_index": 1},
                    {"text": "Arc length maintained at ~electrode diameter", "order_index": 2},
                    {"text": "Travel speed consistent across bead", "order_index": 3},
                ],
            },
            {
                "week": 3,
                "title": "Weld Joint Design",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 3: Weld Joint Design\n\n"
                    "### The Five Basic Joint Types\n"
                    "| Joint | Use Case |\n"
                    "|-------|----------|\n"
                    "| Butt  | Joining plates edge-to-edge (structural frames) |\n"
                    "| Fillet | T-joints, corner joints (most common in fabrication) |\n"
                    "| Lap   | Overlapping thin sheets |\n"
                    "| Edge  | Sheet-metal flanges |\n"
                    "| Corner | Box sections, frames |\n\n"
                    "### Joint Preparation\n"
                    "For plates thicker than 6 mm, bevel the edges to 60°–70° V-groove to ensure "
                    "full penetration on single-pass butt welds.\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Boat builders along the Nun River use extensive fillet welding for hull "
                    "construction. A certified fillet welder can earn ₦15,000–₦25,000 per hull job."
                ),
                "checklist_items": [
                    {"text": "Joint type identified from drawing", "order_index": 0},
                    {"text": "Base metal cleaned — no rust, paint, or oil", "order_index": 1},
                    {"text": "Correct bevel angle ground (if required)", "order_index": 2},
                    {"text": "Fit-up gap within tolerance (0–3 mm)", "order_index": 3},
                ],
            },
        ],
    },
    {
        "track_keywords": ["marine", "engine"],
        "weeks": [
            {
                "week": 1,
                "title": "Introduction to Marine Engines",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 1: Introduction to Marine Engines\n\n"
                    "### Outboard vs Inboard Engines\n"
                    "**Outboard engines** are self-contained units mounted outside the hull — "
                    "common on fishing boats in Bayelsa's creeks and rivers. "
                    "**Inboard engines** are installed within the hull and connected via drive shaft — "
                    "found on larger vessels and ferries.\n\n"
                    "### Safety Protocols Before Any Work\n"
                    "1. Disconnect battery negative terminal first\n"
                    "2. Drain fuel system or ensure no open flames nearby\n"
                    "3. Use non-sparking tools near fuel lines\n"
                    "4. Wear nitrile gloves when handling engine oil\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Visit Brass LGA waterfront for live engine demos. Brass LGA has the highest "
                    "density of fishing boats in Bayelsa — your primary market as a marine mechanic."
                ),
                "checklist_items": [
                    {"text": "Battery disconnected before inspection", "order_index": 0},
                    {"text": "Fuel shut-off valve closed", "order_index": 1},
                    {"text": "Engine type (outboard/inboard) identified", "order_index": 2},
                    {"text": "Serial number and model logged", "order_index": 3},
                    {"text": "Oil level checked with dipstick", "order_index": 4},
                ],
            },
            {
                "week": 2,
                "title": "Engine Disassembly Basics",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 2: Engine Disassembly Basics\n\n"
                    "### Guided Disassembly Sequence\n"
                    "Follow this sequence to avoid damaging components:\n"
                    "1. Remove engine cowling/cover\n"
                    "2. Disconnect spark plug leads\n"
                    "3. Drain engine oil and coolant\n"
                    "4. Remove carburetor/fuel injection assembly\n"
                    "5. Photograph all wire/pipe connections before removal\n"
                    "6. Label and bag all fasteners by location\n\n"
                    "### Identifying Wear Patterns\n"
                    "- **Cylinder scoring** → insufficient lubrication or overheating\n"
                    "- **Piston ring wear** → blue smoke on startup, oil consumption\n"
                    "- **Bearing discolouration** → running without oil, replace immediately\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Okrika Marine spare-parts market (Rivers State, ~2h from Yenagoa) stocks "
                    "OEM and aftermarket parts. Call ahead to confirm availability."
                ),
                "checklist_items": [
                    {"text": "Workspace clean and organised before starting", "order_index": 0},
                    {"text": "All components photographed before removal", "order_index": 1},
                    {"text": "Fasteners labelled and bagged by position", "order_index": 2},
                    {"text": "Wear patterns documented in service log", "order_index": 3},
                ],
            },
            {
                "week": 3,
                "title": "Fuel Systems",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 3: Fuel Systems\n\n"
                    "### Carburettor Operation\n"
                    "The carburettor mixes air and fuel in the correct ratio (~14.7:1 stoichiometric) "
                    "for combustion. Key components: float bowl, needle valve, main jet, pilot jet, "
                    "and throttle slide.\n\n"
                    "### Carburettor Cleaning Procedure\n"
                    "1. Remove carb from engine (note all linkages)\n"
                    "2. Disassemble float chamber and jets\n"
                    "3. Soak in carb cleaner for 20 minutes\n"
                    "4. Blow compressed air through all passages\n"
                    "5. Replace needle valve and gaskets on reassembly\n\n"
                    "### Diagnosing Fuel Flow Issues\n"
                    "- Engine won't start → check fuel primer bulb, fuel filter\n"
                    "- Rich running (black smoke) → blocked air filter or stuck float needle\n"
                    "- Lean running (popping) → blocked main jet or air leak at intake\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Otuoke community boats use 40HP Yamaha outboards — practise on them with "
                    "permission. Yamaha carb rebuild kits are available at Amarata Market."
                ),
                "checklist_items": [
                    {"text": "Fuel filter inspected and replaced if blocked", "order_index": 0},
                    {"text": "Float level measured and adjusted", "order_index": 1},
                    {"text": "All jet passages cleared with compressed air", "order_index": 2},
                    {"text": "Intake manifold gasket checked for leaks", "order_index": 3},
                ],
            },
        ],
    },
    {
        "track_keywords": ["aquaculture", "fish"],
        "weeks": [
            {
                "week": 1,
                "title": "Introduction to Aquaculture",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 1: Introduction to Aquaculture\n\n"
                    "### Pond vs Cage Farming\n"
                    "**Earthen Pond Farming** is the most common method in Bayelsa. Ponds are dug "
                    "1–1.5 m deep, stocked with 5–10 fingerlings per m², and require regular "
                    "feeding and water quality monitoring.\n\n"
                    "**Cage Farming** uses floating net cages suspended in rivers or reservoirs. "
                    "Higher stocking densities (50–100/m²) are possible with continuous water flow.\n\n"
                    "### Key Fish Species in Bayelsa\n"
                    "- **African Catfish** (*Clarias gariepinus*) — hardiest, most profitable\n"
                    "- **Tilapia** (*Oreochromis niloticus*) — fast growing, good market price\n"
                    "- **Mudfish** (*Channa obscura*) — native to Bayelsa creeks\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Ogbia LGA hosts the largest freshwater fish farms in Bayelsa. Visit the "
                    "Okolobiri Fish Farm (Ogbia LGA) for a hands-on orientation — they welcome "
                    "student observers every Saturday at 8 AM."
                ),
                "checklist_items": [
                    {"text": "Fish species identified correctly", "order_index": 0},
                    {"text": "Pond vs cage system explained to trainer", "order_index": 1},
                    {"text": "Bayelsa market price for catfish noted (₦/kg)", "order_index": 2},
                    {"text": "Site visit to local farm completed", "order_index": 3},
                ],
            },
            {
                "week": 2,
                "title": "Water Quality Management",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 2: Water Quality Management\n\n"
                    "### Critical Water Quality Parameters\n"
                    "| Parameter | Optimal Range for Catfish |\n"
                    "|-----------|---------------------------|\n"
                    "| Temperature | 25–30 °C |\n"
                    "| pH | 6.5–8.0 |\n"
                    "| Dissolved Oxygen | > 5 mg/L |\n"
                    "| Ammonia (NH₃) | < 0.02 mg/L |\n"
                    "| Turbidity | < 30 NTU |\n\n"
                    "### Testing Procedure\n"
                    "1. Collect water sample 30 cm below surface at 8 AM\n"
                    "2. Test pH with digital meter or test strips\n"
                    "3. Test DO with DO meter or Winkler titration\n"
                    "4. Test ammonia with aquarium test kit\n"
                    "5. Record all values in farm log book\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Creek water in Yenagoa averages pH 6.8 — slight liming with agricultural "
                    "limestone (1–2 kg per 100 m² pond) may be needed to raise pH."
                ),
                "checklist_items": [
                    {"text": "Water pH tested and recorded", "order_index": 0},
                    {"text": "Dissolved oxygen > 5 mg/L confirmed", "order_index": 1},
                    {"text": "Ammonia level within safe range", "order_index": 2},
                    {"text": "Results entered in farm log book", "order_index": 3},
                ],
            },
            {
                "week": 3,
                "title": "Fish Nutrition & Feed Management",
                "video_url": "https://example.com/eduminds-placeholder-video.mp4",
                "reading_material": (
                    "## Week 3: Fish Nutrition & Feed Management\n\n"
                    "### Feed Conversion Ratio (FCR)\n"
                    "FCR = Total Feed Given (kg) ÷ Weight Gain of Fish (kg)\n\n"
                    "A good FCR for catfish is 1.2–1.5. This means for every 1.5 kg of feed, "
                    "the fish gain 1 kg of body weight.\n\n"
                    "### Designing a Daily Feeding Schedule\n"
                    "- Feed 2–3 times daily at fixed intervals (e.g. 8 AM, 1 PM, 5 PM)\n"
                    "- Amount per feeding: 3–5% of total fish biomass per day\n"
                    "- Reduce feeding in cold weather (below 24 °C) — fish metabolism slows\n"
                    "- Never overfeed — uneaten feed decays and degrades water quality\n\n"
                    "### Feed Types\n"
                    "- **Floating pellets** — easy to monitor, no wastage\n"
                    "- **Sinking pellets** — better for bottom feeders\n"
                    "- **Locally formulated feed** — maize + soy + fishmeal blend\n\n"
                    "### Bayelsa Industry Insight 🇳🇬\n"
                    "Coppens fish feed (Netherlands) is sold at Agric Supply stores in "
                    "Swali Market, Yenagoa. Buy in 15 kg bags for best unit price."
                ),
                "checklist_items": [
                    {"text": "FCR calculated from last week's data", "order_index": 0},
                    {"text": "Feeding schedule posted at pond side", "order_index": 1},
                    {"text": "Feed storage dry and pest-free", "order_index": 2},
                    {"text": "Uneaten feed removed within 30 mins of feeding", "order_index": 3},
                ],
            },
        ],
    },
]


@app.post(
    "/api/v1/admin/seed-classroom",
    tags=["Admin"],
    summary="Seed first 3 weeks of classroom content for Welding, Marine Engine Repair, and Aquaculture",
)
def seed_classroom_content(
    admin: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Admin-only endpoint: seeds VideoChapter records (Weeks 1–3) with video URLs,
    Markdown reading material, and safety checklists for the three featured tracks.
    Uses upsert logic — safe to call multiple times."""
    results = []

    for track_seed in _CLASSROOM_SEED:
        keywords = track_seed["track_keywords"]
        # Find matching VocationalSkill
        skill = None
        for kw in keywords:
            skill = (
                db.query(models.VocationalSkill)
                .filter(models.VocationalSkill.title.ilike(f"%{kw}%"))
                .first()
            )
            if skill:
                break

        if not skill:
            results.append({"track": keywords[0], "status": "skipped — no matching VocationalSkill found"})
            continue

        for week_data in track_seed["weeks"]:
            week_num = week_data["week"]
            existing = (
                db.query(models.VideoChapter)
                .filter(
                    models.VideoChapter.vocational_skill_id == skill.id,
                    models.VideoChapter.week_number == week_num,
                )
                .first()
            )

            if existing:
                # Update reading_material and video_url if not yet set
                if not existing.reading_material:
                    existing.reading_material = week_data["reading_material"]
                if not existing.video_url:
                    existing.video_url = week_data["video_url"]
                db.flush()
                # Seed checklist items if chapter has none
                if not existing.checklist_items:
                    for ci in week_data["checklist_items"]:
                        db.add(models.ChecklistItem(
                            chapter_id=existing.id,
                            text=ci["text"],
                            order_index=ci["order_index"],
                        ))
                results.append({"track": skill.title, "week": week_num, "status": "updated"})
            else:
                chapter = models.VideoChapter(
                    vocational_skill_id=skill.id,
                    title=week_data["title"],
                    week_number=week_num,
                    video_url=week_data["video_url"],
                    reading_material=week_data["reading_material"],
                    start_time=0.0,
                    order_index=week_num - 1,
                )
                db.add(chapter)
                db.flush()
                for ci in week_data["checklist_items"]:
                    db.add(models.ChecklistItem(
                        chapter_id=chapter.id,
                        text=ci["text"],
                        order_index=ci["order_index"],
                    ))
                results.append({"track": skill.title, "week": week_num, "status": "created"})

    db.commit()
    return {"seeded": results}



    mentor_id: int
    user_email: Optional[str] = Field(default=None, description="Learner email for Paystack receipt")


class MentorSessionResponse(BaseModel):
    checkout_url: Optional[str] = None
    reference_id: Optional[str] = None
    provider: str
    message: str


@app.get(
    "/api/v1/mentors",
    response_model=List[schemas.MentorOut],
    tags=["Mentor Connect"],
    summary="List available mentors",
    description=(
        "Returns the roster of Bayelsa-based mentors. "
        "Pass ``expertise`` to filter by a keyword (case-insensitive partial match) — "
        "useful for surfacing recommended mentors after a student generates a roadmap."
    ),
)
def list_mentors(
    expertise: Optional[str] = None,
    db: Session = Depends(database.get_db),
):
    """Return DB-backed mentors, optionally filtered by expertise keyword."""
    query = db.query(models.Mentor).filter(models.Mentor.is_active == True)  # noqa: E712
    if expertise:
        query = query.filter(models.Mentor.expertise.ilike(f"%{expertise}%"))
    return query.all()


@app.post(
    "/api/v1/mentors/{mentor_id}/request-session",
    response_model=MentorSessionResponse,
    tags=["Mentor Connect"],
    summary="Request a paid mentor session via Paystack",
    description=(
        "Initialises a Paystack payment for a one-hour mentor session. "
        "Returns a checkout URL that redirects the learner to Paystack. "
        "If PAYSTACK_SECRET_KEY is not configured the endpoint returns a "
        "placeholder response so the UI can be tested without live credentials."
    ),
)
def request_mentor_session(
    mentor_id: int,
    payload: MentorSessionRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Initialise a Paystack payment for a mentor session."""
    mentor = db.query(models.Mentor).filter(models.Mentor.id == mentor_id).first()
    if mentor is None:
        raise HTTPException(status_code=404, detail="Mentor not found.")

    rate_ngn = mentor.rate_ngn or 5000
    email = payload.user_email or current_user.email
    reference = f"MENTOR-{mentor_id}-{current_user.id}-{uuid4().hex[:8]}"

    paystack_key = os.getenv("PAYSTACK_SECRET_KEY", None)
    if not paystack_key:
        logger.info(
            "PAYSTACK_SECRET_KEY not set; returning placeholder for mentor session request "
            "(mentor_id=%s, user=%s)",
            mentor_id,
            current_user.username,
        )
        return MentorSessionResponse(
            checkout_url=None,
            reference_id=reference,
            provider="paystack",
            message=(
                f"Paystack integration placeholder — session with {mentor.name} "
                f"({mentor.expertise}) at ₦{rate_ngn:,}/hr. "
                "Configure PAYSTACK_SECRET_KEY to enable live payments."
            ),
        )

    try:
        result = initialize_payment(
            email=email,
            amount=float(rate_ngn),
            currency="NGN",
            reference=reference,
        )
        return MentorSessionResponse(
            checkout_url=result.get("checkout_url"),
            reference_id=result.get("reference_id"),
            provider=result.get("provider", "paystack"),
            message=f"Payment initialised for session with {mentor.name}.",
        )
    except Exception as exc:
        logger.exception("Paystack session init failed for mentor %s: %s", mentor_id, exc)
        raise HTTPException(
            status_code=502,
            detail="Payment provider is temporarily unavailable. Please try again shortly.",
        ) from exc


@app.put(
    "/api/v1/mentors/me",
    response_model=schemas.MentorOut,
    tags=["Mentor Connect"],
    summary="Mentor self-update — update bio, rate, and profile image",
)
def update_mentor_profile(
    payload: schemas.MentorUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Allow a mentor to update their own profile (bio, rate_ngn, profile_image).

    Mentors are matched to their User account via ``auth_id`` (= their
    User.username).  If the current user has not yet been linked to a mentor
    record a 404 is returned so the frontend can prompt them to register first.
    """
    mentor = (
        db.query(models.Mentor)
        .filter(models.Mentor.auth_id == current_user.username)
        .first()
    )
    if mentor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No mentor profile is linked to this account.",
        )

    if payload.bio is not None:
        mentor.bio = payload.bio
    if payload.rate_ngn is not None:
        mentor.rate_ngn = payload.rate_ngn
    if payload.profile_image is not None:
        mentor.profile_image = payload.profile_image

    db.commit()
    db.refresh(mentor)
    return mentor

def verify_certificate(
    cert_id: str,
    request: Request,
    db: Session = Depends(database.get_db)
):
    """
    Public certificate verification endpoint.
    Anyone with the QR code can scan it to verify the certificate.
    
    cert_id format: CERT-{user_skill_id}-{random_hash}
    Example: CERT-123-abcd1234
    """
    # Extract the numeric user_skill_id from the certificate ID
    certificate_hash = None
    try:
        # Parse format: CERT-{id}-{hash}
        parts = cert_id.split('-', 2)
        if len(parts) == 3 and parts[0] == 'CERT':
            user_skill_id = int(parts[1])
            certificate_hash = parts[2]
        else:
            raise ValueError("Invalid certificate ID format")
    except (ValueError, IndexError):
        # If format is just a number (for backward compatibility)
        try:
            user_skill_id = int(cert_id)
        except ValueError:
            return templates.TemplateResponse("verify.html", {
                "request": request,
                "is_valid": False,
                "reason": "Invalid certificate ID format"
            })
    
    # Query the UserSkillAccess record
    user_skill_access = db.query(models.UserSkillAccess).filter(
        models.UserSkillAccess.id == user_skill_id
    ).first()
    
    # If not found, return invalid certificate page
    if not user_skill_access:
        return templates.TemplateResponse("verify.html", {
            "request": request,
            "is_valid": False,
            "reason": "Certificate not found"
        })
    
    # Check if the certificate is completed
    if user_skill_access.status not in ["completed", "graded"]:
        return templates.TemplateResponse("verify.html", {
            "request": request,
            "is_valid": False,
            "reason": "Certificate is not eligible for verification"
        })
    
    # Get the user and skill
    user = user_skill_access.user
    skill = user_skill_access.skill
    
    if not user or not skill:
        return templates.TemplateResponse("verify.html", {
            "request": request,
            "is_valid": False,
            "reason": "Certificate data is incomplete"
        })

    # Validate certificate hash when available
    if user_skill_access.certificate_hash and certificate_hash and certificate_hash != user_skill_access.certificate_hash:
        return templates.TemplateResponse("verify.html", {
            "request": request,
            "is_valid": False,
            "reason": "Certificate hash does not match"
        })

    certificate_display_id = f"CERT-{user_skill_access.id}-{user_skill_access.certificate_hash}" if user_skill_access.certificate_hash else f"CERT-{user_skill_id}"
    
    # Return valid certificate page
    return templates.TemplateResponse("verify.html", {
        "request": request,
        "is_valid": True,
        "student_name": user.username,
        "skill_name": skill.name,
        "ai_score": user_skill_access.ai_score,
        "ai_feedback": user_skill_access.ai_feedback,
        "completion_date": user_skill_access.graded_at,
        "certificate_id": certificate_display_id
    })

logger.info('[DEBUG] app.main loading complete')
