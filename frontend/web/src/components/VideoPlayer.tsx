import { useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import { AlertTriangle, CheckCircle2, ChevronRight, Lightbulb, List, X } from 'lucide-react'
import { VideoTranscriptSync } from './VideoTranscriptSync'
import type { TranscriptSegment } from './VideoTranscriptSync'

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
  skill_id?: number
  video_url?: string | null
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

export interface VideoPlayerProps {
  /** Legacy alias for the video source URL. */
  src?: string
  /** Spec alias for the video source URL. */
  videoUrl?: string
  poster?: string
  chapters?: ChapterData[]
  overlays?: InteractiveOverlay[]
  title?: string
  transcript?: TranscriptSegment[]
  onProgressMilestone?: (chapterId: number, completed: boolean) => void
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

/** Resolve the active window [start, end) for an overlay. Point overlays have no end. */
function overlayWindow(overlay: InteractiveOverlay): { start: number; end: number } {
  const start = overlayStart(overlay)
  const duration = overlay.durationSec ?? 0
  const end = duration > 0 ? start + duration : Number.POSITIVE_INFINITY
  return { start, end }
}

/** Only quiz overlays should pause playback; field-tips are non-blocking. */
function isBlockingOverlay(overlay: InteractiveOverlay): boolean {
  return overlay.type === 'quiz'
}

function buildDefaultOverlays(chapters: ChapterData[]): InteractiveOverlay[] {
  return chapters.slice(0, 12).flatMap((chapter) => {
    const segment = chapter.technical_segment || chapter.title
    return [
      {
        id: `tip-${chapter.id}`,
        timestamp: chapter.start_time + 4,
        type: 'tip',
        title: `${segment} Tip`,
        message: `Pause and confirm each pre-check for ${segment.toLowerCase()} before progressing.`,
      },
      {
        id: `quiz-${chapter.id}`,
        timestamp: chapter.start_time + 10,
        type: 'quiz',
        title: `${segment} Quick Quiz`,
        message: 'Which action should happen first before active repair work?',
        options: ['Begin dismantling immediately', 'Run a safety and isolation check', 'Skip checklist to save time'],
        correctOption: 1,
      },
    ]
  })
}

export default function VideoPlayer({
  src,
  videoUrl,
  poster,
  chapters = [],
  overlays,
  title,
  transcript,
  onProgressMilestone,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const rafRef = useRef<number | null>(null)
  const completedMilestoneIds = useRef<Set<number>>(new Set())

  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [activeChapter, setActiveChapter] = useState<ChapterData | null>(null)

  // Overlay UX state
  const [dismissedOverlayIds, setDismissedOverlayIds] = useState<Set<string>>(new Set())
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({})
  const [pausedForOverlay, setPausedForOverlay] = useState<string | null>(null)
  const [pendingResumeAt, setPendingResumeAt] = useState<number | null>(null)

  const [showChapterList, setShowChapterList] = useState(false)

  // Support both `videoUrl` (spec) and `src` (legacy) for the source URL.
  const resolvedSrc = src ?? videoUrl

  useEffect(() => {
    const video = videoRef.current
    if (!video || !resolvedSrc) return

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

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [resolvedSrc])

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
      setActiveChapter(null)
      return
    }

    let active: ChapterData | null = null
    for (const chapter of sortedChapters) {
      if (currentTime >= chapter.start_time) active = chapter
    }
    setActiveChapter(active)
  }, [currentTime, sortedChapters])

  function handleTimeUpdate() {
    if (rafRef.current !== null) return
    rafRef.current = requestAnimationFrame(() => {
      const cur = videoRef.current?.currentTime ?? 0
      const dur = videoRef.current?.duration ?? 0
      setCurrentTime(cur)
      rafRef.current = null

      if (dur > 0 && cur / dur >= 0.9 && activeChapter && onProgressMilestone) {
        if (!completedMilestoneIds.current.has(activeChapter.id)) {
          completedMilestoneIds.current.add(activeChapter.id)
          onProgressMilestone(activeChapter.id, true)
        }
      }
    })
  }

  function handleEnded() {
    if (activeChapter && onProgressMilestone) {
      if (!completedMilestoneIds.current.has(activeChapter.id)) {
        completedMilestoneIds.current.add(activeChapter.id)
        onProgressMilestone(activeChapter.id, true)
      }
    }
  }

  function handleLoadedMetadata() {
    setDuration(videoRef.current?.duration ?? 0)
  }

  function seekToChapter(chapter: ChapterData) {
    if (videoRef.current) {
      videoRef.current.currentTime = chapter.start_time
      // Try to continue playback; ignore failures (autoplay restrictions)
      videoRef.current.play().catch(() => undefined)
    }
    setShowChapterList(false)
  }

  function seekToTranscript(timeSec: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = timeSec
      // Try to continue playback; ignore failures (autoplay restrictions)
      videoRef.current.play().catch(() => undefined)
    }
  }

  // The active overlay is the latest (by start time) whose window contains
  // currentTime and has not been dismissed. New-style field-tip overlays with a
  // `durationSec` window auto-deactivate once playback passes their end time.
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

// Pause playback exactly when a blocking (quiz) overlay becomes active.
  // Non-blocking field-tip overlays do not pause playback.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const overlay = activeOverlay
    // Non-blocking overlays (field tips) never pause playback.
    if (!overlay || !isBlockingOverlay(overlay)) {
      // Resume if we had previously paused for an overlay.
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

    // If overlay is active and we haven't paused for it, pause.
    if (!pausedForOverlay || pausedForOverlay !== overlay.id) {
      setPausedForOverlay(overlay.id)
      setPendingResumeAt(null)
      video.pause()
    }
  }, [activeOverlay, pausedForOverlay, pendingResumeAt])

  function dismissOverlay(overlayId: string) {
    setDismissedOverlayIds((prev) => {
      const next = new Set(prev)
      next.add(overlayId)
      return next
    })

    // When dismissed, allow playback to resume from current time.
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
      // Mark overlay dismissed and resume.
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

      <div className="relative aspect-video w-full">
        <video
          ref={videoRef}
          poster={poster}
          controls
          playsInline
          webkit-playsinline="true"
          preload="metadata"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
          className="block h-full w-full bg-black object-contain [transform:translateZ(0)] [will-change:transform]"
          aria-label={title ?? 'Video player'}
        />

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
