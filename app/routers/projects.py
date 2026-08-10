"""projects.py — Student practical project submission endpoints.

Students submit hands-on practical work (a photo or a written work log) for a
vocational track and a given week. The endpoint authenticates the student,
saves any uploaded image to local storage (offline-first friendly), persists a
``ProjectSubmission`` row, and runs a lightweight mock AI evaluation so the
learner gets immediate feedback even on low-bandwidth connections.

Endpoints
---------
POST /api/v1/projects
    Multipart form: ``track_id``, ``week_number``, ``project_type``,
    optional ``image`` (UploadFile), optional ``notes``, optional ``metadata``.
    Returns the created submission with an AI score/feedback.

GET /api/v1/projects
    Returns the current user's project submissions (newest first).

GET /api/v1/projects/{submission_id}
    Returns a single submission owned by the current user.
"""

import hashlib
import json
import logging
import os
from typing import List, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/projects",
    tags=["Projects"],
)

# Local (offline-first) upload directory shared with the video uploads.
_UPLOADS_DIR = os.path.abspath(
    os.getenv(
        "EDUMINDS_UPLOADS_DIR",
        os.path.join(os.path.dirname(__file__), "..", "..", "uploads"),
    )
)
os.makedirs(_UPLOADS_DIR, exist_ok=True)

# Image size cap — keeps payloads light for Bayelsa mobile networks.
_MAX_IMAGE_BYTES = 8 * 1024 * 1024  # 8 MB

_ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic"}

# Valid submission statuses.
VALID_STATUSES = {"pending", "ai_evaluated", "instructor_approved", "needs_revision"}

# ── Track-specific mock AI feedback banks ────────────────────────────────────

_TRACK_FEEDBACK: dict = {
    "barbing": [
        ("Outstanding fade transition and clean edge-up lines — your razor control is "
         "world-class. Work on blending your mid-skin fade seamlessly; consistent guard "
         "changes are the hallmark of a master barber."),
        ("Excellent client consultation and scalp preparation technique. Focus on your "
         "scissor-over-comb rhythm on the top section — even tension produces uniform "
         "length throughout."),
        ("Your taper on the neckline is precise and professional. Practice your beard "
         "shaping technique next — symmetrical cheek lines and a crisp jaw outline "
         "elevate any style."),
    ],
    "welding": [
        ("Great weld bead and consistent travel speed — your arc control is solid. "
         "Ensure your weld toes are fully fused and check for undercut on the "
         "finish pass in humid conditions."),
        ("Excellent joint preparation and clean base metal. Focus on maintaining a "
         "steady arc length and watching your heat input to avoid distortion on "
         "thin-gauge material."),
        ("Your tack-and-fit sequence is well organised. Next step: practice a "
         "full-penetration root pass on pipe to AWS D1.1 standard."),
    ],
    "marine": [
        ("Clean disassembly and careful part labelling — your service discipline is "
         "excellent. Make sure you torque the cylinder head to spec on reassembly "
         "for riverine operators."),
        ("Good diagnostic sequence and clear fault documentation. Focus on your "
         "corrosion-control routine — washdown and greasing extend component life "
         "in brackish water."),
        ("Your fuel-system rebuild is thorough and well documented. Next step: "
         "practise a live carburettor tuning on a running outboard."),
    ],
    "aquaculture": [
        ("Balanced feed ration and clean record keeping — your pond management is on "
         "track. Monitor dissolved oxygen in the late afternoon to avoid stress."),
        ("Good water-quality sampling technique. Keep ammonia below 0.02 mg/L and "
         "test after heavy rain, which is common across Bayelsa creeks."),
        ("Your stocking-density calculation is correct. Focus on biosecurity — a "
         "foot-bath and net sterilisation routine prevents columnaris outbreaks."),
    ],
    "tailoring": [
        ("Your seam allowances are consistent and stitching is straight — a sign of "
         "real discipline. Match your prints at the seams for a couture finish."),
        ("Excellent cutting precision and grain-line alignment. Finish your French "
         "seams and flat-felled edges to extend garment life."),
        ("Your hand-stitched hem is nearly invisible — outstanding. Practise dart "
         "placement next for that professional fitted silhouette."),
    ],
    "solar": [
        ("Great panel alignment and cable management. Ensure all wire terminations "
         "use heat-shrink insulation to prevent corrosion in humid Bayelsa weather."),
        ("Excellent grounding and charge-controller wiring. Tighten your MC4 crimps — "
         "a loose connection under load can arc and cause a fire."),
        ("Your battery-bank wiring is clean and symmetrical. Practise calculating the "
         "correct fuse rating for each sub-circuit to IEC 62109 standard."),
    ],
}

_DEFAULT_FEEDBACK = (
    "Your practical submission demonstrates a solid foundational understanding. "
    "Focus on refining your technique, double-checking safety protocols, and "
    "maintaining consistent quality throughout the entire task — these are the "
    "hallmarks of a world-class tradesperson."
)


def _pick_feedback(track: str, digest: int) -> str:
    """Return feedback from the track bank (or the generic fallback)."""
    normalised = (track or "").lower().strip()
    bank = _TRACK_FEEDBACK.get(normalised)
    if bank is None:
        for key in sorted(_TRACK_FEEDBACK, key=len, reverse=True):
            if key in normalised:
                bank = _TRACK_FEEDBACK[key]
                break
    if bank:
        return bank[digest % len(bank)]
    return _DEFAULT_FEEDBACK


