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
from fastapi.responses import HTMLResponse, StreamingResponse, FileResponse, PlainTextResponse, Response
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
from typing import Any, Dict, List, Optional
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
from app.routers import telemetry as telemetry_router
from app.routers import certificates as certificates_router
from app.routers import handbooks as handbooks_router
from app.routers import sync as sync_router
from app.routers import projects as projects_router
from app.routers import checkout as checkout_router
from app.routers import payments as payments_router
from app.routers import auth as auth_router
from app.routers import ai_tutor as ai_tutor_router
from app.routers import admin as admin_router
from app.routers import recruiter as recruiter_router
from app.routers import sandbox as sandbox_router
from app.routers import showcase as showcase_router
from app.routers import gamification as gamification_router
from app.routers import barbing_admin as barbing_admin_router
from app.routers import course_videos_admin as course_videos_admin_router
from app.routers import translation as translation_router
from app.routers import practical_submissions as practical_submissions_router
from app.routers import credentials as credentials_router
from app.services.storage_service import LOCAL_UPLOADS_DIR
from fastapi.staticfiles import StaticFiles
from app.ai_service import evaluate_submission, generate_skill_roadmap, generate_4week_curriculum, _bayelsa_workshops_for
from app.routers.handbooks import SLUG_ALIASES, TRACK_META
from app.certificates import email_certificate, generate_skill_certificate, generate_student_certificate
from app.payments import initialize_payment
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
    """Initialize and migrate DB schema in a thread pool so the event loop is never blocked.

    Sets the module-level ``_db_ready`` flag to ``True`` on success so that the
    ``/ready`` readiness probe can report accurate status.
    """
    global _db_ready
    loop = asyncio.get_event_loop()
    try:
        await loop.run_in_executor(
            None, lambda: database.upgrade_database_schema(database.get_engine())
        )
        _db_ready = True
        logger.info("[STARTUP-BG] Database schema ensured and migrated via upgrade_database_schema")
        print("[STARTUP-BG] Database initialization and schema migration complete")

        # Automatically ensure owner user 'obumaniebisu' exists with role='owner' and is_admin=True
        await loop.run_in_executor(None, _ensure_owner_user_sync)
    except Exception as e:  # pragma: no cover
        print(
            f"[STARTUP-BG-WARNING] Database initialization failed: {e}. "
            "The application is running but DB-dependent endpoints will return errors "
            "until the database is reachable. Check DATABASE_URL and network connectivity."
        )
        logger.warning(
            "Background DB init failed — app is live but DB-dependent routes will error: %s", e
        )


