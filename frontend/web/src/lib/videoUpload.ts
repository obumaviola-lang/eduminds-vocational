/**
 * Shared client-side video upload helpers for EduMinds Control Panel:
 * - Strict MIME/extension validation with WhatsApp MP4 fallback (handles empty or application/octet-stream MIME)
 * - Filename sanitization (strips spaces, colons, parentheses, and special characters)
 * - Structured HTTP error extraction surfacing exact status codes (413, 422, 500, 502, 504, timeout/network)
 */

export const ACCEPTED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/x-matroska',
  'video/x-msvideo',
  'video/ogg',
])

export const ACCEPTED_VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.m4v', '.mkv', '.avi', '.ogg']
export const MAX_VIDEO_UPLOAD_MB = 200
export const MAX_VIDEO_UPLOAD_BYTES = MAX_VIDEO_UPLOAD_MB * 1024 * 1024
export const VIDEO_UPLOAD_TIMEOUT_MS = 300_000 // 5 minutes

export interface ValidatedVideoFileResult {
  ok: boolean
  error?: string
  sizeMb: string
  sanitizedFilename: string
  file?: File
}

export function formatFileSizeMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.00 MB'
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * Strips spaces, colons, parentheses, and special characters from filenames
 * (e.g. "WhatsApp Video 2026-12-04 at 17:30:12 (1).mp4" -> "WhatsApp_Video_2026-12-04_at_17_30_12_1.mp4").
 */
export function sanitizeVideoFilename(rawName: string): string {
  const trimmed = (rawName || 'lesson_video.mp4').trim()
  const lastDot = trimmed.lastIndexOf('.')
  const rawStem = lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed
  const rawExt = lastDot > 0 ? trimmed.slice(lastDot).toLowerCase() : '.mp4'
  const safeExt = ACCEPTED_VIDEO_EXTENSIONS.includes(rawExt) ? rawExt : '.mp4'
  const safeStem = rawStem
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64)

  return `${safeStem || 'lesson_video'}${safeExt}`
}

/**
 * Wraps a File with a sanitized filename while keeping its raw binary bytes and video MIME intact.
 */
export function sanitizeVideoFileForFormData(file: File): File {
  const sanitizedName = sanitizeVideoFilename(file.name)
  const inferredMime =
    file.type && file.type !== 'application/octet-stream'
      ? file.type
      : sanitizedName.endsWith('.webm')
      ? 'video/webm'
      : sanitizedName.endsWith('.mov')
      ? 'video/quicktime'
      : 'video/mp4'

  try {
    return new File([file], sanitizedName, {
      type: inferredMime,
      lastModified: file.lastModified,
    })
  } catch {
    return file
  }
}

/**
 * Validates a selected/dropped video file before uploading.
 * Accepts video/mp4, video/webm, video/quicktime (and tolerates browsers reporting
 * application/octet-stream or empty MIME on WhatsApp-exported .mp4 files).
 */
export function validateVideoFile(file: File): ValidatedVideoFileResult {
  const sizeMb = formatFileSizeMb(file.size)
  const sanitizedFilename = sanitizeVideoFilename(file.name)
  const lowerName = (file.name || '').toLowerCase()
  const extMatch = lowerName.match(/\.[a-z0-9]+$/)
  const ext = extMatch ? extMatch[0] : ''
  const mime = (file.type || '').split(';')[0].trim().toLowerCase()

  if (file.size === 0) {
    return {
      ok: false,
      sizeMb,
      sanitizedFilename,
      error: `Selected file "${file.name}" is empty (0 bytes). Please choose a valid video file.`,
    }
  }

  const hasAllowedExt = ACCEPTED_VIDEO_EXTENSIONS.includes(ext)
  const hasAllowedMime =
    ACCEPTED_VIDEO_MIME_TYPES.has(mime) ||
    mime.startsWith('video/') ||
    ((mime === '' || mime === 'application/octet-stream') && hasAllowedExt)

  if (!hasAllowedExt && !ACCEPTED_VIDEO_MIME_TYPES.has(mime)) {
    return {
      ok: false,
      sizeMb,
      sanitizedFilename,
      error: `Unsupported video file "${file.name}" (type: ${mime || 'unknown'}). Accepted formats: MP4 (video/mp4), WebM (video/webm), or MOV (video/quicktime).`,
    }
  }

  if (!hasAllowedMime) {
    return {
      ok: false,
      sizeMb,
      sanitizedFilename,
      error: `Invalid MIME type "${mime}" for "${file.name}". Accepted MIME types: video/mp4, video/webm, video/quicktime.`,
    }
  }

  if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return {
      ok: false,
      sizeMb,
      sanitizedFilename,
      error: `Video "${file.name}" is ${sizeMb}, which exceeds the ${MAX_VIDEO_UPLOAD_MB} MB direct upload limit.`,
    }
  }

  return {
    ok: true,
    sizeMb,
    sanitizedFilename,
    file: sanitizeVideoFileForFormData(file),
  }
}

/**
 * Formats Axios / Fetch upload errors into clear, diagnostic UI messages
 * containing the exact HTTP status code and backend `detail` message.
 */
export function formatUploadError(err: any, fallbackMessage = 'Video upload failed.'): string {
  const status: number | undefined = err?.response?.status
  const data = err?.response?.data

  let backendDetail = ''
  if (typeof data === 'string' && data.trim()) {
    const stripped = data.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    backendDetail = stripped.slice(0, 260)
  } else if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') {
      backendDetail = data.detail.trim()
    } else if (Array.isArray(data.detail)) {
      backendDetail = data.detail
        .map((item: any) => {
          const loc = Array.isArray(item?.loc) ? item.loc.join('.') : ''
          const msg = item?.msg || item?.message || JSON.stringify(item)
          return loc ? `${loc}: ${msg}` : msg
        })
        .join('; ')
    } else if (typeof data.message === 'string') {
      backendDetail = data.message.trim()
    } else if (typeof data.error === 'string') {
      backendDetail = data.error.trim()
    }
  }

  if (status) {
    const statusHints: Record<number, string> = {
      401: 'Authentication required — please sign in again as Admin.',
      403: 'Admin permission required to upload course videos.',
      413: 'File too large for server/proxy limit (check Nginx client_max_body_size >= 200M).',
      422: 'Server rejected the upload payload or video format.',
      500: 'Internal server error while saving or processing the video.',
      502: 'Bad Gateway — backend worker restarted or ran out of memory during upload.',
      504: 'Gateway Timeout — proxy timed out waiting for upload/transcoding (check proxy_read_timeout 300s).',
      507: 'Server storage is full.',
    }
    const detailText = backendDetail || statusHints[status] || err?.response?.statusText || fallbackMessage
    return `HTTP ${status}: ${detailText}`
  }

  if (err?.code === 'ECONNABORTED' || (typeof err?.message === 'string' && err.message.toLowerCase().includes('timeout'))) {
    return `Upload timed out after ${Math.round(VIDEO_UPLOAD_TIMEOUT_MS / 1000)}s. Check your internet connection or try a smaller MP4 file.`
  }

  if (err?.request && !err?.response) {
    return `Network Error (${err?.code || err?.message || 'no server response'}): The request was blocked or dropped before reaching the API. On learneduminds.com this commonly indicates a proxy 413 size limit, CORS rejection, or dropped connection.`
  }

  return err?.message || fallbackMessage
}