def _mock_ai_evaluate(track_title: str, digest_input: str) -> dict:
    """Deterministic mock AI evaluation (idempotent per submission)."""
    digest = int(hashlib.sha256(digest_input.encode()).hexdigest(), 16)
    score = 55 + (digest % 43)  # realistic 55–97 range
    feedback = _pick_feedback(track_title, digest)
    status = "ai_evaluated" if score >= 70 else "needs_revision"
    return {"score": score, "feedback": feedback, "status": status}


def _serialize(row: models.ProjectSubmission, track_title: Optional[str] = None) -> schemas.ProjectSubmissionOut:
    """Build the outbound schema from a model row, hydrating the track title."""
    metadata = None
    if row.metadata_json:
        try:
            metadata = row.metadata_json
        except Exception:
            metadata = None
    return schemas.ProjectSubmissionOut(
        id=row.id,
        user_id=row.user_id,
        track_id=row.track_id,
        track_title=track_title,
        week_number=row.week_number,
        project_type=row.project_type,
        image_filename=row.image_filename,
        notes=row.notes,
        metadata=metadata,
        status=row.status,
        ai_score=row.ai_score,
        ai_feedback=row.ai_feedback,
        instructor_feedback=row.instructor_feedback,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def _track_title(db: Session, track_id: int) -> Optional[str]:
    skill = (
        db.query(models.VocationalSkill)
        .filter(models.VocationalSkill.id == track_id)
        .first()
    )
    return skill.title if skill else None


@router.post(
    "",
    response_model=schemas.ProjectSubmissionOut,
    status_code=201,
    summary="Submit a practical project (photo or notes)",
)
async def create_project_submission(
    track_id: int = Form(...),
    week_number: int = Form(1),
    project_type: str = Form("notes"),
    notes: Optional[str] = Form(None),
    metadata: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    """Create a project submission for the current student.

    ``project_type`` must be ``image`` or ``notes``. When ``image``, an ``image``
    file is required. ``metadata`` is an optional JSON string (e.g. offline queue
    id, device info). The server persists the row and runs a mock AI evaluation.
    """
    if project_type not in {"image", "notes"}:
        raise HTTPException(status_code=400, detail="project_type must be 'image' or 'notes'")

    if project_type == "image" and image is None:
        raise HTTPException(status_code=400, detail="An image file is required for project_type 'image'")

    # Validate the track exists.
    if not db.query(models.VocationalSkill).filter(models.VocationalSkill.id == track_id).first():
        raise HTTPException(status_code=404, detail="Vocational track not found")

    image_filename: Optional[str] = None
    if image is not None:
        ext = os.path.splitext(image.filename or "")[1].lower()
        if ext not in _ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported image type '{ext}'. Allowed: {', '.join(sorted(_ALLOWED_IMAGE_EXTENSIONS))}",
            )
        content = await image.read()
        if len(content) > _MAX_IMAGE_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"Image exceeds the {_MAX_IMAGE_BYTES // (1024 * 1024)} MB limit.",
            )
        image_filename = f"{uuid4().hex}{ext}"
        dest_path = os.path.join(_UPLOADS_DIR, image_filename)
        with open(dest_path, "wb") as out:
            out.write(content)
        await image.close()

    # Parse optional metadata JSON safely.
    metadata_dict = None
    if metadata:
        try:
            metadata_dict = json.loads(metadata)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="metadata must be a valid JSON string")

    track_title = _track_title(db, track_id)
    digest_input = f"{current_user.id}|{track_id}|{week_number}|{uuid4().hex}"
    ai_result = _mock_ai_evaluate(track_title or "", digest_input)

    row = models.ProjectSubmission(
        user_id=current_user.id,
        track_id=track_id,
        week_number=week_number,
        project_type=project_type,
        image_filename=image_filename,
        notes=notes,
        metadata_json=metadata_dict,
        status=ai_result["status"],
        ai_score=float(ai_result["score"]),
        ai_feedback=ai_result["feedback"],
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    logger.info("Project submission created: id=%s user=%s track=%s week=%s score=%s",
                row.id, current_user.id, track_id, week_number, row.ai_score)
    return _serialize(row, track_title)


@router.get(
    "",
    response_model=List[schemas.ProjectSubmissionOut],
    summary="List the current user's project submissions",
)
def list_my_project_submissions(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    """Return the current student's project submissions, newest first."""
    rows = (
        db.query(models.ProjectSubmission)
        .filter(models.ProjectSubmission.user_id == current_user.id)
        .order_by(models.ProjectSubmission.created_at.desc(), models.ProjectSubmission.id.desc())
        .all()
    )
    return [_serialize(row, _track_title(db, row.track_id)) for row in rows]


@router.get(
    "/{submission_id}",
    response_model=schemas.ProjectSubmissionOut,
    summary="Get a single project submission",
)
def get_project_submission(
    submission_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    """Return one submission owned by the current user."""
    row = (
        db.query(models.ProjectSubmission)
        .filter(
            models.ProjectSubmission.id == submission_id,
            models.ProjectSubmission.user_id == current_user.id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Project submission not found")
    return _serialize(row, _track_title(db, row.track_id))
