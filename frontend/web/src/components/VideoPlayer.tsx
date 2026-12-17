import { useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import { AlertTriangle, CheckCircle2, ChevronRight, Lightbulb, List, X, PlayCircle, Upload } from 'lucide-react'
import { VideoTranscriptSync } from './VideoTranscriptSync'
import type { TranscriptSegment } from './VideoTranscriptSync'
import { API_ORIGIN } from '../api/config'
import {
  resolveVideoSource,
  resolvePlayableMediaUrl,
  isYouTubeResolvedSource,
  UNIVERSAL_IFRAME_ALLOW,
} from '../lib/videoSource'

export interface ChecklistItemData {
  id: number
  text: string
  order_index: number
  is_checked?: boolean
}

export interface ChapterData {
  id: number
  title: string
  description?: string | null
  start_time: number
  week_number?: number | null
  order_index?: number | null
  skill_id?: number
  video_url?: string | null
  youtube_url?: string | null
  embed_url?: string | null
  stream_url?: string | null
  thumbnail_url?: string | null
  duration_seconds?: number | null
  reading_material?: string | null
  sop?: string | null
  diagram_url?: string | null
  technical_segment?: string | null
  is_completed?: boolean
  checklist_items: ChecklistItemData[]
  transcript?: TranscriptSegment[]
  resources?: { title: string; url: string; type: string; size_kb?: number }[]
  quiz_json?: any
  quiz_questions?: any
}

/**
 * Interactive overlay.
 *
 * New-style field-tip overlays use `triggerTimeSec` + `durationSec` + `content`
 * (the spec contract). Legacy overlays keep `timestamp` + `type` + `message`
 * (with optional `options`/`correctOption` for quizzes) for backward compatibility
 * with existing call sites (Classroom.tsx / App.tsx).
 */
export interface InteractiveOverlay {
  id: string
  /** Legacy: point-in-time trigger (seconds). */
  timestamp?: number
  /** Spec: trigger time in seconds. */
  triggerTimeSec?: number
  /** Spec: how long the overlay stays active (seconds). 0/undefined = point trigger. */
  durationSec?: number
  type?: 'quiz' | 'tip'
  title: string
  /** Legacy: message body. */
  message?: string
  /** Spec: field-tip body content. */
  content?: string
  options?: string[]
  correctOption?: number
}

export function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (!trimmed) return null

  // 1. Direct embed URL
  if (trimmed.includes('youtube.com/embed/')) {
    const match = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/)
    if (match) {
      return `https://www.youtube.com/embed/${match[1]}`
    }
    return trimmed
  }

  // 2. Raw 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return `https://www.youtube.com/embed/${trimmed}`
  }

  // 3. Short URL: youtu.be/<id>
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/)
  if (shortMatch) {
    return `https://www.youtube.com/embed/${shortMatch[1]}`
  }

  // 4. Watch URL: youtube.com/watch?v=<id>
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/)
  if (watchMatch) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`
  }

  // 5. Shorts: youtube.com/shorts/<id>
  const shortsMatch = trimmed.match(/shorts\/([a-zA-Z0-9_-]{11})/)
  if (shortsMatch) {
    return `https://www.youtube.com/embed/${shortsMatch[1]}`
  }

  // 6. Live / Embed / V / other patterns
  const liveMatch = trimmed.match(/youtube\.com\/(?:live|v|embed|e)\/([a-zA-Z0-9_-]{11})/)
  if (liveMatch) {
    return `https://www.youtube.com/embed/${liveMatch[1]}`
  }

  // 7. Generic match for any youtube domain
  if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
    const genericIdMatch = trimmed.match(/([a-zA-Z0-9_-]{11})/)
    if (genericIdMatch) {
      return `https://www.youtube.com/embed/${genericIdMatch[1]}`
    }
    return trimmed
  }

  return null
}

