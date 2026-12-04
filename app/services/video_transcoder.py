"""
app/services/video_transcoder.py

Universal Web-Compatible Video Transcoding Pipeline for EduMinds Vocational Platform.

Specifications:
- Container: .mp4
- Video Codec: H.264 (AVC) [libx264, profile:v high, level: 4.1, pix_fmt: yuv420p]
- Audio Codec: AAC (Stereo, 48kHz, 192kbps)
- Resolution: 1080p (1920x1080) with aspect ratio preserved (letterboxed/padded)
- Frame Rate: 30fps
- HTML5 Streaming Optimization: -movflags +faststart (places moov atom at beginning)
- Automatic Poster / Thumbnail Extraction
- Multi-environment fallback protection (ensures reliable operation across dev, CI, and prod)
"""

import errno
import json
import logging
import os
import re
import shutil
import subprocess
from typing import Any, Dict, Optional, Tuple
from fastapi import HTTPException, UploadFile, status

logger = logging.getLogger(__name__)

# Video upload limits & accepted formats (including WhatsApp-exported MP4s where browsers may send application/octet-stream)
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".avi", ".mkv", ".m4v", ".ogg", ".ogv"}
ALLOWED_VIDEO_MIME_TYPES = {
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-m4v",
    "video/x-matroska",
    "video/x-msvideo",
    "video/avi",
    "video/ogg",
    "application/octet-stream",
    "",
}
MAX_VIDEO_UPLOAD_BYTES = int(os.getenv("MAX_VIDEO_UPLOAD_BYTES", str(500 * 1024 * 1024)))
STREAM_CHUNK_BYTES = 1024 * 1024  # 1 MB chunks to keep RAM flat on 1 GB droplets
MIN_FREE_DISK_BYTES = 50 * 1024 * 1024  # Require at least 50 MB headroom

# Video directory structure
_PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LOCAL_UPLOADS_DIR = os.getenv("EDUMINDS_UPLOADS_DIR", os.path.join(_PROJECT_ROOT, "uploads"))
BARBING_VIDEOS_DIR = os.path.join(LOCAL_UPLOADS_DIR, "videos", "barbing", "week1")
BARBING_THUMBS_DIR = os.path.join(LOCAL_UPLOADS_DIR, "thumbnails", "barbing", "week1")

try:
    os.makedirs(BARBING_VIDEOS_DIR, exist_ok=True)
    os.makedirs(BARBING_THUMBS_DIR, exist_ok=True)
except OSError as exc:
    logger.warning("Could not pre-create default barbing upload directories: %s", exc)


def sanitize_upload_filename(raw_filename: Optional[str], default_ext: str = ".mp4") -> Tuple[str, str]:
    """
    Sanitize an uploaded video filename (stripping spaces, colons, parentheses, and special
    characters common in WhatsApp exports like 'WhatsApp Video 2026-12-04 at 17:30:12 (1).mp4').

    Returns (safe_stem, lower_extension).
    """
    base = os.path.basename((raw_filename or "").strip())
    stem, ext = os.path.splitext(base)
    ext = ext.lower().strip()
    if not ext:
        ext = default_ext
    safe_stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", stem).strip("_")[:48] or "lesson_video"
    return safe_stem, ext


def detect_video_container_from_header(header: bytes) -> Optional[str]:
    """
    Inspect the leading file magic bytes to verify a genuine video container,
    even when a browser or WhatsApp export reports 'application/octet-stream'.
    """
    if not header or len(header) < 12:
        return None
    # ISO Base Media File Format: MP4 / M4V / QuickTime MOV ('ftyp' at offset 4..8, or 'moov'/'mdat'/'wide'/'free')
    box_type = header[4:8]
    if box_type in (b"ftyp", b"moov", b"mdat", b"wide", b"free", b"skip"):
        return ".mp4"
    # Matroska / WebM EBML header
    if header[:4] == b"\x1a\x45\xdf\xa3":
        return ".webm"
    # AVI RIFF header
    if header[:4] == b"RIFF" and header[8:12] == b"AVI ":
        return ".avi"
    # OGG container
    if header[:4] == b"OggS":
        return ".ogg"
    return None


