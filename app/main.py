import asyncio
import hashlib
import hmac
import json
import os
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
from app.routers import documents as documents_router
from app.ai_service import evaluate_submission, generate_skill_roadmap, generate_4week_curriculum
from app.certificates import email_certificate, generate_skill_certificate, generate_student_certificate
from app.payments import initialize_payment, paystack_verify_transaction, cleva_verify_transaction
from app.weather_service import fetch_bayelsa_weather
from app.handbook_service import build_practical_handbook_pdf

load_dotenv()


# Tracks whether the background DB schema init has completed successfully.
_db_ready: bool = False
_ROADMAP_SEED_DELAY_SECONDS: int = max(
    0,
    int(os.getenv("ROADMAP_SEED_DELAY_SECONDS", "120")),
)
_DELAYED_12WEEK_TRACKS = [
    {"title": "Marine Engine Repair", "category": "Technical"},
    {"title": "Sustainable Aquaculture", "category": "Agriculture"},
    {"title": "Welding", "category": "Technical"},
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
        created_titles: List[str] = []
        existing_titles: List[str] = []
        failed_titles: List[str] = []
        failed_errors: List[SQLAlchemyError] = []
        for track in _DELAYED_12WEEK_TRACKS:
            existing = (
                db.query(models.VocationalSkill)
                .filter(models.VocationalSkill.title == track["title"])
                .first()
            )
            if existing:
                existing_titles.append(track["title"])
                continue
            try:
                db.add(
                    models.VocationalSkill(
                        title=track["title"],
                        category=track["category"],
                        bayelsa_focus=True,
                    )
                )
                db.commit()
                created_titles.append(track["title"])
            except SQLAlchemyError as exc:
                db.rollback()
                logger.exception("Track seed failed for '%s': %s", track["title"], exc)
                failed_titles.append(track["title"])
                failed_errors.append(exc)
                continue
        logger.info(
            "[STARTUP-BG] Delayed 12-week track seeding complete (created=%s, existing=%s, failed=%s)",
            len(created_titles),
            len(existing_titles),
            len(failed_titles),
        )
        if failed_titles:
            first_error = failed_errors[0] if failed_errors else None
            if first_error is not None:
                raise SQLAlchemyError(
                    f"Startup seeding failed for tracks: {', '.join(failed_titles)}. "
                    "Check database connectivity and constraint violations in logs."
                ) from first_error
            raise SQLAlchemyError(
                f"Startup seeding failed for tracks: {', '.join(failed_titles)}. "
                "Check database connectivity and constraint violations in logs."
            )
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
app.include_router(documents_router.router)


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

# remainder of file unchanged