export interface VideoPlayerProps {
  /** Legacy alias for the video source URL. */
  src?: string
  /** Spec alias for the video source URL. */
  videoUrl?: string
  youtubeUrl?: string
  embedUrl?: string
  poster?: string
  chapters?: ChapterData[]
  overlays?: InteractiveOverlay[]
  title?: string
  weekNumber?: number
  transcript?: TranscriptSegment[]
  onProgressMilestone?: (chapterId: number, completed: boolean) => void
  onOpenUploader?: () => void
  canUpload?: boolean
  /** Callback fired when playback reaches the end of the current video (HTML5 onEnded or YouTube state === 0). */
  onEnded?: () => void
  /** Callback fired as HTML5 video playback progresses (0-100) for anti-skip unlock thresholds (~80%). */
  onWatchProgress?: (percent: number) => void
  /** Automatically begin playback when switching to the next video in a module playlist. */
  autoPlay?: boolean
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function isHlsSource(url: string): boolean {
  return url.includes('.m3u8') || url.includes('hls') || url.includes('master')
}

/** Resolve the effective trigger start (seconds) for an overlay. */
function overlayStart(overlay: InteractiveOverlay): number {
  return overlay.triggerTimeSec ?? overlay.timestamp ?? 0
}

/** Resolve the active window [start, end) for an overlay. Point overlays default to a 15-second window so they don't persist indefinitely. */
function overlayWindow(overlay: InteractiveOverlay): { start: number; end: number } {
  const start = overlayStart(overlay)
  const duration = overlay.durationSec ?? 15
  const end = duration > 0 ? start + duration : start + 15
  return { start, end }
}

/** Only explicitly provided quiz overlays when blockingQuizOverlays=true should pause playback; default tips/overlays never pause video playback. */
function isBlockingOverlay(overlay: InteractiveOverlay, allowBlocking = false): boolean {
  return allowBlocking && overlay.type === 'quiz'
}

function buildDefaultOverlays(_chapters: ChapterData[]): InteractiveOverlay[] {
  // Never generate synthetic blocking quiz overlays at 10s that auto-pause lesson videos.
  return []
}

export default function VideoPlayer({
  src,
  videoUrl,
  youtubeUrl,
  embedUrl,
  poster,
  chapters = [],
  overlays,
  title,
  weekNumber = 1,
  transcript,
  onProgressMilestone,
  onOpenUploader,
  canUpload = false,
  onEnded,
  onWatchProgress,
  autoPlay = false,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const ytIframeRef = useRef<HTMLIFrameElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const rafRef = useRef<number | null>(null)
  const completedMilestoneIds = useRef<Set<number>>(new Set())
  const onEndedRef = useRef(onEnded)
  onEndedRef.current = onEnded

  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [activeChapter, setActiveChapter] = useState<ChapterData | null>(null)
  const [videoLoadError, setVideoLoadError] = useState(false)
  const [playbackDiag, setPlaybackDiag] = useState<{
    state: 'idle' | 'playing' | 'paused' | 'waiting' | 'stalled' | 'ended' | 'error'
    reason: string
    currentTime: number
    readyState: number
    networkState?: number
    isRecovering?: boolean
  }>({
    state: 'idle',
    reason: 'Ready',
    currentTime: 0,
    readyState: 0,
  })
  const userPausedRef = useRef<boolean>(false)
  const stallRecoveryTimerRef = useRef<number | null>(null)
  const lastTimeUpdateSecRef = useRef<number>(0)

  // Overlay UX state
  const [dismissedOverlayIds, setDismissedOverlayIds] = useState<Set<string>>(new Set())
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({})
  const [pausedForOverlay, setPausedForOverlay] = useState<string | null>(null)
  const [pendingResumeAt, setPendingResumeAt] = useState<number | null>(null)

  const [showChapterList, setShowChapterList] = useState(false)

  // Support both `videoUrl` (spec) and `src` (legacy) for the source URL.
  // Never fall back to `activeChapter` when an explicit source prop is provided,
  // preventing `activeChapter` changes during `onTimeUpdate` from altering the stream source.
  const explicitRawSrc = (videoUrl || src || embedUrl || youtubeUrl || '').trim()
  const effectiveRawSrc = (
    explicitRawSrc ||
    activeChapter?.stream_url ||
    activeChapter?.video_url ||
    activeChapter?.embed_url ||
    activeChapter?.youtube_url ||
    ''
  ).trim()

  const resolvedSource = useMemo(() => resolveVideoSource(effectiveRawSrc), [effectiveRawSrc])
  const isYouTubeEmbed = isYouTubeResolvedSource(resolvedSource)
  const baseIframeSrc = resolvedSource.type === 'iframe' ? resolvedSource.src : null
  const resolvedSrc =
    resolvedSource.type === 'video'
      ? resolvePlayableMediaUrl(resolvedSource.src, API_ORIGIN)
      : ''

  // Compute iframe URL from baseIframeSrc so toggles to `autoPlay` or parent re-renders
  // never reload a currently playing iframe mid-playback.
  const initialAutoPlayRef = useRef(autoPlay)
  useEffect(() => {
    initialAutoPlayRef.current = autoPlay
  }, [baseIframeSrc])

  const iframeEmbedSrc = useMemo(() => {
    if (!baseIframeSrc) return null
    if (!isYouTubeEmbed) return baseIframeSrc
    const sep = baseIframeSrc.includes('?') ? '&' : '?'
    return `${baseIframeSrc}${sep}enablejsapi=1&rel=0${initialAutoPlayRef.current ? '&autoplay=1' : ''}`
  }, [baseIframeSrc, isYouTubeEmbed])

  const hasDirectVideo =
    resolvedSource.type === 'video' && resolvedSrc.length > 0 && !resolvedSrc.startsWith('blob:null')
  const hasValidVideo = Boolean(iframeEmbedSrc) || hasDirectVideo

  // Reset error when src changes
  useEffect(() => {
    setVideoLoadError(false)
  }, [resolvedSrc, iframeEmbedSrc])

  // Listen for YouTube IFrame Player API state changes (YT.PlayerState.ENDED === 0)
  useEffect(() => {
    if (!isYouTubeEmbed || !iframeEmbedSrc) return

    function handleYouTubeMessage(event: MessageEvent) {
      if (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com')) return
      if (ytIframeRef.current?.contentWindow && event.source && event.source !== ytIframeRef.current.contentWindow) return
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
        if (!data) return
        const ytState =
          data.event === 'onStateChange'
            ? data.info
            : data.event === 'infoDelivery' && data.info
            ? data.info.playerState
            : undefined
        const ytTime =
          data.event === 'infoDelivery' && data.info && typeof data.info.currentTime === 'number'
            ? data.info.currentTime
            : undefined
        if (typeof ytTime === 'number') {
          lastTimeUpdateSecRef.current = ytTime
        }
        if (ytState === 1) {
          setPlaybackDiag((prev) => ({
            ...prev,
            state: 'playing',
            reason: 'YouTube stream playing',
            currentTime: ytTime ?? prev.currentTime,
            readyState: 4,
            isRecovering: false,
          }))
        } else if (ytState === 2) {
          console.info('[VideoPlayer Diagnostics] YouTube event=pause', {
            currentTime: ytTime ?? lastTimeUpdateSecRef.current,
            src: iframeEmbedSrc,
          })
          setPlaybackDiag((prev) => ({
            ...prev,
            state: 'paused',
            reason: 'Paused',
            currentTime: ytTime ?? prev.currentTime,
            readyState: 4,
            isRecovering: false,
          }))
        } else if (ytState === 3) {
          console.info('[VideoPlayer Diagnostics] YouTube event=buffering', {
            currentTime: ytTime ?? lastTimeUpdateSecRef.current,
            src: iframeEmbedSrc,
          })
          setPlaybackDiag((prev) => ({
            ...prev,
            state: 'waiting',
            reason: 'Buffering YouTube stream…',
            currentTime: ytTime ?? prev.currentTime,
            readyState: 2,
            isRecovering: true,
          }))
        } else if (ytState === 0) {
          console.info('[VideoPlayer Diagnostics] YouTube event=ended', {
            currentTime: ytTime ?? lastTimeUpdateSecRef.current,
            src: iframeEmbedSrc,
          })
          setPlaybackDiag((prev) => ({
            ...prev,
            state: 'ended',
            reason: 'Playback completed (ended)',
            currentTime: ytTime ?? prev.currentTime,
            readyState: 4,
            isRecovering: false,
          }))
          onEndedRef.current?.()
        }
      } catch {
        // Ignore non-JSON postMessage payloads
      }
    }

    window.addEventListener('message', handleYouTubeMessage)
    return () => window.removeEventListener('message', handleYouTubeMessage)
  }, [iframeEmbedSrc, isYouTubeEmbed])

  function registerYouTubePlayerBridge() {
    const win = ytIframeRef.current?.contentWindow
    if (!win) return
    try {
      win.postMessage(JSON.stringify({ event: 'listening', id: 'eduminds-yt-player' }), '*')
      win.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), '*')
    } catch {
      // ignore cross-origin postMessage errors
    }
  }