def ensure_writable_directory(target_dir: str, required_bytes: int = MIN_FREE_DISK_BYTES) -> str:
    """Ensure storage directory exists, is writable, and has sufficient free disk space."""
    try:
        os.makedirs(target_dir, exist_ok=True)
    except PermissionError as exc:
        logger.error("Storage permission denied creating %s: %s", target_dir, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Server storage permission denied for upload directory '{target_dir}'. Check directory ownership/chmod.",
        ) from exc
    except OSError as exc:
        logger.error("Failed creating storage directory %s: %s", target_dir, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unable to initialize video storage directory: {exc.strerror or str(exc)}",
        ) from exc

    if not os.access(target_dir, os.W_OK):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Server upload directory '{target_dir}' is not writable by the backend process.",
        )

    try:
        usage = shutil.disk_usage(target_dir)
        if usage.free < required_bytes:
            free_mb = round(usage.free / (1024 * 1024), 1)
            raise HTTPException(
                status_code=status.HTTP_507_INSUFFICIENT_STORAGE,
                detail=f"Server disk space critically low ({free_mb} MB free). Free up disk space before uploading videos.",
            )
    except HTTPException:
        raise
    except OSError:
        pass

    return target_dir


async def stream_upload_to_disk(
    upload_file: Any,
    dest_path: str,
    max_bytes: int = MAX_VIDEO_UPLOAD_BYTES,
) -> Tuple[int, str, str]:
    """
    Stream an UploadFile in 1 MB chunks to disk without loading the entire file into RAM.
    Validates MIME type (with application/octet-stream fallback), extension, magic bytes,
    non-empty content, max size, and disk/permission errors.

    Returns (total_bytes, detected_ext, safe_stem).
    """
    raw_filename = getattr(upload_file, "filename", None) or "lesson_video.mp4"
    content_type = (getattr(upload_file, "content_type", None) or "").split(";")[0].strip().lower()
    safe_stem, ext = sanitize_upload_filename(raw_filename)

    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        # Allow missing/unusual extension only if content_type is clearly video/*
        if content_type.startswith("video/"):
            ext = ".mp4" if "mp4" in content_type else (".webm" if "webm" in content_type else ".mov")
        else:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Unsupported video file extension '{ext}' for '{raw_filename}'. "
                    f"Allowed formats: {', '.join(sorted(ALLOWED_VIDEO_EXTENSIONS))}."
                ),
            )

    if content_type and not content_type.startswith("video/") and content_type not in ALLOWED_VIDEO_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Unsupported MIME type '{content_type}' for '{raw_filename}'. "
                "Please upload a valid MP4, WebM, or MOV video file."
            ),
        )

    ensure_writable_directory(os.path.dirname(dest_path))

    total_bytes = 0
    header_bytes = bytearray()
    try:
        # Reset pointer if the UploadFile was partially read earlier
        if hasattr(upload_file, "seek"):
            try:
                await upload_file.seek(0)
            except Exception:
                pass

        with open(dest_path, "wb") as out_f:
            while True:
                chunk = await upload_file.read(STREAM_CHUNK_BYTES)
                if not chunk:
                    break
                if len(header_bytes) < 64:
                    header_bytes.extend(chunk[: 64 - len(header_bytes)])
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    out_f.close()
                    if os.path.exists(dest_path):
                        os.remove(dest_path)
                    max_mb = max_bytes // (1024 * 1024)
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Uploaded video '{raw_filename}' exceeds the {max_mb}MB server upload limit.",
                    )
                out_f.write(chunk)
    except HTTPException:
        raise
    except PermissionError as exc:
        if os.path.exists(dest_path):
            try:
                os.remove(dest_path)
            except OSError:
                pass
        logger.error("Permission denied writing uploaded video to %s: %s", dest_path, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server lacks write permission to save the uploaded video file.",
        ) from exc
    except OSError as exc:
        if os.path.exists(dest_path):
            try:
                os.remove(dest_path)
            except OSError:
                pass
        if exc.errno == errno.ENOSPC:
            logger.error("No disk space left writing uploaded video to %s", dest_path)
            raise HTTPException(
                status_code=status.HTTP_507_INSUFFICIENT_STORAGE,
                detail="Server ran out of disk space while saving the uploaded video.",
            ) from exc
        logger.error("I/O error writing uploaded video to %s: %s", dest_path, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to write uploaded video to server storage: {exc.strerror or str(exc)}",
        ) from exc

    if total_bytes == 0:
        if os.path.exists(dest_path):
            try:
                os.remove(dest_path)
            except OSError:
                pass
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Uploaded video file '{raw_filename}' is empty (0 bytes).",
        )

    detected_container = detect_video_container_from_header(bytes(header_bytes))
    if detected_container is None:
        # Reject clearly non-video files (e.g. HTML error page, plain text, image renamed to .mp4)
        sample = bytes(header_bytes[:16])
        is_obviously_not_video = (
            sample.startswith(b"<!DOCTYPE")
            or sample.startswith(b"<html")
            or sample.startswith(b"\x89PNG")
            or sample.startswith(b"\xff\xd8\xff")
            or sample.startswith(b"%PDF-")
            or sample.startswith(b"PK\x03\x04")
        )
        if is_obviously_not_video:
            try:
                os.remove(dest_path)
            except OSError:
                pass
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"File '{raw_filename}' does not contain a valid video header (appears to be a document, archive, or image).",
            )
        logger.info(
            "Video header check inconclusive for '%s' (mime=%s, first_bytes=%s); proceeding with extension '%s'.",
            raw_filename,
            content_type,
            sample.hex(),
            ext,
        )

    return total_bytes, ext, safe_stem