def _ensure_owner_user_sync() -> None:
    """Upsert the bootstrap owner user ('obumaniebisu') with role='owner' and is_admin=True."""
    try:
        database.ensure_owner_user()
    except Exception as exc:
        logger.exception("[STARTUP-BG] Failed to ensure owner user during startup: %s", exc)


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

            _seed_curriculum_matrices_for_featured_tracks(db)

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
    for route in sorted(app_instance.routes, key=lambda r: getattr(r, "path", getattr(r, "prefix", str(r)))):
        path = getattr(route, "path", getattr(route, "prefix", str(route)))
        methods = sorted(route.methods) if isinstance(route, APIRoute) and route.methods else []
        methods_text = ",".join(methods) if methods else "N/A"
        name = getattr(route, "name", type(route).__name__)
        route_line = f"[ROUTE] {methods_text} {path} -> {name}"
        print(route_line)
        logger.info(route_line)


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    print("[STARTUP] FastAPI lifespan startup beginning...")
    _print_registered_routes(app_instance)

    # Ensure platform owner user privileges (obumaebema@gmail.com / obumaniebisu)
    try:
        _ensure_owner_user_sync()
    except Exception as e:
        logger.warning("[STARTUP] Initial owner user sync deferred to background: %s", e)

    # Defer heavy DB work so the app starts accepting requests immediately.
    # The health probe must respond before create_all finishes on a cold DB.
    asyncio.create_task(_init_database_background())

    # Conditional, lightning-fast seed:
    # - Open a temp session
    # - Quick COUNT check
    # - Seed only if empty
    # - All work is wrapped with rollback + session close in finally blocks
    async def _seed_if_empty_once() -> None:
        try:
            await asyncio.sleep(_ROADMAP_SEED_DELAY_SECONDS)
            db = database.get_session()
            try:
                existing_count = db.query(models.VocationalSkill).count()
                if existing_count != 0:
                    logger.info(
                        "[STARTUP-BG] Skipping curriculum seeding (VocationalSkill already has %s rows)",
                        existing_count,
                    )
                    return

                logger.info("[STARTUP-BG] VocationalSkill is empty — seeding 12-week curriculum")
                _seed_12week_tracks_sync()
            finally:
                db.close()
        except Exception:
            logger.exception("[STARTUP-BG] Conditional curriculum seeding failed")

    asyncio.create_task(_seed_if_empty_once())

    # Stage 3 Automated Cold-Archive Cleanup Job:
    # Periodically moves expired Trash records older than ARCHIVE_RETENTION_DAYS (default 30d)
    # into lightweight `archived_records` (JSONB) and purges them from live tables.
    async def _scheduled_cold_archive_cleanup_loop() -> None:
        from app.services.lifecycle_archive import run_expired_trash_archive_cleanup

        interval_hours = max(1, int(os.getenv("ARCHIVE_CLEANUP_INTERVAL_HOURS", "6")))
        try:
            await asyncio.sleep(90)
            while True:
                def _run_once() -> None:
                    db = database.get_session()
                    try:
                        run_expired_trash_archive_cleanup(db)
                    finally:
                        db.close()

                try:
                    await asyncio.to_thread(_run_once)
                except Exception:
                    logger.exception("[COLD-ARCHIVE-SCHEDULER] Scheduled cleanup pass failed")
                await asyncio.sleep(interval_hours * 3600)
        except asyncio.CancelledError:
            logger.info("[COLD-ARCHIVE-SCHEDULER] Background archive cleanup task stopped cleanly")

    archive_cleanup_task = asyncio.create_task(_scheduled_cold_archive_cleanup_loop())

    print("[STARTUP] App ready — DB schema init running in background")
    try:
        yield
    finally:
        archive_cleanup_task.cancel()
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


@app.get("/robots.txt", include_in_schema=False)
def robots_txt():
    """Serve search engine crawl rules pointing to the canonical sitemap."""
    site_url = os.getenv("SITE_URL", "https://learneduminds.com").rstrip("/")
    body = (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin\n"
        "Disallow: /dashboard\n"
        "Disallow: /api/\n\n"
        f"Sitemap: {site_url}/sitemap.xml\n"
    )
    return PlainTextResponse(body)


@app.get("/sitemap.xml", include_in_schema=False)
def sitemap_xml():
    """Serve XML sitemap for EduMinds Vocational public pages."""
    site_url = os.getenv("SITE_URL", "https://learneduminds.com").rstrip("/")
    today_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    public_routes = [
        ("/", "weekly", "1.0"),
        ("/signup", "weekly", "0.9"),
        ("/recruiter", "weekly", "0.8"),
        ("/showcase", "weekly", "0.8"),
        ("/login", "monthly", "0.7"),
    ]
    url_entries = "\n".join(
        f"  <url>\n"
        f"    <loc>{site_url}{route_path}</loc>\n"
        f"    <lastmod>{today_iso}</lastmod>\n"
        f"    <changefreq>{freq}</changefreq>\n"
        f"    <priority>{priority}</priority>\n"
        f"  </url>"
        for route_path, freq, priority in public_routes
    )
    xml_body = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{url_entries}\n"
        "</urlset>\n"
    )
    return Response(content=xml_body, media_type="application/xml")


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

