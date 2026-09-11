import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  X,
  Loader2,
  AlertCircle,
  MapPin,
  Star,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Wifi,
  WifiOff,
  BookOpen,
  CheckCircle2,
  Wrench,
  ImageOff,
  VideoOff,
  PlayCircle,
} from 'lucide-react'

import { API_ORIGIN as API_BASE_URL } from '../api/config'

/**
 * CurriculumPanel
 *
 * A slide-in side panel that fetches and displays the 4-week AI-generated
 * curriculum for a given vocational track.
 *
 * Props:
 *   track       — the VocationalSkill object (id, title, category, bayelsa_focus)
 *   onClose     — callback to close the panel
 */
export default function CurriculumPanel({ track, onClose }) {
  const navigate = useNavigate()
  const [curriculum, setCurriculum] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lowBandwidth, setLowBandwidth] = useState(false)
  const [expandedWeek, setExpandedWeek] = useState(null)

  const handleEnterLesson = (e, weekNum) => {
    e.stopPropagation()
    if (e.cancelable) {
      e.preventDefault()
    }
    if (onClose) onClose()
    navigate(`/classroom/${track.id}?week=${weekNum}&view=lesson-content`)
  }

  const handleToggleWeek = (e, weekNum) => {
    e.stopPropagation()
    if (e.cancelable) {
      e.preventDefault()
    }
    if (!lowBandwidth) {
      setExpandedWeek((prev) => (prev === weekNum ? null : weekNum))
    }
  }

  const handleClosePanel = (e) => {
    if (e) {
      e.stopPropagation()
      if (e.cancelable) e.preventDefault()
    }
    if (onClose) onClose()
  }

  // Detect slow connection on mount and set low-bandwidth mode automatically
  useEffect(() => {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection
    if (conn) {
      const slow = conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g' || conn.saveData
      setLowBandwidth(slow)
    }
  }, [])

  // Fetch curriculum whenever the panel opens for a new track
  useEffect(() => {
    if (!track) return
    setLoading(true)
    setCurriculum(null)
    setError(null)
    setExpandedWeek(null)

    axios
      .get(`${API_BASE_URL}/api/v1/curriculum/${track.id}`, { timeout: 12000 })
      .then((res) => setCurriculum(res.data))
      .catch((err) => {
        const msg =
          err.code === 'ECONNABORTED'
            ? 'Request timed out — check your connection and try again.'
            : err.response?.data?.detail || err.message || 'Failed to load curriculum.'
        setError(msg)
      })
      .finally(() => setLoading(false))
  }, [track?.id])

  // Close on Escape key
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  if (!track) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm touch-manipulation"
        onClick={handleClosePanel}
        onTouchEnd={handleClosePanel}
        aria-hidden="true"
      />

      {/* Panel — slides in from the right */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${track.title} curriculum`}
        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l border-white/10 bg-[#0d1a26] shadow-2xl overflow-hidden translate-x-0 transition-transform duration-300 ease-out"
      >
        {/* ── Header ─────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div className="min-w-0">
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
              4-Week Curriculum
            </p>
            <h2 className="truncate text-xl font-bold tracking-tight text-white">
              {track.title}
            </h2>
            <p className="mt-0.5 text-sm text-white/50">{track.category}</p>
          </div>
          <button
            onClick={handleClosePanel}
            onTouchEnd={handleClosePanel}
            className="mt-0.5 shrink-0 rounded-xl p-2 text-white/40 transition hover:bg-white/10 hover:text-white touch-manipulation"
            aria-label="Close panel"
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Low-Bandwidth Toggle ────────────────────────────── */}
        <div className="flex items-center justify-between gap-4 border-b border-white/8 px-6 py-3">
          <div className="flex items-center gap-2 text-sm">
            {lowBandwidth ? (
              <WifiOff size={15} className="text-amber-400" />
            ) : (
              <Wifi size={15} className="text-cyan-400" />
            )}
            <span className="text-white/70">Low-Bandwidth Mode</span>
            {lowBandwidth && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-500/30">
                Active
              </span>
            )}
          </div>
          <button
            role="switch"
            aria-checked={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
            className={`relative h-6 w-11 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500/50 ${
              lowBandwidth ? 'bg-amber-500' : 'bg-white/20'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                lowBandwidth ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* ── Scrollable Body ─────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center gap-3 py-16 text-white/50">
              <Loader2 size={30} className="animate-spin text-cyan-400" />
              <p className="text-sm">Generating your personalised roadmap...</p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-red-300 text-sm">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Curriculum content */}
          {!loading && curriculum && (
            <>
              {/* ── Weekly schedule ─────────────────────────── */}
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <BookOpen size={18} className="text-amber-400 shrink-0" />
                  <h3 className="font-semibold text-white tracking-tight">
                    Weekly Schedule
                  </h3>
                  <span className="ml-auto text-xs text-white/40">
                    {curriculum.total_weeks} weeks
                  </span>
                </div>

                <ol className="space-y-3">
                  {(curriculum.weeks ?? []).map((w) => {
                    const isOpen = expandedWeek === w.week
                    return (
                      <li
                        key={w.week}
                        className="rounded-xl border border-white/10 bg-white/4 overflow-hidden"
                      >
                        {/* Week header — always visible */}
                        <div className="flex items-center justify-between gap-2 px-4 py-3 text-left">
                          <button
                            type="button"
                            onClick={(e) => handleToggleWeek(e, w.week)}
                            onTouchEnd={(e) => handleToggleWeek(e, w.week)}
                            className={`flex flex-1 items-center gap-3 text-left transition touch-manipulation ${
                              !lowBandwidth ? 'hover:text-amber-300' : 'cursor-default'
                            }`}
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-xs font-bold text-[#101820]">
                              W{w.week}
                            </span>
                            <span className="flex-1 font-medium text-white/90 text-sm leading-snug">
                              {w.title}
                            </span>
                            {!lowBandwidth && (
                              <span className="shrink-0 text-white/30">
                                {isOpen ? (
                                  <ChevronUp size={16} />
                                ) : (
                                  <ChevronDown size={16} />
                                )}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleEnterLesson(e, w.week)}
                            onTouchEnd={(e) => handleEnterLesson(e, w.week)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-400/15 px-3 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/30 active:scale-95 touch-manipulation"
                            title={`Enter Week ${w.week} Lesson`}
                          >
                            <span>Enter Lesson</span>
                            <ChevronRight size={13} />
                          </button>
                        </div>

                        {/* Expanded / full detail */}
                        {(isOpen || lowBandwidth) && (
                          <div className="border-t border-white/8 px-4 py-3 space-y-3">
                            {/* Objectives */}
                            <div>
                              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-cyan-400">
                                Objectives
                              </p>
                              <ul className="space-y-1">
                                {w.objectives.map((obj, i) => (
                                  <li
                                    key={i}
                                    className="flex items-start gap-2 text-sm text-white/75"
                                  >
                                    <CheckCircle2
                                      size={13}
                                      className="mt-0.5 shrink-0 text-cyan-400"
                                    />
                                    {obj}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Activities — hidden in low-bandwidth text mode */}
                            {!lowBandwidth && (
                              <div>
                                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-amber-400">
                                  Activities
                                </p>
                                <ul className="space-y-1">
                                  {w.activities.map((act, i) => (
                                    <li
                                      key={i}
                                      className="flex items-start gap-2 text-sm text-white/70"
                                    >
                                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                                      {act}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Image & video placeholders — hidden in low-bandwidth mode */}
                            {!lowBandwidth && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/4 py-4">
                                  <ImageOff size={20} className="text-white/25" />
                                  <span className="text-[10px] text-white/35">
                                    Week {w.week} image
                                  </span>
                                </div>
                                <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/4 py-4">
                                  <VideoOff size={20} className="text-white/25" />
                                  <span className="text-[10px] text-white/35">
                                    Video tutorial
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Resource & Action CTA */}
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/4 px-3 py-2">
                              <div className="flex items-center gap-2">
                                <Wrench size={13} className="shrink-0 text-white/40" />
                                <span className="text-xs text-white/50">{w.resource}</span>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => handleEnterLesson(e, w.week)}
                                onTouchEnd={(e) => handleEnterLesson(e, w.week)}
                                className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:underline touch-manipulation"
                              >
                                <PlayCircle size={13} />
                                <span>Launch Week {w.week} Classroom →</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ol>
              </section>

              {/* ── Bayelsa Focus Section ────────────────────── */}
              {curriculum.bayelsa_section && (
                <section className="rounded-2xl border border-amber-500/25 bg-amber-500/8 p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Star size={16} className="text-amber-400 shrink-0" />
                    <h3 className="font-bold text-amber-300 tracking-tight">
                      {curriculum.bayelsa_section.headline}
                    </h3>
                  </div>
                  <p className="mb-4 text-sm text-white/60 leading-relaxed">
                    {curriculum.bayelsa_section.description}
                  </p>

                  {/* Local workshops */}
                  {(curriculum.bayelsa_section.workshops ?? []).length > 0 && (
                    <ul className="mb-4 space-y-2">
                      {curriculum.bayelsa_section.workshops.map((ws, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3"
                        >
                          <MapPin size={14} className="mt-0.5 shrink-0 text-amber-400" />
                          <div>
                            <p className="text-sm font-medium text-white/90">{ws.name}</p>
                            <p className="text-xs text-white/45">
                              {ws.type} · {ws.location}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Practical tip */}
                  {curriculum.bayelsa_section.tip && (
                    <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 leading-relaxed">
                      💡 {curriculum.bayelsa_section.tip}
                    </p>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  )
}