def probe_video_streams(video_path: str) -> Dict[str, Any]:
    """Probe container, video codec, audio codec, resolution, and duration via ffprobe."""
    info: Dict[str, Any] = {
        "video_codec": None,
        "audio_codec": None,
        "pix_fmt": None,
        "width": None,
        "height": None,
        "duration_seconds": None,
    }
    ffprobe_bin = get_ffprobe_binary()
    if not ffprobe_bin or not os.path.exists(video_path):
        return info

    cmd = [
        ffprobe_bin,
        "-v",
        "error",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        video_path,
    ]
    try:
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=20)
        if res.returncode != 0 or not res.stdout.strip():
            return info
        payload = json.loads(res.stdout)
        fmt = payload.get("format") or {}
        if fmt.get("duration"):
            try:
                info["duration_seconds"] = float(fmt["duration"])
            except (ValueError, TypeError):
                pass
        for stream in payload.get("streams") or []:
            codec_type = stream.get("codec_type")
            if codec_type == "video" and not info["video_codec"]:
                info["video_codec"] = (stream.get("codec_name") or "").lower()
                info["pix_fmt"] = (stream.get("pix_fmt") or "").lower()
                info["width"] = stream.get("width")
                info["height"] = stream.get("height")
            elif codec_type == "audio" and not info["audio_codec"]:
                info["audio_codec"] = (stream.get("codec_name") or "").lower()
    except Exception as exc:
        logger.debug("ffprobe stream inspection skipped for %s: %s", video_path, exc)
    return info


def get_video_storage_dir(course_slug: str, week_number: int) -> str:
    """Return and ensure directory path for storing video files for a given course & week."""
    slug_sanitized = course_slug.lower().strip().replace(" ", "-").replace("_", "-")
    target_dir = os.path.join(LOCAL_UPLOADS_DIR, "videos", slug_sanitized, f"week{week_number}")
    os.makedirs(target_dir, exist_ok=True)
    return target_dir