  useEffect(() => {
    const video = videoRef.current
    // Do not attach HTML5 video/HLS if iframe embed is active or no valid direct src
    if (!video || !hasDirectVideo || iframeEmbedSrc) return

    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    video.setAttribute('playsinline', 'true')
    video.setAttribute('webkit-playsinline', 'true')

    if (isHlsSource(resolvedSrc)) {
      // Apple HLS (Safari) handles m3u8 natively
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = resolvedSrc
      } else if (Hls.isSupported()) {
        const hlsInstance = new Hls({
          maxBufferLength: 20,
          maxMaxBufferLength: 40,
          enableWorker: true,
          lowLatencyMode: false,
        })
        hlsInstance.loadSource(resolvedSrc)
        hlsInstance.attachMedia(video)
        hlsRef.current = hlsInstance
      } else {
        video.src = resolvedSrc
      }
    } else {
      video.src = resolvedSrc
    }

    if (autoPlay) {
      const tryAutoPlay = () => {
        video.play().catch(() => undefined)
      }
      if (video.readyState >= 2) {
        tryAutoPlay()
      } else {
        video.addEventListener('loadeddata', tryAutoPlay, { once: true })
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      if (stallRecoveryTimerRef.current !== null) {
        window.clearTimeout(stallRecoveryTimerRef.current)
        stallRecoveryTimerRef.current = null
      }
    }
  }, [resolvedSrc, iframeEmbedSrc, hasDirectVideo])

  const sortedChapters = useMemo(
    () => [...chapters].sort((a, b) => a.start_time - b.start_time),
    [chapters],
  )

