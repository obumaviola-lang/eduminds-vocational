/**
 * Classroom.tsx
 *
 * Unified Learning Interface — Vocational Classroom Experience
 *
 * Layout (mobile-first, optimised for iPhone XR):
 *  ┌─────────────────────────────────┐
 *  │  Skill selector + Week picker   │  ← sticky top bar
 *  ├─────────────────────────────────┤
 *  │  Interactive Video Player       │  ← sticky below bar on mobile
 *  ├─────────────────────────────────┤
 *  │  Reading Pane (scrollable)      │
 *  │  • Week title + objectives      │
 *  │  • Markdown reading material    │
 *  │  • Bayelsa Industry Insight     │
 *  │  • Download Lesson PDF button   │
 *  └─────────────────────────────────┘
 */
import { useEffect, useState, useMemo, type ReactElement } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowLeft,
  BookOpen,
  Download,
  Loader2,
  PlayCircle,
  Lightbulb,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import VideoPlayer from './VideoPlayer'
import type { ChapterData } from './VideoPlayer'
import { getStoredToken } from '../lib/auth'

const BACKEND_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

// ── Types ─────────────────────────────────────────────────────────────────────

interface VocationalSkill {
  id: number
  title: string
  category: string
  bayelsa_focus: boolean
}

interface RoadmapWeek {
  week: number
  title: string
  objectives: string[]
  activities: string[]
  resource: string
  bayelsa_insight?: string
}

interface RoadmapData {
  skill_id: number
  skill_title: string
  category: string
  total_weeks: number
  weeks: RoadmapWeek[]
  bayelsa_insights: string[]
}

// ── Simple Markdown renderer ──────────────────────────────────────────────────
// Renders a subset of Markdown without adding external dependencies:
// headings (##, ###), bold (**), bullet lists (- ), numbered lists, tables,
// and paragraph breaks. Optimised for reading on low-power mobile devices.

function renderMarkdown(md: string): ReactElement[] {
  const lines = md.split('\n')
  const elements: ReactElement[] = []
  let key = 0
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Heading 2
    if (line.startsWith('## ')) {
      elements.push(
        <h2
          key={key++}
          style={{
            fontSize: '1rem',
            fontWeight: 700,
            color: '#f4efe4',
            marginTop: '16px',
            marginBottom: '6px',
          }}
        >
          {line.slice(3)}
        </h2>
      )
      i++
      continue
    }

    // Heading 3
    if (line.startsWith('### ')) {
      elements.push(
        <h3
          key={key++}
          style={{
            fontSize: '0.9rem',
            fontWeight: 600,
            color: '#e2d9c8',
            marginTop: '12px',
            marginBottom: '4px',
          }}
        >
          {line.slice(4)}
        </h3>
      )
      i++
      continue
    }

    // Horizontal rule (table header separator — skip)
    if (/^\|[-| ]+\|$/.test(line.trim())) {
      i++
      continue
    }

    // Table row
    if (line.trim().startsWith('|')) {
      const cells = line
        .split('|')
        .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
        .map((c) => c.trim())
      const isHeader = lines[i + 1]?.trim().match(/^\|[-| ]+\|$/)
      elements.push(
        <div
          key={key++}
          style={{
            display: 'flex',
            gap: '0',
            borderBottom: '1px solid rgba(244,239,228,0.1)',
          }}
        >
          {cells.map((cell, ci) => (
            <div
              key={ci}
              style={{
                flex: ci === 0 ? '0 0 40%' : 1,
                padding: '5px 8px',
                fontSize: '0.8rem',
                color: isHeader ? '#22d3ee' : 'rgba(244,239,228,0.8)',
                fontWeight: isHeader ? 600 : 400,
              }}
            >
              {formatInline(cell)}
            </div>
          ))}
        </div>
      )
      i++
      continue
    }

    // Bullet list item
    if (line.trimStart().startsWith('- ')) {
      elements.push(
        <div
          key={key++}
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
            marginBottom: '4px',
          }}
        >
          <span style={{ color: '#f28925', flexShrink: 0, marginTop: '2px' }}>•</span>
          <span style={{ fontSize: '0.85rem', color: 'rgba(244,239,228,0.8)', lineHeight: 1.5 }}>
            {formatInline(line.replace(/^[ \t]*- /, ''))}
          </span>
        </div>
      )
      i++
      continue
    }

    // Numbered list item
    const numberedMatch = line.trimStart().match(/^(\d+)\. (.+)/)
    if (numberedMatch) {
      elements.push(
        <div
          key={key++}
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
            marginBottom: '4px',
          }}
        >
          <span
            style={{
              color: '#f28925',
              flexShrink: 0,
              fontSize: '0.78rem',
              fontWeight: 700,
              minWidth: '18px',
              textAlign: 'right',
              marginTop: '2px',
            }}
          >
            {numberedMatch[1]}.
          </span>
          <span style={{ fontSize: '0.85rem', color: 'rgba(244,239,228,0.8)', lineHeight: 1.5 }}>
            {formatInline(numberedMatch[2])}
          </span>
        </div>
      )
      i++
      continue
    }

    // Empty line → spacer
    if (line.trim() === '') {
      elements.push(<div key={key++} style={{ height: '8px' }} />)
      i++
      continue
    }

    // Normal paragraph
    elements.push(
      <p
        key={key++}
        style={{
          fontSize: '0.875rem',
          color: 'rgba(244,239,228,0.75)',
          lineHeight: 1.6,
          margin: '0 0 6px',
        }}
      >
        {formatInline(line)}
      </p>
    )
    i++
  }

  return elements
}