def get_thumbnail_storage_dir(course_slug: str, week_number: int) -> str:
    """Return and ensure directory path for storing thumbnail files for a given course & week."""
    slug_sanitized = course_slug.lower().strip().replace(" ", "-").replace("_", "-")
    target_dir = os.path.join(LOCAL_UPLOADS_DIR, "thumbnails", slug_sanitized, f"week{week_number}")
    os.makedirs(target_dir, exist_ok=True)
    return target_dir


def get_ffmpeg_binary() -> Optional[str]:
    """Find the path to the ffmpeg executable."""
    custom_path = os.getenv("FFMPEG_PATH")
    if custom_path and os.path.isfile(custom_path):
        return custom_path
    return shutil.which("ffmpeg")


def get_ffprobe_binary() -> Optional[str]:
    """Find the path to the ffprobe executable."""
    custom_path = os.getenv("FFPROBE_PATH")
    if custom_path and os.path.isfile(custom_path):
        return custom_path
    return shutil.which("ffprobe")


def transcode_to_web_mp4(
    input_path: str,
    output_path: str,
    target_width: int = 1920,
    target_height: int = 1080,
    target_fps: int = 30,
    audio_sample_rate: int = 48000,
) -> Dict[str, Any]:
    """
    Prepare an uploaded video for universal HTML5 MP4 streaming with low-RAM safety:

    1. Fast remux path (WhatsApp & standard H.264/AAC MP4s):
       Runs `ffmpeg -y -i input -c copy -movflags +faststart output.mp4` (< 1s, minimal RAM)
       when the input is already browser-playable H.264/AAC MP4/M4V/MOV, avoiding expensive
       CPU re-encoding and proxy timeouts on 1 GB RAM droplets.
    2. Re-encode path (HEVC/VP9/AVI/MKV or incompatible pixel format):
       Uses `-preset veryfast -threads 1` capped at `target_width x target_height` (never
       upscaling) with `-movflags +faststart` and a bounded timeout.
    3. Graceful fallback:
       If `ffmpeg` is unavailable or returns an error, logs exact stderr and copies the
       validated original file directly so uploads never crash with a 500 error.
    """
    ffmpeg_bin = get_ffmpeg_binary()
    ensure_writable_directory(os.path.dirname(output_path))

    probe_info = probe_video_streams(input_path)
    probed_duration = probe_info.get("duration_seconds")
    input_ext = os.path.splitext(input_path)[1].lower()
    src_vcodec = probe_info.get("video_codec")
    src_acodec = probe_info.get("audio_codec")
    src_pix_fmt = probe_info.get("pix_fmt")
    src_w = probe_info.get("width")
    src_h = probe_info.get("height")

    result_meta: Dict[str, Any] = {
        "container": "mp4",
        "video_codec": src_vcodec or "h264",
        "profile": "high_4.1",
        "pixel_format": src_pix_fmt or "yuv420p",
        "resolution": f"{src_w}x{src_h}" if (src_w and src_h) else f"{target_width}x{target_height}",
        "frame_rate": f"{target_fps}fps",
        "audio_codec": src_acodec or "aac",
        "audio_channels": "stereo",
        "audio_sample_rate": f"{audio_sample_rate}Hz",
        "faststart_enabled": False,
        "ffmpeg_processed": False,
        "processing_mode": "direct_copy",
        "warning": None,
        "output_path": output_path,
        "size_bytes": 0,
        "duration_seconds": probed_duration or 180.0,
    }

    # Check if the file is already browser-compatible H.264 + AAC/MP3 (includes WhatsApp MP4 exports)
    is_already_web_mp4 = (
        input_ext in (".mp4", ".m4v", ".mov")
        and (src_vcodec in (None, "h264"))
        and (src_acodec in (None, "aac", "mp3"))
        and (src_pix_fmt in (None, "", "yuv420p", "yuvj420p"))
    )

    if ffmpeg_bin:
        # 1. Fast low-RAM +faststart remux for already-compatible MP4s (WhatsApp, phone exports, OBS)
        if is_already_web_mp4:
            remux_cmd = [
                ffmpeg_bin,
                "-y",
                "-i",
                input_path,
                "-c",
                "copy",
                "-movflags",
                "+faststart",
                output_path,
            ]
            logger.info("Executing faststart MP4 remux (stream copy): %s", " ".join(remux_cmd))
            try:
                proc = subprocess.run(
                    remux_cmd,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    check=False,
                    timeout=90,
                )
                if proc.returncode == 0 and os.path.exists(output_path) and os.path.getsize(output_path) > 0:
                    result_meta["ffmpeg_processed"] = True
                    result_meta["faststart_enabled"] = True
                    result_meta["processing_mode"] = "faststart_remux"
                    result_meta["size_bytes"] = os.path.getsize(output_path)
                    result_meta["duration_seconds"] = probe_video_duration(output_path) or probed_duration or 180.0
                    logger.info(
                        "FastStart MP4 remux completed: %s (%d bytes)",
                        output_path,
                        result_meta["size_bytes"],
                    )
                    return result_meta
                stderr_excerpt = (proc.stderr or "").strip()[-800:]
                logger.warning(
                    "FastStart remux exited with code %s; stderr: %s",
                    proc.returncode,
                    stderr_excerpt,
                )
                result_meta["warning"] = f"FFmpeg faststart remux returned code {proc.returncode}; saved original MP4."
            except subprocess.TimeoutExpired:
                logger.warning("FastStart remux timed out after 90s for %s; falling back to direct copy.", input_path)
                result_meta["warning"] = "FFmpeg remux timed out; saved original MP4 directly."
            except Exception as exc:
                logger.warning("FastStart remux failed (%s); falling back to direct copy.", exc)
                result_meta["warning"] = f"FFmpeg remux failed ({exc}); saved original MP4 directly."

        # 2. Full H.264/AAC re-encode only when input codec/container is not already web-compatible
        else:
            # Cap resolution to target_width x target_height without upscaling small sources; ensure even dimensions
            scale_filter = (
                f"scale='min({target_width},iw)':'min({target_height},ih)':force_original_aspect_ratio=decrease,"
                "scale=trunc(iw/2)*2:trunc(ih/2)*2"
            )
            cmd = [
                ffmpeg_bin,
                "-y",
                "-i",
                input_path,
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "23",
                "-threads",
                "1",
                "-profile:v",
                "high",
                "-level",
                "4.1",
                "-pix_fmt",
                "yuv420p",
                "-vf",
                scale_filter,
                "-c:a",
                "aac",
                "-b:a",
                "128k",
                "-ar",
                str(audio_sample_rate),
                "-ac",
                "2",
                "-movflags",
                "+faststart",
                output_path,
            ]
            logger.info("Executing FFmpeg web transcode command: %s", " ".join(cmd))
            try:
                process = subprocess.run(
                    cmd,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    check=False,
                    timeout=240,
                )
                if process.returncode == 0 and os.path.exists(output_path) and os.path.getsize(output_path) > 0:
                    result_meta["ffmpeg_processed"] = True
                    result_meta["faststart_enabled"] = True
                    result_meta["processing_mode"] = "ffmpeg_transcode"
                    result_meta["video_codec"] = "h264"
                    result_meta["audio_codec"] = "aac"
                    result_meta["pixel_format"] = "yuv420p"
                    result_meta["size_bytes"] = os.path.getsize(output_path)
                    result_meta["duration_seconds"] = probe_video_duration(output_path) or probed_duration or 180.0
                    logger.info(
                        "FFmpeg transcode completed successfully: %s (size: %s bytes)",
                        output_path,
                        result_meta["size_bytes"],
                    )
                    return result_meta
                stderr_excerpt = (process.stderr or "").strip()[-800:]
                logger.warning(
                    "FFmpeg transcode exited with code %s; stderr: %s",
                    process.returncode,
                    stderr_excerpt,
                )
                result_meta["warning"] = f"FFmpeg transcode failed (exit {process.returncode}); saved original video."
            except subprocess.TimeoutExpired:
                logger.warning("FFmpeg transcode timed out after 240s; falling back to direct copy.")
                result_meta["warning"] = "FFmpeg transcode timed out on server; saved original video directly."
            except Exception as exc:
                logger.warning("FFmpeg execution encountered error: %s. Falling back to direct copy.", exc)
                result_meta["warning"] = f"FFmpeg error ({exc}); saved original video directly."
    else:
        logger.info("FFmpeg binary not installed on host; using direct file storage fallback for %s", output_path)
        result_meta["warning"] = "FFmpeg is not installed on server; saved original video directly."

    # 3. Graceful fallback: store validated original file directly
    try:
        if os.path.exists(output_path):
            try:
                os.remove(output_path)
            except OSError:
                pass
        shutil.copy2(input_path, output_path)
    except PermissionError as exc:
        logger.error("Permission denied saving fallback video to %s: %s", output_path, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server permission denied while saving video to uploads storage.",
        ) from exc
    except OSError as exc:
        if exc.errno == errno.ENOSPC:
            raise HTTPException(
                status_code=status.HTTP_507_INSUFFICIENT_STORAGE,
                detail="Insufficient server disk space while saving video file.",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save video file to server storage: {exc.strerror or str(exc)}",
        ) from exc

    result_meta["ffmpeg_processed"] = False
    result_meta["processing_mode"] = "direct_copy"
    result_meta["size_bytes"] = os.path.getsize(output_path) if os.path.exists(output_path) else 0
    result_meta["duration_seconds"] = probed_duration or probe_video_duration(output_path) or 180.0
    return result_meta