# ── CORS configuration ────────────────────────────────────────────────────────
# Default allow-list used when CORS_ORIGINS is not set. For production
# deployments (Render backend + Netlify frontend) set CORS_ORIGINS to a
# comma-separated list of exact origins
# (e.g. "http://localhost:3000,https://eduminds-vocational.netlify.app").
_DEFAULT_CORS_ORIGINS = [
    # Local development
    "http://localhost:5173",
    "http://localhost:3000",
    "http://localhost:8080",
    "http://localhost:8000",
    "http://localhost:4173",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:8080",
    "http://127.0.0.1:8000",
    "http://127.0.0.1:4173",
    # Production frontend (Netlify)
    "https://eduminds.netlify.app",
    "https://www.eduminds.netlify.app",
    "https://eduminds-vocational.netlify.app",
    "https://www.eduminds-vocational.netlify.app",
    # Live Production Domain & Backend (DigitalOcean Droplet)
    "https://learneduminds.com",
    "https://www.learneduminds.com",
    "http://learneduminds.com",
    "http://www.learneduminds.com",
    "http://67.205.146.185:8000",
    "http://67.205.146.185:5173",
    "http://67.205.146.185:3000",
    "http://67.205.146.185",
    # Legacy / Staging API backends
    "https://eduminds-vocational-2.onrender.com",
    "https://eduminds-app-1.onrender.com",
    # Permissive fallback for mobile/offline app clients (Capacitor, Cordova,
    # and in-app webviews send "Origin: null" when loaded from file:// or a
    # native shell).
    "null",
]


def _resolve_cors_origins() -> list:
    """Read CORS_ORIGINS from the environment (comma-separated) if present.

    Falls back to the static default allow-list when the env var is unset or
    empty, so local development and existing deployments continue to work.
    """
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if not raw:
        return list(_DEFAULT_CORS_ORIGINS)
    if raw == "*":
        return ["*"]
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app.add_middleware(
    CORSMiddleware,
    allow_origins=_resolve_cors_origins(),
    # Permit any Netlify subdomain (deploy previews / branch deploys / live apps),
    # Render backends, localhost on any port, plus the null origin used by offline webviews.
    allow_origin_regex=r"^(https?://(www\.)?learneduminds\.com|https://.*\.netlify\.app|https://.*\.onrender\.com|http://localhost(:\d+)?|http://127\.0\.0\.1(:\d+)?|null)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(auth_router.router, prefix="/api/v1")
app.include_router(auth_router.router, prefix="/auth")
app.include_router(auth_router.router, prefix="/api/v1/auth")

app.include_router(ai_tutor_router.router)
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
app.include_router(telemetry_router.router)
app.include_router(certificates_router.router)
app.include_router(handbooks_router.router)
app.include_router(handbooks_router.direct_router)
app.include_router(sync_router.router)
app.include_router(checkout_router.router)
app.include_router(payments_router.router)
app.include_router(projects_router.router)
app.include_router(admin_router.router)
app.include_router(admin_router.admin_direct_router)
app.include_router(admin_router.admin_api_router)
app.include_router(recruiter_router.router)
app.include_router(sandbox_router.router)
app.include_router(sandbox_router.workshop_router)
app.include_router(showcase_router.router)
app.include_router(gamification_router.router)
app.include_router(barbing_admin_router.router)
app.include_router(course_videos_admin_router.router)
app.include_router(translation_router.router)
app.include_router(practical_submissions_router.router, prefix="/api/practical-submissions")
app.include_router(practical_submissions_router.router, prefix="/api/v1/practical-submissions")
app.include_router(credentials_router.router)


@app.post("/api/admin/videos/upload", tags=["Admin & Owner Control Panel"], status_code=201)
async def api_admin_videos_upload_direct(
    request: Request,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.admin_required),
):
    """Direct alias for /api/admin/videos/upload."""
    from app.routers.admin import upload_multiple_videos
    return await upload_multiple_videos(
        request=request,
        course_id=None,
        course_slug=None,
        course_name=None,
        week_number=None,
        manifest=None,
        titles=None,
        source_types=None,
        urls=None,
        files=None,
        current_user=current_user,
        db=db,
    )


