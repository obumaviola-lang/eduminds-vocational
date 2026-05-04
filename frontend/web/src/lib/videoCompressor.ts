/**
 * videoCompressor.ts
 *
 * Client-side video compression using HTMLVideoElement + canvas + MediaRecorder.
 * Targets ~2 Mbps bitrate at 720p max to reduce data costs for learners on
 * low-bandwidth Bayelsa mobile networks.
 *
 * Falls back to the original file if:
 *  - MediaRecorder is unavailable (e.g. older browsers)
 *  - No supported video/mp4 or video/webm MIME type is found
 *  - Any internal error occurs during compression
 */

const TARGET_BITRATE_BPS = 2_000_000  // 2 Mbps
const MAX_HEIGHT_PX      = 720        // 720p max
const COMPRESS_THRESHOLD = 10         // MB — only compress files above this size
// Duration multiplier for the safety stop-recording timeout
const SAFETY_TIMEOUT_MULTIPLIER = 3
// Minimum safety timeout in ms — covers very short clips on slow Bayelsa connections
const MIN_SAFETY_TIMEOUT_MS     = 60_000

/** Resolve to the best available MIME type for recording, or null. */
function getSupportedMimeType(): string | null {
  const candidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ]
  for (const type of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type
    }
  }
  return null
}

/**
 * Compress *file* if it is larger than COMPRESS_THRESHOLD MB.
 *
 * @param file     The original video file selected by the user.
 * @param onProgress  Optional callback with a 0-100 progress estimate.
 * @returns A Promise resolving to either a compressed File or the original
 *          (if compression is not needed / not supported).
 */
export async function compressVideo(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<File> {
  const fileMB = file.size / (1024 * 1024)

  // Skip compression for small files
  if (fileMB <= COMPRESS_THRESHOLD) {
    return file
  }

  const mimeType = getSupportedMimeType()
  if (!mimeType || typeof MediaRecorder === 'undefined') {
    // Browser does not support recording — return original
    return file
  }

  return new Promise((resolve) => {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'metadata'

    const objectUrl = URL.createObjectURL(file)

    function cleanup() {
      URL.revokeObjectURL(objectUrl)
      video.src = ''
    }

    video.onerror = () => {
      cleanup()
      resolve(file) // fall back to original
    }

    video.onloadedmetadata = () => {
      // Calculate scaled dimensions (max 720p, maintain aspect ratio)
      let { videoWidth: w, videoHeight: h } = video
      if (h > MAX_HEIGHT_PX) {
        w = Math.round((w * MAX_HEIGHT_PX) / h)
        h = MAX_HEIGHT_PX
      }

      const canvas = document.createElement('canvas')
      canvas.width  = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        cleanup()
        resolve(file)
        return
      }

      // Capture stream from canvas
      const stream = canvas.captureStream(30)

      let recorder: MediaRecorder
      try {
        recorder = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: TARGET_BITRATE_BPS,
        })
      } catch {
        cleanup()
        resolve(file)
        return
      }

      const chunks: Blob[] = []
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data) }

      recorder.onstop = () => {
        cleanup()
        const blob     = new Blob(chunks, { type: mimeType.split(';')[0] })
        const ext      = mimeType.includes('mp4') ? 'mp4' : 'webm'
        const baseName = file.name.replace(/\.[^.]+$/, '')
        const compressed = new File([blob], `${baseName}_compressed.${ext}`, { type: blob.type })
        resolve(compressed)
      }

      recorder.start()

      const duration = video.duration * 1000  // ms
      let startTime: number | null = null

      // Capture ctx into a local non-null reference for use in the closure
      const drawCtx = ctx

      function drawFrame(timestamp: number) {
        if (startTime === null) startTime = timestamp
        const elapsed = timestamp - startTime

        if (video.paused || video.ended) {
          recorder.stop()
          return
        }

        drawCtx.drawImage(video, 0, 0, w, h)

        if (onProgress && duration > 0) {
          onProgress(Math.min(99, Math.round((elapsed / duration) * 100)))
        }

        requestAnimationFrame(drawFrame)
      }

      video.play()
        .then(() => requestAnimationFrame(drawFrame))
        .catch(() => {
          cleanup()
          try { recorder.stop() } catch { /* ignore */ }
          resolve(file)
        })

      // Safety timeout: if compression takes longer than 3× the video duration,
      // stop recording with whatever data we have
      const safetyMs = Math.max(video.duration * SAFETY_TIMEOUT_MULTIPLIER * 1000, MIN_SAFETY_TIMEOUT_MS)
      setTimeout(() => {
        if (recorder.state === 'recording') {
          video.pause()
          recorder.stop()
        }
      }, safetyMs)
    }

    video.src = objectUrl
    // objectUrl is always a blob: URL created by URL.createObjectURL — not
    // arbitrary user HTML. The video element decodes binary media only; no
    // HTML parsing occurs and no DOM injection is possible via this path.
  })
}