  const timelineOverlays = useMemo(() => {
    if (overlays && overlays.length > 0) {
      return [...overlays].sort((a, b) => overlayStart(a) - overlayStart(b))
    }
    return buildDefaultOverlays(sortedChapters)
  }, [overlays, sortedChapters])

  useEffect(() => {
    if (sortedChapters.length === 0) {
      setActiveChapter((prev) => (prev === null ? prev : null))
      return
    }

    let active: ChapterData | null = null
    for (const chapter of sortedChapters) {
      if (currentTime >= chapter.start_time) active = chapter
    }
    // Only update state when active chapter ID actually changes so we don't trigger redundant re-renders
    setActiveChapter((prev) => (prev?.id === active?.id ? prev : active))
  }, [currentTime, sortedChapters])

  function handleTimeUpdate() {
    if (rafRef.current !== null) return
    rafRef.current = requestAnimationFrame(() => {
      const video = videoRef.current
      const cur = video?.currentTime ?? 0
      const dur = video?.duration ?? 0
      const rs = video?.readyState ?? 0
      rafRef.current = null

      // Throttle state updates to ~0.5s intervals to avoid 60fps parent/transcript re-renders during playback
      if (Math.abs(cur - lastTimeUpdateSecRef.current) >= 0.5 || cur === 0 || (dur > 0 && cur >= dur - 0.3)) {
        lastTimeUpdateSecRef.current = cur
        setCurrentTime(cur)
        setPlaybackDiag((prev) => ({
          ...prev,
          state: video?.paused ? prev.state : 'playing',
          reason: video?.paused ? prev.reason : 'Streaming smoothly',
          currentTime: cur,
          readyState: rs,
          networkState: video?.networkState,
          isRecovering: false,
        }))
      }

      if (dur > 0 && onWatchProgress) {
        const pct = Math.min(100, Math.round((cur / dur) * 100))
        onWatchProgress(pct)
      }

      if (dur > 0 && cur / dur >= 0.9 && activeChapter && onProgressMilestone) {
        if (!completedMilestoneIds.current.has(activeChapter.id)) {
          completedMilestoneIds.current.add(activeChapter.id)
          onProgressMilestone(activeChapter.id, true)
        }
      }
    })
  }

  function handlePlay() {
    const video = videoRef.current
    userPausedRef.current = false
    if (stallRecoveryTimerRef.current !== null) {
      window.clearTimeout(stallRecoveryTimerRef.current)
      stallRecoveryTimerRef.current = null
    }
    const cur = video?.currentTime ?? 0
    const rs = video?.readyState ?? 0
    console.info('[VideoPlayer Diagnostics] event=playing', {
      currentTime: Number(cur.toFixed(2)),
      readyState: rs,
      networkState: video?.networkState,
      src: resolvedSrc,
    })
    setPlaybackDiag({
      state: 'playing',
      reason: 'Active playback',
      currentTime: cur,
      readyState: rs,
      networkState: video?.networkState,
      isRecovering: false,
    })
  }

  function handlePause() {
    const video = videoRef.current
    if (!video) return
    const cur = video.currentTime ?? 0
    const dur = video.duration ?? 0
    const rs = video.readyState ?? 0
    // Ignore pause event that fires right at the end of a video right before 'ended'
    if (video.ended || (dur > 0 && cur >= dur - 0.15)) return

    console.info('[VideoPlayer Diagnostics] event=pause', {
      currentTime: Number(cur.toFixed(2)),
      readyState: rs,
      networkState: video.networkState,
      src: resolvedSrc,
    })

    // If readyState < 3 (HAVE_FUTURE_DATA), the browser paused due to buffer underrun rather than user click
    if (rs < 3 && !document.hidden) {
      setPlaybackDiag({
        state: 'waiting',
        reason: `Buffering stream (readyState=${rs}) at ${formatTime(cur)}…`,
        currentTime: cur,
        readyState: rs,
        networkState: video.networkState,
        isRecovering: true,
      })
      scheduleStallRecovery('buffer-underrun-pause')
      return
    }

    userPausedRef.current = true
    setPlaybackDiag({
      state: 'paused',
      reason: `Paused at ${formatTime(cur)}`,
      currentTime: cur,
      readyState: rs,
      networkState: video.networkState,
      isRecovering: false,
    })
  }

