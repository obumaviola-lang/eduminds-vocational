"""
app/services/storage_service.py

S3-compatible and local fallback file storage service for EduMinds Vocational.
Supports:
- AWS S3 / Cloudflare R2 / MinIO when S3 credentials are provided.
- High-performance local storage fallback (`uploads/showcase/`) for offline/local development.
- Secure filename generation (UUID4 + sanitized extension).
- Content-type validation and max size checks.
"""

import logging
import os
import uuid
from typing import Optional, Tuple
from fastapi import HTTPException, UploadFile, status

logger = logging.getLogger(__name__)

# Max upload sizes
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_VIDEO_SIZE_BYTES = 500 * 1024 * 1024  # 500 MB

ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".gif"}
ALLOWED_VIDEO_EXTS = {".mp4", ".mov", ".webm"}

# Local Storage Directory
_PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LOCAL_UPLOADS_DIR = os.getenv("EDUMINDS_UPLOADS_DIR", os.path.join(_PROJECT_ROOT, "uploads"))
SHOWCASE_DIR = os.path.join(LOCAL_UPLOADS_DIR, "showcase")
os.makedirs(SHOWCASE_DIR, exist_ok=True)

# S3 Configuration from Environment
S3_BUCKET = os.getenv("AWS_BUCKET_NAME")
S3_ACCESS_KEY = os.getenv("AWS_ACCESS_KEY_ID")
S3_SECRET_KEY = os.getenv("AWS_SECRET_ACCESS_KEY")
S3_REGION = os.getenv("AWS_REGION", "us-east-1")
S3_ENDPOINT_URL = os.getenv("AWS_ENDPOINT_URL")  # e.g., Cloudflare R2 or MinIO
S3_PUBLIC_BASE_URL = os.getenv("S3_PUBLIC_BASE_URL")  # e.g., https://cdn.eduminds.org/


def is_s3_configured() -> bool:
    """Returns True if valid S3 environment credentials are present."""
    return bool(S3_BUCKET and S3_ACCESS_KEY and S3_SECRET_KEY)


def _get_boto3_client():
    """Create S3 client if boto3 is installed and credentials exist."""
    try:
        import boto3
        from botocore.config import Config

        cfg = Config(signature_version="s3v4")
        kwargs = {
            "service_name": "s3",
            "aws_access_key_id": S3_ACCESS_KEY,
            "aws_secret_access_key": S3_SECRET_KEY,
            "region_name": S3_REGION,
            "config": cfg,
        }
        if S3_ENDPOINT_URL:
            kwargs["endpoint_url"] = S3_ENDPOINT_URL
        return boto3.client(**kwargs)
    except Exception as e:
        logger.warning("Failed to initialize boto3 client: %s. Falling back to local storage.", e)
        return None


async def save_uploaded_file(file: UploadFile, subfolder: str = "showcase") -> Tuple[str, str, int, str]:
    """
    Saves an uploaded file to S3 (if configured) or local disk.
    
    Returns:
        (public_url, filename, size_bytes, storage_type)
    """
    original_filename = file.filename or "upload.jpg"
    ext = os.path.splitext(original_filename)[1].lower()
    
    if not ext:
        ext = ".jpg"

    if ext not in ALLOWED_IMAGE_EXTS and ext not in ALLOWED_VIDEO_EXTS:
        allowed = ", ".join(sorted(ALLOWED_IMAGE_EXTS | ALLOWED_VIDEO_EXTS))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{ext}'. Allowed extensions: {allowed}",
        )

    # Stream file in 1 MB chunks to local disk first so large videos never exhaust RAM
    target_dir = os.path.join(LOCAL_UPLOADS_DIR, subfolder)
    os.makedirs(target_dir, exist_ok=True)
    unique_filename = f"{uuid.uuid4().hex}{ext}"
    local_path = os.path.join(target_dir, unique_filename)
    max_limit = MAX_VIDEO_SIZE_BYTES if ext in ALLOWED_VIDEO_EXTS else MAX_IMAGE_SIZE_BYTES

    size_bytes = 0
    with open(local_path, "wb") as f:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            size_bytes += len(chunk)
            if size_bytes > max_limit:
                f.close()
                if os.path.exists(local_path):
                    os.remove(local_path)
                mb_limit = max_limit // (1024 * 1024)
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"File exceeds the {mb_limit}MB size limit.",
                )
            f.write(chunk)

    content_type = file.content_type or ("video/mp4" if ext in ALLOWED_VIDEO_EXTS else "image/jpeg")

    # Try S3 upload first if credentials are set (streaming from disk via upload_file)
    if is_s3_configured():
        s3_client = _get_boto3_client()
        if s3_client:
            try:
                s3_key = f"{subfolder}/{unique_filename}"
                s3_client.upload_file(
                    local_path,
                    S3_BUCKET,
                    s3_key,
                    ExtraArgs={"ContentType": content_type, "ACL": "public-read"},
                )
                if S3_PUBLIC_BASE_URL:
                    url = f"{S3_PUBLIC_BASE_URL.rstrip('/')}/{s3_key}"
                else:
                    url = f"https://{S3_BUCKET}.s3.{S3_REGION}.amazonaws.com/{s3_key}"
                logger.info("Successfully uploaded to S3: %s", url)
                try:
                    os.remove(local_path)
                except OSError:
                    pass
                return url, unique_filename, size_bytes, "s3"
            except Exception as e:
                logger.error("S3 upload failed: %s. Falling back to local storage.", e)

    url = f"/uploads/{subfolder}/{unique_filename}"
    logger.info("Saved file locally to: %s", local_path)
    return url, unique_filename, size_bytes, "local"