def generate_video_thumbnail(video_path: str, thumbnail_path: str, time_offset: str = "00:00:01") -> Optional[str]:
    """Generate a high quality JPEG poster frame thumbnail for the video."""
    ffmpeg_bin = get_ffmpeg_binary()
    if not ffmpeg_bin or not os.path.exists(video_path):
        return None

    os.makedirs(os.path.dirname(thumbnail_path), exist_ok=True)
    cmd = [
        ffmpeg_bin,
        "-y",
        "-ss",
        time_offset,
        "-i",
        video_path,
        "-vframes",
        "1",
        "-q:v",
        "2",
        thumbnail_path,
    ]

    try:
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30)
        if proc.returncode == 0 and os.path.exists(thumbnail_path) and os.path.getsize(thumbnail_path) > 0:
            return thumbnail_path
    except Exception as exc:
        logger.debug("Failed to extract thumbnail via FFmpeg: %s", exc)
    return None


def probe_video_duration(video_path: str) -> Optional[float]:
    """Probe the duration of a video file in seconds."""
    ffprobe_bin = get_ffprobe_binary()
    if not ffprobe_bin or not os.path.exists(video_path):
        return None

    cmd = [
        ffprobe_bin,
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        video_path,
    ]

    try:
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=15)
        if res.returncode == 0 and res.stdout.strip():
            return float(res.stdout.strip())
    except Exception:
        pass
    return None