  function scheduleStallRecovery(triggerEvent: 'waiting' | 'stalled' | 'buffer-underrun-pause') {
    if (stallRecoveryTimerRef.current !== null) {
      window.clearTimeout(stallRecoveryTimerRef.current)
    }
    stallRecoveryTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current
      if (!video || userPausedRef.current || video.ended) return
      const cur = video.currentTime ?? 0
      const rs = video.readyState ?? 0
      console.warn(`[VideoPlayer Diagnostics] Attempting automatic stall recovery (${triggerEvent})`, {
        currentTime: Number(cur.toFixed(2)),
        readyState: rs,
        networkState: video.networkState,
        paused: video.paused,
      })
      if (hlsRef.current) {
        try {
          hlsRef.current.startLoad()
        } catch {
          // ignore
        }
      }
      if (video.paused && !userPausedRef.current) {
        video.play().catch(() => {
          // If play fails because buffer is still loading, wait for canplay
          video.addEventListener(
            'canplay',
            () => {
              if (!userPausedRef.current && !video.ended) {
                video.play().catch(() => undefined)
              }
            },
            { once: true }
          )
        })
      }
    }, 1200)
  }

  function handleWaiting() {
    const video = videoRef.current
    const cur = video?.currentTime ?? 0
    const rs = video?.readyState ?? 0
    console.warn('[VideoPlayer Diagnostics] event=waiting (buffering)', {
      currentTime: Number(cur.toFixed(2)),
      readyState: rs,
      networkState: video?.networkState,
      src: resolvedSrc,
    })
    setPlaybackDiag({
      state: 'waiting',
      reason: `Buffering at ${formatTime(cur)} (readyState=${rs}) — auto-resuming…`,
      currentTime: cur,
      readyState: rs,
      networkState: video?.networkState,
      isRecovering: true,
    })
    scheduleStallRecovery('waiting')
  }

  function handleStalled() {
    const video = videoRef.current
    const cur = video?.currentTime ?? 0
    const rs = video?.readyState ?? 0
    console.warn('[VideoPlayer Diagnostics] event=stalled (network stall)', {
      currentTime: Number(cur.toFixed(2)),
      readyState: rs,
      networkState: video?.networkState,
      src: resolvedSrc,
    })
    setPlaybackDiag({
      state: 'stalled',
      reason: `Stream stalled at ${formatTime(cur)} (readyState=${rs}) — recovering…`,
      currentTime: cur,
      readyState: rs,
      networkState: video?.networkState,
      isRecovering: true,
    })
    scheduleStallRecovery('stalled')
  }

  function handleEnded() {
    const video = videoRef.current
    const cur = video?.currentTime ?? 0
    const rs = video?.readyState ?? 4
    if (stallRecoveryTimerRef.current !== null) {
      window.clearTimeout(stallRecoveryTimerRef.current)
      stallRecoveryTimerRef.current = null
    }
    console.info('[VideoPlayer Diagnostics] event=ended', {
      currentTime: Number(cur.toFixed(2)),
      readyState: rs,
      src: resolvedSrc,
    })
    setPlaybackDiag({
      state: 'ended',
      reason: `Completed at ${formatTime(cur)}`,
      currentTime: cur,
      readyState: rs,
      networkState: video?.networkState,
      isRecovering: false,
    })
    if (activeChapter && onProgressMilestone) {
      if (!completedMilestoneIds.current.has(activeChapter.id)) {
        completedMilestoneIds.current.add(activeChapter.id)
        onProgressMilestone(activeChapter.id, true)
      }
    }
    onEndedRef.current?.()
  }

  function handleLoadedMetadata() {
    setDuration(videoRef.current?.duration ?? 0)
  }

  function seekToChapter(chapter: ChapterData) {
    if (videoRef.current) {
      videoRef.current.currentTime = chapter.start_time
      videoRef.current.play().catch(() => undefined)
    }
    setShowChapterList(false)
  }

  function seekToTranscript(timeSec: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = timeSec
      videoRef.current.play().catch(() => undefined)
    }
  }

  const activeOverlay = useMemo(() => {
    for (let i = timelineOverlays.length - 1; i >= 0; i -= 1) {
      const overlay = timelineOverlays[i]
      const { start, end } = overlayWindow(overlay)
      if (currentTime >= start && currentTime < end && !dismissedOverlayIds.has(overlay.id)) {
        return overlay
      }
    }
    return null
  }, [currentTime, dismissedOverlayIds, timelineOverlays])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const overlay = activeOverlay
    // Only block if an explicit blocking quiz overlay was supplied via props
    const shouldBlock = Boolean(overlays && overlays.length > 0 && overlay && isBlockingOverlay(overlay, false))
    if (!shouldBlock || !overlay) {
      if (pausedForOverlay) {
        if (pendingResumeAt != null) {
          video.currentTime = pendingResumeAt
        }
        video.play().catch(() => undefined)
      }
      setPausedForOverlay(null)
      setPendingResumeAt(null)
      return
    }

    if (!pausedForOverlay || pausedForOverlay !== overlay.id) {
      setPausedForOverlay(overlay.id)
      setPendingResumeAt(null)
      video.pause()
    }
  }, [activeOverlay, pausedForOverlay, pendingResumeAt, overlays])

  function dismissOverlay(overlayId: string) {
    setDismissedOverlayIds((prev) => {
      const next = new Set(prev)
      next.add(overlayId)
      return next
    })
    setPendingResumeAt(videoRef.current?.currentTime ?? null)
  }

  const playbackProgressPct = useMemo(() => {
    if (duration <= 0) return 0
    return Math.min(100, Math.max(0, (currentTime / duration) * 100))
  }, [currentTime, duration])

  function handleQuizOptionSelect(overlay: InteractiveOverlay, optionIndex: number) {
    setSelectedOptions((prev) => ({ ...prev, [overlay.id]: optionIndex }))
    const isCorrect = overlay.correctOption === optionIndex
    if (isCorrect) {
      setTimeout(() => {
        dismissOverlay(overlay.id)
      }, 150)
    }
  }

  const overlayBody = activeOverlay?.content ?? activeOverlay?.message ?? ''

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-black shadow-[0_8px_32px_rgba(0,0,0,0.5)] sm:rounded-2xl">
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-[rgba(244,239,228,0.1)] bg-[rgba(8,17,24,0.9)] px-3 py-2 sm:px-4 sm:py-2.5">
          <span className="truncate whitespace-nowrap text-sm font-semibold text-[#f4efe4]">{title}</span>
          {activeChapter && <span className="shrink-0 text-xs text-[#22d3ee]">{activeChapter.title}</span>}
        </div>
      )}

      <div className="relative aspect-video w-full bg-[#05090e]">
        {!hasValidVideo || videoLoadError ? (
          /* Clean Placeholder: No video uploaded yet */
          <div className="flex flex-col items-center justify-center p-6 sm:p-10 text-center h-full w-full bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-slate-300">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3 shadow-inner">
              <PlayCircle className="w-8 h-8 opacity-80" />
            </div>
            <p className="text-sm sm:text-base font-bold text-slate-100 mb-1">
              No video uploaded yet for Week {weekNumber}.
            </p>
            <p className="text-xs text-slate-400 max-w-sm mb-4">
              Click below to upload a direct MP4/WebM video file or attach a Synthesia, YouTube, Vimeo, Loom, Google Drive, or external video stream.
            </p>
            {(onOpenUploader || canUpload) && (
              <button
                type="button"
                onClick={onOpenUploader}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-md transition flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Upload / Replace Video for Week {weekNumber}</span>
              </button>
            )}
          </div>
        ) : iframeEmbedSrc ? (
          /* Universal Responsive 16:9 Embed Player (Synthesia, YouTube, Vimeo, Loom, Google Drive, External) */
          <iframe
            ref={isYouTubeEmbed ? ytIframeRef : undefined}
            src={iframeEmbedSrc}
            onLoad={isYouTubeEmbed ? registerYouTubePlayerBridge : undefined}
            title={title ?? `${resolvedSource.provider ?? 'Video'} player`}
            className="block h-full w-full bg-black border-0"
            allow={UNIVERSAL_IFRAME_ALLOW}
            allowFullScreen
          />
        ) : (
          /* Direct Video Player */
          <video
            ref={videoRef}
            poster={poster}
            controls
            autoPlay={autoPlay}
            playsInline
            webkit-playsinline="true"
            preload="auto"
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onPlay={handlePlay}
            onPlaying={handlePlay}
            onPause={handlePause}
            onWaiting={handleWaiting}
            onStalled={handleStalled}
            onCanPlay={() => {
              if (playbackDiag.isRecovering && videoRef.current && !userPausedRef.current && !videoRef.current.ended) {
                videoRef.current.play().catch(() => undefined)
              }
            }}
            onEnded={handleEnded}
            onError={() => {
              const video = videoRef.current
              console.error('[VideoPlayer Diagnostics] event=error', {
                currentTime: video?.currentTime ?? 0,
                readyState: video?.readyState ?? 0,
                networkState: video?.networkState ?? 0,
                error: video?.error?.message || video?.error?.code,
                src: resolvedSrc,
              })
              setPlaybackDiag({
                state: 'error',
                reason: `Stream error (code ${video?.error?.code ?? 'unknown'})`,
                currentTime: video?.currentTime ?? 0,
                readyState: video?.readyState ?? 0,
                networkState: video?.networkState,
                isRecovering: false,
              })
              setVideoLoadError(true)
            }}
            className="block h-full w-full bg-black object-contain [transform:translateZ(0)] [will-change:transform]"
            aria-label={title ?? 'Video player'}
          />
        )}

        {/* Buffering / Stall Recovery & Playback Diagnostics Status Pill */}
        {hasValidVideo && !videoLoadError && (
          <div
            data-testid="video-playback-diagnostics"
            className="pointer-events-none absolute right-2.5 top-2.5 z-[10] flex items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-950/85 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                playbackDiag.state === 'playing'
                  ? 'bg-emerald-400'
                  : playbackDiag.state === 'waiting' || playbackDiag.state === 'stalled'
                  ? 'animate-ping bg-amber-400'
                  : playbackDiag.state === 'ended'
                  ? 'bg-cyan-400'
                  : playbackDiag.state === 'paused'
                  ? 'bg-slate-400'
                  : 'bg-slate-500'
              }`}
            />
            <span className="font-mono text-[10px] text-slate-300">
              {hasDirectVideo || isYouTubeEmbed
                ? `${playbackDiag.state.toUpperCase()} • t=${formatTime(playbackDiag.currentTime)} • rs=${playbackDiag.readyState}`
                : `${(resolvedSource.provider || 'EXTERNAL').toUpperCase()} EMBED`}
            </span>
            {(playbackDiag.state === 'waiting' || playbackDiag.state === 'stalled') && (
              <span className="text-[10px] font-bold text-amber-300">Auto-Recovering…</span>
            )}
          </div>
        )}

        {activeOverlay && (
          <div
            role="dialog"
            aria-label={activeOverlay.title}
            className="absolute left-2 top-2 z-[9] w-[78%] max-w-[340px] rounded-xl border bg-[rgba(8,17,24,0.95)] p-2.5 backdrop-blur-[10px] sm:left-3 sm:top-3 sm:w-[80%] sm:p-3"
            style={{
              borderColor: activeOverlay.type === 'quiz' ? 'rgba(251,146,60,0.45)' : 'rgba(34,211,238,0.35)',
            }}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1 text-[0.74rem] font-bold uppercase tracking-[0.05em]"
                style={{ color: activeOverlay.type === 'quiz' ? '#fb923c' : '#22d3ee' }}
              >
                {activeOverlay.type === 'quiz' ? <AlertTriangle size={12} /> : <Lightbulb size={12} />}
                {activeOverlay.title}
              </span>

              <button
                onClick={() => dismissOverlay(activeOverlay.id)}
                aria-label="Dismiss interactive overlay"
                className="cursor-pointer rounded-full border-none bg-transparent p-0 text-[rgba(244,239,228,0.6)]"
              >
                <X size={14} />
              </button>
            </div>

            <p className="m-0 text-[0.78rem] leading-[1.45] text-[rgba(244,239,228,0.86)]">{overlayBody}</p>

            {activeOverlay.type === 'quiz' && activeOverlay.options && activeOverlay.options.length > 0 && (
              <div className="mt-2 flex flex-col gap-2">
                {activeOverlay.options.map((option, index) => {
                  const selected = selectedOptions[activeOverlay.id]
                  const isSelected = selected === index
                  const isCorrect = selected !== undefined && index === activeOverlay.correctOption

                  return (
                    <button
                      key={`${activeOverlay.id}-${option}`}
                      type="button"
                      onClick={() => handleQuizOptionSelect(activeOverlay, index)}
                      className="min-h-[44px] rounded-lg border px-3 py-2 text-left text-[0.78rem]"
                      style={{
                        borderColor: isCorrect
                          ? 'rgba(134,239,172,0.7)'
                          : isSelected
                            ? 'rgba(251,146,60,0.7)'
                            : 'rgba(244,239,228,0.18)',
                        color: isCorrect ? '#86efac' : 'rgba(244,239,228,0.88)',
                        background: isCorrect ? 'rgba(134,239,172,0.08)' : 'rgba(244,239,228,0.04)',
                      }}
                      aria-pressed={isSelected}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {sortedChapters.length > 0 && (
          <div className="absolute bottom-2 left-2 right-2 z-[8] flex gap-1.5 overflow-x-auto rounded-lg bg-[rgba(8,17,24,0.62)] p-1.5 backdrop-blur-[6px] sm:left-3 sm:right-3">
            {sortedChapters.map((chapter) => {
              const isActive = activeChapter?.id === chapter.id
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => seekToChapter(chapter)}
                  className="min-h-[44px] shrink-0 rounded-md border px-2 py-1 text-[0.7rem] font-semibold"
                  style={{
                    borderColor: isActive ? 'rgba(242,137,37,0.8)' : 'rgba(244,239,228,0.22)',
                    background: isActive ? 'rgba(242,137,37,0.2)' : 'rgba(0,0,0,0.25)',
                    color: isActive ? '#ffdcbf' : '#e8edf1',
                  }}
                  title={`${formatTime(chapter.start_time)} · ${chapter.title}`}
                  aria-label={`Jump to ${chapter.title} at ${formatTime(chapter.start_time)}`}
                >
                  {chapter.week_number ? `W${chapter.week_number}` : formatTime(chapter.start_time)}
                </button>
              )
            })}
          </div>
        )}
      </div>

{/* Interactive chapter jump buttons — dedicated row below the player.
          Optimised for mobile touch (iPhone XR): 44px+ targets, horizontal
          scroll with momentum scrolling, and clear timestamps. */}
      {sortedChapters.length > 0 && (
        <div
          className="border-t border-b border-[rgba(244,239,228,0.08)] bg-[rgba(8,17,24,0.95)] px-3 py-2.5 sm:px-4"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            style={{ scrollbarWidth: 'thin', WebkitOverflowScrolling: 'touch' }}
            role="group"
            aria-label="Jump to video chapter"
          >
            {sortedChapters.map((chapter) => {
              const isActive = activeChapter?.id === chapter.id
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => seekToChapter(chapter)}
                  className="flex shrink-0 flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors"
                  style={{
                    minHeight: '44px',
                    minWidth: '120px',
                    borderColor: isActive ? 'rgba(242,137,37,0.75)' : 'rgba(244,239,228,0.16)',
                    background: isActive ? 'rgba(242,137,37,0.14)' : 'rgba(244,239,228,0.04)',
                  }}
                  aria-label={`Jump to ${chapter.title} at ${formatTime(chapter.start_time)}`}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span
                    className="text-[0.68rem] font-bold uppercase tracking-wide"
                    style={{ color: isActive ? '#f28925' : 'rgba(244,239,228,0.45)' }}
                  >
                    {formatTime(chapter.start_time)}
                  </span>
                  <span
                    className="text-[0.78rem] font-semibold leading-tight"
                    style={{ color: isActive ? '#ffdcbf' : '#e8edf1' }}
                  >
                    {chapter.title}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {duration > 0 && sortedChapters.length > 0 && (
        <div className="border-t border-[rgba(244,239,228,0.08)] bg-[rgba(8,17,24,0.92)] px-3 py-2 sm:px-4">
          {/* Progress bar with chapter markers */}
          <div className="relative h-3 w-full rounded-full bg-[rgba(244,239,228,0.14)]">
            <div className="h-full rounded-full bg-[rgba(34,211,238,0.75)]" style={{ width: `${playbackProgressPct}%` }} aria-hidden="true" />

            {sortedChapters.map((chapter) => {
              const pct = (chapter.start_time / duration) * 100
              const isActive = activeChapter?.id === chapter.id

              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => seekToChapter(chapter)}
                  className="absolute top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-none bg-transparent transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#22d3ee]"
                  style={{ left: `${pct}%` }}
                  title={`${formatTime(chapter.start_time)} · ${chapter.title}`}
                >
                  <span
                    className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                    style={{ background: isActive ? '#f28925' : '#22d3ee', borderColor: 'rgba(8,17,24,0.92)' }}
                  />
                </button>
              )
            })}
          </div>
        </div>
      )}

      {sortedChapters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-[rgba(244,239,228,0.08)] bg-[rgba(8,17,24,0.9)] px-3 py-2 sm:px-4">
          <button
            onClick={() => setShowChapterList((v) => !v)}
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-[rgba(34,211,238,0.3)] px-2.5 py-1.5 text-[0.78rem] font-semibold text-[#22d3ee]"
            style={{ background: showChapterList ? 'rgba(34,211,238,0.12)' : 'rgba(34,211,238,0.06)' }}
            aria-expanded={showChapterList}
            aria-label="Toggle chapter list"
          >
            <List size={13} />
            Chapters ({sortedChapters.length})
          </button>

          {activeChapter && (
            <span className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[rgba(134,239,172,0.3)] bg-[rgba(134,239,172,0.08)] px-2.5 py-1.5 text-[0.78rem] font-semibold text-[#86efac]">
              <CheckCircle2 size={13} />
              {activeChapter.checklist_items.length} checks
            </span>
          )}
        </div>
      )}

      {showChapterList && sortedChapters.length > 0 && (
        <div className="max-h-60 overflow-y-auto border-t border-[rgba(244,239,228,0.08)] bg-[rgba(8,17,24,0.95)]" role="list" aria-label="Video chapters">
          {sortedChapters.map((chapter) => {
            const isActive = activeChapter?.id === chapter.id
            return (
              <button
                key={chapter.id}
                role="listitem"
                onClick={() => seekToChapter(chapter)}
                className="flex w-full min-h-[44px] cursor-pointer items-center gap-2.5 border-none border-b border-b-[rgba(244,239,228,0.05)] px-3 py-2.5 text-left transition-colors sm:gap-3 sm:px-3.5"
                style={{ background: isActive ? 'rgba(34,211,238,0.08)' : 'transparent', color: isActive ? '#22d3ee' : '#f4efe4' }}
                aria-current={isActive ? 'true' : undefined}
              >
                <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.4)', minWidth: '30px', fontVariantNumeric: 'tabular-nums' }}>
                  {formatTime(chapter.start_time)}
                </span>
                <ChevronRight size={12} style={{ color: isActive ? '#22d3ee' : 'rgba(244,239,228,0.2)', flexShrink: 0 }} />
                <span style={{ fontSize: '0.85rem', fontWeight: isActive ? 600 : 400, flex: 1 }}>
                  {chapter.week_number ? `Wk ${chapter.week_number} · ` : ''}
                  {chapter.title}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {transcript && transcript.length > 0 && (
        <div className="border-t border-[rgba(244,239,228,0.08)] bg-[rgba(8,17,24,0.92)] p-3 sm:p-4">
          <VideoTranscriptSync
            segments={transcript}
            currentTime={currentTime}
            onSeek={seekToTranscript}
          />
        </div>
      )}
    </div>
  )
}
