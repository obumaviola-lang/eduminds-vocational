/**
 * Classroom.tsx
 *
 * Unified Vocational Learning Experience & Interactive Workshop Classroom
 *
 * Features:
 *  1. Immersive dark glassmorphic layout with responsive video player and technical segments.
 *  2. Real-time track completion progress bar with week-by-week badges and checkmarks.
 *  3. Tabbed learning pane:
 *     - "Lesson & Reading": Markdown reader, weekly objectives, activities, and Bayelsa insights.
 *     - "Practical Checklist": Interactive task list with optimistic offline sync.
 *     - "AI Study Assistant": Specialized troubleshooting assistant with diagnostic mode and preset symptom pills.
 *     - "Resources & Downloads": Schematics and offline PDF lesson handbook download.
 *  4. Offline caching & sync status indicator with pending count and manual flush.
 *  5. Automated Certificate Completion celebration modal upon reaching 100% track progress.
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
  Sparkles,
  FileText,
  CheckCircle2,
  ShieldAlert,
  Send,
  Check,
  Award,
  Wifi,
  WifiOff,
  RefreshCw,
  Wrench,
  AlertTriangle,
  HelpCircle,
  ExternalLink,
  X,
  Layers,
} from 'lucide-react'
import VideoPlayer from './VideoPlayer'
import type { ChapterData, ChecklistItemData } from './VideoPlayer'
import { getStoredToken } from '../lib/auth'
import { API_ORIGIN, normalizeSkillOption } from '../api/config'
import {
  queueProgressUpdate,
  flushProgressQueue,
  getQueuedProgressCount,
  cacheTrackChapters,
  getCachedTrackChapters,
  cacheTrackRoadmap,
  getCachedTrackRoadmap,
  type ProgressTrackKey,
} from '../services/offlineSync'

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

interface AITutorState {
  question: string
  loading: boolean
  answer: string | null
  practicalTips: string[]
  safetyWarning: string | null
  diagnosticSteps?: string[]
  toolsRequired?: string[]
  rootCause?: string | null
  error: string | null
  mode: 'general' | 'troubleshoot'
}

interface CertificateInfo {
  cert_id: string
  student_name: string
  course_name: string
  issue_date: string
  score?: number
  verification_url?: string
  download_url?: string
}

type ActiveTab = 'reading' | 'checklist' | 'ai_tutor' | 'resources'

// ── Simple Markdown renderer ──────────────────────────────────────────────────

function renderMarkdown(md: string): ReactElement[] {
  const lines = md.split('\n')
  const elements: ReactElement[] = []
  let key = 0
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.startsWith('## ')) {
      elements.push(
        <h2
          key={key++}
          style={{
            fontSize: '1.05rem',
            fontWeight: 700,
            color: '#f4efe4',
            marginTop: '18px',
            marginBottom: '8px',
            borderLeft: '3px solid #22d3ee',
            paddingLeft: '10px',
          }}
        >
          {line.slice(3)}
        </h2>
      )
      i++
      continue
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h3
          key={key++}
          style={{
            fontSize: '0.92rem',
            fontWeight: 600,
            color: '#e2d9c8',
            marginTop: '14px',
            marginBottom: '6px',
          }}
        >
          {line.slice(4)}
        </h3>
      )
      i++
      continue
    }

    if (/^\|[-| ]+\|$/.test(line.trim())) {
      i++
      continue
    }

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
            background: isHeader ? 'rgba(34,211,238,0.06)' : 'transparent',
          }}
        >
          {cells.map((cell, ci) => (
            <div
              key={ci}
              style={{
                flex: ci === 0 ? '0 0 40%' : 1,
                padding: '6px 10px',
                fontSize: '0.82rem',
                color: isHeader ? '#22d3ee' : 'rgba(244,239,228,0.85)',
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

    if (line.trimStart().startsWith('- ')) {
      elements.push(
        <div
          key={key++}
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
            marginBottom: '5px',
          }}
        >
          <span style={{ color: '#f28925', flexShrink: 0, marginTop: '2px', fontWeight: 'bold' }}>•</span>
          <span style={{ fontSize: '0.86rem', color: 'rgba(244,239,228,0.82)', lineHeight: 1.55 }}>
            {formatInline(line.replace(/^[ \t]*- /, ''))}
          </span>
        </div>
      )
      i++
      continue
    }

    const numberedMatch = line.trimStart().match(/^(\d+)\. (.+)/)
    if (numberedMatch) {
      elements.push(
        <div
          key={key++}
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
            marginBottom: '5px',
          }}
        >
          <span
            style={{
              color: '#22d3ee',
              flexShrink: 0,
              fontSize: '0.8rem',
              fontWeight: 700,
              minWidth: '20px',
              textAlign: 'right',
              marginTop: '2px',
            }}
          >
            {numberedMatch[1]}.
          </span>
          <span style={{ fontSize: '0.86rem', color: 'rgba(244,239,228,0.82)', lineHeight: 1.55 }}>
            {formatInline(numberedMatch[2])}
          </span>
        </div>
      )
      i++
      continue
    }

    if (line.trim() === '') {
      elements.push(<div key={key++} style={{ height: '8px' }} />)
      i++
      continue
    }

    elements.push(
      <p
        key={key++}
        style={{
          fontSize: '0.88rem',
          color: 'rgba(244,239,228,0.8)',
          lineHeight: 1.6,
          margin: '0 0 8px',
        }}
      >
        {formatInline(line)}
      </p>
    )
    i++
  }

  return elements
}

function formatInline(text: string): ReactElement {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} style={{ color: '#fff', fontWeight: 600 }}>{part.slice(2, -2)}</strong>
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={i}
              style={{
                background: 'rgba(34,211,238,0.12)',
                borderRadius: '4px',
                padding: '1px 5px',
                fontSize: '0.82em',
                fontFamily: 'monospace',
                color: '#38bdf8',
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

  const [activeTab, setActiveTab] = useState<ActiveTab>('reading')
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [pendingSyncCount, setPendingSyncCount] = useState(0)
  const [isSyncing, setIsSyncing] = useState(false)

  const [pdfLoading, setPdfLoading] = useState(false)
  const [pdfError, setPdfError] = useState<string | null>(null)

  const [celebrationCert, setCelebrationCert] = useState<CertificateInfo | null>(null)
  const [showCelebrationModal, setShowCelebrationModal] = useState(false)

  const [aiTutor, setAiTutor] = useState<AITutorState>({
    question: '',
    loading: false,
    answer: null,
    practicalTips: [],
    safetyWarning: null,
    diagnosticSteps: [],
    toolsRequired: [],
    rootCause: null,
    error: null,
    mode: 'general',
  })

  // Check online status and pending queue
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      handleManualSync()
    }
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    getQueuedProgressCount().then(setPendingSyncCount)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  async function handleManualSync() {
    setIsSyncing(true)
    try {
      await flushProgressQueue()
      const count = await getQueuedProgressCount()
      setPendingSyncCount(count)
    } catch {
      // offline
    } finally {
      setIsSyncing(false)
    }
  }

  // Load skills list
  useEffect(() => {
    const token = getStoredToken()
    axios
      .get<VocationalSkill[]>(`${API_ORIGIN}/api/v1/skills`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 15000,
      })
      .then((res) => {
        const list = (res.data ?? []).map(normalizeSkillOption).filter((s) => s.title)
        setSkills(list)
        if (!selectedSkillId && list.length > 0) {
          setSelectedSkillId(list[0].id)
        }
      })
      .catch(() => {
        // offline fallback
      })
      .finally(() => setSkillsLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Load chapters & roadmap when track changes
  useEffect(() => {
    if (!selectedSkillId) return
    setChaptersLoading(true)
    const token = getStoredToken()

    // 1. Try fetching online
    axios
      .get<ChapterData[]>(`${API_ORIGIN}/api/v1/chapters/${selectedSkillId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 10000,
      })
      .then((res) => {
        const data = res.data ?? []
        setChapters(data)
        void cacheTrackChapters(selectedSkillId, data)
      })
      .catch(async () => {
        // 2. Offline fallback from IndexedDB
        const cached = await getCachedTrackChapters<ChapterData>(selectedSkillId)
        if (cached) setChapters(cached)
      })
      .finally(() => setChaptersLoading(false))

    // Roadmap
    axios
      .get<RoadmapData>(`${API_ORIGIN}/api/v1/roadmap/${selectedSkillId}`, {
        timeout: 10000,
      })
      .then((res) => {
        setRoadmap(res.data)
        void cacheTrackRoadmap(selectedSkillId, res.data)
      })
      .catch(async () => {
        const cached = await getCachedTrackRoadmap<RoadmapData>(selectedSkillId)
        if (cached) setRoadmap(cached)
      })

    // Check certificate status for track
    if (token) {
      axios
        .get(`${API_ORIGIN}/api/v1/certificates/track/${selectedSkillId}`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 10000,
        })
        .then((res) => {
          if (res.data?.completed && res.data?.certificate) {
            setCelebrationCert(res.data.certificate)
          }
        })
        .catch(() => {
          // ignore
        })
    }
  }, [selectedSkillId])

  // Sync URL week param
  useEffect(() => {
    setSearchParams((prev) => {
      prev.set('week', String(selectedWeek))
      return prev
    }, { replace: true })
  }, [selectedWeek, setSearchParams])

  // Progress computations
  const totalChaptersCount = chapters.length
  const completedChaptersCount = chapters.filter((c) => c.is_completed).length
  const trackProgressPercent =
    totalChaptersCount > 0
      ? Math.round((completedChaptersCount / totalChaptersCount) * 100)
      : 0

  const activeChapter = useMemo(() => {
    if (chapters.length === 0) return null
    const byWeek = chapters.find((ch) => ch.week_number === selectedWeek)
    return byWeek || chapters[0]
  }, [chapters, selectedWeek])

  const roadmapWeek = useMemo(
    () => roadmap?.weeks.find((w) => w.week === selectedWeek) ?? null,
    [roadmap, selectedWeek]
  )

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

  const readingMaterial: string | null =
    (activeChapter as (ChapterData & { reading_material?: string }) | null)
      ?.reading_material ?? null

  // Map skill name to track key for offline telemetry
  function mapToTrackKey(name?: string): ProgressTrackKey {
    const n = (name || '').toLowerCase()
    if (n.includes('marine') || n.includes('engine')) return 'marine-engine'
    if (n.includes('solar') || n.includes('inverter')) return 'solar'
    if (n.includes('weld')) return 'welding'
    if (n.includes('barb') || n.includes('groom')) return 'modern-grooming'
    if (n.includes('tailor') || n.includes('fashion') || n.includes('sew')) return 'fashion'
    if (n.includes('plumb') || n.includes('pipe')) return 'plumbing'
    if (n.includes('aqua') || n.includes('fish')) return 'aquaculture'
    return 'marine-engine'
  }

  // Handle milestone / chapter complete
  async function handleProgressMilestone(chapterId: number, completed: boolean) {
    if (!selectedSkillId) return

    // 1. Optimistic UI update
    setChapters((prev) => {
      const updated = prev.map((ch) => (ch.id === chapterId ? { ...ch, is_completed: completed } : ch))
      void cacheTrackChapters(selectedSkillId, updated)
      return updated
    })

    // 2. Queue for offline sync
    await queueProgressUpdate({
      trackKey: mapToTrackKey(selectedSkill?.title),
      eventType: 'CHAPTER_COMPLETE',
      chapterId,
      weekNumber: selectedWeek,
      timestamp: Date.now(),
      metadata: { completed },
    })
    getQueuedProgressCount().then(setPendingSyncCount)

    // 3. Send to backend if online
    const token = getStoredToken()
    if (token && navigator.onLine) {
      try {
        const res = await axios.post(
          `${API_ORIGIN}/api/v1/progress/update`,
          {
            skill_id: selectedSkillId,
            chapter_id: chapterId,
            chapter_completed: completed,
          },
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000,
          }
        )

        // Check if certificate was issued!
        if (res.data?.certificate_issued && res.data?.certificate_id) {
          setCelebrationCert({
            cert_id: res.data.certificate_id,
            student_name: 'You',
            course_name: selectedSkill?.title || 'Vocational Track',
            issue_date: new Date().toISOString(),
            download_url: res.data.certificate_url,
          })
          setShowCelebrationModal(true)
        }
      } catch {
        // Will sync later via queue
      }
    }
  }

  // Handle checklist item toggle
  async function handleToggleChecklist(item: ChecklistItemData) {
    if (!selectedSkillId) return
    const newChecked = !item.is_checked

    // 1. Optimistic UI update
    setChapters((prev) => {
      const updated = prev.map((ch) => ({
        ...ch,
        checklist_items: ch.checklist_items.map((ci) =>
          ci.id === item.id ? { ...ci, is_checked: newChecked } : ci
        ),
      }))
      void cacheTrackChapters(selectedSkillId, updated)
      return updated
    })

    // 2. Queue for offline sync
    await queueProgressUpdate({
      trackKey: mapToTrackKey(selectedSkill?.title),
      eventType: 'CHECKLIST_ITEM',
      checklistItem: item.text,
      weekNumber: selectedWeek,
      timestamp: Date.now(),
      metadata: { checklist_item_id: item.id, is_checked: newChecked },
    })
    getQueuedProgressCount().then(setPendingSyncCount)

    // 3. Post online
    const token = getStoredToken()
    if (token && navigator.onLine) {
      try {
        await axios.post(
          `${API_ORIGIN}/api/v1/progress/update`,
          {
            skill_id: selectedSkillId,
            checklist_item_id: item.id,
            checklist_checked: newChecked,
          },
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000,
          }
        )
      } catch {
        // Buffered
      }
    }
  }

  // Ask AI Tutor / Troubleshooter
  async function handleAskAiTutor(overrideQuestion?: string, overrideMode?: 'general' | 'troubleshoot') {
    const q = (overrideQuestion || aiTutor.question).trim()
    if (!q) return

    const mode = overrideMode || aiTutor.mode
    setAiTutor((prev) => ({ ...prev, loading: true, error: null, mode }))
    const token = getStoredToken()

    try {
      const res = await axios.post(
        `${API_ORIGIN}/api/v1/ai/tutor`,
        {
          question: q,
          chapter_id: activeChapter?.id,
          skill_id: selectedSkillId,
          topic: activeChapter?.title,
          week_number: selectedWeek,
          mode,
          trade_category: selectedSkill?.category,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: 30000,
        }
      )
      setAiTutor((prev) => ({
        ...prev,
        loading: false,
        answer: res.data.answer,
        practicalTips: res.data.practical_tips || [],
        safetyWarning: res.data.safety_warning || null,
        diagnosticSteps: res.data.diagnostic_steps || [],
        toolsRequired: res.data.tools_required || [],
        rootCause: res.data.root_cause || null,
        error: null,
      }))
    } catch {
      setAiTutor((prev) => ({
        ...prev,
        loading: false,
        error: 'AI Study Assistant is currently offline. Please check your network connection.',
      }))
    }
  }

  async function handleDownloadPdf() {
    if (!selectedSkillId) return
    setPdfLoading(true)
    setPdfError(null)
    try {
      const token = getStoredToken()
      const res = await axios.get(
        `${API_ORIGIN}/api/v1/handbook/${selectedSkillId}/pdf?week=${selectedWeek}`,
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

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'linear-gradient(145deg, #060d13 0%, #0c1822 50%, #081118 100%)',
        color: '#f4efe4',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      {/* ── Top Header Navigation & Status Bar ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(6, 13, 19, 0.94)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(244, 239, 228, 0.08)',
          padding: '10px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        {/* Top row: Back to Dashboard, Track Select, Offline Status & Certificate Badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link
              to="/dashboard"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                color: 'rgba(244,239,228,0.6)',
                textDecoration: 'none',
                fontSize: '0.8rem',
                padding: '5px 10px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <ArrowLeft size={14} />
              <span>Dashboard</span>
            </Link>

            {/* Track Selector */}
            <select
              value={selectedSkillId ?? ''}
              onChange={(e) => {
                setSelectedSkillId(Number(e.target.value))
                setSelectedWeek(1)
              }}
              disabled={skillsLoading}
              style={{
                padding: '6px 12px',
                borderRadius: '10px',
                border: '1px solid rgba(34,211,238,0.25)',
                background: 'rgba(34,211,238,0.06)',
                color: '#22d3ee',
                fontSize: '0.85rem',
                fontWeight: 600,
                outline: 'none',
                maxWidth: '280px',
              }}
              aria-label="Select vocational track"
            >
              {skillsLoading && <option value="">Loading tracks…</option>}
              {!skillsLoading && <option value="">Choose a track…</option>}
              {skills.map((s) => (
                <option key={s.id} value={s.id} style={{ background: '#0c1822', color: '#f4efe4' }}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          {/* Right Status Group: Offline Indicator & Certificate Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Sync & Connectivity Badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '20px',
                fontSize: '0.72rem',
                background: isOnline ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                border: `1px solid ${isOnline ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
                color: isOnline ? '#4ade80' : '#f87171',
              }}
            >
              {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
              {pendingSyncCount > 0 && (
                <button
                  onClick={handleManualSync}
                  disabled={isSyncing}
                  style={{
                    marginLeft: '4px',
                    padding: '2px 6px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#f28925',
                    color: '#fff',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                  }}
                  title="Unsynced progress items buffered locally"
                >
                  <RefreshCw size={10} className={isSyncing ? 'spin' : ''} />
                  <span>{pendingSyncCount} to sync</span>
                </button>
              )}
            </div>

            {/* Certificate Award Button if completed */}
            {celebrationCert && (
              <button
                onClick={() => setShowCelebrationModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  border: '1px solid rgba(245,158,11,0.4)',
                  background: 'linear-gradient(135deg, rgba(245,158,11,0.2) 0%, rgba(217,119,6,0.25) 100%)',
                  color: '#fbbf24',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 0 12px rgba(245,158,11,0.2)',
                }}
              >
                <Award size={14} />
                <span>Certificate Verified</span>
              </button>
            )}
          </div>
        </div>

        {/* Track Completion Progress Bar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem' }}>
            <span style={{ color: 'rgba(244,239,228,0.6)' }}>
              Track Progress: <strong style={{ color: '#22d3ee' }}>{trackProgressPercent}% Completed</strong>
            </span>
            <span style={{ color: 'rgba(244,239,228,0.5)' }}>
              {completedChaptersCount} of {totalChaptersCount} Weeks Mastered
            </span>
          </div>
          <div
            style={{
              height: '4px',
              width: '100%',
              borderRadius: '2px',
              background: 'rgba(255,255,255,0.08)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${trackProgressPercent}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #22d3ee 0%, #a855f7 50%, #4ade80 100%)',
                borderRadius: '2px',
                transition: 'width 0.4s ease',
              }}
            />
          </div>
        </div>

        {/* Week Picker Pills */}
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
              const ch = chapters.find((c) => c.week_number === wk)
              const rw = roadmap?.weeks.find((w) => w.week === wk)
              const isActive = wk === selectedWeek
              const isDone = ch?.is_completed

              return (
                <button
                  key={wk}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedWeek(wk)}
                  style={{
                    flexShrink: 0,
                    padding: '5px 12px',
                    borderRadius: '16px',
                    border: `1px solid ${
                      isActive
                        ? 'rgba(34,211,238,0.6)'
                        : isDone
                        ? 'rgba(34,197,94,0.35)'
                        : 'rgba(244,239,228,0.1)'
                    }`,
                    background: isActive
                      ? 'rgba(34,211,238,0.15)'
                      : isDone
                      ? 'rgba(34,197,94,0.08)'
                      : 'rgba(244,239,228,0.03)',
                    color: isActive ? '#22d3ee' : isDone ? '#4ade80' : 'rgba(244,239,228,0.6)',
                    fontSize: '0.74rem',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isDone && <Check size={12} strokeWidth={3} />}
                  <span>Wk {wk}</span>
                  {rw && (
                    <span style={{ opacity: 0.7, fontSize: '0.68rem' }}>
                      · {rw.title.slice(0, 16)}{rw.title.length > 16 ? '…' : ''}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Main Workspace Container ── */}
      <div
        style={{
          maxWidth: '960px',
          margin: '0 auto',
          padding: '0 16px 80px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {/* ── Video Player & Chapter Overview ── */}
        <div
          style={{
            marginTop: '12px',
            borderRadius: '16px',
            overflow: 'hidden',
            background: '#000',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
          }}
        >
          {chaptersLoading ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '240px',
                gap: '10px',
                color: 'rgba(244,239,228,0.5)',
              }}
            >
              <Loader2 size={22} className="spin" />
              <span style={{ fontSize: '0.85rem' }}>Loading vocational lesson video…</span>
            </div>
          ) : activeChapter && (activeChapter.stream_url || activeChapter.video_url) ? (
            <VideoPlayer
              src={activeChapter.stream_url || activeChapter.video_url || undefined}
              chapters={chapters}
              transcript={activeChapter.transcript}
              onProgressMilestone={handleProgressMilestone}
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
                height: '220px',
                gap: '8px',
                color: 'rgba(244,239,228,0.4)',
              }}
            >
              <PlayCircle size={40} style={{ opacity: 0.5 }} />
              <span style={{ fontSize: '0.85rem' }}>
                {selectedSkillId
                  ? `Interactive video for Week ${selectedWeek} ready for in-person and offline training.`
                  : 'Select a vocational track to start learning.'}
              </span>
            </div>
          )}
        </div>

        {/* ── Navigation Tabs ── */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            borderBottom: '1px solid rgba(244,239,228,0.1)',
            paddingBottom: '8px',
            overflowX: 'auto',
          }}
        >
          <button
            onClick={() => setActiveTab('reading')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              background: activeTab === 'reading' ? 'rgba(34,211,238,0.15)' : 'transparent',
              color: activeTab === 'reading' ? '#22d3ee' : 'rgba(244,239,228,0.6)',
              fontSize: '0.82rem',
              fontWeight: activeTab === 'reading' ? 700 : 500,
              cursor: 'pointer',
            }}
          >
            <BookOpen size={15} />
            <span>Lesson & Reading</span>
          </button>

          <button
            onClick={() => setActiveTab('checklist')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              background: activeTab === 'checklist' ? 'rgba(34,197,94,0.15)' : 'transparent',
              color: activeTab === 'checklist' ? '#4ade80' : 'rgba(244,239,228,0.6)',
              fontSize: '0.82rem',
              fontWeight: activeTab === 'checklist' ? 700 : 500,
              cursor: 'pointer',
            }}
          >
            <CheckSquare size={15} />
            <span>Workshop Checklist</span>
            {activeChapter?.checklist_items && (
              <span
                style={{
                  fontSize: '0.7rem',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  background: 'rgba(34,197,94,0.2)',
                  color: '#4ade80',
                }}
              >
                {activeChapter.checklist_items.filter((c) => c.is_checked).length}/
                {activeChapter.checklist_items.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('ai_tutor')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              background: activeTab === 'ai_tutor' ? 'rgba(168,85,247,0.2)' : 'transparent',
              color: activeTab === 'ai_tutor' ? '#c084fc' : 'rgba(244,239,228,0.6)',
              fontSize: '0.82rem',
              fontWeight: activeTab === 'ai_tutor' ? 700 : 500,
              cursor: 'pointer',
            }}
          >
            <Sparkles size={15} />
            <span>AI Study & Troubleshooting</span>
          </button>

          <button
            onClick={() => setActiveTab('resources')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              background: activeTab === 'resources' ? 'rgba(245,158,11,0.15)' : 'transparent',
              color: activeTab === 'resources' ? '#fbbf24' : 'rgba(244,239,228,0.6)',
              fontSize: '0.82rem',
              fontWeight: activeTab === 'resources' ? 700 : 500,
              cursor: 'pointer',
            }}
          >
            <Layers size={15} />
            <span>Resources & Schematics</span>
          </button>
        </div>

        {/* ── TAB 1: LESSON & READING ── */}
        {activeTab === 'reading' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Header & Objectives */}
            <div
              style={{
                padding: '18px',
                borderRadius: '16px',
                background: 'rgba(12, 24, 34, 0.7)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#f28925', letterSpacing: '0.08em' }}>
                    Week {selectedWeek} Technical Curriculum
                  </span>
                  <h2 style={{ margin: '4px 0 0', fontSize: '1.2rem', fontWeight: 700, color: '#f4efe4' }}>
                    {roadmapWeek?.title ?? activeChapter?.title ?? `Week ${selectedWeek} Practical Module`}
                  </h2>
                </div>

                {/* Mark Completed Button */}
                <button
                  onClick={() => {
                    if (activeChapter) {
                      handleProgressMilestone(activeChapter.id, !activeChapter.is_completed)
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '12px',
                    border: `1px solid ${activeChapter?.is_completed ? 'rgba(34,197,94,0.4)' : 'rgba(34,211,238,0.3)'}`,
                    background: activeChapter?.is_completed ? 'rgba(34,197,94,0.15)' : 'rgba(34,211,238,0.1)',
                    color: activeChapter?.is_completed ? '#4ade80' : '#22d3ee',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {activeChapter?.is_completed ? <CheckCircle2 size={16} /> : <CheckSquare size={16} />}
                  <span>{activeChapter?.is_completed ? 'Week Completed' : 'Mark Week Complete'}</span>
                </button>
              </div>

              {/* Learning Objectives */}
              {roadmapWeek?.objectives && roadmapWeek.objectives.length > 0 && (
                <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <p style={{ margin: '0 0 8px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#818cf8' }}>
                    Core Learning Objectives
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '8px' }}>
                    {roadmapWeek.objectives.map((obj, i) => (
                      <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                        <CheckSquare size={14} style={{ color: '#818cf8', flexShrink: 0, marginTop: '2px' }} />
                        <span style={{ fontSize: '0.84rem', color: 'rgba(244,239,228,0.8)' }}>{obj}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Reading Material Markdown */}
            {readingMaterial ? (
              <div
                style={{
                  padding: '20px',
                  borderRadius: '16px',
                  background: 'rgba(12, 24, 34, 0.5)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                {renderMarkdown(readingMaterial)}
              </div>
            ) : (
              <div
                style={{
                  padding: '24px',
                  borderRadius: '16px',
                  border: '1px dashed rgba(255,255,255,0.1)',
                  textAlign: 'center',
                  color: 'rgba(244,239,228,0.4)',
                  fontSize: '0.85rem',
                }}
              >
                Reading material for this week is accessible via the offline PDF handbook.
              </div>
            )}

            {/* Bayelsa Industry Insight */}
            {roadmapWeek?.bayelsa_insight && (
              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  padding: '16px',
                  borderRadius: '16px',
                  background: 'rgba(242,137,37,0.08)',
                  border: '1px solid rgba(242,137,37,0.3)',
                }}
              >
                <Lightbulb size={20} style={{ color: '#f28925', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#f28925', letterSpacing: '0.06em', display: 'block', marginBottom: '4px' }}>
                    Bayelsa & Niger Delta Industry Insight
                  </span>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'rgba(242,137,37,0.92)', lineHeight: 1.6 }}>
                    {roadmapWeek.bayelsa_insight}
                  </p>
                </div>
              </div>
            )}

            {/* Weekly Activities */}
            {roadmapWeek?.activities && roadmapWeek.activities.length > 0 && (
              <div
                style={{
                  padding: '18px',
                  borderRadius: '16px',
                  background: 'rgba(34,211,238,0.04)',
                  border: '1px solid rgba(34,211,238,0.15)',
                }}
              >
                <p style={{ margin: '0 0 10px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#22d3ee' }}>
                  Weekly Practical Exercises
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {roadmapWeek.activities.map((act, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <span style={{ color: '#22d3ee', fontWeight: 700, fontSize: '0.8rem', minWidth: '18px', marginTop: '2px' }}>
                        {idx + 1}.
                      </span>
                      <span style={{ fontSize: '0.85rem', color: 'rgba(244,239,228,0.8)' }}>{act}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation Arrows */}
            {availableWeeks.length > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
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
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: 'rgba(255,255,255,0.04)',
                    color: '#f4efe4',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    opacity: availableWeeks.indexOf(selectedWeek) === 0 ? 0.3 : 1,
                  }}
                >
                  <ChevronLeft size={16} /> Prev Week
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
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(34,211,238,0.3)',
                    background: 'rgba(34,211,238,0.1)',
                    color: '#22d3ee',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    opacity: availableWeeks.indexOf(selectedWeek) === availableWeeks.length - 1 ? 0.3 : 1,
                  }}
                >
                  Next Week <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: PRACTICAL WORKSHOP CHECKLIST ── */}
        {activeTab === 'checklist' && (
          <div
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'rgba(12, 24, 34, 0.7)',
              border: '1px solid rgba(34,197,94,0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#4ade80' }}>
                  Hands-On Verification
                </span>
                <h3 style={{ margin: '2px 0 0', fontSize: '1.1rem', fontWeight: 700, color: '#f4efe4' }}>
                  Practical Workshop Checklist
                </h3>
              </div>
              <span style={{ fontSize: '0.8rem', color: '#4ade80', fontWeight: 600 }}>
                {activeChapter?.checklist_items?.filter((c) => c.is_checked).length || 0} /{' '}
                {activeChapter?.checklist_items?.length || 0} Done
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '0.84rem', color: 'rgba(244,239,228,0.65)' }}>
              Complete each physical task in your workshop and check the item below. Progress saves immediately to your device and syncs automatically.
            </p>

            {activeChapter && activeChapter.checklist_items && activeChapter.checklist_items.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {activeChapter.checklist_items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleToggleChecklist(item)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: `1px solid ${item.is_checked ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.08)'}`,
                      background: item.is_checked ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.02)',
                      textAlign: 'left',
                      cursor: 'pointer',
                      width: '100%',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '6px',
                        border: `1.5px solid ${item.is_checked ? '#4ade80' : 'rgba(244,239,228,0.3)'}`,
                        background: item.is_checked ? '#4ade80' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      {item.is_checked && <Check size={14} color="#060d13" strokeWidth={3} />}
                    </div>
                    <span
                      style={{
                        fontSize: '0.88rem',
                        color: item.is_checked ? 'rgba(244,239,228,0.95)' : 'rgba(244,239,228,0.7)',
                        textDecoration: item.is_checked ? 'line-through' : 'none',
                        lineHeight: 1.5,
                      }}
                    >
                      {item.text}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '30px', color: 'rgba(244,239,228,0.4)', fontSize: '0.85rem' }}>
                No checklist items assigned for this week yet.
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: GEMINI AI STUDY & TROUBLESHOOTING ── */}
        {activeTab === 'ai_tutor' && (
          <div
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'linear-gradient(180deg, rgba(168,85,247,0.08) 0%, rgba(12,24,34,0.8) 100%)',
              border: '1px solid rgba(168,85,247,0.3)',
              boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={20} style={{ color: '#c084fc' }} />
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#f4efe4' }}>
                  Gemini AI Vocational Assistant & Diagnostic Engine
                </h3>
              </div>

              {/* Mode Toggle: General Question vs Troubleshooting */}
              <div style={{ display: 'flex', background: 'rgba(0,0,0,0.4)', borderRadius: '10px', padding: '2px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <button
                  onClick={() => setAiTutor((p) => ({ ...p, mode: 'general' }))}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: aiTutor.mode === 'general' ? '#9333ea' : 'transparent',
                    color: aiTutor.mode === 'general' ? '#fff' : 'rgba(244,239,228,0.6)',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <HelpCircle size={12} />
                  <span>Theory & Prep</span>
                </button>
                <button
                  onClick={() => setAiTutor((p) => ({ ...p, mode: 'troubleshoot' }))}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: aiTutor.mode === 'troubleshoot' ? '#f59e0b' : 'transparent',
                    color: aiTutor.mode === 'troubleshoot' ? '#000' : 'rgba(244,239,228,0.6)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Wrench size={12} />
                  <span>Troubleshoot Fault</span>
                </button>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(244,239,228,0.65)' }}>
              Ask anything about {activeChapter?.title || 'this module'}, tool tolerances, machine maintenance, or diagnostic steps for faulty workshop equipment.
            </p>

            {/* Quick Diagnostic Preset Pills */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  const q = `Why is equipment overheating or making unusual noise during ${activeChapter?.title || 'this task'}?`
                  setAiTutor((p) => ({ ...p, question: q, mode: 'troubleshoot' }))
                  handleAskAiTutor(q, 'troubleshoot')
                }}
                style={{
                  fontSize: '0.72rem',
                  padding: '4px 10px',
                  borderRadius: '16px',
                  border: '1px solid rgba(245,158,11,0.3)',
                  background: 'rgba(245,158,11,0.08)',
                  color: '#fbbf24',
                  cursor: 'pointer',
                }}
              >
                ⚙️ Overheating & Mechanical Noise
              </button>
              <button
                onClick={() => {
                  const q = `What are the most common beginner mistakes and defect causes in ${activeChapter?.title || 'this module'}?`
                  setAiTutor((p) => ({ ...p, question: q, mode: 'troubleshoot' }))
                  handleAskAiTutor(q, 'troubleshoot')
                }}
                style={{
                  fontSize: '0.72rem',
                  padding: '4px 10px',
                  borderRadius: '16px',
                  border: '1px solid rgba(168,85,247,0.3)',
                  background: 'rgba(168,85,247,0.08)',
                  color: '#e9d5ff',
                  cursor: 'pointer',
                }}
              >
                💡 Common Defect Fixes
              </button>
              <button
                onClick={() => {
                  const q = `What exact tools, PPE, and measurements are needed for ${activeChapter?.title || 'this week'}?`
                  setAiTutor((p) => ({ ...p, question: q, mode: 'general' }))
                  handleAskAiTutor(q, 'general')
                }}
                style={{
                  fontSize: '0.72rem',
                  padding: '4px 10px',
                  borderRadius: '16px',
                  border: '1px solid rgba(34,211,238,0.3)',
                  background: 'rgba(34,211,238,0.08)',
                  color: '#38bdf8',
                  cursor: 'pointer',
                }}
              >
                🔧 Tools, Specs & PPE Setup
              </button>
            </div>

            {/* Input Row */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder={
                  aiTutor.mode === 'troubleshoot'
                    ? 'Describe equipment symptom or error (e.g., clipper pulling hair, inverter overload)...'
                    : `Ask about ${activeChapter?.title || 'trade techniques'}...`
                }
                value={aiTutor.question}
                onChange={(e) => setAiTutor((p) => ({ ...p, question: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAskAiTutor()
                }}
                disabled={aiTutor.loading}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.15)',
                  background: 'rgba(0,0,0,0.5)',
                  color: '#f4efe4',
                  fontSize: '0.86rem',
                  outline: 'none',
                }}
              />
              <button
                onClick={() => handleAskAiTutor()}
                disabled={aiTutor.loading || !aiTutor.question.trim()}
                style={{
                  padding: '10px 18px',
                  borderRadius: '12px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
                  color: '#fff',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: aiTutor.loading ? 'wait' : 'pointer',
                  opacity: aiTutor.loading || !aiTutor.question.trim() ? 0.5 : 1,
                }}
              >
                {aiTutor.loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
                <span>Ask</span>
              </button>
            </div>

            {aiTutor.error && (
              <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#fca5a5' }}>
                {aiTutor.error}
              </p>
            )}

            {/* AI Assistant Answer Card */}
            {aiTutor.answer && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '16px',
                  borderRadius: '14px',
                  background: 'rgba(8,17,24,0.92)',
                  border: '1px solid rgba(168,85,247,0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                {/* Probable Root Cause Badge */}
                {aiTutor.rootCause && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'rgba(245,158,11,0.1)',
                      border: '1px solid rgba(245,158,11,0.3)',
                    }}
                  >
                    <AlertTriangle size={15} style={{ color: '#fbbf24', flexShrink: 0 }} />
                    <span style={{ fontSize: '0.82rem', color: '#fbbf24', fontWeight: 600 }}>
                      Probable Root Cause: {aiTutor.rootCause}
                    </span>
                  </div>
                )}

                {/* Explanation */}
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#c084fc', display: 'block', marginBottom: '4px' }}>
                    Master Instructor Explanation
                  </span>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'rgba(244,239,228,0.9)', lineHeight: 1.6 }}>
                    {aiTutor.answer}
                  </p>
                </div>

                {/* Step-by-Step Diagnostic Steps */}
                {aiTutor.diagnosticSteps && aiTutor.diagnosticSteps.length > 0 && (
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      background: 'rgba(34,211,238,0.06)',
                      border: '1px solid rgba(34,211,238,0.18)',
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#22d3ee', display: 'block', marginBottom: '6px' }}>
                      Step-by-Step Diagnostic & Repair Procedure
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {aiTutor.diagnosticSteps.map((step, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '8px', fontSize: '0.82rem', color: 'rgba(244,239,228,0.85)', lineHeight: 1.45 }}>
                          <span style={{ color: '#22d3ee', fontWeight: 700 }}>•</span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Required Tools & Parts */}
                {aiTutor.toolsRequired && aiTutor.toolsRequired.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)', marginRight: '4px' }}>
                      Tools & Parts Needed:
                    </span>
                    {aiTutor.toolsRequired.map((t, idx) => (
                      <span
                        key={idx}
                        style={{
                          fontSize: '0.72rem',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: 'rgba(255,255,255,0.06)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          color: '#e2d9c8',
                        }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {/* Practical Shop Tips */}
                {aiTutor.practicalTips && aiTutor.practicalTips.length > 0 && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'rgba(34,197,94,0.05)',
                      border: '1px solid rgba(34,197,94,0.15)',
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#4ade80', display: 'block', marginBottom: '6px' }}>
                      Field-Tested Pro Tips
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {aiTutor.practicalTips.map((tip, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '6px', fontSize: '0.8rem', color: 'rgba(244,239,228,0.85)' }}>
                          <CheckCircle2 size={14} style={{ color: '#4ade80', flexShrink: 0, marginTop: '2px' }} />
                          <span>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Safety Warning */}
                {aiTutor.safetyWarning && (
                  <div
                    style={{
                      display: 'flex',
                      gap: '8px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'rgba(239,68,68,0.08)',
                      border: '1px solid rgba(239,68,68,0.3)',
                    }}
                  >
                    <ShieldAlert size={16} style={{ color: '#f87171', flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#f87171', display: 'block', marginBottom: '2px' }}>
                        Safety & Hazard Precaution
                      </span>
                      <span style={{ fontSize: '0.8rem', color: 'rgba(244,239,228,0.9)', lineHeight: 1.4 }}>
                        {aiTutor.safetyWarning}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 4: RESOURCES & DOWNLOADS ── */}
        {activeTab === 'resources' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Download Full Lesson PDF */}
            <div
              style={{
                padding: '20px',
                borderRadius: '16px',
                background: 'rgba(12, 24, 34, 0.7)',
                border: '1px solid rgba(34,211,238,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px',
              }}
            >
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#22d3ee' }}>
                  Offline Field Manual
                </span>
                <h4 style={{ margin: '2px 0 4px', fontSize: '1rem', fontWeight: 700, color: '#f4efe4' }}>
                  Week {selectedWeek} Complete Lesson Handbook (PDF)
                </h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(244,239,228,0.6)' }}>
                  Compressed, multi-page practical guide formatted for offline smartphone study in riverine communities.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                <button
                  onClick={handleDownloadPdf}
                  disabled={pdfLoading}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 18px',
                    borderRadius: '12px',
                    border: '1px solid rgba(34,211,238,0.4)',
                    background: 'rgba(34,211,238,0.12)',
                    color: '#22d3ee',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    cursor: pdfLoading ? 'wait' : 'pointer',
                  }}
                >
                  {pdfLoading ? <Loader2 size={16} className="spin" /> : <Download size={16} />}
                  <span>{pdfLoading ? 'Generating…' : 'Download PDF'}</span>
                </button>
                {pdfError && (
                  <span style={{ fontSize: '0.74rem', color: '#f87171' }}>{pdfError}</span>
                )}
              </div>
            </div>

            {/* Media Schematics & Workshop Attachments */}
            {activeChapter?.resources && activeChapter.resources.length > 0 && (
              <div
                style={{
                  padding: '18px',
                  borderRadius: '16px',
                  background: 'rgba(12, 24, 34, 0.5)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <p style={{ margin: '0 0 10px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(244,239,228,0.6)' }}>
                  Workshop Diagrams & Schematics
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activeChapter.resources.map((res, i) => (
                    <a
                      key={i}
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        border: '1px solid rgba(255,255,255,0.08)',
                        background: 'rgba(255,255,255,0.02)',
                        color: '#f4efe4',
                        textDecoration: 'none',
                        fontSize: '0.84rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FileText size={16} style={{ color: '#22d3ee' }} />
                        <span>{res.title}</span>
                      </div>
                      {res.size_kb && (
                        <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.4)' }}>
                          {res.size_kb} KB
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── TRACK COMPLETION CELEBRATION MODAL ── */}
      {showCelebrationModal && celebrationCert && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '100%',
              borderRadius: '20px',
              background: 'linear-gradient(145deg, #0f172a 0%, #060d13 100%)',
              border: '2px solid rgba(245,158,11,0.5)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.7), 0 0 30px rgba(245,158,11,0.2)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              position: 'relative',
            }}
          >
            <button
              onClick={() => setShowCelebrationModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'rgba(255,255,255,0.06)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(244,239,228,0.6)',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            {/* Trophy & Congratulatory Header */}
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: 'rgba(245,158,11,0.15)',
                  border: '2px solid rgba(245,158,11,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fbbf24',
                }}
              >
                <Award size={32} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#f4efe4' }}>
                Track Completed! 🎉
              </h3>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#fbbf24' }}>
                Congratulations! You have mastered 100% of the curriculum for {selectedSkill?.title}.
              </p>
            </div>

            {/* Certificate Preview Card */}
            <div
              style={{
                padding: '16px',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(245,158,11,0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                textAlign: 'center',
              }}
            >
              <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.1em' }}>
                Official Certificate of Professional Proficiency
              </span>
              <p style={{ margin: '2px 0', fontSize: '1.1rem', fontWeight: 700, color: '#22d3ee' }}>
                {selectedSkill?.title}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '0.78rem', color: 'rgba(244,239,228,0.6)' }}>
                <span>Certificate ID: <strong style={{ color: '#fff' }}>{celebrationCert.cert_id}</strong></span>
                <span>Score: <strong style={{ color: '#4ade80' }}>100% (Mastery)</strong></span>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a
                href={`${API_ORIGIN}/api/v1/certificates/download/${celebrationCert.cert_id}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#000',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 4px 15px rgba(245,158,11,0.3)',
                }}
              >
                <Download size={16} />
                <span>Download Official PDF Certificate</span>
              </a>

              <Link
                to={`/portfolio/me`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '10px',
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#f4efe4',
                  fontSize: '0.82rem',
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={14} />
                <span>View in Professional Portfolio</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