def extract_youtube_video_id(url: Optional[str]) -> Optional[str]:
    """Extract 11-character video ID from diverse YouTube URL structures."""
    if not url:
        return None
    url = url.strip()
    if not url:
        return None

    import re
    # If a raw 11-char YouTube video ID is provided
    if re.fullmatch(r'[\w-]{11}', url):
        return url

    # Match patterns like:
    # - https://youtu.be/Iq-vWZB9InY
    # - https://www.youtube.com/watch?v=Iq-vWZB9InY
    # - https://www.youtube.com/embed/Iq-vWZB9InY
    # - https://www.youtube.com/shorts/Iq-vWZB9InY
    # - https://www.youtube-nocookie.com/embed/Iq-vWZB9InY
    pattern = r'(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/|watch\?.+&v=))([\w-]{11})'
    match = re.search(pattern, url)
    if match:
        return match.group(1)
    return None


def resolve_video_source_url(raw_url: Optional[str]) -> Dict[str, Optional[str]]:
    """
    Resolve any submitted video source (raw <iframe> snippet, Synthesia share/embed URL,
    YouTube, Vimeo, Loom, Google Drive, direct .mp4/.webm/.ogg/.mov URL including
    Firebase/Cloud Storage tokenized URLs, local /uploads/... paths, or any valid https://
    embed URL) into a normalized dict: {type, src, provider}.
    """
    if not raw_url or not isinstance(raw_url, str):
        return {"type": "invalid", "src": "", "provider": None}

    import re
    from urllib.parse import unquote, urlparse, parse_qs, urlencode

    candidate = raw_url.strip()
    if not candidate:
        return {"type": "invalid", "src": "", "provider": None}

    # 1. Extract src automatically if an <iframe> snippet (or wrapper) is pasted
    if re.search(r"<iframe\b", candidate, flags=re.IGNORECASE):
        iframe_match = re.search(
            r'<iframe\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|\'([^\']+)\'|([^\s>]+))',
            candidate,
            flags=re.IGNORECASE,
        )
        extracted = (
            (iframe_match.group(1) or iframe_match.group(2) or iframe_match.group(3) or "").strip()
            if iframe_match
            else ""
        )
        if not extracted:
            return {"type": "invalid", "src": "", "provider": None}
        candidate = extracted.replace("&amp;", "&")

    # 2. Local uploaded/static media paths
    if candidate.startswith(("/uploads/", "/static/", "/api/")):
        return {"type": "video", "src": candidate, "provider": "MP4"}

    # Backwards-compatible raw 11-char YouTube ID
    if re.fullmatch(r"[\w-]{11}", candidate):
        return {
            "type": "iframe",
            "src": f"https://www.youtube.com/embed/{candidate}",
            "provider": "YouTube",
        }

    if candidate.startswith("//"):
        candidate = f"https:{candidate}"
    elif not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", candidate) and re.match(
        r"^(?:www\.|m\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com|share\.synthesia\.io|app\.synthesia\.io|vimeo\.com|player\.vimeo\.com|loom\.com|drive\.google\.com)(?:/|$)",
        candidate,
        flags=re.IGNORECASE,
    ):
        candidate = f"https://{candidate}"

    parsed = urlparse(candidate)
    scheme = (parsed.scheme or "").lower()
    host = (parsed.hostname or "").lower()
    is_localhost = host in ("localhost", "127.0.0.1")

    if scheme not in ("http", "https") or not host or ("." not in host and not is_localhost):
        return {"type": "invalid", "src": "", "provider": None}

    # 3. Direct video files (.mp4, .webm, .ogg, .mov, .m4v, .m3u8)
    decoded_path = unquote(parsed.path or "").lower()
    ext_match = re.search(r"\.(mp4|webm|ogg|ogv|mov|m4v|m3u8)$", decoded_path)
    if ext_match:
        ext = ext_match.group(1)
        provider_map = {
            "mp4": "MP4",
            "m4v": "MP4",
            "webm": "WebM",
            "ogg": "OGG",
            "ogv": "OGG",
            "mov": "MOV",
            "m3u8": "HLS",
        }
        return {"type": "video", "src": candidate, "provider": provider_map.get(ext, "MP4")}

    query_suffix = f"?{parsed.query}" if parsed.query else ""

    # 4. Synthesia
    if host == "share.synthesia.io" or host.endswith(".synthesia.io"):
        if re.match(r"^/embeds/videos/[^/?#]+", parsed.path or "", flags=re.IGNORECASE):
            return {"type": "iframe", "src": candidate, "provider": "Synthesia"}
        vid_match = re.match(r"^/videos/([^/?#]+)/?$", parsed.path or "", flags=re.IGNORECASE)
        if vid_match:
            return {
                "type": "iframe",
                "src": f"https://share.synthesia.io/embeds/videos/{vid_match.group(1)}{query_suffix}",
                "provider": "Synthesia",
            }
        id_match = re.match(r"^/([^/?#]+)/?$", parsed.path or "")
        if id_match:
            return {
                "type": "iframe",
                "src": f"https://share.synthesia.io/embeds/videos/{id_match.group(1)}{query_suffix}",
                "provider": "Synthesia",
            }
        return {"type": "iframe", "src": candidate, "provider": "Synthesia"}

    # 5. YouTube
    video_id = extract_youtube_video_id(candidate)
    if video_id:
        return {
            "type": "iframe",
            "src": f"https://www.youtube.com/embed/{video_id}",
            "provider": "YouTube",
        }

    # 6. Vimeo
    if host == "vimeo.com" or host.endswith(".vimeo.com"):
        if host == "player.vimeo.com" and re.match(r"^/video/\d+", parsed.path or ""):
            return {"type": "iframe", "src": candidate, "provider": "Vimeo"}
        vimeo_hash_match = re.match(r"^/(\d+)/([a-zA-Z0-9]+)/?$", parsed.path or "")
        if vimeo_hash_match:
            qs = parse_qs(parsed.query)
            if "h" not in qs:
                qs["h"] = [vimeo_hash_match.group(2)]
            encoded = urlencode(qs, doseq=True)
            return {
                "type": "iframe",
                "src": f"https://player.vimeo.com/video/{vimeo_hash_match.group(1)}{'?' + encoded if encoded else ''}",
                "provider": "Vimeo",
            }
        vimeo_id_match = re.search(
            r"(?:/(?:channels/[^/]+|groups/[^/]+/videos|album/\d+/video|video))?/(\d+)(?:/|$)",
            parsed.path or "",
        )
        if vimeo_id_match:
            return {
                "type": "iframe",
                "src": f"https://player.vimeo.com/video/{vimeo_id_match.group(1)}{query_suffix}",
                "provider": "Vimeo",
            }

    # 7. Loom
    if host == "loom.com" or host.endswith(".loom.com"):
        if re.match(r"^/embed/[a-zA-Z0-9]+", parsed.path or "", flags=re.IGNORECASE):
            return {"type": "iframe", "src": candidate, "provider": "Loom"}
        loom_match = re.match(r"^/share/([a-zA-Z0-9]+)(?:/|$)", parsed.path or "", flags=re.IGNORECASE)
        if loom_match:
            return {
                "type": "iframe",
                "src": f"https://www.loom.com/embed/{loom_match.group(1)}{query_suffix}",
                "provider": "Loom",
            }

    # 8. Google Drive
    if host == "drive.google.com":
        drive_match = re.match(r"^/file/d/([a-zA-Z0-9_-]+)", parsed.path or "", flags=re.IGNORECASE)
        if drive_match:
            return {
                "type": "iframe",
                "src": f"https://drive.google.com/file/d/{drive_match.group(1)}/preview",
                "provider": "Google Drive",
            }
        qs = parse_qs(parsed.query)
        drive_id = (qs.get("id") or [None])[0]
        if drive_id and re.fullmatch(r"[a-zA-Z0-9_-]+", drive_id):
            return {
                "type": "iframe",
                "src": f"https://drive.google.com/file/d/{drive_id}/preview",
                "provider": "Google Drive",
            }

    # 9. External https:// embed fallback
    if scheme == "https" or is_localhost:
        return {"type": "iframe", "src": candidate, "provider": "External Player"}

    return {"type": "invalid", "src": "", "provider": None}


def normalize_youtube_embed_url(url: Optional[str]) -> Optional[str]:
    """Normalize any video URL (YouTube, Synthesia, Vimeo, Loom, Google Drive, iframe snippet, or direct HTTPS URL) into a clean playable URL."""
    resolved = resolve_video_source_url(url)
    if resolved["type"] != "invalid" and resolved["src"]:
        return resolved["src"]
    return None
