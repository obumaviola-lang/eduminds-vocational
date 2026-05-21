/**
 * VideoPlayer.tsx
 *
 * An enhanced video player with:
 *  - HLS adaptive bitrate streaming (Safari native, hls.js for others)
 *  - Chapter markers with seek-on-click
 *  - Interactive checklist overlay (dismissible, chapter-specific)
 *  - Mobile-friendly responsive layout
 */
import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import Hls from 'hls.js'
import { CheckSquare, Square, X, List, ChevronRight, AlertTriangle, Image as ImageIcon } from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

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

export interface VideoPlayerProps {
  /** Direct video URL — supports .mp4, .webm, and .m3u8 (HLS) */
  src: string
  /** Optional poster/thumbnail image URL */
  poster?: string
  /** Ordered list of chapter markers */
  chapters?: ChapterData[]
  /** Video title displayed above the player */
  title?: string
}

interface OverlayItem {
  id: string
  chapterId: number
  kind: 'quiz' | 'tip' | 'diagram'
  timestamp: number
  label: string
  content: string
  quizOptions?: string[]
  correctOptionIndex?: number
  successMessage?: string
  diagramDataUri?: string
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const QUIZ_OVERLAY_DELAY_SECONDS = 3
const TIP_OVERLAY_DELAY_SECONDS = 8
const DIAGRAM_OVERLAY_DELAY_SECONDS = 12
const OVERLAY_TRIGGER_WINDOW_SECONDS = 2

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function isHlsSource(url: string): boolean {
  return url.includes('.m3u8') || url.includes('hls') || url.includes('master')
}

function buildSegmentLabel(chapter: ChapterData): string {
  return chapter.technical_segment || chapter.title
}

function buildDiagramDataUri(segment: string): string {
  const safe = segment.replace(/"/g, '')
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="260" height="110" viewBox="0 0 260 110">
    <rect x="1" y="1" width="258" height="108" rx="12" fill="#0b1a24" stroke="#22d3ee" stroke-width="2"/>
    <text x="14" y="28" fill="#22d3ee" font-size="12" font-family="Arial">Technical Diagram</text>
    <line x1="14" y1="40" x2="246" y2="40" stroke="#22d3ee" stroke-opacity="0.45"/>
    <circle cx="45" cy="74" r="12" fill="#1f3f4f"/>
    <rect x="74" y="63" width="78" height="22" rx="5" fill="#1f3f4f"/>
    <polygon points="165,74 195,60 195,88" fill="#1f3f4f"/>
    <text x="14" y="102" fill="#d8efe8" font-size="10" font-family="Arial">${safe}</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function overlayIdPrefix(chapterId: number): string {
  return `${chapterId}-`
}

function buildChapterOverlays(chapter: ChapterData): OverlayItem[] {
  const prefix = overlayIdPrefix(chapter.id)
  const segment = buildSegmentLabel(chapter)
  const quizSource = chapter.checklist_items[0]?.text || `${segment} pre-check`
  return [
    {
      id: `${prefix}quiz`,
      chapterId: chapter.id,
      kind: 'quiz',
      timestamp: chapter.start_time + QUIZ_OVERLAY_DELAY_SECONDS,
      label: 'Quick Quiz',
      content: `Before continuing ${segment.toLowerCase()}, what should be confirmed first?`,
      quizOptions: [
        quizSource,
        'Skip checks to save time',
        'Increase engine load immediately',
      ],
      correctOptionIndex: 0,
      successMessage: 'Correct. Safety and readiness checks prevent rework and accidents.',
    },
    {
      id: `${prefix}tip`,
      chapterId: chapter.id,
      kind: 'tip',
      timestamp: chapter.start_time + TIP_OVERLAY_DELAY_SECONDS,
      label: 'Field Tip',
      content: `Bayelsa field tip: document each ${segment.toLowerCase()} step with short notes so you can diagnose faster during wet-season callouts.`,
    },
    {
      id: `${prefix}diagram`,
      chapterId: chapter.id,
      kind: 'diagram',
      timestamp: chapter.start_time + DIAGRAM_OVERLAY_DELAY_SECONDS,
      label: 'Technical Diagram',
      content: `Reference diagram for ${segment}.`,
      diagramDataUri: buildDiagramDataUri(segment),
    },
  ]
}

// ── Component ────────────────────────────────────────────────────────────────

export default function VideoPlayer({ src, poster, chapters = [], title }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)

  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [activeChapter, setActiveChapter] = useState<ChapterData | null>(null)
  const [showChapterList, setShowChapterList] = useState(false)
  const [checkedItems, setCheckedItems] = useState<Set<number>>(new Set())
  const [showChecklist, setShowChecklist] = useState(false)
  const [dismissedOverlayChapterIds, setDismissedOverlayChapterIds] = useState<Set<number>>(new Set())
  const [activeOverlay, setActiveOverlay] = useState<OverlayItem | null>(null)
  const [quizSelection, setQuizSelection] = useState<number | null>(null)
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const activeChapterRef = useRef<ChapterData | null>(null)
  const activeOverlayRef = useRef<OverlayItem | null>(null)
  const activeChapterOverlaysRef = useRef<OverlayItem[]>([])
  const dismissedOverlayChapterIdsRef = useRef<Set<number>>(new Set())
  const triggeredOverlayIdsRef = useRef<Set<string>>(new Set())

  // ── HLS / source setup ───────────────────────────────────────────────────

  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return
    // New source starts a new watch session, so clear one-shot overlay tracking state.
    triggeredOverlayIdsRef.current.clear()
    dismissedOverlayChapterIdsRef.current = new Set()
    activeOverlayRef.current = null

    // Destroy any previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    const hls = isHlsSource(src)

    // Force iOS Safari inline playback behavior.
    video.setAttribute('playsinline', 'true')
    video.setAttribute('webkit-playsinline', 'true')

    if (hls) {
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // Safari / iOS native HLS
        video.src = src
      } else if (Hls.isSupported()) {
        // All other browsers: hls.js
        const hlsInstance = new Hls({
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          enableWorker: true,
          lowLatencyMode: false,
        })
        hlsInstance.loadSource(src)
        hlsInstance.attachMedia(video)
        hlsRef.current = hlsInstance
      } else {
        // Fallback — try native anyway
        video.src = src
      }
    } else {
      // Plain mp4/webm
      video.src = src
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
    }
  }, [src])

  // ── Active chapter tracking ──────────────────────────────────────────────

  useEffect(() => {
    if (chapters.length === 0) return

    const sorted = [...chapters].sort((a, b) => a.start_time - b.start_time)
    let active: ChapterData | null = null
    for (const ch of sorted) {
      if (currentTime >= ch.start_time) {
        active = ch
      }
    }

    if (active?.id !== activeChapter?.id) {
      setActiveChapter(active)
      // Auto-show checklist when entering a chapter that has checklist items
      if (active && active.checklist_items.length > 0) {
        setShowChecklist(true)
      }
    }
  }, [currentTime, chapters, activeChapter?.id])

  // ── Event handlers ───────────────────────────────────────────────────────

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current
    if (!video) return

    const time = video.currentTime
    setCurrentTime(time)

    const chapter = activeChapterRef.current
    if (!chapter) return
    if (dismissedOverlayChapterIdsRef.current.has(chapter.id)) return
    if (activeOverlayRef.current) return

    const overlay = activeChapterOverlaysRef.current.find(
      (item) =>
        time >= item.timestamp &&
        time <= item.timestamp + OVERLAY_TRIGGER_WINDOW_SECONDS &&
        !triggeredOverlayIdsRef.current.has(item.id),
    )
    if (!overlay) return

    triggeredOverlayIdsRef.current.add(overlay.id)
    setActiveOverlay(overlay)
  }, [])

  const handleLoadedMetadata = useCallback(() => {
    setDuration(videoRef.current?.duration ?? 0)
  }, [])

  function seekToChapter(chapter: ChapterData) {
    if (videoRef.current) {
      videoRef.current.currentTime = chapter.start_time
      videoRef.current.play().catch(() => { /* autoplay blocked by browser policy — user can press play */ })
    }
    setShowChapterList(false)
  }

  function toggleCheckItem(id: number) {
    setCheckedItems((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  function dismissActiveOverlay() {
    if (!activeChapter) return
    setDismissedOverlayChapterIds((prev) => {
      const next = new Set(prev)
      next.add(activeChapter.id)
      return next
    })
    setActiveOverlay(null)
    setQuizSelection(null)
    setQuizSubmitted(false)
  }

  function showActiveOverlay() {
    if (!activeChapter) return
    setDismissedOverlayChapterIds((prev) => {
      const next = new Set(prev)
      next.delete(activeChapter.id)
      return next
    })
    const overlays = activeChapterOverlaysRef.current
    const elapsedOverlay = overlays
      .filter((item) => currentTime >= item.timestamp)
      .sort((a, b) => b.timestamp - a.timestamp)[0]
    setActiveOverlay(elapsedOverlay ?? overlays[0] ?? null)
  }

  const sortedChapters = useMemo(
    () => [...chapters].sort((a, b) => a.start_time - b.start_time),
    [chapters],
  )

  useEffect(() => {
    activeChapterRef.current = activeChapter
    activeChapterOverlaysRef.current = activeChapter ? buildChapterOverlays(activeChapter) : []
  }, [activeChapter])

  useEffect(() => {
    activeOverlayRef.current = activeOverlay
  }, [activeOverlay])

  useEffect(() => {
    setQuizSelection(null)
    setQuizSubmitted(false)
  }, [activeOverlay?.id])

  useEffect(() => {
    dismissedOverlayChapterIdsRef.current = dismissedOverlayChapterIds
  }, [dismissedOverlayChapterIds])

  const visibleOverlay = useMemo(() => {
    if (!activeChapter || !activeOverlay) return null
    return activeOverlay.chapterId === activeChapter.id ? activeOverlay : null
  }, [activeChapter, activeOverlay])

  const playbackProgressPct = useMemo(() => {
    if (duration <= 0) return 0
    return Math.min(100, Math.max(0, (currentTime / duration) * 100))
  }, [currentTime, duration])

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-black shadow-[0_8px_32px_rgba(0,0,0,0.5)] sm:rounded-2xl">
      {/* Title bar */}
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-[rgba(244,239,228,0.1)] bg-[rgba(8,17,24,0.9)] px-3 py-2 sm:px-4 sm:py-2.5">
          <span className="truncate whitespace-nowrap text-sm font-semibold text-[#f4efe4]">
            {title}
          </span>
          {activeChapter && (
            <span className="shrink-0 text-xs text-[#22d3ee]">
              {activeChapter.title}
            </span>
          )}
        </div>
      )}

      {/* Video element */}
      <div className="relative w-full aspect-video">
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

        {/* Interactive technical overlay */}
        {visibleOverlay && (
          <div
            role="dialog"
            aria-label={visibleOverlay.label}
            className="absolute left-2 top-2 z-[9] w-[72%] max-w-[300px] rounded-xl border bg-[rgba(8,17,24,0.92)] p-2.5 backdrop-blur-[8px] sm:left-3 sm:top-3 sm:w-[80%] sm:p-3"
            style={{
              borderColor: visibleOverlay.kind === 'quiz'
                ? 'rgba(250,204,21,0.45)'
                : visibleOverlay.kind === 'tip'
                  ? 'rgba(134,239,172,0.4)'
                  : 'rgba(34,211,238,0.35)',
            }}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[0.72rem] font-bold uppercase tracking-[0.05em]" style={{ color: visibleOverlay.kind === 'quiz' ? '#facc15' : visibleOverlay.kind === 'tip' ? '#86efac' : '#22d3ee' }}>
                {visibleOverlay.kind === 'quiz' ? <AlertTriangle size={12} /> : visibleOverlay.kind === 'tip' ? <CheckSquare size={12} /> : <ImageIcon size={12} />}
                {visibleOverlay.label}
              </span>
              <button
                onClick={dismissActiveOverlay}
                aria-label="Dismiss technical overlay"
                className="cursor-pointer border-none bg-transparent p-0 text-[rgba(244,239,228,0.55)]"
              >
                <X size={14} />
              </button>
            </div>
            <p className="m-0 text-[0.77rem] leading-[1.45] text-[rgba(244,239,228,0.82)]">
              {visibleOverlay.content}
            </p>
            {visibleOverlay.kind === 'quiz' && visibleOverlay.quizOptions && (
              <div className="mt-2.5 flex flex-col gap-1.5">
                {visibleOverlay.quizOptions.map((option, idx) => {
                  const isSelected = quizSelection === idx
                  const isCorrect = idx === visibleOverlay.correctOptionIndex
                  return (
                    <button
                      key={option}
                      onClick={() => setQuizSelection(idx)}
                      className="cursor-pointer rounded-lg border px-2 py-1.5 text-left text-[0.74rem]"
                      style={{
                        borderColor: isSelected ? 'rgba(250,204,21,0.55)' : 'rgba(244,239,228,0.16)',
                        background: quizSubmitted && isCorrect
                          ? 'rgba(134,239,172,0.14)'
                          : isSelected
                            ? 'rgba(250,204,21,0.14)'
                            : 'rgba(244,239,228,0.04)',
                        color: 'rgba(244,239,228,0.9)',
                      }}
                    >
                      {option}
                    </button>
                  )
                })}
                <div className="mt-1 flex items-center gap-2">
                  <button
                    onClick={() => setQuizSubmitted(true)}
                    disabled={quizSelection === null}
                    className="cursor-pointer rounded-md border border-[rgba(250,204,21,0.45)] bg-[rgba(250,204,21,0.14)] px-2 py-1 text-[0.68rem] font-semibold text-[#facc15] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Submit
                  </button>
                  {quizSubmitted && quizSelection !== null && (
                    <span className="text-[0.68rem]" style={{ color: quizSelection === visibleOverlay.correctOptionIndex ? '#86efac' : '#fca5a5' }}>
                      {quizSelection === visibleOverlay.correctOptionIndex
                        ? (visibleOverlay.successMessage || 'Correct answer.')
                        : 'Review the checklist and retry this chapter section.'}
                    </span>
                  )}
                </div>
              </div>
            )}
            {visibleOverlay.diagramDataUri && (
              <img
                src={visibleOverlay.diagramDataUri}
                alt={`Diagram for ${activeChapter ? buildSegmentLabel(activeChapter) : 'technical segment'}`}
                className="mt-2 w-full rounded-lg border border-[rgba(34,211,238,0.25)]"
                loading="lazy"
                decoding="async"
              />
            )}
          </div>
        )}

        {/* Checklist overlay */}
        {showChecklist && activeChapter && activeChapter.checklist_items.length > 0 && (
          <div
            role="dialog"
            aria-label={`Checklist: ${activeChapter.title}`}
            className="absolute right-2 top-2 z-10 w-[68%] max-w-[280px] rounded-xl border border-[rgba(34,211,238,0.3)] bg-[rgba(8,17,24,0.92)] px-3 py-2.5 backdrop-blur-[8px] sm:right-3 sm:top-3 sm:w-[80%] sm:px-3.5 sm:py-3"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[0.78rem] font-bold uppercase tracking-[0.05em] text-[#22d3ee]">
                Safety Checklist
              </span>
              <button
                onClick={() => setShowChecklist(false)}
                aria-label="Dismiss checklist"
                className="cursor-pointer border-none bg-transparent p-0.5 text-[rgba(244,239,228,0.5)]"
              >
                <X size={14} />
              </button>
            </div>
            <p className="mb-2 mt-0 text-[0.72rem] text-[rgba(244,239,228,0.55)]">
              {activeChapter.title}
            </p>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
              {[...activeChapter.checklist_items]
                .sort((a, b) => a.order_index - b.order_index)
                .map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => toggleCheckItem(item.id)}
                      className="flex w-full cursor-pointer items-start gap-2 border-none bg-transparent p-0 text-left"
                      aria-pressed={checkedItems.has(item.id)}
                    >
                      {checkedItems.has(item.id)
                        ? <CheckSquare size={14} style={{ color: '#86efac', flexShrink: 0, marginTop: 1 }} />
                        : <Square size={14} style={{ color: 'rgba(244,239,228,0.4)', flexShrink: 0, marginTop: 1 }} />
                      }
                      <span className="text-[0.82rem] leading-[1.4]" style={{ color: checkedItems.has(item.id) ? 'rgba(244,239,228,0.4)' : '#f4efe4', textDecoration: checkedItems.has(item.id) ? 'line-through' : 'none' }}>
                        {item.text}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>

      {/* Clickable chapter progress bar mapped from chapter API timestamps */}
      {duration > 0 && sortedChapters.length > 0 && (
        <div className="border-t border-[rgba(244,239,228,0.08)] bg-[rgba(8,17,24,0.92)] px-3 py-2 sm:px-4">
          <div className="relative h-2.5 w-full rounded-full bg-[rgba(244,239,228,0.14)]">
            <div
              className="h-full rounded-full bg-[rgba(34,211,238,0.75)]"
              style={{ width: `${playbackProgressPct}%` }}
              aria-hidden="true"
            />
            {sortedChapters.map((ch) => {
              const pct = (ch.start_time / duration) * 100
              const isActive = activeChapter?.id === ch.id
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => seekToChapter(ch)}
                  className="absolute top-1/2 h-11 w-11 -translate-y-1/2 -translate-x-1/2 rounded-full border-none bg-transparent transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#22d3ee]"
                  style={{
                    left: `${pct}%`,
                  }}
                  title={`${formatTime(ch.start_time)} · ${buildSegmentLabel(ch)}`}
                  aria-label={`Jump to ${ch.title} at ${formatTime(ch.start_time)}`}
                >
                  <span
                    className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                    style={{
                      background: isActive ? '#f28925' : '#22d3ee',
                      borderColor: 'rgba(8,17,24,0.92)',
                    }}
                  />
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Bottom controls bar: chapters + re-open checklist */}
      {(sortedChapters.length > 0 || !!activeChapter) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-[rgba(244,239,228,0.08)] bg-[rgba(8,17,24,0.9)] px-3 py-2 sm:px-4">
          {sortedChapters.length > 0 && (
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
          )}

          {activeChapter && activeChapter.checklist_items.length > 0 && !showChecklist && (
            <button
              onClick={() => setShowChecklist(true)}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[rgba(134,239,172,0.3)] bg-[rgba(134,239,172,0.06)] px-2.5 py-1.5 text-[0.78rem] font-semibold text-[#86efac]"
              aria-label="Show safety checklist"
            >
              <CheckSquare size={13} />
              Checklist
            </button>
          )}

          {activeChapter && dismissedOverlayChapterIds.has(activeChapter.id) && (
            <button
              onClick={showActiveOverlay}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[rgba(251,146,60,0.35)] bg-[rgba(251,146,60,0.08)] px-2.5 py-1.5 text-[0.78rem] font-semibold text-[#fb923c]"
              aria-label="Show technical overlay"
            >
              <AlertTriangle size={13} />
              Overlay
            </button>
          )}
        </div>
      )}

      {/* Expandable chapter list */}
      {showChapterList && sortedChapters.length > 0 && (
        <div
          className="max-h-60 overflow-y-auto border-t border-[rgba(244,239,228,0.08)] bg-[rgba(8,17,24,0.95)]"
          role="list"
          aria-label="Video chapters"
        >
          {sortedChapters.map((ch) => {
            const isActive = activeChapter?.id === ch.id
            return (
              <button
                key={ch.id}
                role="listitem"
                onClick={() => seekToChapter(ch)}
                className="flex w-full cursor-pointer items-center gap-2.5 border-none border-b border-b-[rgba(244,239,228,0.05)] px-3 py-2.5 text-left transition-colors sm:gap-3 sm:px-3.5"
                style={{ background: isActive ? 'rgba(34,211,238,0.08)' : 'transparent', color: isActive ? '#22d3ee' : '#f4efe4' }}
                aria-current={isActive ? 'true' : undefined}
              >
                <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.4)', minWidth: '30px', fontVariantNumeric: 'tabular-nums' }}>
                  {formatTime(ch.start_time)}
                </span>
                <ChevronRight size={12} style={{ color: isActive ? '#22d3ee' : 'rgba(244,239,228,0.2)', flexShrink: 0 }} />
                <span style={{ fontSize: '0.85rem', fontWeight: isActive ? 600 : 400, flex: 1 }}>
                  {ch.week_number ? `Wk ${ch.week_number} · ` : ''}{ch.title}
                </span>
                <span style={{ fontSize: '0.7rem', color: 'rgba(244,239,228,0.64)', maxWidth: '26%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {buildSegmentLabel(ch)}
                </span>
                {ch.checklist_items.length > 0 && (
                  <CheckSquare size={12} style={{ color: 'rgba(134,239,172,0.6)', flexShrink: 0 }} aria-label="Has checklist" />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
