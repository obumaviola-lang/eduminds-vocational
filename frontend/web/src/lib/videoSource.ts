export type ResolvedVideoSourceType = 'video' | 'iframe' | 'invalid'

export type VideoSourceProvider =
  | 'MP4'
  | 'WebM'
  | 'OGG'
  | 'MOV'
  | 'HLS'
  | 'Direct Video'
  | 'Synthesia'
  | 'YouTube'
  | 'Vimeo'
  | 'Loom'
  | 'Google Drive'
  | 'External Player'

export interface ResolvedVideoSource {
  type: ResolvedVideoSourceType
  src: string
  provider?: VideoSourceProvider
}

export const UNIVERSAL_IFRAME_ALLOW =
  'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'

const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|ogg|ogv|mov|m4v|m3u8)$/i

const KNOWN_VIDEO_HOST_PREFIX_RE =
  /^(?:www\.|m\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com|share\.synthesia\.io|app\.synthesia\.io|vimeo\.com|player\.vimeo\.com|loom\.com|drive\.google\.com)(?:\/|$)/i

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function detectDirectVideoProvider(pathOrUrl: string): VideoSourceProvider {
  const withoutQuery = pathOrUrl.split(/[?#]/)[0]
  const decoded = safeDecodeURIComponent(withoutQuery).toLowerCase()
  const match = decoded.match(DIRECT_VIDEO_EXT_RE)
  if (!match) return 'Direct Video'
  switch (match[1].toLowerCase()) {
    case 'mp4':
    case 'm4v':
      return 'MP4'
    case 'webm':
      return 'WebM'
    case 'ogg':
    case 'ogv':
      return 'OGG'
    case 'mov':
      return 'MOV'
    case 'm3u8':
      return 'HLS'
    default:
      return 'Direct Video'
  }
}

function isDirectVideoPath(pathname: string): boolean {
  const decoded = safeDecodeURIComponent(pathname).toLowerCase()
  return DIRECT_VIDEO_EXT_RE.test(decoded) || DIRECT_VIDEO_EXT_RE.test(pathname.toLowerCase())
}

function extractIframeSrc(input: string): string | null {
  if (!/<iframe\b/i.test(input)) return null
  const match = input.match(/<iframe\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i)
  const rawSrc = match?.[1] || match?.[2] || match?.[3] || ''
  if (!rawSrc.trim()) return ''
  return rawSrc.trim().replace(/&amp;/gi, '&')
}

function extractYouTubeId(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname

  // youtu.be/<id>
  if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
    const seg = path.replace(/^\/+/, '').split('/')[0]
    if (/^[a-zA-Z0-9_-]{11}$/.test(seg)) return seg
  }

  // youtube.com/watch?v=<id>
  const vParam = parsed.searchParams.get('v')
  if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
    return vParam
  }

  // youtube.com/embed/<id>, /shorts/<id>, /live/<id>, /v/<id>, /e/<id>
  const pathMatch = path.match(/^\/(?:embed|shorts|live|v|e)\/([a-zA-Z0-9_-]{11})(?:\/|$)/i)
  if (pathMatch) {
    return pathMatch[1]
  }

  return null
}

/**
 * Resolves any video input — raw <iframe> embed snippets, Synthesia share/embed links,
 * YouTube, Vimeo, Loom, Google Drive, direct .mp4/.webm/.ogg/.mov URLs (including
 * Firebase/Cloud Storage tokenized URLs and local /uploads/... paths), or any valid
 * https:// embed URL — into a normalized playback descriptor.
 */
