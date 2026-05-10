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
  kind: 'warning' | 'diagram'
  timestamp: number
  label: string
  content: string
  diagramDataUri?: string
}

// ── Helpers ──────────────────────────────────────────────────────────────────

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

  const isIphoneXR = useMemo(() => {
    if (typeof window === 'undefined') return false
    const ua = window.navigator.userAgent ?? ''
    const isIphone = /iPhone/i.test(ua)
    const width = window.screen.width
    const height = window.screen.height
    return isIphone && ((width === 414 && height === 896) || (width === 896 && height === 414))
  }, [])

  // ── HLS / source setup ───────────────────────────────────────────────────

  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return

    // Destroy any previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    const hls = isHlsSource(src)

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
    setCurrentTime(videoRef.current?.currentTime ?? 0)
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
  }

  function showActiveOverlay() {
    if (!activeChapter) return
    setDismissedOverlayChapterIds((prev) => {
      const next = new Set(prev)
      next.delete(activeChapter.id)
      return next
    })
  }

  const sortedChapters = useMemo(
    () => [...chapters].sort((a, b) => a.start_time - b.start_time),
    [chapters],
  )

  const activeOverlays: OverlayItem[] = useMemo(() => {
    if (!activeChapter) return []
    const segment = buildSegmentLabel(activeChapter)
    const overlays: OverlayItem[] = [
      {
        kind: 'warning',
        timestamp: activeChapter.start_time + 2,
        label: 'Safety Warning',
        content: `Confirm PPE and isolation checks before continuing ${segment.toLowerCase()}.`,
      },
      {
        kind: 'diagram',
        timestamp: activeChapter.start_time + 7,
        label: 'Technical Diagram',
        content: `Reference diagram for ${segment}.`,
        diagramDataUri: buildDiagramDataUri(segment),
      },
    ]
    return overlays
  }, [activeChapter])

  const activeOverlay = useMemo(() => {
    if (!activeChapter || dismissedOverlayChapterIds.has(activeChapter.id) || activeOverlays.length === 0) {
      return null
    }
    for (let i = activeOverlays.length - 1; i >= 0; i -= 1) {
      if (currentTime >= activeOverlays[i].timestamp) {
        return activeOverlays[i]
      }
    }
    return activeOverlays[0]
  }, [activeChapter, activeOverlays, currentTime, dismissedOverlayChapterIds])

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        borderRadius: isIphoneXR ? '12px' : '16px',
        overflow: 'hidden',
        background: '#000',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      }}
    >
      {/* Title bar */}
      {title && (
        <div
          style={{
            padding: '10px 14px',
            background: 'rgba(8,17,24,0.9)',
            borderBottom: '1px solid rgba(244,239,228,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#f4efe4', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {title}
          </span>
          {activeChapter && (
            <span style={{ fontSize: '0.75rem', color: '#22d3ee', flexShrink: 0 }}>
              {activeChapter.title}
            </span>
          )}
        </div>
      )}

      {/* Video element */}
      <div style={{ position: 'relative', width: '100%', aspectRatio: isIphoneXR ? '1.95/1' : '16/9' }}>
        <video
          ref={videoRef}
          poster={poster}
          controls
          playsInline
          preload="metadata"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            background: '#000',
            objectFit: 'contain',
            transform: 'translateZ(0)',
            WebkitTransform: 'translateZ(0)',
            willChange: 'transform',
          }}
          aria-label={title ?? 'Video player'}
        />

        {/* Chapter timeline markers overlay (above controls area) */}
        {duration > 0 && sortedChapters.length > 0 && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              bottom: '42px',
              left: '0',
              right: '0',
              height: '4px',
              pointerEvents: 'none',
            }}
          >
            {sortedChapters.map((ch) => {
              const pct = (ch.start_time / duration) * 100
              return (
                <div
                  key={ch.id}
                  style={{
                    position: 'absolute',
                    left: `${pct}%`,
                    top: 0,
                    width: '3px',
                    height: '12px',
                    transform: 'translateX(-50%) translateY(-4px)',
                    background: activeChapter?.id === ch.id ? '#f28925' : '#22d3ee',
                    borderRadius: '2px',
                    opacity: 0.85,
                  }}
                  title={`${formatTime(ch.start_time)} · ${buildSegmentLabel(ch)}`}
                />
              )
            })}
          </div>
        )}

        {/* Interactive technical overlay */}
        {activeOverlay && (
          <div
            role="dialog"
            aria-label={activeOverlay.label}
            style={{
              position: 'absolute',
              top: isIphoneXR ? '8px' : '12px',
              left: '12px',
              width: isIphoneXR ? 'min(235px, 74%)' : 'min(300px, 80%)',
              background: 'rgba(8,17,24,0.92)',
              border: `1px solid ${activeOverlay.kind === 'warning' ? 'rgba(251,146,60,0.45)' : 'rgba(34,211,238,0.35)'}`,
              borderRadius: '12px',
              padding: '10px 12px',
              backdropFilter: 'blur(8px)',
              zIndex: 9,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', gap: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', fontWeight: 700, color: activeOverlay.kind === 'warning' ? '#fb923c' : '#22d3ee', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                {activeOverlay.kind === 'warning' ? <AlertTriangle size={12} /> : <ImageIcon size={12} />}
                {activeOverlay.label}
              </span>
              <button
                onClick={dismissActiveOverlay}
                aria-label="Dismiss technical overlay"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(244,239,228,0.55)', padding: 0 }}
              >
                <X size={14} />
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.77rem', color: 'rgba(244,239,228,0.82)', lineHeight: 1.45 }}>
              {activeOverlay.content}
            </p>
            {activeOverlay.diagramDataUri && (
              <img
                src={activeOverlay.diagramDataUri}
                alt={`Diagram for ${activeChapter ? buildSegmentLabel(activeChapter) : 'technical segment'}`}
                style={{ marginTop: '8px', width: '100%', borderRadius: '8px', border: '1px solid rgba(34,211,238,0.25)' }}
                loading="lazy"
              />
            )}
          </div>
        )}

        {/* Checklist overlay */}
        {showChecklist && activeChapter && activeChapter.checklist_items.length > 0 && (
          <div
            role="dialog"
            aria-label={`Checklist: ${activeChapter.title}`}
            style={{
              position: 'absolute',
              top: isIphoneXR ? '8px' : '12px',
              right: '12px',
              width: isIphoneXR ? 'min(220px, 70%)' : 'min(280px, 85%)',
              background: 'rgba(8,17,24,0.92)',
              border: '1px solid rgba(34,211,238,0.3)',
              borderRadius: '12px',
              padding: '12px 14px',
              backdropFilter: 'blur(8px)',
              zIndex: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#22d3ee', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Safety Checklist
              </span>
              <button
                onClick={() => setShowChecklist(false)}
                aria-label="Dismiss checklist"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(244,239,228,0.5)', padding: '2px' }}
              >
                <X size={14} />
              </button>
            </div>
            <p style={{ margin: '0 0 8px', fontSize: '0.72rem', color: 'rgba(244,239,228,0.55)' }}>
              {activeChapter.title}
            </p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[...activeChapter.checklist_items]
                .sort((a, b) => a.order_index - b.order_index)
                .map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => toggleCheckItem(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        width: '100%',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                        textAlign: 'left',
                      }}
                      aria-pressed={checkedItems.has(item.id)}
                    >
                      {checkedItems.has(item.id)
                        ? <CheckSquare size={14} style={{ color: '#86efac', flexShrink: 0, marginTop: 1 }} />
                        : <Square size={14} style={{ color: 'rgba(244,239,228,0.4)', flexShrink: 0, marginTop: 1 }} />
                      }
                      <span
                        style={{
                          fontSize: '0.82rem',
                          color: checkedItems.has(item.id) ? 'rgba(244,239,228,0.4)' : '#f4efe4',
                          textDecoration: checkedItems.has(item.id) ? 'line-through' : 'none',
                          lineHeight: 1.4,
                        }}
                      >
                        {item.text}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>

      {/* Bottom controls bar: chapters + re-open checklist */}
      {(sortedChapters.length > 0 || (activeChapter && activeChapter.checklist_items.length > 0) || !!activeChapter) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 12px',
            background: 'rgba(8,17,24,0.9)',
            borderTop: '1px solid rgba(244,239,228,0.08)',
            flexWrap: 'wrap',
          }}
        >
          {sortedChapters.length > 0 && (
            <button
              onClick={() => setShowChapterList((v) => !v)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(34,211,238,0.3)',
                background: showChapterList ? 'rgba(34,211,238,0.12)' : 'rgba(34,211,238,0.06)',
                color: '#22d3ee',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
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
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(134,239,172,0.3)',
                background: 'rgba(134,239,172,0.06)',
                color: '#86efac',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              aria-label="Show safety checklist"
            >
              <CheckSquare size={13} />
              Checklist
            </button>
          )}

          {activeChapter && dismissedOverlayChapterIds.has(activeChapter.id) && (
            <button
              onClick={showActiveOverlay}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(251,146,60,0.35)',
                background: 'rgba(251,146,60,0.08)',
                color: '#fb923c',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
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
          style={{
            background: 'rgba(8,17,24,0.95)',
            borderTop: '1px solid rgba(244,239,228,0.08)',
            maxHeight: '240px',
            overflowY: 'auto',
          }}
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
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  width: '100%',
                  padding: '9px 14px',
                  background: isActive ? 'rgba(34,211,238,0.08)' : 'transparent',
                  border: 'none',
                  borderBottom: '1px solid rgba(244,239,228,0.05)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  color: isActive ? '#22d3ee' : '#f4efe4',
                  transition: 'background 0.15s',
                }}
                aria-current={isActive ? 'true' : undefined}
              >
                <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.4)', minWidth: '30px', fontVariantNumeric: 'tabular-nums' }}>
                  {formatTime(ch.start_time)}
                </span>
                <ChevronRight size={12} style={{ color: isActive ? '#22d3ee' : 'rgba(244,239,228,0.2)', flexShrink: 0 }} />
                <span style={{ fontSize: '0.85rem', fontWeight: isActive ? 600 : 400, flex: 1 }}>
                  {ch.week_number ? `Wk ${ch.week_number} · ` : ''}{ch.title}
                </span>
                <span style={{ fontSize: '0.65rem', color: 'rgba(244,239,228,0.42)', maxWidth: '26%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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
