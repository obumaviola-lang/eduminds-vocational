import { useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import { AlertTriangle, CheckCircle2, ChevronRight, Lightbulb, List, X } from 'lucide-react'

export interface ChecklistItemData {
  id: number
  text: string
  order_index: number
}

export interface ChapterData {
  id: number
  title: string
  start_time: number
  week_number?: number | null
  video_url?: string | null
  technical_segment?: string | null
  checklist_items: ChecklistItemData[]
}

export interface InteractiveOverlay {
  id: string
  timestamp: number
  type: 'quiz' | 'tip'
  title: string
  message: string
  options?: string[]
  correctOption?: number
}

export interface VideoPlayerProps {
  src: string
  poster?: string
  chapters?: ChapterData[]
  overlays?: InteractiveOverlay[]
  title?: string
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function isHlsSource(url: string): boolean {
  return url.includes('.m3u8') || url.includes('hls') || url.includes('master')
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

export default function VideoPlayer({ src, poster, chapters = [], overlays, title }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const rafRef = useRef<number | null>(null)

  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [activeChapter, setActiveChapter] = useState<ChapterData | null>(null)

  // Overlay UX state
  const [dismissedOverlayIds, setDismissedOverlayIds] = useState<Set<string>>(new Set())
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({})
  const [pausedForOverlay, setPausedForOverlay] = useState<string | null>(null)
  const [pendingResumeAt, setPendingResumeAt] = useState<number | null>(null)

  const [showChapterList, setShowChapterList] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return

    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    video.setAttribute('playsinline', 'true')
    video.setAttribute('webkit-playsinline', 'true')

    if (isHlsSource(src)) {
      // Apple HLS (Safari) handles m3u8 natively
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src
      } else if (Hls.isSupported()) {
        const hlsInstance = new Hls({
          maxBufferLength: 20,
          maxMaxBufferLength: 40,
          enableWorker: true,
          lowLatencyMode: false,
        })
        hlsInstance.loadSource(src)
        hlsInstance.attachMedia(video)
        hlsRef.current = hlsInstance
      } else {
        video.src = src
      }
    } else {
      video.src = src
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
  }, [src])

  const sortedChapters = useMemo(
    () => [...chapters].sort((a, b) => a.start_time - b.start_time),
    [chapters],
  )

  const timelineOverlays = useMemo(() => {
    if (overlays && overlays.length > 0) {
      return [...overlays].sort((a, b) => a.timestamp - b.timestamp)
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
      setCurrentTime(videoRef.current?.currentTime ?? 0)
      rafRef.current = null
    })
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

  const activeOverlay = useMemo(() => {
    for (let i = timelineOverlays.length - 1; i >= 0; i -= 1) {
      const overlay = timelineOverlays[i]
      if (currentTime >= overlay.timestamp && !dismissedOverlayIds.has(overlay.id)) return overlay
    }
    return null
  }, [currentTime, dismissedOverlayIds, timelineOverlays])

  // Pause playback exactly when an overlay becomes active.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (!activeOverlay) {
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
    if (!pausedForOverlay || pausedForOverlay !== activeOverlay.id) {
      setPausedForOverlay(activeOverlay.id)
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
          preload="metadata"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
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

            <p className="m-0 text-[0.78rem] leading-[1.45] text-[rgba(244,239,228,0.86)]">{activeOverlay.message}</p>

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
    </div>
  )
}