export function resolveVideoSource(rawUrl: string): ResolvedVideoSource {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { type: 'invalid', src: '' }
  }

  let candidate = rawUrl.trim()
  if (!candidate) {
    return { type: 'invalid', src: '' }
  }

  // 1. Extract src automatically if an <iframe> (or wrapper containing <iframe>) is pasted
  const extractedIframeSrc = extractIframeSrc(candidate)
  if (extractedIframeSrc !== null) {
    if (!extractedIframeSrc) {
      return { type: 'invalid', src: '' }
    }
    candidate = extractedIframeSrc
  }

  if (candidate.startsWith('blob:null')) {
    return { type: 'invalid', src: '' }
  }

  // 2. Preserve local uploaded/static video paths and valid blob URLs
  if (
    candidate.startsWith('/uploads/') ||
    candidate.startsWith('/static/') ||
    candidate.startsWith('/api/') ||
    candidate.startsWith('blob:')
  ) {
    const provider = candidate.startsWith('blob:')
      ? 'MP4'
      : detectDirectVideoProvider(candidate)
    return {
      type: 'video',
      src: candidate,
      provider: provider === 'Direct Video' ? 'MP4' : provider,
    }
  }

  if (candidate.startsWith('/') && isDirectVideoPath(candidate.split(/[?#]/)[0])) {
    return {
      type: 'video',
      src: candidate,
      provider: detectDirectVideoProvider(candidate),
    }
  }

  // Normalize protocol-relative URLs and bare known video provider URLs
  if (candidate.startsWith('//')) {
    candidate = `https:${candidate}`
  } else if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate) && KNOWN_VIDEO_HOST_PREFIX_RE.test(candidate)) {
    candidate = `https://${candidate}`
  }

  // Reject bare strings containing whitespace or missing URL scheme
  if (/\s/.test(candidate)) {
    return { type: 'invalid', src: '' }
  }

  let parsed: URL
  try {
    parsed = new URL(candidate)
  } catch {
    return { type: 'invalid', src: '' }
  }

  const protocol = parsed.protocol.toLowerCase()
  const host = parsed.hostname.toLowerCase()
  const isLocalHost = host === 'localhost' || host === '127.0.0.1'

  if (protocol !== 'https:' && protocol !== 'http:') {
    return { type: 'invalid', src: '' }
  }

  if (!host || (!host.includes('.') && !isLocalHost)) {
    return { type: 'invalid', src: '' }
  }

  // 3. Direct video files (.mp4, .webm, .ogg, .mov, .m4v, .m3u8 — including Firebase/Cloud Storage URLs with query tokens)
  if (isDirectVideoPath(parsed.pathname)) {
    return {
      type: 'video',
      src: candidate,
      provider: detectDirectVideoProvider(parsed.pathname),
    }
  }

  // 4. Synthesia (share.synthesia.io/<id> -> share.synthesia.io/embeds/videos/<id>, keeping existing embeds intact)
  if (host === 'share.synthesia.io' || host.endsWith('.synthesia.io')) {
    if (/^\/embeds\/videos\/[^/?#]+/i.test(parsed.pathname)) {
      return {
        type: 'iframe',
        src: candidate,
        provider: 'Synthesia',
      }
    }
    const videosMatch = parsed.pathname.match(/^\/videos\/([^/?#]+)\/?$/i)
    if (videosMatch) {
      return {
        type: 'iframe',
        src: `https://share.synthesia.io/embeds/videos/${videosMatch[1]}${parsed.search}`,
        provider: 'Synthesia',
      }
    }
    const directIdMatch = parsed.pathname.match(/^\/([^/?#]+)\/?$/)
    if (directIdMatch) {
      return {
        type: 'iframe',
        src: `https://share.synthesia.io/embeds/videos/${directIdMatch[1]}${parsed.search}`,
        provider: 'Synthesia',
      }
    }
    return {
      type: 'iframe',
      src: candidate,
      provider: 'Synthesia',
    }
  }

  // 5. YouTube (watch?v=, youtu.be/, /shorts/, /embed/, /live/)
  if (
    host === 'youtu.be' ||
    host.endsWith('.youtu.be') ||
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com')
  ) {
    const videoId = extractYouTubeId(parsed)
    if (videoId) {
      return {
        type: 'iframe',
        src: `https://www.youtube.com/embed/${videoId}`,
        provider: 'YouTube',
      }
    }
    if (parsed.pathname.startsWith('/embed/')) {
      return {
        type: 'iframe',
        src: candidate,
        provider: 'YouTube',
      }
    }
  }

  // 6. Vimeo (vimeo.com/<id> -> player.vimeo.com/video/<id>)
  if (host === 'vimeo.com' || host.endsWith('.vimeo.com')) {
    if (host === 'player.vimeo.com' && /^\/video\/\d+/i.test(parsed.pathname)) {
      return {
        type: 'iframe',
        src: candidate,
        provider: 'Vimeo',
      }
    }
    const vimeoHashMatch = parsed.pathname.match(/^\/(\d+)\/([a-zA-Z0-9]+)\/?$/)
    if (vimeoHashMatch) {
      const searchParams = new URLSearchParams(parsed.search)
      if (!searchParams.has('h')) {
        searchParams.set('h', vimeoHashMatch[2])
      }
      const qs = searchParams.toString()
      return {
        type: 'iframe',
        src: `https://player.vimeo.com/video/${vimeoHashMatch[1]}${qs ? `?${qs}` : ''}`,
        provider: 'Vimeo',
      }
    }
    const vimeoIdMatch = parsed.pathname.match(/(?:\/(?:channels\/[^/]+|groups\/[^/]+\/videos|album\/\d+\/video|video))?\/(\d+)(?:\/|$)/)
    if (vimeoIdMatch) {
      return {
        type: 'iframe',
        src: `https://player.vimeo.com/video/${vimeoIdMatch[1]}${parsed.search}`,
        provider: 'Vimeo',
      }
    }
  }

  // 7. Loom (loom.com/share/<id> -> www.loom.com/embed/<id>)
  if (host === 'loom.com' || host.endsWith('.loom.com')) {
    if (/^\/embed\/[a-zA-Z0-9]+/i.test(parsed.pathname)) {
      return {
        type: 'iframe',
        src: candidate,
        provider: 'Loom',
      }
    }
    const loomShareMatch = parsed.pathname.match(/^\/share\/([a-zA-Z0-9]+)(?:\/|$)/i)
    if (loomShareMatch) {
      return {
        type: 'iframe',
        src: `https://www.loom.com/embed/${loomShareMatch[1]}${parsed.search}`,
        provider: 'Loom',
      }
    }
  }

  // 8. Google Drive (drive.google.com/file/d/<id>/view -> drive.google.com/file/d/<id>/preview)
  if (host === 'drive.google.com') {
    const driveFileMatch = parsed.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)/i)
    if (driveFileMatch) {
      return {
        type: 'iframe',
        src: `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`,
        provider: 'Google Drive',
      }
    }
    const driveIdParam = parsed.searchParams.get('id')
    if (driveIdParam && /^[a-zA-Z0-9_-]+$/.test(driveIdParam)) {
      return {
        type: 'iframe',
        src: `https://drive.google.com/file/d/${driveIdParam}/preview`,
        provider: 'Google Drive',
      }
    }
  }

  // 9. Fallback: accept any other valid https:// embed URL (or localhost http:// in local dev)
  if (protocol === 'https:' || isLocalHost) {
    return {
      type: 'iframe',
      src: candidate,
      provider: 'External Player',
    }
  }

  return { type: 'invalid', src: '' }
}

/**
 * Resolves relative media paths (e.g. /uploads/...) against API_ORIGIN while leaving
 * absolute URLs (https://, http://, blob:) untouched.
 */
export function resolvePlayableMediaUrl(src: string, apiOrigin: string): string {
  if (!src) return ''
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('blob:')
  ) {
    return src
  }
  return `${apiOrigin}${src.startsWith('/') ? src : `/${src}`}`
}

/**
 * Returns true if the resolved video source is a YouTube iframe embed.
 */
export function isYouTubeResolvedSource(resolved: ResolvedVideoSource | null | undefined): boolean {
  return Boolean(resolved && resolved.type === 'iframe' && resolved.provider === 'YouTube')
}