/** Render inline bold (**text**) and code (`code`) patterns */
function formatInline(text: string): ReactElement {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} style={{ color: '#f4efe4' }}>{part.slice(2, -2)}</strong>
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={i}
              style={{
                background: 'rgba(244,239,228,0.1)',
                borderRadius: '4px',
                padding: '1px 5px',
                fontSize: '0.82em',
                fontFamily: 'monospace',
                color: '#22d3ee',
              }}
            >
              {part.slice(1, -1)}
            </code>
          )
        }
        return <span key={i}>{part}</span>
      })}
    </>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function Classroom() {
  const { skillId } = useParams<{ skillId?: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const weekParam = searchParams.get('week')

  const [skills, setSkills] = useState<VocationalSkill[]>([])
  const [skillsLoading, setSkillsLoading] = useState(true)

  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(
    skillId ? Number(skillId) : null
  )

  const [chapters, setChapters] = useState<ChapterData[]>([])
  const [chaptersLoading, setChaptersLoading] = useState(false)

  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null)

  const [selectedWeek, setSelectedWeek] = useState<number>(
    weekParam ? Number(weekParam) : 1
  )

  const [pdfLoading, setPdfLoading] = useState(false)
  const [pdfError, setPdfError] = useState<string | null>(null)

  // Load all vocational skills
  useEffect(() => {
    const token = getStoredToken()
    axios
      .get<VocationalSkill[]>(`${BACKEND_URL}/api/v1/skills`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 15000,
      })
      .then((res) => {
        const list = res.data ?? []
        setSkills(list)
        if (!selectedSkillId && list.length > 0) {
          setSelectedSkillId(list[0].id)
        }
      })
      .catch(() => { /* silently skip */ })
      .finally(() => setSkillsLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Load chapters when skill changes
  useEffect(() => {
    if (!selectedSkillId) return
    setChaptersLoading(true)
    const token = getStoredToken()
    axios
      .get<ChapterData[]>(`${BACKEND_URL}/api/v1/chapters/${selectedSkillId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 10000,
      })
      .then((res) => {
        setChapters(res.data ?? [])
      })
      .catch(() => setChapters([]))
      .finally(() => setChaptersLoading(false))

    // Load 12-week roadmap for the skill (provides objectives + bayelsa insight)
    axios
      .get<RoadmapData>(`${BACKEND_URL}/api/v1/roadmap/${selectedSkillId}`, {
        timeout: 10000,
      })
      .then((res) => setRoadmap(res.data))
      .catch(() => setRoadmap(null))
  }, [selectedSkillId])

  // Sync URL param when week changes
  useEffect(() => {
    setSearchParams((prev) => {
      prev.set('week', String(selectedWeek))
      return prev
    }, { replace: true })
  }, [selectedWeek, setSearchParams])

  // Active chapter: match by week_number or fall back to first chapter
  const activeChapter = useMemo(() => {
    if (chapters.length === 0) return null
    const byWeek = chapters.find((ch) => ch.week_number === selectedWeek)
    if (byWeek) return byWeek
    // Fallback: first chapter
    return chapters[0]
  }, [chapters, selectedWeek])

  // Roadmap week data for the selected week
  const roadmapWeek = useMemo(
    () => roadmap?.weeks.find((w) => w.week === selectedWeek) ?? null,
    [roadmap, selectedWeek]
  )

  // Sorted unique week numbers available in chapters
  const availableWeeks = useMemo(() => {
    const weeks = chapters
      .filter((ch) => ch.week_number != null)
      .map((ch) => ch.week_number as number)
    return Array.from(new Set(weeks)).sort((a, b) => a - b)
  }, [chapters])

  const selectedSkill = useMemo(
    () => skills.find((s) => s.id === selectedSkillId) ?? null,
    [skills, selectedSkillId]
  )

  // The `reading_material` is stored on the chapter object (extended from API)
  // It comes back as an extra field — cast to access it safely
  const readingMaterial: string | null =
    (activeChapter as (ChapterData & { reading_material?: string }) | null)
      ?.reading_material ?? null

  async function handleDownloadPdf() {
    if (!selectedSkillId) return
    setPdfLoading(true)
    setPdfError(null)
    try {
      const token = getStoredToken()
      const res = await axios.get(
        `${BACKEND_URL}/api/v1/handbook/${selectedSkillId}/pdf?week=${selectedWeek}`,
        {
          responseType: 'blob',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: 30000,
        }
      )
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `${selectedSkill?.title ?? 'Lesson'}_Week${selectedWeek}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch {
      setPdfError('PDF download failed — check your connection.')
    } finally {
      setPdfLoading(false)
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'linear-gradient(135deg, #081118 0%, #0d1f2d 100%)',
        color: '#f4efe4',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      {/* ── Sticky top bar ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(8,17,24,0.95)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(244,239,228,0.1)',
          padding: '10px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        {/* Back link + skill selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <Link
            to="/dashboard"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              color: 'rgba(244,239,228,0.55)',
              textDecoration: 'none',
              fontSize: '0.78rem',
              flexShrink: 0,
            }}
          >
            <ArrowLeft size={14} />
            <span>Dashboard</span>
          </Link>

          {/* Track selector */}
          <select
            value={selectedSkillId ?? ''}
            onChange={(e) => {
              setSelectedSkillId(Number(e.target.value))
              setSelectedWeek(1)
            }}
            disabled={skillsLoading}
            style={{
              flex: 1,
              minWidth: 0,
              padding: '6px 10px',
              borderRadius: '10px',
              border: '1px solid rgba(244,239,228,0.15)',
              background: 'rgba(244,239,228,0.06)',
              color: '#f4efe4',
              fontSize: '0.85rem',
              outline: 'none',
              maxWidth: '320px',
            }}
            aria-label="Select vocational track"
          >
            {skillsLoading && <option value="">Loading tracks…</option>}
            {!skillsLoading && <option value="">Choose a track…</option>}
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        {/* Week picker */}
        {availableWeeks.length > 0 && (
          <div
            style={{
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              paddingBottom: '2px',
              WebkitOverflowScrolling: 'touch',
            }}
            role="tablist"
            aria-label="Select week"
          >
            {availableWeeks.map((wk) => {
              const rw = roadmap?.weeks.find((w) => w.week === wk)
              const isActive = wk === selectedWeek
              return (
                <button
                  key={wk}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedWeek(wk)}
                  style={{
                    flexShrink: 0,
                    padding: '5px 12px',
                    borderRadius: '20px',
                    border: `1px solid ${isActive ? 'rgba(34,211,238,0.5)' : 'rgba(244,239,228,0.12)'}`,
                    background: isActive ? 'rgba(34,211,238,0.12)' : 'rgba(244,239,228,0.04)',
                    color: isActive ? '#22d3ee' : 'rgba(244,239,228,0.55)',
                    fontSize: '0.75rem',
                    fontWeight: isActive ? 700 : 400,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Wk {wk}{rw ? ` · ${rw.title.slice(0, 18)}${rw.title.length > 18 ? '…' : ''}` : ''}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Main content ── */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          maxWidth: '880px',
          margin: '0 auto',
          padding: '0 0 80px',
        }}
      >
        {/* ── Video Player (sticky on mobile) ── */}
        <div
          style={{
            position: 'sticky',
            top: availableWeeks.length > 0 ? '90px' : '56px',
            zIndex: 40,
            background: '#000',
          }}
        >
          {chaptersLoading ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '220px',
                background: '#000',
                gap: '10px',
                color: 'rgba(244,239,228,0.4)',
              }}
            >
              <Loader2 size={20} className="spin" />
              <span style={{ fontSize: '0.85rem' }}>Loading lesson video…</span>
            </div>
          ) : activeChapter && activeChapter.video_url ? (
            <VideoPlayer
              src={activeChapter.video_url}
              chapters={chapters}
              title={
                selectedSkill
                  ? `${selectedSkill.title} — Week ${selectedWeek}`
                  : `Week ${selectedWeek}`
              }
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '200px',
                background: 'rgba(8,17,24,0.8)',
                border: '1px dashed rgba(244,239,228,0.15)',
                borderRadius: '12px',
                gap: '8px',
                color: 'rgba(244,239,228,0.35)',
                margin: '12px 16px 0',
              }}
            >
              <PlayCircle size={36} style={{ opacity: 0.4 }} />
              <span style={{ fontSize: '0.85rem' }}>
                {selectedSkillId
                  ? 'No video assigned for this week yet.'
                  : 'Select a track to begin.'}
              </span>
            </div>
          )}
        </div>

        {/* ── Reading Pane ── */}
        <div
          style={{
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          {/* Week header */}
          {(roadmapWeek || activeChapter) && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '4px',
                  flexWrap: 'wrap',
                }}
              >
                <BookOpen size={16} style={{ color: '#f28925', flexShrink: 0 }} />
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#f28925',
                  }}
                >
                  Week {selectedWeek} Reading Module
                </span>
              </div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 'clamp(1rem, 3vw, 1.2rem)',
                  fontWeight: 700,
                  color: '#f4efe4',
                  lineHeight: 1.3,
                }}
              >
                {roadmapWeek?.title ?? activeChapter?.title}
              </h2>
            </div>
          )}

          {/* Week navigation arrows */}
          {availableWeeks.length > 1 && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => {
                  const idx = availableWeeks.indexOf(selectedWeek)
                  if (idx > 0) setSelectedWeek(availableWeeks[idx - 1])
                }}
                disabled={availableWeeks.indexOf(selectedWeek) === 0}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '6px 12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(244,239,228,0.12)',
                  background: 'rgba(244,239,228,0.04)',
                  color: 'rgba(244,239,228,0.55)',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  opacity: availableWeeks.indexOf(selectedWeek) === 0 ? 0.4 : 1,
                }}
              >
                <ChevronLeft size={14} /> Prev Week
              </button>
              <button
                onClick={() => {
                  const idx = availableWeeks.indexOf(selectedWeek)
                  if (idx < availableWeeks.length - 1) setSelectedWeek(availableWeeks[idx + 1])
                }}
                disabled={availableWeeks.indexOf(selectedWeek) === availableWeeks.length - 1}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '6px 12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(244,239,228,0.12)',
                  background: 'rgba(244,239,228,0.04)',
                  color: 'rgba(244,239,228,0.55)',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  opacity:
                    availableWeeks.indexOf(selectedWeek) === availableWeeks.length - 1 ? 0.4 : 1,
                }}
              >
                Next Week <ChevronRight size={14} />
              </button>
            </div>
          )}

          {/* Objectives */}
          {roadmapWeek && roadmapWeek.objectives.length > 0 && (
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid rgba(99,102,241,0.2)',
                background: 'rgba(99,102,241,0.05)',
              }}
            >
              <p
                style={{
                  margin: '0 0 10px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: '#818cf8',
                }}
              >
                Learning Objectives
              </p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {roadmapWeek.objectives.map((obj, i) => (
                  <li key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <CheckSquare size={13} style={{ color: '#818cf8', flexShrink: 0, marginTop: '2px' }} />
                    <span style={{ fontSize: '0.85rem', color: 'rgba(244,239,228,0.75)', lineHeight: 1.5 }}>
                      {obj}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Reading Material */}
          {readingMaterial ? (
            <div
              style={{
                padding: '16px',
                borderRadius: '14px',
                border: '1px solid rgba(244,239,228,0.1)',
                background: 'rgba(244,239,228,0.03)',
              }}
            >
              {renderMarkdown(readingMaterial)}
            </div>
          ) : (
            !chaptersLoading && selectedSkillId && (
              <div
                style={{
                  padding: '16px',
                  borderRadius: '14px',
                  border: '1px dashed rgba(244,239,228,0.1)',
                  background: 'rgba(244,239,228,0.02)',
                  textAlign: 'center',
                  color: 'rgba(244,239,228,0.3)',
                  fontSize: '0.85rem',
                }}
              >
                No reading material assigned for this week yet.
              </div>
            )
          )}

          {/* Bayelsa Industry Insight */}
          {roadmapWeek?.bayelsa_insight && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid rgba(242,137,37,0.3)',
                background: 'rgba(242,137,37,0.06)',
              }}
            >
              <Lightbulb size={18} style={{ color: '#f28925', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <p
                  style={{
                    margin: '0 0 4px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#f28925',
                  }}
                >
                  Bayelsa Industry Insight
                </p>
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'rgba(242,137,37,0.9)', lineHeight: 1.6 }}>
                  {roadmapWeek.bayelsa_insight}
                </p>
              </div>
            </div>
          )}

          {/* Download Lesson PDF */}
          {selectedSkillId && (
            <div>
              <button
                onClick={handleDownloadPdf}
                disabled={pdfLoading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '14px',
                  border: '1px solid rgba(34,211,238,0.3)',
                  background: pdfLoading ? 'rgba(34,211,238,0.04)' : 'rgba(34,211,238,0.08)',
                  color: '#22d3ee',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  cursor: pdfLoading ? 'wait' : 'pointer',
                }}
                aria-label={`Download Week ${selectedWeek} lesson PDF for offline study`}
              >
                {pdfLoading ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Generating PDF…
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    Download Week {selectedWeek} Lesson PDF (Offline Study)
                  </>
                )}
              </button>
              {pdfError && (
                <p
                  style={{
                    marginTop: '6px',
                    fontSize: '0.78rem',
                    color: '#fca5a5',
                    textAlign: 'center',
                  }}
                >
                  {pdfError}
                </p>
              )}
            </div>
          )}

          {/* Roadmap activities */}
          {roadmapWeek && roadmapWeek.activities.length > 0 && (
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid rgba(34,211,238,0.15)',
                background: 'rgba(34,211,238,0.03)',
              }}
            >
              <p
                style={{
                  margin: '0 0 10px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: '#22d3ee',
                }}
              >
                This Week's Activities
              </p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {roadmapWeek.activities.map((act, i) => (
                  <li key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <span style={{ color: '#22d3ee', flexShrink: 0, fontWeight: 700, fontSize: '0.78rem', marginTop: '2px' }}>
                      {i + 1}.
                    </span>
                    <span style={{ fontSize: '0.85rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.5 }}>
                      {act}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