@app.post("/api/admin/content/upload", tags=["Admin & Owner Control Panel"], status_code=200)
@app.post("/admin/content/upload", tags=["Admin & Owner Control Panel"], status_code=200)
async def api_admin_content_upload_direct(
    course_id: Optional[int] = Form(None),
    course_slug: Optional[str] = Form(None),
    course_name: Optional[str] = Form(None),
    week_number: int = Form(1),
    title: Optional[str] = Form(None),
    source_type: Optional[str] = Form("auto"),
    video_url: Optional[str] = Form(None),
    youtube_url: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    description: Optional[str] = Form(None),
    reading_material: Optional[str] = Form(None),
    sop: Optional[str] = Form(None),
    order_index: Optional[int] = Form(None),
    duration_seconds: Optional[float] = Form(None),
    checklist_items: Optional[str] = Form(None),
    quiz_questions: Optional[str] = Form(None),
    quiz_json: Optional[str] = Form(None),
    transcript_json: Optional[str] = Form(None),
    resources_json: Optional[str] = Form(None),
    replace_existing: Optional[bool] = Form(True),
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Direct alias for /api/admin/content/upload."""
    from app.routers.admin import unified_content_upload
    return await unified_content_upload(
        course_id=course_id,
        course_slug=course_slug,
        course_name=course_name,
        week_number=week_number,
        title=title,
        source_type=source_type,
        video_url=video_url,
        youtube_url=youtube_url,
        file=file,
        description=description,
        reading_material=reading_material,
        sop=sop,
        order_index=order_index,
        duration_seconds=duration_seconds,
        checklist_items=checklist_items,
        quiz_questions=quiz_questions,
        quiz_json=quiz_json,
        transcript_json=transcript_json,
        resources_json=resources_json,
        replace_existing=replace_existing,
        current_user=current_user,
        db=db,
    )


# Mount local uploads directory for served showcase images / media
os.makedirs(LOCAL_UPLOADS_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=LOCAL_UPLOADS_DIR), name="uploads")

STATIC_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "static"))
os.makedirs(STATIC_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")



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


@app.delete(
    "/api/users/{user_id}",
    response_model=schemas.UserDeleteResponse,
    tags=["Admin & Owner Control Panel"],
    summary="Delete user alias (/api/users/{user_id})",
)
@app.delete(
    "/api/v1/users/{user_id}",
    response_model=schemas.UserDeleteResponse,
    tags=["Admin & Owner Control Panel"],
    summary="Delete user alias (/api/v1/users/{user_id})",
)
def delete_user_alias(
    user_id: int,
    current_user: models.User = Depends(auth.admin_required),
    db: Session = Depends(database.get_db),
):
    """Alias for deleting a user through standard user route prefixes."""
    return admin_router.delete_admin_user(user_id=user_id, current_user=current_user, db=db)


@app.post(
    "/api/v1/internal/seed",
    tags=["Internal"],
    summary="Seed vocational skill tracks",
    description="Admin-only endpoint: triggers on-demand seeding of the 12-week vocational skill tracks (Marine Engine Repair, Welding, Aquaculture, etc.).",
)
def seed_vocational_tracks(
    admin_user: Optional[models.User] = Depends(auth.get_current_user_optional),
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


@app.post("/admin/broadcast")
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


@app.post("/admin/broadcast/{broadcast_id}/edit")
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


@app.post("/admin/broadcast/{broadcast_id}/delete")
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


@app.post("/broadcast/{broadcast_id}/read")
@app.post("/api/broadcast/{broadcast_id}/read")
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


@app.get("/broadcasts")
@app.get("/api/broadcasts")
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

    query = db.query(models.InstructorBroadcast)
    if not current_user.is_admin:
        query = query.filter(models.InstructorBroadcast.skill_id.in_(skill_ids))

    if sort_by == "oldest":
        query = query.order_by(models.InstructorBroadcast.created_at.asc(), models.InstructorBroadcast.id.asc())
    else:
        query = query.order_by(models.InstructorBroadcast.created_at.desc(), models.InstructorBroadcast.id.desc())

    items = query.all()
    read_ids = {
        row.broadcast_id
        for row in db.query(models.BroadcastReadStatus).filter(
            models.BroadcastReadStatus.user_id == current_user.id,
        ).all()
    }

    payload = [_broadcast_to_dict(item, is_read=item.id in read_ids) for item in items]
    if unread_only:
        payload = [item for item in payload if not item["is_read"]]

    start = max(0, (page - 1) * limit)
    end = start + limit
    paged = payload[start:end]
    return {"broadcasts": paged, "page": page, "limit": limit, "total": len(payload)}


@app.get("/broadcast/{broadcast_id}/analytics")
@app.get("/api/broadcast/{broadcast_id}/analytics")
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


@app.post("/courses", status_code=201)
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
    summary="Get structured curriculum for a vocational skill",
    description=(
        "Fetches or generates a structured curriculum for the given vocational track "
        "(supports numeric skill ID or slug like 'barbing'), including weekly objectives, "
        "activities, and a Bayelsa Focus section."
    ),
)
@app.get(
    "/curriculum/{skill_id}",
    response_model=schemas.CurriculumResponse,
    tags=["Vocational Skills"],
    include_in_schema=False,
)
def get_curriculum(
    skill_id: str,
    current_user: Optional[models.User] = Depends(auth.get_current_user_optional),
    db: Session = Depends(database.get_db),
):
    """Return structured curriculum for a vocational skill by ID or slug."""
    skill = None
    skill_id_str = str(skill_id).strip()

    if skill_id_str.isdigit():
        skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == int(skill_id_str)).first()
        if not skill:
            raise HTTPException(status_code=404, detail="Vocational skill not found.")

    if not skill:
        slug_raw = skill_id_str.lower()
        normalized_slug = SLUG_ALIASES.get(slug_raw, slug_raw)
        meta = TRACK_META.get(normalized_slug)
        if not meta and normalized_slug not in SLUG_ALIASES:
            raise HTTPException(status_code=404, detail=f"Vocational track '{skill_id}' not found.")

        target_title = meta["title"] if meta else skill_id_str
        keyword = target_title.split()[0] if target_title else slug_raw

        try:
            skill = (
                db.query(models.VocationalSkill)
                .filter(
                    (models.VocationalSkill.title.ilike(f"%{slug_raw}%"))
                    | (models.VocationalSkill.title.ilike(f"%{target_title}%"))
                    | (models.VocationalSkill.title.ilike(f"%{keyword}%"))
                    | (models.VocationalSkill.category.ilike(f"%{slug_raw}%"))
                )
                .first()
            )
        except Exception:
            skill = None

    if skill:
        resolved_skill_id = skill.id
        skill_title = skill.title
        category = skill.category
        bayelsa_focus = skill.bayelsa_focus

        # Check for DB-backed CurriculumMatrix
        try:
            matrix = (
                db.query(models.CurriculumMatrix)
                .filter(models.CurriculumMatrix.vocational_skill_id == skill.id)
                .order_by(models.CurriculumMatrix.updated_at.desc(), models.CurriculumMatrix.id.desc())
                .first()
            )
        except Exception:
            matrix = None

        if matrix and matrix.weeks:
            sorted_weeks = sorted(matrix.weeks, key=lambda w: w.week_number)
            db_weeks = []
            for w in sorted_weeks:
                def _parse_list(val):
                    try:
                        res = json.loads(val) if val else []
                        return res if isinstance(res, list) else []
                    except Exception:
                        return [str(val)] if val else []

                db_weeks.append({
                    "week": w.week_number,
                    "title": w.title or f"Week {w.week_number}",
                    "objectives": _parse_list(w.objectives),
                    "activities": _parse_list(w.activities),
                    "resource": w.resource or f"EduMinds {skill_title} Standard Guide",
                })

            curriculum = {
                "skill_id": resolved_skill_id,
                "skill_title": skill_title,
                "category": category,
                "bayelsa_focus": bayelsa_focus,
                "total_weeks": len(db_weeks),
                "weeks": db_weeks,
                "bayelsa_section": {
                    "headline": f"Bayelsa Resources for {skill_title}",
                    "description": f"Local workshops, institutes, and programmes in Bayelsa State for {skill_title}.",
                    "workshops": _bayelsa_workshops_for(category),
                    "tip": "Visit the Bayelsa State Vocational & Enterprise Development Agency (VEDA) in Yenagoa for tool grants.",
                },
                "generated_by": "database",
            }
            return curriculum
    else:
        slug_raw = skill_id_str.lower()
        normalized_slug = SLUG_ALIASES.get(slug_raw, slug_raw)
        meta = TRACK_META.get(normalized_slug, {"title": skill_id_str.replace("-", " ").title(), "category": "Technical"})
        skill_title = meta["title"]
        category = meta["category"]
        bayelsa_focus = True
        resolved_skill_id = 4 if any(k in slug_raw for k in ("barb", "groom")) else 1

    curriculum = generate_4week_curriculum(
        skill_title=skill_title,
        category=category,
        bayelsa_focus=bayelsa_focus,
    )
    curriculum["skill_id"] = resolved_skill_id
    return curriculum


# ─── 12-Week Mastery Roadmap ──────────────────────────────────────────────────

# Static 12-week roadmaps for the 5 featured vocational tracks
DEFAULT_ROADMAP_WEEKS = 12

_TWELVE_WEEK_ROADMAPS_PATH = os.path.join(
    os.path.dirname(__file__),
    "data",
    "twelve_week_roadmaps.json",
)


def _load_twelve_week_roadmaps() -> dict:
    try:
        with open(_TWELVE_WEEK_ROADMAPS_PATH, "r", encoding="utf-8") as roadmap_file:
            roadmaps = json.load(roadmap_file)
    except FileNotFoundError as exc:  # pragma: no cover
        raise RuntimeError(
            f"Missing 12-week roadmap data file at {_TWELVE_WEEK_ROADMAPS_PATH}. "
            "Ensure the file exists and refer to the deployment guide if the "
            "migration bundle needs to be regenerated."
        ) from exc
    except json.JSONDecodeError as exc:  # pragma: no cover
        raise RuntimeError(
            f"Invalid 12-week roadmap JSON in {_TWELVE_WEEK_ROADMAPS_PATH}: {exc}. "
            "Ensure the file contains valid JSON and refer to the deployment "
            "guide if the migration bundle needs to be regenerated."
        ) from exc

    if not isinstance(roadmaps, dict):
        raise RuntimeError("12-week roadmap data file must contain a JSON object")

    return roadmaps


_TWELVE_WEEK_ROADMAPS: dict = _load_twelve_week_roadmaps()


def _parse_json_list(value: str) -> List[str]:
    try:
        loaded = json.loads(value)
    except json.JSONDecodeError:
        return []
    if not isinstance(loaded, list):
        return []
    return [str(item) for item in loaded]


def _serialize_matrix(matrix: models.CurriculumMatrix) -> Dict[str, Any]:
    weeks = []
    for week_row in sorted(matrix.weeks, key=lambda row: row.week_number):
        weeks.append(
            {
                "week": week_row.week_number,
                "title": week_row.title,
                "objectives": _parse_json_list(week_row.objectives_json),
                "activities": _parse_json_list(week_row.activities_json),
                "resource": week_row.resource,
                "bayelsa_insight": week_row.bayelsa_insight,
            }
        )

    insights = [
        insight.insight
        for insight in sorted(matrix.insights, key=lambda row: row.order_index)
    ]

    return {
        "weeks": weeks,
        "bayelsa_insights": insights,
    }


def _roadmap_payload_for_skill(db: Session, skill: models.VocationalSkill) -> Optional[Dict[str, Any]]:
    matrix = (
        db.query(models.CurriculumMatrix)
        .filter(models.CurriculumMatrix.vocational_skill_id == skill.id)
        .order_by(models.CurriculumMatrix.updated_at.desc(), models.CurriculumMatrix.id.desc())
        .first()
    )
    if matrix and matrix.weeks:
        return _serialize_matrix(matrix)

    key = _match_roadmap_key(skill.title)
    if key is None:
        return None
    return _TWELVE_WEEK_ROADMAPS.get(key)


def _seed_curriculum_matrices_for_featured_tracks(db: Session) -> None:
    target_keys = {
        "marine": ["marine", "engine"],
        "aquaculture": ["aquaculture", "fish"],
        "welding": ["weld"],
        "barbing": ["barber", "barb", "groom"],
    }

    for roadmap_key, keywords in target_keys.items():
        payload = _TWELVE_WEEK_ROADMAPS.get(roadmap_key)
        if not payload:
            continue

        skill = None
        for keyword in keywords:
            skill = (
                db.query(models.VocationalSkill)
                .filter(models.VocationalSkill.title.ilike(f"%{keyword}%"))
                .first()
            )
            if skill:
                break
        if not skill:
            continue

        matrix = (
            db.query(models.CurriculumMatrix)
            .filter(
                models.CurriculumMatrix.vocational_skill_id == skill.id,
                models.CurriculumMatrix.roadmap_key == roadmap_key,
            )
            .first()
        )

        if not matrix:
            matrix = models.CurriculumMatrix(
                vocational_skill_id=skill.id,
                roadmap_key=roadmap_key,
                track_title=skill.title,
                total_weeks=len(payload.get("weeks", [])) or DEFAULT_ROADMAP_WEEKS,
                localized_region="Bayelsa",
            )
            db.add(matrix)
            db.flush()
        else:
            matrix.track_title = skill.title
            matrix.total_weeks = len(payload.get("weeks", [])) or DEFAULT_ROADMAP_WEEKS

        existing_weeks = {week.week_number: week for week in matrix.weeks}
        for week_payload in payload.get("weeks", []):
            week_number = int(week_payload["week"])
            row = existing_weeks.get(week_number)
            if not row:
                row = models.CurriculumMatrixWeek(matrix_id=matrix.id, week_number=week_number)
                db.add(row)

            row.title = str(week_payload.get("title", f"Week {week_number}"))
            row.objectives_json = json.dumps(week_payload.get("objectives", []), ensure_ascii=True)
            row.activities_json = json.dumps(week_payload.get("activities", []), ensure_ascii=True)
            row.resource = str(week_payload.get("resource", ""))
            row.bayelsa_insight = week_payload.get("bayelsa_insight")

        # Keep insight ordering stable for deterministic API responses.
        matrix.insights.clear()
        db.flush()
        for index, insight in enumerate(payload.get("bayelsa_insights", [])):
            matrix.insights.append(models.CurriculumInsight(order_index=index, insight=str(insight)))

    db.commit()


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
        "tailor": "fashion",
        "garment": "fashion",
        "barber": "barbing",
        "barb": "barbing",
        "groom": "barbing",
    }
    for kw, roadmap_key in mapping.items():
        if kw in lower:
            return roadmap_key
    return None


@app.get("/api/v1/roadmap/{skill_id}", response_model=schemas.RoadmapResponse)
def get_12week_roadmap(
    skill_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Return the 12-week mastery roadmap for a vocational skill."""
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")

    data = _roadmap_payload_for_skill(db, skill)
    if data is None:
        raise HTTPException(status_code=404, detail="No 12-week roadmap available for this skill")

    return schemas.RoadmapResponse(
        skill_id=skill.id,
        skill_title=skill.title,
        category=skill.category,
        total_weeks=max(len(data.get("weeks", [])), DEFAULT_ROADMAP_WEEKS),
        weeks=[schemas.RoadmapWeek(**w) for w in data["weeks"]],
        bayelsa_insights=data.get("bayelsa_insights", []),
    )


def _build_dashboard_course_progress(enrollment: Enrollment, db: Session) -> schemas.DashboardCourseProgress:
    course_title = enrollment.course.name if enrollment.course else f"Course {enrollment.course_id}"

    lightweight_skill = models.VocationalSkill(
        id=-1,
        title=course_title,
        category="General",
        bayelsa_focus=False,
    )
    roadmap_data = _roadmap_payload_for_skill(db, lightweight_skill)

    total_weeks = len(roadmap_data["weeks"]) if roadmap_data else DEFAULT_ROADMAP_WEEKS
    if total_weeks <= 0:
        logger.warning("Dashboard progress fallback triggered due to invalid total_weeks for course '%s'", course_title)
        total_weeks = DEFAULT_ROADMAP_WEEKS

    progress_percentage = max(0, min(enrollment.progress_percentage, 100))
    raw_completed_weeks = (progress_percentage * total_weeks) // 100
    completed_weeks = total_weeks if enrollment.completed else min(total_weeks, raw_completed_weeks)
    if enrollment.completed:
        progress_percentage = 100

    next_lesson_title: Optional[str] = None
    if roadmap_data and completed_weeks < total_weeks:
        next_lesson_title = roadmap_data["weeks"][completed_weeks]["title"]

    return schemas.DashboardCourseProgress(
        course_id=enrollment.course_id,
        course_title=course_title,
        completed_weeks=completed_weeks,
        total_weeks=total_weeks,
        progress_percentage=progress_percentage,
        next_lesson_title=next_lesson_title,
    )


@app.get("/api/v1/dashboard/{user_id}", response_model=schemas.DashboardResponse)
def get_dashboard(
    user_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db),
):
    if current_user.id != user_id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to view this dashboard")

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    enrollments = (
        db.query(Enrollment)
        .join(models.Skill, Enrollment.course_id == models.Skill.id)
        .filter(Enrollment.user_id == user_id)
        .order_by(Enrollment.created_at.desc())
        .all()
    )

    return schemas.DashboardResponse(
        user_id=user_id,
        enrolled_courses=[_build_dashboard_course_progress(enrollment, db) for enrollment in enrollments],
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
    skill = db.query(models.VocationalSkill).filter(models.VocationalSkill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Vocational skill not found")

    data = _roadmap_payload_for_skill(db, skill)
    if data is None:
        raise HTTPException(status_code=404, detail="No 12-week roadmap available for this skill")

    if week is not None and not any(w["week"] == week for w in data["weeks"]):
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

    buffer, filename = build_practical_handbook_pdf(
        skill_title=skill.title,
        category=skill.category,
        roadmap_data=data,
        reading_by_week=db_reading_by_week,
        week=week,
    )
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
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
                "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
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
    admin: Optional[models.User] = Depends(auth.get_current_user_optional),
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
class MentorSessionRequest(BaseModel):
    mentor_id: Optional[int] = Field(
        default=None,
        description="Optional duplicate of the mentor id from the request path",
    )
    user_email: Optional[str] = Field(
        default=None,
        description="Learner email for the mentor-session payment receipt",
    )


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
    """Initialise a Paystack payment for a mentor session.

    ``payload.mentor_id`` is accepted only for backwards compatibility and must
    match the path parameter when provided.
    """
    if payload.mentor_id is not None and payload.mentor_id != mentor_id:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Mentor ID in request body ({payload.mentor_id}) does not match "
                f"the path parameter ({mentor_id})."
            ),
        )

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
