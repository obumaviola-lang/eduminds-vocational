/**
 * Classroom.tsx
 *
 * Fully Unified Vocational Platform Classroom & Interactive Workshop
 *
 * Core Capabilities:
 *  1. Collapsible 8-Week Timeline Sidebar: Allows students to jump instantly
 *     between weeks (e.g., Barbing Weeks 1-8) without returning to the main dashboard.
 *  2. Tabbed Content View: Clear tabs for "Modules & Text", "Technical Schematics",
 *     "Video Chapters", "Workshop Checklist", "Field Reference Card", and "AI Diagnostics".
 *  3. Synchronized Media & Text: Seamlessly connects text SOPs, embedded schematics,
 *     and interactive video player with clickable chapter timestamps.
 *  4. Persistent Offline Fallback: PDF practical handbook download card in the sidebar.
 *  5. Dynamic Curriculum & Field-Guide Engine: Powered by GET /api/v1/curriculum/{skill_id},
 *     GET /api/v1/tracks/{track_slug}/field-guide, and GET /api/v1/chapters/{skill_id}.
 */

import { useEffect, useState, useMemo, type ReactElement } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowLeft,
  BookOpen,
  Download,
  Loader2,
  PlayCircle,
  Lightbulb,
  CheckSquare,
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
  ExternalLink,
  X,
  Grid,
  ArrowRight,
  Maximize2,
  Minimize2,
  CheckCheck,
  Video,
  PanelLeftClose,
  PanelLeftOpen,
  Image as ImageIcon,
  Compass,
  Layers,
  Info,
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
import {
  DEFAULT_VOCATIONAL_TRACKS,
  BARBING_FULL_CHAPTERS,
  getStructuredTrackSyllabus,
  resolveCanonicalTrackSlug,
  type VocationalSkill,
  type RoadmapData,
  type CurriculumData,
  type FieldGuideData,
} from '../data/vocationalCurricula'
import { getStudyModule } from '../data/studyModules'
import { StudyContentReader } from './StudyContentReader'
import TrackDirectory from './TrackDirectory'
import TradeCurriculumOverview from './TradeCurriculumOverview'



// ── Interfaces ────────────────────────────────────────────────────────────────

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

type ActiveTab = 'modules' | 'schematics' | 'video' | 'checklist' | 'field_guide' | 'ai_tutor'
type ViewMode = 'curriculum' | 'lesson' | 'lesson-content'

// ── Markdown Parser ───────────────────────────────────────────────────────────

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
            fontSize: '1.2rem',
            fontWeight: 800,
            color: '#f8fafc',
            marginTop: '22px',
            marginBottom: '10px',
            borderLeft: '4px solid #22d3ee',
            paddingLeft: '12px',
            letterSpacing: '-0.01em',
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
            fontSize: '1rem',
            fontWeight: 700,
            color: '#38bdf8',
            marginTop: '16px',
            marginBottom: '8px',
          }}
        >
          {line.slice(4)}
        </h3>
      )
      i++
      continue
    }

    if (line.startsWith('> ')) {
      elements.push(
        <div
          key={key++}
          style={{
            margin: '14px 0',
            padding: '14px 18px',
            borderRadius: '12px',
            background: 'rgba(6, 214, 160, 0.09)',
            borderLeft: '4px solid #06d6a0',
            borderTop: '1px solid rgba(6, 214, 160, 0.2)',
            borderRight: '1px solid rgba(6, 214, 160, 0.1)',
            borderBottom: '1px solid rgba(6, 214, 160, 0.1)',
            color: '#e2e8f0',
            fontSize: '0.9rem',
            lineHeight: 1.6,
          }}
        >
          {formatInline(line.slice(2))}
        </div>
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
            background: isHeader ? 'rgba(34,211,238,0.08)' : 'transparent',
          }}
        >
          {cells.map((cell, ci) => (
            <div
              key={ci}
              style={{
                flex: ci === 0 ? '0 0 35%' : 1,
                padding: '8px 12px',
                fontSize: '0.84rem',
                color: isHeader ? '#22d3ee' : 'rgba(244,239,228,0.85)',
                fontWeight: isHeader ? 700 : 400,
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

    if (line.trimStart().startsWith('- ') || line.trimStart().startsWith('* ')) {
      elements.push(
        <div
          key={key++}
          style={{
            display: 'flex',
            gap: '10px',
            alignItems: 'flex-start',
            marginBottom: '8px',
          }}
        >
          <span style={{ color: '#06d6a0', flexShrink: 0, marginTop: '2px', fontWeight: 'bold' }}>•</span>
          <span style={{ fontSize: '0.9rem', color: 'rgba(244,239,228,0.9)', lineHeight: 1.6 }}>
            {formatInline(line.replace(/^[ \t]*[-*] /, ''))}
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
            gap: '10px',
            alignItems: 'flex-start',
            marginBottom: '8px',
          }}
        >
          <span
            style={{
              color: '#22d3ee',
              flexShrink: 0,
              fontSize: '0.84rem',
              fontWeight: 800,
              minWidth: '22px',
              textAlign: 'right',
              marginTop: '2px',
            }}
          >
            {numberedMatch[1]}.
          </span>
          <span style={{ fontSize: '0.9rem', color: 'rgba(244,239,228,0.9)', lineHeight: 1.6 }}>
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
          fontSize: '0.92rem',
          color: 'rgba(244,239,228,0.86)',
          lineHeight: 1.7,
          margin: '0 0 12px',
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
          return <strong key={i} style={{ color: '#fff', fontWeight: 700 }}>{part.slice(2, -2)}</strong>
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={i}
              style={{
                background: 'rgba(34,211,238,0.14)',
                borderRadius: '4px',
                padding: '2px 6px',
                fontSize: '0.84em',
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
  const navigate = useNavigate()
  const { skillId, week: routeWeek } = useParams<{ skillId?: string; week?: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const weekParam = routeWeek || searchParams.get('week')

  const [skills, setSkills] = useState<VocationalSkill[]>([])
  const [skillsLoading, setSkillsLoading] = useState(true)

  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(() => {
    if (!skillId) return null
    const num = Number(skillId)
    if (!isNaN(num) && num > 0) return num
    const s = skillId.toLowerCase()
    if (s.includes('barb') || s.includes('groom')) return 7
    if (s.includes('marine') || s.includes('engine')) return 1
    if (s.includes('aqua') || s.includes('fish')) return 2
    if (s.includes('weld')) return 3
    if (s.includes('plumb')) return 4
    if (s.includes('fashion') || s.includes('tailor') || s.includes('garment')) return 5
    if (s.includes('solar') || s.includes('inverter')) return 6
    if (s.includes('cater') || s.includes('culinary')) return 8
    return null
  })

  // Sync skillId from URL params if route changes
  useEffect(() => {
    if (skillId) {
      const num = Number(skillId)
      if (!isNaN(num) && num > 0) {
        setSelectedSkillId(num)
      } else {
        const s = skillId.toLowerCase()
        if (s.includes('barb') || s.includes('groom')) setSelectedSkillId(7)
        else if (s.includes('marine') || s.includes('engine')) setSelectedSkillId(1)
        else if (s.includes('aqua') || s.includes('fish')) setSelectedSkillId(2)
        else if (s.includes('weld')) setSelectedSkillId(3)
        else if (s.includes('plumb')) setSelectedSkillId(4)
        else if (s.includes('fashion') || s.includes('tailor') || s.includes('garment')) setSelectedSkillId(5)
        else if (s.includes('solar') || s.includes('inverter')) setSelectedSkillId(6)
        else if (s.includes('cater') || s.includes('culinary')) setSelectedSkillId(8)
      }
    }
  }, [skillId])

  const [chapters, setChapters] = useState<ChapterData[]>([])
  const [chaptersLoading, setChaptersLoading] = useState(false)
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null)
  const [curriculum, setCurriculum] = useState<CurriculumData | null>(null)
  const [fieldGuide, setFieldGuide] = useState<FieldGuideData | null>(null)

  const viewParam = searchParams.get('view')
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (viewParam === 'curriculum') return 'curriculum'
    if (viewParam === 'lesson' || viewParam === 'lesson-content' || weekParam) return 'lesson-content'
    return 'curriculum'
  })

  const [selectedWeek, setSelectedWeek] = useState<number>(
    weekParam ? Number(weekParam) : 1
  )

  // Switch to lesson-content view if weekParam is provided in URL or if view=lesson / view=lesson-content
  useEffect(() => {
    if (weekParam) {
      const num = Number(weekParam)
      if (!isNaN(num) && num > 0) {
        setSelectedWeek(num)
        setViewMode('lesson-content')
        setActiveTab('modules')
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
          setSidebarOpen(false)
        }
      }
    } else if (viewParam === 'lesson' || viewParam === 'lesson-content') {
      setViewMode('lesson-content')
      setActiveTab('modules')
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setSidebarOpen(false)
      }
    }
  }, [weekParam, viewParam])

  const [activeTab, setActiveTab] = useState<ActiveTab>('modules')
  const [isMobile, setIsMobile] = useState<boolean>(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false)
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => typeof window !== 'undefined' ? window.innerWidth >= 768 : true)
  const [diagramExpanded, setDiagramExpanded] = useState<boolean>(false)
  const [selectedModularDiagramId, setSelectedModularDiagramId] = useState<string | null>(null)
  const [readingExpanded, setReadingExpanded] = useState<boolean>(true)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [pendingSyncCount, setPendingSyncCount] = useState(0)
  const [isSyncing, setIsSyncing] = useState(false)

  // Track window resize for responsive layout
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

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

  // Track online/offline status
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

  // Load skills list with robust fallback and merging
  useEffect(() => {
    const token = getStoredToken()
    axios
      .get<VocationalSkill[]>(`${API_ORIGIN}/api/v1/skills`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 10000,
      })
      .then((res) => {
        const serverList = (res.data ?? []).map(normalizeSkillOption).filter((s) => s.title)
        if (serverList.length > 0) {
          // Merge server skills with any missing default canonical skills
          const merged = [...serverList]
          for (const def of DEFAULT_VOCATIONAL_TRACKS) {
            const exists = merged.some(
              (m) =>
                m.id === def.id ||
                resolveCanonicalTrackSlug(m.title) === resolveCanonicalTrackSlug(def.title)
            )
            if (!exists) {
              merged.push(def)
            }
          }
          setSkills(merged)
        } else {
          setSkills(DEFAULT_VOCATIONAL_TRACKS)
        }
      })
      .catch(() => {
        // Robust offline & error fallback: Ensure all 8 Control Panel tracks are present
        setSkills(DEFAULT_VOCATIONAL_TRACKS)
      })
      .finally(() => setSkillsLoading(false))
  }, [])

  // Load chapters, curriculum, roadmap & field-guide when track changes
  useEffect(() => {
    if (!selectedSkillId) return
    setChaptersLoading(true)
    const token = getStoredToken()

    const matchedSkill =
      skills.find((s) => s.id === selectedSkillId) ||
      DEFAULT_VOCATIONAL_TRACKS.find((s) => s.id === selectedSkillId)
    const slug = resolveCanonicalTrackSlug(matchedSkill?.title)
    const isBarbing = slug === 'modern-grooming'

    // Structured fallback initialization ensures Barbing has complete 8 weeks and all other tracks have structured 8-week syllabi
    const structuredFallback = isBarbing
      ? {
          slug: 'modern-grooming',
          title: matchedSkill?.title || 'Professional Barbing & Modern Grooming',
          category: 'Personal Services',
          chapters: BARBING_FULL_CHAPTERS,
          roadmap: {
            skill_id: selectedSkillId,
            skill_title: matchedSkill?.title || 'Professional Barbing & Modern Grooming',
            category: 'Personal Services',
            total_weeks: 8,
            weeks: BARBING_FULL_CHAPTERS.map((ch) => ({
              week: ch.week_number || 1,
              title: ch.title,
              objectives: [
                'Master clinical tool sterilization and infection prevention protocols',
                'Calibrate zero-gap blades and execute symmetrical guideline fades',
                'Master 30° straight razor safety edging and Bayelsa enterprise pricing',
              ],
              activities: ch.checklist_items?.map((c: ChecklistItemData) => c.text) || [],
              resource: `Week ${ch.week_number} Masterclass Handbook`,
              bayelsa_insight: 'Signature fades and crisp line-ups command premium service rates in Yenagoa salons.',
            })),
            bayelsa_insights: ['Signature fades and crisp line-ups command premium service rates in Yenagoa salons.'],
          },
          curriculum: {
            skill_id: selectedSkillId,
            skill_title: matchedSkill?.title || 'Professional Barbing & Modern Grooming',
            category: 'Personal Services',
            bayelsa_focus: true,
            total_weeks: 8,
            weeks: BARBING_FULL_CHAPTERS.map((ch) => ({
              week: ch.week_number || 1,
              title: ch.title,
              objectives: [
                'Master clinical tool sterilization and infection prevention protocols',
                'Calibrate zero-gap blades and execute symmetrical guideline fades',
                'Master 30° straight razor safety edging and Bayelsa enterprise pricing',
              ],
              activities: ch.checklist_items?.map((c: ChecklistItemData) => c.text) || [],
              resource: `Week ${ch.week_number} Masterclass Handbook`,
            })),
            bayelsa_section: {
              headline: 'Modern Grooming in Bayelsa State',
              description: 'Professional barber arts and salon enterprise training in the Niger Delta.',
              workshops: [{ name: 'Yenagoa Grooming Studio', type: 'Practical Workshop', location: 'Yenagoa, Bayelsa' }],
              tip: 'Disinfect tools between every client to build lasting reputation and repeat business.',
            },
          },
          fieldGuide: {
            track_slug: 'modern-grooming',
            title: 'Modern Grooming & Barber Field Reference Card',
            description: 'Essential checklist for tool sanitation, scalp consultation, fading guidelines, and razor edging.',
            steps: [
              'Consultation: confirm desired cut style, fade height, and hair texture with client.',
              'Sanitation: spray clippers with 5-in-1 disinfectant; immerse combs and shears in Barbicide for 10 minutes.',
              'Prep: inspect scalp for skin tags or moles; apply light holding spray or hair tonic.',
              'Fading Execution: establish bottom bald guide; blend upward using C-scoop motion and lever positions.',
              'Razor Edging: use a single-use disposable blade at 30° angle on tautly stretched skin.',
              'Finish: apply soothing alcohol-free antiseptic aftershave and client mirror review.',
            ],
            available: true,
          },
        }
      : getStructuredTrackSyllabus(slug, selectedSkillId, matchedSkill?.title || 'Vocational Track')

    // Set fallback immediately so content renders smoothly even if API is slow
    setChapters(structuredFallback.chapters)
    setRoadmap(structuredFallback.roadmap)
    setCurriculum(structuredFallback.curriculum)
    setFieldGuide(structuredFallback.fieldGuide)

    // 1. Fetch Chapters (GET /api/v1/chapters/{skill_id})
    axios
      .get<ChapterData[]>(`${API_ORIGIN}/api/v1/chapters/${selectedSkillId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 8000,
      })
      .then((res) => {
        const data = res.data ?? []
        if (data.length > 0) {
          setChapters(data)
          void cacheTrackChapters(selectedSkillId, data)
        }
      })
      .catch(async () => {
        const cached = await getCachedTrackChapters<ChapterData>(selectedSkillId)
        if (cached && cached.length > 0) setChapters(cached)
      })
      .finally(() => setChaptersLoading(false))

    // 2. Fetch Curriculum (GET /api/v1/curriculum/{skill_id})
    axios
      .get<CurriculumData>(`${API_ORIGIN}/api/v1/curriculum/${selectedSkillId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 8000,
      })
      .then((res) => {
        if (res.data && res.data.weeks && res.data.weeks.length > 0) {
          setCurriculum(res.data)
        }
      })
      .catch(() => {
        // Keep structured fallback
      })

    // 3. Fetch Roadmap (GET /api/v1/roadmap/{skill_id})
    axios
      .get<RoadmapData>(`${API_ORIGIN}/api/v1/roadmap/${selectedSkillId}`, {
        timeout: 8000,
      })
      .then((res) => {
        if (res.data && res.data.weeks && res.data.weeks.length > 0) {
          setRoadmap(res.data)
          void cacheTrackRoadmap(selectedSkillId, res.data)
        }
      })
      .catch(async () => {
        const cached = await getCachedTrackRoadmap<RoadmapData>(selectedSkillId)
        if (cached) setRoadmap(cached)
      })

    // 4. Fetch Field Guide for track slug (GET /api/v1/tracks/{track_slug}/field-guide)
    axios
      .get<FieldGuideData>(`${API_ORIGIN}/api/v1/tracks/${slug}/field-guide`, {
        timeout: 8000,
      })
      .then((res) => {
        if (res.data && res.data.steps && res.data.steps.length > 0) {
          setFieldGuide(res.data)
        }
      })
      .catch(() => {
        // Keep structured fallback
      })

    // 5. Check certificate status for track
    if (token) {
      axios
        .get(`${API_ORIGIN}/api/v1/certificates/track/${selectedSkillId}`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 8000,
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
  }, [selectedSkillId, skills])

  // Sync URL week param & view mode
  useEffect(() => {
    setSearchParams((prev) => {
      prev.set('week', String(selectedWeek))
      if (viewMode === 'lesson-content' || viewMode === 'lesson') {
        prev.set('view', 'lesson-content')
      } else if (viewMode === 'curriculum') {
        prev.set('view', 'curriculum')
      }
      return prev
    }, { replace: true })
  }, [selectedWeek, viewMode, setSearchParams])

  const selectedSkill = useMemo(
    () =>
      skills.find((s) => s.id === selectedSkillId) ||
      DEFAULT_VOCATIONAL_TRACKS.find((s) => s.id === selectedSkillId) ||
      null,
    [skills, selectedSkillId]
  )

  const trackSlug = useMemo(
    () => resolveCanonicalTrackSlug(selectedSkill?.title),
    [selectedSkill]
  )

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

  const curriculumWeek = useMemo(
    () => curriculum?.weeks.find((w) => w.week === selectedWeek) ?? null,
    [curriculum, selectedWeek]
  )

  const availableWeeks = useMemo(() => {
    const fromChapters = chapters
      .filter((ch) => ch.week_number != null)
      .map((ch) => ch.week_number as number)
    const fromRoadmap = roadmap?.weeks?.map((w) => w.week) || []
    const fromCurriculum = curriculum?.weeks?.map((w) => w.week) || []
    const combined = Array.from(new Set([...fromChapters, ...fromRoadmap, ...fromCurriculum])).sort((a, b) => a - b)
    
    if (combined.length > 0) return combined
    return [1, 2, 3, 4, 5, 6, 7, 8]
  }, [chapters, roadmap, curriculum])

  const readingMaterial: string | null =
    (activeChapter as (ChapterData & { reading_material?: string }) | null)?.reading_material ?? null

  const activeStudyModule = useMemo(() => {
    return getStudyModule(trackSlug || selectedSkillId || '', selectedWeek)
  }, [trackSlug, selectedSkillId, selectedWeek])

  const sopText: string | null =
    (activeChapter as (ChapterData & { sop?: string }) | null)?.sop ?? null

  // Resolve diagram SVG or schematic URL
  const diagramUrl: string | null = useMemo(() => {
    if ((activeChapter as (ChapterData & { diagram_url?: string }) | null)?.diagram_url) {
      return (activeChapter as (ChapterData & { diagram_url?: string })).diagram_url!
    }
    const t = (selectedSkill?.title || '').toLowerCase()
    if (t.includes('barb') || t.includes('groom')) {
      const barbingNames = [
        'sanitation',
        'head_anatomy',
        'clipper_tapering',
        'fade_technique',
        'scissor_texturizing',
        'lineup_razor',
        'advanced_styling',
        'shop_management',
      ]
      const name = barbingNames[selectedWeek - 1] || 'sanitation'
      return `/diagrams/barbing/week_${selectedWeek}_${name}.svg`
    }
    return null
  }, [activeChapter, selectedSkill, selectedWeek])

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

    setChapters((prev) => {
      const updated = prev.map((ch) => (ch.id === chapterId ? { ...ch, is_completed: completed } : ch))
      void cacheTrackChapters(selectedSkillId, updated)
      return updated
    })

    await queueProgressUpdate({
      trackKey: mapToTrackKey(selectedSkill?.title),
      eventType: 'CHAPTER_COMPLETE',
      chapterId,
      weekNumber: selectedWeek,
      timestamp: Date.now(),
      metadata: { completed },
    })
    getQueuedProgressCount().then(setPendingSyncCount)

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
        if (res.data?.is_track_completed && res.data?.certificate_id) {
          setCelebrationCert({
            cert_id: res.data.certificate_id,
            student_name: 'Vocational Scholar',
            course_name: selectedSkill?.title ?? 'Vocational Master Track',
            issue_date: new Date().toLocaleDateString(),
            download_url: res.data.certificate_url,
          })
          setShowCelebrationModal(true)
        }
      } catch {
        // Buffered
      }
    }
  }

  // Handle toggle checklist item
  async function handleToggleChecklist(item: ChecklistItemData) {
    if (!selectedSkillId || !activeChapter) return

    const updatedChecklist = (activeChapter.checklist_items || []).map((ci) =>
      ci.id === item.id ? { ...ci, is_checked: !ci.is_checked } : ci
    )

    setChapters((prev) => {
      const updated = prev.map((ch) =>
        ch.id === activeChapter.id ? { ...ch, checklist_items: updatedChecklist } : ch
      )
      void cacheTrackChapters(selectedSkillId, updated)
      return updated
    })

    await queueProgressUpdate({
      trackKey: mapToTrackKey(selectedSkill?.title),
      eventType: 'CHECKLIST_ITEM',
      chapterId: activeChapter.id,
      weekNumber: selectedWeek,
      timestamp: Date.now(),
      metadata: { checklist_item_id: item.id, is_checked: !item.is_checked },
    })
    getQueuedProgressCount().then(setPendingSyncCount)

    const allChecked = updatedChecklist.length > 0 && updatedChecklist.every((c) => c.is_checked)
    if (allChecked && !activeChapter.is_completed) {
      handleProgressMilestone(activeChapter.id, true)
    }
  }

  // AI Assistant Request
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

  // Low-Bandwidth PDF Handbook Download
  async function handleDownloadPdf(fullTrack = false) {
    if (!selectedSkillId) return
    setPdfLoading(true)
    setPdfError(null)
    try {
      const token = getStoredToken()
      const urlEndpoint = fullTrack
        ? `${API_ORIGIN}/api/v1/tracks/${trackSlug}/handbook.pdf`
        : `${API_ORIGIN}/api/v1/handbook/${selectedSkillId}/pdf?week=${selectedWeek}`

      const res = await axios.get(urlEndpoint, {
        responseType: 'blob',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 30000,
      })
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = fullTrack
        ? `${selectedSkill?.title ?? 'Track'}_Practical_Handbook.pdf`
        : `${selectedSkill?.title ?? 'Lesson'}_Week${selectedWeek}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch {
      setPdfError('PDF download failed — check your connection or retry shortly.')
    } finally {
      setPdfLoading(false)
    }
  }

  // Helper to get week title across sources
  function getWeekTitle(wk: number): string {
    const ch = chapters.find((c) => c.week_number === wk)
    if (ch?.title) return ch.title
    const rw = roadmap?.weeks.find((w) => w.week === wk)
    if (rw?.title) return rw.title
    const cw = curriculum?.weeks.find((w) => w.week === wk)
    if (cw?.title) return cw.title
    return `Week ${wk} Module`
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#060d13',
        color: '#f4efe4',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ── COURSE DIRECTORY VIEW (When no track is chosen) ── */}
      {!selectedSkillId ? (
        <TrackDirectory
          skills={skills}
          skillsLoading={skillsLoading}
          onSelectTrack={(skillId) => {
            setSelectedSkillId(skillId)
            setSelectedWeek(1)
            setViewMode('curriculum')
          }}
          selectedSkillId={selectedSkillId}
        />
      ) : viewMode === 'curriculum' && selectedSkill ? (
        /* ── IMMERSIVE 8-WEEK TRADE CURRICULUM OVERVIEW ── */
        <TradeCurriculumOverview
          skill={selectedSkill}
          completedWeeks={chapters.filter((c) => c.is_completed).map((c) => c.week_number || 1)}
          onSelectWeek={(wk) => {
            setSelectedWeek(wk)
            setViewMode('lesson-content')
            setActiveTab('modules')
            if (isMobile) {
              setSidebarOpen(false)
            }
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          onBackToDirectory={() => {
            setSelectedSkillId(null)
          }}
          onOpenPracticalWorkbench={(wk) => {
            navigate(`/practical-workflow/${trackSlug}?week=${wk}`)
          }}
        />
      ) : (
        /* ── ACTIVE UNIFIED CLASSROOM WITH COLLAPSIBLE SIDEBAR & TABS ── */
        <div style={{ display: 'flex', minHeight: '100vh', position: 'relative', width: '100%', maxWidth: '100vw', overflowX: 'hidden' }}>
          {/* Mobile Backdrop Overlay */}
          {isMobile && sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
                zIndex: 45,
              }}
              aria-label="Close timeline sidebar"
            />
          )}

          {/* ── 1. COLLAPSIBLE 8-WEEK TIMELINE SIDEBAR ── */}
          <aside
            style={{
              width: isMobile ? (sidebarOpen ? 'min(86vw, 300px)' : '0px') : (sidebarOpen ? '300px' : '0px'),
              minWidth: isMobile ? (sidebarOpen ? 'min(86vw, 300px)' : '0px') : (sidebarOpen ? '300px' : '0px'),
              background: 'rgba(10, 18, 26, 0.98)',
              borderRight: sidebarOpen ? '1px solid rgba(255,255,255,0.08)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transition: 'all 0.25s ease',
              overflow: 'hidden',
              position: isMobile ? 'fixed' : 'sticky',
              top: 0,
              left: 0,
              height: '100vh',
              zIndex: 50,
              boxShadow: isMobile && sidebarOpen ? '0 0 40px rgba(0, 0, 0, 0.9)' : 'none',
            }}
          >
            {sidebarOpen && (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
                {/* Sidebar Header with Circular Progress Gauge & Hub Alignment */}
                <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        onClick={() => setSelectedSkillId(null)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: '#22d3ee',
                          background: 'rgba(34,211,238,0.1)',
                          border: '1px solid rgba(34,211,238,0.25)',
                          borderRadius: '8px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '4px 7px',
                        }}
                        title="Switch to Track Directory"
                      >
                        <Grid size={13} />
                        <span>All Tracks</span>
                      </button>

                      <button
                        onClick={() => setViewMode('curriculum')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: '#38bdf8',
                          background: 'rgba(56,189,248,0.12)',
                          border: '1px solid rgba(56,189,248,0.3)',
                          borderRadius: '8px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '4px 7px',
                        }}
                        title="View 8-Week Curriculum Breakdown"
                      >
                        <Layers size={13} />
                        <span>Curriculum</span>
                      </button>
                    </div>

                    <button
                      onClick={() => setSidebarOpen(false)}
                      style={{
                        background: 'rgba(255,255,255,0.06)',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '4px',
                        color: 'rgba(244,239,228,0.6)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title="Collapse timeline sidebar"
                    >
                      <PanelLeftClose size={16} />
                    </button>
                  </div>

                  {/* Synchronized Circular Progress Ring & Title */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <div style={{ position: 'relative', width: '44px', height: '44px', flexShrink: 0 }}>
                      <svg width="44" height="44" viewBox="0 0 44 44" style={{ transform: 'rotate(-90deg)' }}>
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          fill="transparent"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="3.5"
                        />
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          fill="transparent"
                          stroke={trackProgressPercent === 100 ? '#4ade80' : '#22d3ee'}
                          strokeWidth="3.5"
                          strokeDasharray="113.1"
                          strokeDashoffset={113.1 - (113.1 * trackProgressPercent) / 100}
                          strokeLinecap="round"
                          style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
                        />
                      </svg>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          color: trackProgressPercent === 100 ? '#4ade80' : '#22d3ee',
                        }}
                      >
                        {trackProgressPercent}%
                      </div>
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span
                        style={{
                          display: 'inline-block',
                          fontSize: '0.65rem',
                          fontWeight: 800,
                          color: '#06d6a0',
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          marginBottom: '2px',
                        }}
                      >
                        {selectedSkill?.category || 'Vocational Track'}
                      </span>
                      <h2
                        style={{
                          margin: 0,
                          fontSize: '0.98rem',
                          fontWeight: 800,
                          color: '#f8fafc',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={selectedSkill?.title}
                      >
                        {selectedSkill?.title}
                      </h2>
                      <div style={{ fontSize: '0.7rem', color: 'rgba(244,239,228,0.5)', marginTop: '2px' }}>
                        {completedChaptersCount} of {availableWeeks.length} Modules Completed
                      </div>
                    </div>
                  </div>
                </div>

                {/* Timeline Weeks Navigation with Rich Progress Badges */}
                <div style={{ padding: '12px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 8px 4px' }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: 'rgba(244,239,228,0.45)', letterSpacing: '0.08em' }}>
                      Weekly Modules ({availableWeeks.length})
                    </span>
                    <span style={{ fontSize: '0.68rem', color: '#06d6a0', fontWeight: 700 }}>
                      {completedChaptersCount}/{availableWeeks.length} Done
                    </span>
                  </div>

                  {availableWeeks.map((wk) => {
                    const isActive = wk === selectedWeek
                    const ch = chapters.find((c) => c.week_number === wk)
                    const isDone = ch?.is_completed
                    const title = getWeekTitle(wk)
                    const checkedItems = ch?.checklist_items?.filter((i) => i.is_checked).length || 0
                    const totalItems = ch?.checklist_items?.length || 0

                    return (
                      <button
                        key={wk}
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedWeek(wk)
                          setViewMode('lesson-content')
                          setActiveTab('modules')
                          if (isMobile) setSidebarOpen(false)
                        }}
                        onTouchEnd={(e) => {
                          e.stopPropagation()
                          if (e.cancelable) e.preventDefault()
                          setSelectedWeek(wk)
                          setViewMode('lesson-content')
                          setActiveTab('modules')
                          if (isMobile) setSidebarOpen(false)
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: `1px solid ${
                            isActive
                              ? 'rgba(34,211,238,0.5)'
                              : isDone
                              ? 'rgba(34,197,94,0.3)'
                              : 'transparent'
                          }`,
                          background: isActive
                            ? 'rgba(34,211,238,0.12)'
                            : isDone
                            ? 'rgba(34,197,94,0.06)'
                            : 'rgba(255,255,255,0.02)',
                          color: isActive ? '#22d3ee' : isDone ? '#4ade80' : 'rgba(244,239,228,0.75)',
                          textAlign: 'left',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          width: '100%',
                          touchAction: 'manipulation',
                        }}
                      >
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '8px',
                            background: isActive
                              ? '#22d3ee'
                              : isDone
                              ? '#4ade80'
                              : 'rgba(255,255,255,0.08)',
                            color: isActive || isDone ? '#060d13' : '#f4efe4',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            flexShrink: 0,
                            marginTop: '1px',
                          }}
                        >
                          {isDone ? <Check size={14} strokeWidth={3} /> : wk}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                            <div style={{ fontSize: '0.78rem', fontWeight: isActive ? 800 : 600, color: isActive ? '#f8fafc' : 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              Week {wk}
                            </div>
                            {totalItems > 0 && (
                              <span style={{ fontSize: '0.64rem', color: checkedItems === totalItems ? '#4ade80' : 'rgba(244,239,228,0.45)', fontWeight: 700 }}>
                                {checkedItems}/{totalItems}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                            {title}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Persistent Offline PDF Handbook Card in Sidebar */}
                <div style={{ padding: '14px', borderTop: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <Download size={15} style={{ color: '#22d3ee' }} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f8fafc' }}>
                      Offline Practical PDF Handbook
                    </span>
                  </div>
                  <p style={{ margin: '0 0 10px', fontSize: '0.7rem', color: 'rgba(244,239,228,0.6)', lineHeight: 1.4 }}>
                    Lightweight offline guide for remote field study in Bayelsa &amp; riverine communities.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <button
                      onClick={() => handleDownloadPdf(false)}
                      disabled={pdfLoading}
                      style={{
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1px solid rgba(34,211,238,0.3)',
                        background: 'rgba(34,211,238,0.08)',
                        color: '#22d3ee',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: pdfLoading ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      {pdfLoading ? <Loader2 size={12} className="spin" /> : <FileText size={12} />}
                      <span>Week {selectedWeek} Guide (PDF)</span>
                    </button>
                    <button
                      onClick={() => handleDownloadPdf(true)}
                      disabled={pdfLoading}
                      style={{
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.04)',
                        color: '#f4efe4',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: pdfLoading ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <BookOpen size={12} />
                      <span>Full 8-Week Handbook (PDF)</span>
                    </button>
                    {pdfError && (
                      <span style={{ fontSize: '0.68rem', color: '#f87171', marginTop: '2px', display: 'block', textAlign: 'center' }}>
                        {pdfError}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </aside>

          {/* ── 2. MAIN CONTENT AREA WITH UNIFIED TABS ── */}
          <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            {/* Sticky Top Header with Sidebar Toggle & Track Info */}
            <div
              style={{
                position: 'sticky',
                top: 0,
                zIndex: 30,
                background: 'rgba(6, 13, 19, 0.96)',
                backdropFilter: 'blur(16px)',
                borderBottom: '1px solid rgba(244, 239, 228, 0.08)',
                padding: '10px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {!sidebarOpen && (
                  <button
                    onClick={() => setSidebarOpen(true)}
                    style={{
                      background: 'rgba(34,211,238,0.1)',
                      border: '1px solid rgba(34,211,238,0.3)',
                      borderRadius: '8px',
                      padding: '6px 10px',
                      color: '#22d3ee',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                    title="Open 8-week timeline sidebar"
                  >
                    <PanelLeftOpen size={16} />
                    <span>Timeline (Week {selectedWeek})</span>
                  </button>
                )}

                <Link
                  to="/dashboard"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: 'rgba(244,239,228,0.6)',
                    textDecoration: 'none',
                    fontSize: '0.78rem',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>Dashboard</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setViewMode('curriculum')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: '#38bdf8',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '6px 10px',
                    borderRadius: '8px',
                    background: 'rgba(56,189,248,0.1)',
                    border: '1px solid rgba(56,189,248,0.25)',
                    cursor: 'pointer',
                  }}
                  title="View 8-Week Modular Curriculum Breakdown"
                >
                  <Layers size={14} />
                  <span>Curriculum Breakdown</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: '#06d6a0',
                      background: 'rgba(6,214,160,0.12)',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      border: '1px solid rgba(6,214,160,0.3)',
                    }}
                  >
                    Week {selectedWeek} of {availableWeeks.length}
                  </span>
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>
                    {getWeekTitle(selectedWeek)}
                  </span>
                </div>
              </div>

              {/* Top Right Status & Action */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                    >
                      <RefreshCw size={10} className={isSyncing ? 'spin' : ''} />
                      <span>{pendingSyncCount}</span>
                    </button>
                  )}
                </div>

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
                    padding: '6px 12px',
                    borderRadius: '10px',
                    border: `1px solid ${activeChapter?.is_completed ? 'rgba(34,197,94,0.4)' : 'rgba(34,211,238,0.4)'}`,
                    background: activeChapter?.is_completed ? 'rgba(34,197,94,0.18)' : 'rgba(34,211,238,0.12)',
                    color: activeChapter?.is_completed ? '#4ade80' : '#22d3ee',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {activeChapter?.is_completed ? <CheckCircle2 size={15} /> : <CheckSquare size={15} />}
                  <span>{activeChapter?.is_completed ? 'Completed' : 'Mark Complete'}</span>
                </button>
              </div>
            </div>

            {/* ── UNIFIED TAB BAR (Modules & Text | Technical Schematics | Video Chapters | Checklists) ── */}
            <div
              className="no-scrollbar"
              style={{
                background: 'rgba(12, 22, 32, 0.95)',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                padding: '8px 14px',
                display: 'flex',
                gap: '8px',
                overflowX: 'auto',
                scrollbarWidth: 'none',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              <button
                onClick={() => setActiveTab('modules')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: activeTab === 'modules' ? '1px solid #22d3ee' : '1px solid transparent',
                  background: activeTab === 'modules' ? 'rgba(34,211,238,0.16)' : 'rgba(255,255,255,0.03)',
                  color: activeTab === 'modules' ? '#22d3ee' : 'rgba(244,239,228,0.7)',
                  fontSize: '0.84rem',
                  fontWeight: activeTab === 'modules' ? 800 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <BookOpen size={16} />
                <span>Modules &amp; Text</span>
              </button>

              <button
                onClick={() => setActiveTab('schematics')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: activeTab === 'schematics' ? '1px solid #38bdf8' : '1px solid transparent',
                  background: activeTab === 'schematics' ? 'rgba(56,189,248,0.16)' : 'rgba(255,255,255,0.03)',
                  color: activeTab === 'schematics' ? '#38bdf8' : 'rgba(244,239,228,0.7)',
                  fontSize: '0.84rem',
                  fontWeight: activeTab === 'schematics' ? 800 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <ImageIcon size={16} />
                <span>Technical Schematics</span>
                {diagramUrl && (
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#38bdf8' }} />
                )}
              </button>

              <button
                onClick={() => setActiveTab('video')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: activeTab === 'video' ? '1px solid #06d6a0' : '1px solid transparent',
                  background: activeTab === 'video' ? 'rgba(6,214,160,0.16)' : 'rgba(255,255,255,0.03)',
                  color: activeTab === 'video' ? '#06d6a0' : 'rgba(244,239,228,0.7)',
                  fontSize: '0.84rem',
                  fontWeight: activeTab === 'video' ? 800 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Video size={16} />
                <span>Video Chapters</span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    padding: '1px 6px',
                    borderRadius: '8px',
                    background: 'rgba(6,214,160,0.2)',
                    color: '#06d6a0',
                    fontWeight: 700,
                  }}
                >
                  HD
                </span>
              </button>

              <button
                onClick={() => setActiveTab('checklist')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: activeTab === 'checklist' ? '1px solid #4ade80' : '1px solid transparent',
                  background: activeTab === 'checklist' ? 'rgba(34,197,94,0.16)' : 'rgba(255,255,255,0.03)',
                  color: activeTab === 'checklist' ? '#4ade80' : 'rgba(244,239,228,0.7)',
                  fontSize: '0.84rem',
                  fontWeight: activeTab === 'checklist' ? 800 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <CheckSquare size={16} />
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
                onClick={() => setActiveTab('field_guide')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: activeTab === 'field_guide' ? '1px solid #fbbf24' : '1px solid transparent',
                  background: activeTab === 'field_guide' ? 'rgba(245,158,11,0.16)' : 'rgba(255,255,255,0.03)',
                  color: activeTab === 'field_guide' ? '#fbbf24' : 'rgba(244,239,228,0.7)',
                  fontSize: '0.84rem',
                  fontWeight: activeTab === 'field_guide' ? 800 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Compass size={16} />
                <span>Field Reference Card</span>
              </button>

              <button
                onClick={() => setActiveTab('ai_tutor')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: activeTab === 'ai_tutor' ? '1px solid #c084fc' : '1px solid transparent',
                  background: activeTab === 'ai_tutor' ? 'rgba(168,85,247,0.18)' : 'rgba(255,255,255,0.03)',
                  color: activeTab === 'ai_tutor' ? '#c084fc' : 'rgba(244,239,228,0.7)',
                  fontSize: '0.84rem',
                  fontWeight: activeTab === 'ai_tutor' ? 800 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Sparkles size={16} />
                <span>AI Diagnostics</span>
              </button>

              <button
                onClick={() => navigate(`/practical-workflow/${trackSlug}?week=${selectedWeek}`)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: '1px solid rgba(6, 214, 160, 0.4)',
                  background: 'rgba(6, 214, 160, 0.14)',
                  color: '#06d6a0',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Wrench size={16} />
                <span>Practical Workbench</span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    padding: '1px 6px',
                    borderRadius: '8px',
                    background: '#06d6a0',
                    color: '#042f2e',
                    fontWeight: 800,
                  }}
                >
                  Step-by-Step
                </span>
              </button>
            </div>

            {/* ── TAB PANES CONTAINER ── */}
            <div style={{ padding: '24px 20px 80px', maxWidth: '1080px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Track Status Banner */}
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: '14px',
                  background: trackSlug === 'modern-grooming'
                    ? 'linear-gradient(90deg, rgba(6,214,160,0.12) 0%, rgba(34,211,238,0.06) 100%)'
                    : 'linear-gradient(90deg, rgba(56,189,248,0.12) 0%, rgba(99,102,241,0.06) 100%)',
                  border: `1px solid ${trackSlug === 'modern-grooming' ? 'rgba(6,214,160,0.3)' : 'rgba(56,189,248,0.3)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Sparkles
                    size={20}
                    style={{ color: trackSlug === 'modern-grooming' ? '#06d6a0' : '#38bdf8', flexShrink: 0 }}
                  />
                  <div>
                    <span
                      style={{
                        fontSize: '0.84rem',
                        fontWeight: 800,
                        color: trackSlug === 'modern-grooming' ? '#06d6a0' : '#38bdf8',
                        display: 'block',
                      }}
                    >
                      {trackSlug === 'modern-grooming'
                        ? 'Featured 8-Week Masterclass Track • Complete Digital Curriculum Active'
                        : `${selectedSkill?.title ?? 'Vocational Track'} • Structured 8-Week Syllabus Active`}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'rgba(244,239,228,0.75)' }}>
                      {trackSlug === 'modern-grooming'
                        ? 'Full interactive multimedia lessons, video timestamps, tool calibrations, and clinical sanitation checklists.'
                        : 'Week-by-week learning objectives, workshop practical tasks, Standard Operating Procedures (SOP), and field guides.'}
                    </span>
                  </div>
                </div>

                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: trackSlug === 'modern-grooming' ? '#06d6a0' : '#38bdf8',
                    background: 'rgba(0,0,0,0.35)',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    border: `1px solid ${trackSlug === 'modern-grooming' ? 'rgba(6,214,160,0.35)' : 'rgba(56,189,248,0.35)'}`,
                  }}
                >
                  {trackSlug === 'modern-grooming' ? '8 / 8 Weeks Complete' : '8-Week Structured Syllabus'}
                </span>
              </div>
              {/* ── TAB 1: MODULES & TEXT (COMPREHENSIVE THEORY & STEP-BY-STEP) ── */}
              <div style={{ display: activeTab === 'modules' ? 'flex' : 'none', flexDirection: 'column', gap: '20px' }}>
                {/* Standard Operating Procedure (SOP) Callout */}
                {sopText && (
                  <div
                    style={{
                      padding: '16px 20px',
                      borderRadius: '14px',
                      background: 'linear-gradient(90deg, rgba(6,214,160,0.1) 0%, rgba(34,211,238,0.07) 100%)',
                      borderLeft: '4px solid #06d6a0',
                      borderTop: '1px solid rgba(6,214,160,0.25)',
                      borderRight: '1px solid rgba(6,214,160,0.12)',
                      borderBottom: '1px solid rgba(6,214,160,0.12)',
                      display: 'flex',
                      gap: '14px',
                      alignItems: 'flex-start',
                    }}
                  >
                    <ShieldAlert size={22} style={{ color: '#06d6a0', flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#06d6a0', letterSpacing: '0.08em', display: 'block', marginBottom: '4px' }}>
                        Standard Operating Procedure (SOP Standard)
                      </span>
                      <p style={{ margin: 0, fontSize: '0.92rem', color: '#f1f5f9', lineHeight: 1.6, fontWeight: 500 }}>
                        {sopText}
                      </p>
                    </div>
                  </div>
                )}

                {/* Core Learning Objectives Card */}
                {(roadmapWeek?.objectives || curriculumWeek?.objectives) && (
                  <div
                    style={{
                      padding: '20px',
                      borderRadius: '16px',
                      background: 'rgba(15, 23, 42, 0.75)',
                      border: '1px solid rgba(99,102,241,0.25)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                      <CheckCheck size={18} style={{ color: '#818cf8' }} />
                      <span style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.06em' }}>
                        Core Learning Objectives
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
                      {(roadmapWeek?.objectives || curriculumWeek?.objectives || []).map((obj, i) => (
                        <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                          <span style={{ color: '#818cf8', fontWeight: 800, fontSize: '0.88rem' }}>{i + 1}.</span>
                          <span style={{ fontSize: '0.88rem', color: 'rgba(244,239,228,0.88)', lineHeight: 1.55 }}>{obj}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Modular Study Content Reader or Structured Markdown */}
                {activeStudyModule ? (
                  <StudyContentReader
                    studyModule={activeStudyModule}
                    onOpenPractical={(w) => navigate(`/submit-practical?track=${trackSlug}&week=${w}`)}
                    onJumpToVideoTimestamp={(_seconds) => {
                      setActiveTab('video')
                    }}
                    renderMarkdownCustom={renderMarkdown}
                  />
                ) : readingMaterial ? (
                  <div
                    style={{
                      padding: '26px',
                      borderRadius: '16px',
                      background: 'rgba(12, 24, 34, 0.75)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      boxShadow: '0 6px 24px rgba(0,0,0,0.3)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <BookOpen size={18} style={{ color: '#22d3ee' }} />
                        <span style={{ fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>
                          Comprehensive Technical Study Guide &amp; Instructions
                        </span>
                      </div>
                      <button
                        onClick={() => setReadingExpanded((p) => !p)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#38bdf8',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {readingExpanded ? 'Collapse' : 'Expand'}
                      </button>
                    </div>

                    {readingExpanded && (
                      <div style={{ fontSize: '0.92rem', lineHeight: 1.7 }}>
                        {renderMarkdown(readingMaterial)}
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: '36px',
                      borderRadius: '16px',
                      background: 'rgba(12, 24, 34, 0.5)',
                      border: '1px dashed rgba(255,255,255,0.12)',
                      textAlign: 'center',
                      color: 'rgba(244,239,228,0.6)',
                    }}
                  >
                    <p style={{ margin: '0 0 12px', fontSize: '0.92rem' }}>
                      Module text for Week {selectedWeek} is loaded. Switch to Technical Schematics or Video Chapters above to explore interactive media.
                    </p>
                    <button
                      onClick={() => setActiveTab('schematics')}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '10px',
                        border: '1px solid rgba(56,189,248,0.4)',
                        background: 'rgba(56,189,248,0.12)',
                        color: '#38bdf8',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Inspect Technical Schematic
                    </button>
                  </div>
                )}

                {/* Practical Exercises */}
                {(roadmapWeek?.activities || curriculumWeek?.activities) && (
                  <div
                    style={{
                      padding: '20px',
                      borderRadius: '16px',
                      background: 'rgba(34,211,238,0.04)',
                      border: '1px solid rgba(34,211,238,0.18)',
                    }}
                  >
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#22d3ee', letterSpacing: '0.06em', display: 'block', marginBottom: '10px' }}>
                      Weekly Practical Exercises &amp; Tool Activities
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {(roadmapWeek?.activities || curriculumWeek?.activities || []).map((act, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                          <span style={{ color: '#22d3ee', fontWeight: 800, fontSize: '0.84rem', minWidth: '18px', marginTop: '2px' }}>
                            {idx + 1}.
                          </span>
                          <span style={{ fontSize: '0.88rem', color: 'rgba(244,239,228,0.88)', lineHeight: 1.5 }}>{act}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bayelsa & Niger Delta Industry Insight */}
                {(roadmapWeek?.bayelsa_insight || curriculum?.bayelsa_section?.tip) && (
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      padding: '18px 20px',
                      borderRadius: '16px',
                      background: 'rgba(242,137,37,0.08)',
                      border: '1px solid rgba(242,137,37,0.3)',
                    }}
                  >
                    <Lightbulb size={22} style={{ color: '#f28925', flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#f28925', letterSpacing: '0.06em', display: 'block', marginBottom: '4px' }}>
                        Bayelsa &amp; Niger Delta Industry Insight 🇳🇬
                      </span>
                      <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(242,137,37,0.95)', lineHeight: 1.6 }}>
                        {roadmapWeek?.bayelsa_insight ?? curriculum?.bayelsa_section?.tip}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* ── TAB 2: TECHNICAL SCHEMATICS & PROCESS BLUEPRINTS ── */}
              <div style={{ display: activeTab === 'schematics' ? 'flex' : 'none', flexDirection: 'column', gap: '20px' }}>
                {activeStudyModule?.equipmentDiagrams && activeStudyModule.equipmentDiagrams.length > 0 ? (
                  (() => {
                    const diagrams = activeStudyModule.equipmentDiagrams
                    const activeDiagram =
                      diagrams.find((d) => d.id === selectedModularDiagramId) || diagrams[0]

                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                        {/* Diagram Selector Pill Bar */}
                        {diagrams.length > 1 && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              overflowX: 'auto',
                              paddingBottom: '4px',
                              WebkitOverflowScrolling: 'touch',
                            }}
                          >
                            {diagrams.map((d, dIdx) => {
                              const isSelected = (activeDiagram?.id === d.id) || (!activeDiagram && dIdx === 0)
                              return (
                                <button
                                  key={d.id}
                                  onClick={() => setSelectedModularDiagramId(d.id)}
                                  style={{
                                    padding: '7px 14px',
                                    borderRadius: '8px',
                                    border: isSelected ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                                    background: isSelected ? 'rgba(56,189,248,0.2)' : 'rgba(15,23,42,0.6)',
                                    color: isSelected ? '#38bdf8' : '#94a3b8',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {dIdx + 1}. {d.title.split('&')[0].split(':')[0].trim()}
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {/* Active Schematic Display Card */}
                        <div
                          style={{
                            borderRadius: '16px',
                            overflow: 'hidden',
                            background: '#090d16',
                            border: '1px solid rgba(56,189,248,0.3)',
                            boxShadow: '0 10px 36px rgba(0,0,0,0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          <div
                            style={{
                              padding: '12px 18px',
                              background: 'rgba(15,23,42,0.95)',
                              borderBottom: '1px solid rgba(255,255,255,0.08)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '10px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Layers size={18} style={{ color: '#38bdf8' }} />
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#f8fafc' }}>
                                    {activeDiagram.title}
                                  </span>
                                  {activeDiagram.category && (
                                    <span
                                      style={{
                                        padding: '2px 8px',
                                        borderRadius: '6px',
                                        background: 'rgba(56,189,248,0.15)',
                                        color: '#38bdf8',
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        textTransform: 'uppercase',
                                      }}
                                    >
                                      {activeDiagram.category}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() => setDiagramExpanded((prev) => !prev)}
                              style={{
                                background: 'rgba(255,255,255,0.08)',
                                border: '1px solid rgba(255,255,255,0.12)',
                                borderRadius: '8px',
                                padding: '4px 10px',
                                color: '#cbd5e1',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                              }}
                            >
                              {diagramExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                              <span>{diagramExpanded ? 'Standard View' : 'Full Screen Zoom'}</span>
                            </button>
                          </div>

                          <div
                            style={{
                              padding: '20px',
                              display: 'flex',
                              justifyContent: 'center',
                              alignItems: 'center',
                              background: '#090d16',
                              minHeight: '380px',
                            }}
                          >
                            <img
                              src={activeDiagram.diagramUrl}
                              alt={activeDiagram.title}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                              style={{
                                width: '100%',
                                maxWidth: diagramExpanded ? '100%' : '840px',
                                height: 'auto',
                                maxHeight: diagramExpanded ? '80vh' : '520px',
                                objectFit: 'contain',
                                borderRadius: '10px',
                                display: 'block',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
                              }}
                            />
                          </div>

                          {activeDiagram.caption && (
                            <div
                              style={{
                                padding: '10px 18px',
                                background: 'rgba(15,23,42,0.9)',
                                borderTop: '1px solid rgba(255,255,255,0.06)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontSize: '0.82rem',
                                color: '#cbd5e1',
                              }}
                            >
                              <Info size={14} style={{ color: '#06d6a0', flexShrink: 0 }} />
                              <span>{activeDiagram.caption}</span>
                            </div>
                          )}
                        </div>

                        {/* Annotations Grid */}
                        {activeDiagram.annotations && activeDiagram.annotations.length > 0 && (
                          <div
                            style={{
                              padding: '20px',
                              borderRadius: '16px',
                              background: 'rgba(15, 23, 42, 0.75)',
                              border: '1px solid rgba(56, 189, 248, 0.2)',
                            }}
                          >
                            <h4 style={{ margin: '0 0 12px', fontSize: '0.92rem', fontWeight: 800, color: '#f8fafc' }}>
                              Schematic Components &amp; Quality Checkpoints
                            </h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
                              {activeDiagram.annotations.map((ann, aIdx) => (
                                <div
                                  key={aIdx}
                                  style={{
                                    padding: '10px 14px',
                                    borderRadius: '10px',
                                    background: 'rgba(0,0,0,0.25)',
                                    border: '1px solid rgba(255,255,255,0.06)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '4px',
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                    <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#38bdf8' }}>
                                      {ann.label}
                                    </span>
                                    {ann.badge && (
                                      <span
                                        style={{
                                          padding: '1px 6px',
                                          borderRadius: '4px',
                                          background: 'rgba(6,214,160,0.15)',
                                          color: '#06d6a0',
                                          fontSize: '0.68rem',
                                          fontWeight: 700,
                                        }}
                                      >
                                        {ann.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                                    {ann.description}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })()
                ) : (
                  <div
                    style={{
                      borderRadius: '16px',
                      overflow: 'hidden',
                      background: '#090d16',
                      border: '1px solid rgba(56,189,248,0.3)',
                      boxShadow: '0 10px 36px rgba(0,0,0,0.5)',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      style={{
                        padding: '12px 18px',
                        background: 'rgba(15,23,42,0.95)',
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Wrench size={18} style={{ color: '#38bdf8' }} />
                        <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#f8fafc' }}>
                          Week {selectedWeek} Process Blueprint &amp; Technical Diagram
                        </span>
                      </div>
                      <button
                        onClick={() => setDiagramExpanded((prev) => !prev)}
                        style={{
                          background: 'rgba(255,255,255,0.08)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          padding: '4px 10px',
                          color: '#cbd5e1',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        {diagramExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                        <span>{diagramExpanded ? 'Standard View' : 'Full Screen Zoom'}</span>
                      </button>
                    </div>

                    <div
                      style={{
                        padding: '20px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        background: '#090d16',
                        minHeight: '380px',
                      }}
                    >
                      {diagramUrl ? (
                        <img
                          src={diagramUrl}
                          alt={`Technical diagram for Week ${selectedWeek}`}
                          style={{
                            width: '100%',
                            maxWidth: diagramExpanded ? '100%' : '840px',
                            height: 'auto',
                            borderRadius: '10px',
                            display: 'block',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
                          }}
                        />
                      ) : (
                        <div style={{ textAlign: 'center', color: 'rgba(244,239,228,0.5)', padding: '40px' }}>
                          <ImageIcon size={40} style={{ opacity: 0.3, margin: '0 auto 10px', display: 'block' }} />
                          <span>Schematic illustration is active for in-person workshop demonstrations.</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Technical Notes & Safety Rules */}
                <div
                  style={{
                    padding: '20px',
                    borderRadius: '16px',
                    background: 'rgba(15, 23, 42, 0.7)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc' }}>
                    Diagram Methodology &amp; Quality Checkpoints
                  </h4>
                  <p style={{ margin: '0 0 12px', fontSize: '0.88rem', color: 'rgba(244,239,228,0.8)', lineHeight: 1.6 }}>
                    Review each numbered step on the schematic above before initiating practical tool operations. Follow calibrated tolerances to ensure compliance with professional workshop standards.
                  </p>
                  <button
                    onClick={() => setActiveTab('video')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '10px',
                      border: '1px solid rgba(6,214,160,0.35)',
                      background: 'rgba(6,214,160,0.12)',
                      color: '#06d6a0',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <PlayCircle size={15} />
                    <span>Watch Synchronous Video Demonstration</span>
                  </button>
                </div>
              </div>

              {/* ── TAB 3: VIDEO CHAPTERS & SYNCHRONOUS DEMONSTRATIONS ── */}
              <div style={{ display: activeTab === 'video' ? 'flex' : 'none', flexDirection: 'column', gap: '20px' }}>
                <div
                  style={{
                    borderRadius: '16px',
                    overflow: 'hidden',
                    background: '#000',
                    border: '1px solid rgba(6,214,160,0.3)',
                    boxShadow: '0 10px 36px rgba(0,0,0,0.5)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      padding: '12px 18px',
                      background: 'rgba(15,23,42,0.95)',
                      borderBottom: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <PlayCircle size={18} style={{ color: '#06d6a0' }} />
                      <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#f8fafc' }}>
                        Week {selectedWeek} Video Demonstration &amp; Chapters
                      </span>
                    </div>
                    <span style={{ fontSize: '0.74rem', color: '#06d6a0', fontWeight: 700, background: 'rgba(6,214,160,0.15)', padding: '3px 8px', borderRadius: '6px' }}>
                      Synchronized Player
                    </span>
                  </div>

                  <div style={{ background: '#05090e', minHeight: '360px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {chaptersLoading ? (
                      <div style={{ padding: '60px 20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'rgba(244,239,228,0.5)' }}>
                        <Loader2 size={20} className="spin" />
                        <span style={{ fontSize: '0.85rem' }}>Loading video chapter…</span>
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
                      <div style={{ padding: '50px 20px', textAlign: 'center', color: 'rgba(244,239,228,0.45)' }}>
                        <PlayCircle size={40} style={{ opacity: 0.35, margin: '0 auto 10px', display: 'block' }} />
                        <span style={{ fontSize: '0.88rem' }}>
                          Video demonstration active for in-person masterclass sessions.
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Video Transcript & Chapters Navigator */}
                {activeChapter?.transcript && (
                  <div
                    style={{
                      padding: '20px',
                      borderRadius: '16px',
                      background: 'rgba(15, 23, 42, 0.7)',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc' }}>
                      Lesson Transcript &amp; Instruction Audio
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {Array.isArray(activeChapter.transcript) ? (
                        activeChapter.transcript.map((seg, idx) => {
                          const timeSec = (seg as unknown as { startSec?: number; start?: number }).startSec ?? (seg as unknown as { startSec?: number; start?: number }).start ?? 0
                          return (
                            <div key={idx} style={{ display: 'flex', gap: '10px', fontSize: '0.86rem', color: 'rgba(244,239,228,0.85)', lineHeight: 1.5 }}>
                              <span style={{ color: '#22d3ee', fontWeight: 700, minWidth: '45px', flexShrink: 0 }}>
                                {Math.floor(timeSec / 60)}:{String(Math.floor(timeSec % 60)).padStart(2, '0')}
                              </span>
                              <span>{seg.text}</span>
                            </div>
                          )
                        })
                      ) : (
                        <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(244,239,228,0.85)', lineHeight: 1.6 }}>
                          {String(activeChapter.transcript)}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* ── TAB 4: WORKSHOP CHECKLIST ── */}
              {activeTab === 'checklist' && (
                <div
                  style={{
                    padding: '24px',
                    borderRadius: '16px',
                    background: 'rgba(12, 24, 34, 0.75)',
                    border: '1px solid rgba(34,197,94,0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#4ade80' }}>
                        Hands-On Quality Verification
                      </span>
                      <h3 style={{ margin: '2px 0 0', fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc' }}>
                        Week {selectedWeek} Practical Workshop Task Checklist
                      </h3>
                    </div>
                    <span style={{ fontSize: '0.84rem', color: '#4ade80', fontWeight: 700, background: 'rgba(34,197,94,0.12)', padding: '4px 12px', borderRadius: '12px' }}>
                      {activeChapter?.checklist_items?.filter((c) => c.is_checked).length || 0} /{' '}
                      {activeChapter?.checklist_items?.length || 0} Verified
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.55 }}>
                    Execute each hands-on step in your workshop and check the item below. Your progress saves instantly to your device and syncs automatically when online.
                  </p>

                  {activeChapter && activeChapter.checklist_items && activeChapter.checklist_items.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                      {activeChapter.checklist_items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => handleToggleChecklist(item)}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '14px',
                            padding: '14px 16px',
                            borderRadius: '12px',
                            border: `1px solid ${item.is_checked ? 'rgba(34,197,94,0.45)' : 'rgba(255,255,255,0.08)'}`,
                            background: item.is_checked ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.02)',
                            textAlign: 'left',
                            cursor: 'pointer',
                            width: '100%',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          <div
                            style={{
                              width: '22px',
                              height: '22px',
                              borderRadius: '6px',
                              border: `2px solid ${item.is_checked ? '#4ade80' : 'rgba(244,239,228,0.3)'}`,
                              background: item.is_checked ? '#4ade80' : 'transparent',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: '2px',
                            }}
                          >
                            {item.is_checked && <Check size={14} color="#060d13" strokeWidth={3.5} />}
                          </div>
                          <span
                            style={{
                              fontSize: '0.92rem',
                              color: item.is_checked ? 'rgba(244,239,228,0.95)' : 'rgba(244,239,228,0.8)',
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
                    <div style={{ textAlign: 'center', padding: '32px', color: 'rgba(244,239,228,0.4)', fontSize: '0.86rem' }}>
                      Checklist items for Week {selectedWeek} will appear here.
                    </div>
                  )}
                </div>
              )}

              {/* ── TAB 5: FIELD REFERENCE CARD ── */}
              {activeTab === 'field_guide' && (
                <div
                  style={{
                    padding: '24px',
                    borderRadius: '16px',
                    background: 'rgba(12, 24, 34, 0.75)',
                    border: '1px solid rgba(245,158,11,0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#fbbf24' }}>
                        On-The-Job Field Quick Reference
                      </span>
                      <h3 style={{ margin: '2px 0 4px', fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc' }}>
                        {fieldGuide?.title ?? `${selectedSkill?.title ?? 'Trade'} Field Reference Card`}
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.86rem', color: 'rgba(244,239,228,0.7)' }}>
                        {fieldGuide?.description ?? 'Actionable safety and execution checklist for on-site workshop operations.'}
                      </p>
                    </div>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#fbbf24',
                        background: 'rgba(245,158,11,0.12)',
                        padding: '4px 10px',
                        borderRadius: '8px',
                        border: '1px solid rgba(245,158,11,0.3)',
                      }}
                    >
                      Offline Ready
                    </span>
                  </div>

                  {fieldGuide && fieldGuide.steps && fieldGuide.steps.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                      {fieldGuide.steps.map((step, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '12px',
                            background: 'rgba(255,255,255,0.03)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '12px',
                          }}
                        >
                          <div
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              background: 'rgba(245,158,11,0.15)',
                              border: '1px solid rgba(245,158,11,0.4)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#fbbf24',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              flexShrink: 0,
                              marginTop: '1px',
                            }}
                          >
                            {idx + 1}
                          </div>
                          <span style={{ fontSize: '0.9rem', color: '#f4efe4', lineHeight: 1.55 }}>
                            {step}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '30px', color: 'rgba(244,239,228,0.5)' }}>
                      Loading field reference card…
                    </div>
                  )}
                </div>
              )}

              {/* ── TAB 6: AI DIAGNOSTICS & TROUBLESHOOTER ── */}
              {activeTab === 'ai_tutor' && (
                <div
                  style={{
                    padding: '24px',
                    borderRadius: '16px',
                    background: 'linear-gradient(180deg, rgba(168,85,247,0.08) 0%, rgba(12,24,34,0.85) 100%)',
                    border: '1px solid rgba(168,85,247,0.3)',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Sparkles size={20} style={{ color: '#c084fc' }} />
                      <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#f8fafc' }}>
                        Gemini AI Vocational Assistant &amp; Diagnostic Engine
                      </h3>
                    </div>

                    <div style={{ display: 'flex', background: 'rgba(0,0,0,0.4)', borderRadius: '10px', padding: '2px', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <button
                        onClick={() => setAiTutor((p) => ({ ...p, mode: 'general' }))}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          background: aiTutor.mode === 'general' ? '#9333ea' : 'transparent',
                          color: aiTutor.mode === 'general' ? '#fff' : 'rgba(244,239,228,0.6)',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Theory &amp; Prep
                      </button>
                      <button
                        onClick={() => setAiTutor((p) => ({ ...p, mode: 'troubleshoot' }))}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          background: aiTutor.mode === 'troubleshoot' ? '#f59e0b' : 'transparent',
                          color: aiTutor.mode === 'troubleshoot' ? '#000' : 'rgba(244,239,228,0.6)',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Troubleshoot Fault
                      </button>
                    </div>
                  </div>

                  {/* Preset Symptom Pills */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => {
                        const q = `Why is equipment overheating or making vibration noise during ${activeChapter?.title || 'this task'}?`
                        setAiTutor((p) => ({ ...p, question: q, mode: 'troubleshoot' }))
                        handleAskAiTutor(q, 'troubleshoot')
                      }}
                      style={{
                        fontSize: '0.74rem',
                        padding: '5px 12px',
                        borderRadius: '16px',
                        border: '1px solid rgba(245,158,11,0.3)',
                        background: 'rgba(245,158,11,0.08)',
                        color: '#fbbf24',
                        cursor: 'pointer',
                      }}
                    >
                      ⚙️ Overheating &amp; Vibration Noise
                    </button>
                    <button
                      onClick={() => {
                        const q = `What are the most common beginner defects and errors in ${activeChapter?.title || 'this module'}?`
                        setAiTutor((p) => ({ ...p, question: q, mode: 'troubleshoot' }))
                        handleAskAiTutor(q, 'troubleshoot')
                      }}
                      style={{
                        fontSize: '0.74rem',
                        padding: '5px 12px',
                        borderRadius: '16px',
                        border: '1px solid rgba(168,85,247,0.3)',
                        background: 'rgba(168,85,247,0.08)',
                        color: '#e9d5ff',
                        cursor: 'pointer',
                      }}
                    >
                      💡 Defect Root Cause Fixes
                    </button>
                    <button
                      onClick={() => {
                        const q = `What exact tools, PPE, and tolerances are required for ${activeChapter?.title || 'this week'}?`
                        setAiTutor((p) => ({ ...p, question: q, mode: 'general' }))
                        handleAskAiTutor(q, 'general')
                      }}
                      style={{
                        fontSize: '0.74rem',
                        padding: '5px 12px',
                        borderRadius: '16px',
                        border: '1px solid rgba(34,211,238,0.3)',
                        background: 'rgba(34,211,238,0.08)',
                        color: '#38bdf8',
                        cursor: 'pointer',
                      }}
                    >
                      🔧 Tools, PPE &amp; Setup
                    </button>
                  </div>

                  {/* Input Row */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      placeholder={
                        aiTutor.mode === 'troubleshoot'
                          ? 'Describe equipment symptom or error (e.g. clipper pulling hair, arc blow in welding, uneven stitch)...'
                          : `Ask anything about ${activeChapter?.title || 'trade techniques'}...`
                      }
                      value={aiTutor.question}
                      onChange={(e) => setAiTutor((p) => ({ ...p, question: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAskAiTutor()
                      }}
                      disabled={aiTutor.loading}
                      style={{
                        flex: 1,
                        padding: '11px 16px',
                        borderRadius: '12px',
                        border: '1px solid rgba(255,255,255,0.15)',
                        background: 'rgba(0,0,0,0.5)',
                        color: '#f4efe4',
                        fontSize: '0.88rem',
                        outline: 'none',
                      }}
                    />
                    <button
                      onClick={() => handleAskAiTutor()}
                      disabled={aiTutor.loading || !aiTutor.question.trim()}
                      style={{
                        padding: '11px 20px',
                        borderRadius: '12px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
                        color: '#fff',
                        fontSize: '0.88rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: aiTutor.loading ? 'wait' : 'pointer',
                        opacity: aiTutor.loading || !aiTutor.question.trim() ? 0.5 : 1,
                      }}
                    >
                      {aiTutor.loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
                      <span>Ask AI</span>
                    </button>
                  </div>

                  {aiTutor.error && (
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#fca5a5' }}>
                      {aiTutor.error}
                    </p>
                  )}

                  {/* AI Tutor Response Card */}
                  {aiTutor.answer && (
                    <div
                      style={{
                        padding: '18px',
                        borderRadius: '14px',
                        background: 'rgba(8,17,24,0.92)',
                        border: '1px solid rgba(168,85,247,0.25)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                      }}
                    >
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
                          <AlertTriangle size={16} style={{ color: '#fbbf24', flexShrink: 0 }} />
                          <span style={{ fontSize: '0.84rem', color: '#fbbf24', fontWeight: 700 }}>
                            Probable Root Cause: {aiTutor.rootCause}
                          </span>
                        </div>
                      )}

                      <div>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#c084fc', display: 'block', marginBottom: '4px' }}>
                          Master Instructor Explanation
                        </span>
                        <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(244,239,228,0.92)', lineHeight: 1.6 }}>
                          {aiTutor.answer}
                        </p>
                      </div>

                      {aiTutor.diagnosticSteps && aiTutor.diagnosticSteps.length > 0 && (
                        <div
                          style={{
                            padding: '12px 14px',
                            borderRadius: '10px',
                            background: 'rgba(34,211,238,0.06)',
                            border: '1px solid rgba(34,211,238,0.18)',
                          }}
                        >
                          <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#22d3ee', display: 'block', marginBottom: '6px' }}>
                            Step-by-Step Diagnostic &amp; Repair Procedure
                          </span>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {aiTutor.diagnosticSteps.map((step, idx) => (
                              <div key={idx} style={{ display: 'flex', gap: '8px', fontSize: '0.84rem', color: 'rgba(244,239,228,0.85)', lineHeight: 1.45 }}>
                                <span style={{ color: '#22d3ee', fontWeight: 800 }}>•</span>
                                <span>{step}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {aiTutor.practicalTips && aiTutor.practicalTips.length > 0 && (
                        <div
                          style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            background: 'rgba(34,197,94,0.06)',
                            border: '1px solid rgba(34,197,94,0.2)',
                          }}
                        >
                          <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#4ade80', display: 'block', marginBottom: '6px' }}>
                            Field-Tested Pro Tips
                          </span>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {aiTutor.practicalTips.map((tip, idx) => (
                              <div key={idx} style={{ display: 'flex', gap: '6px', fontSize: '0.82rem', color: 'rgba(244,239,228,0.88)' }}>
                                <CheckCircle2 size={14} style={{ color: '#4ade80', flexShrink: 0, marginTop: '2px' }} />
                                <span>{tip}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── LMS STEP-BY-STEP PROGRESSION FOOTER BAR ── */}
              <div
                style={{
                  marginTop: '40px',
                  padding: '20px 24px',
                  borderRadius: '16px',
                  background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.85) 0%, rgba(10, 15, 29, 0.95) 100%)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '16px',
                }}
              >
                {/* Previous Lesson Navigation */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedWeek((prev) => Math.max(1, prev - 1))
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  onTouchEnd={(e) => {
                    e.stopPropagation()
                    if (e.cancelable) e.preventDefault()
                    setSelectedWeek((prev) => Math.max(1, prev - 1))
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  disabled={selectedWeek <= 1}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 20px',
                    borderRadius: '12px',
                    background: selectedWeek <= 1 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.06)',
                    border: `1px solid ${selectedWeek <= 1 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.14)'}`,
                    color: selectedWeek <= 1 ? 'rgba(244,239,228,0.3)' : '#f8fafc',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    cursor: selectedWeek <= 1 ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                    touchAction: 'manipulation',
                  }}
                >
                  <ArrowLeft size={16} />
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 800 }}>Previous Lesson</div>
                    {selectedWeek > 1 && (
                      <div style={{ fontSize: '0.68rem', color: 'rgba(244,239,228,0.5)' }}>
                         Week {selectedWeek - 1}
                      </div>
                    )}
                  </div>
                </button>

                {/* Center Progression Dots & Practical Trigger */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {availableWeeks.map((wk) => {
                      const isActive = wk === selectedWeek
                      const ch = chapters.find((c) => c.week_number === wk)
                      const isDone = ch?.is_completed
                      return (
                        <button
                          key={wk}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedWeek(wk)
                            setViewMode('lesson-content')
                            setActiveTab('modules')
                            if (isMobile) setSidebarOpen(false)
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                          onTouchEnd={(e) => {
                            e.stopPropagation()
                            if (e.cancelable) e.preventDefault()
                            setSelectedWeek(wk)
                            setViewMode('lesson-content')
                            setActiveTab('modules')
                            if (isMobile) setSidebarOpen(false)
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                          title={`Jump to Week ${wk}: ${getWeekTitle(wk)}`}
                          style={{
                            width: isActive ? '32px' : '26px',
                            height: '26px',
                            borderRadius: '8px',
                            background: isActive
                              ? '#22d3ee'
                              : isDone
                              ? 'rgba(34,197,94,0.35)'
                              : 'rgba(255,255,255,0.08)',
                            color: isActive ? '#06d6a0' : isDone ? '#4ade80' : 'rgba(244,239,228,0.7)',
                            border: `1px solid ${
                              isActive
                                ? '#22d3ee'
                                : isDone
                                ? 'rgba(34,197,94,0.5)'
                                : 'rgba(255,255,255,0.08)'
                            }`,
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.15s ease',
                            touchAction: 'manipulation',
                          }}
                        >
                          {isDone ? <Check size={12} strokeWidth={3} /> : wk}
                        </button>
                      )
                    })}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setViewMode('curriculum')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      onTouchEnd={(e) => {
                        e.stopPropagation()
                        if (e.cancelable) e.preventDefault()
                        setViewMode('curriculum')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 16px',
                        borderRadius: '10px',
                        background: 'rgba(56,189,248,0.12)',
                        border: '1px solid rgba(56,189,248,0.3)',
                        color: '#38bdf8',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        touchAction: 'manipulation',
                      }}
                    >
                      <Layers size={13} />
                      <span>8-Week Curriculum Breakdown</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        navigate(`/practical-workflow/${trackSlug}?week=${selectedWeek}`)
                      }}
                      onTouchEnd={(e) => {
                        e.stopPropagation()
                        if (e.cancelable) e.preventDefault()
                        navigate(`/practical-workflow/${trackSlug}?week=${selectedWeek}`)
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 16px',
                        borderRadius: '10px',
                        background: 'rgba(6,214,160,0.15)',
                        border: '1px solid rgba(6,214,160,0.35)',
                        color: '#06d6a0',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        touchAction: 'manipulation',
                      }}
                    >
                      <Wrench size={13} />
                      <span>Launch Week {selectedWeek} Practical Workbench</span>
                    </button>
                  </div>
                </div>

                {/* Next Lesson Navigation */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    if (selectedWeek < availableWeeks.length) {
                      setSelectedWeek((prev) => prev + 1)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    } else if (trackProgressPercent === 100) {
                      setShowCelebrationModal(true)
                    }
                  }}
                  onTouchEnd={(e) => {
                    e.stopPropagation()
                    if (e.cancelable) e.preventDefault()
                    if (selectedWeek < availableWeeks.length) {
                      setSelectedWeek((prev) => prev + 1)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    } else if (trackProgressPercent === 100) {
                      setShowCelebrationModal(true)
                    }
                  }}
                  disabled={selectedWeek >= availableWeeks.length && trackProgressPercent < 100}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 20px',
                    borderRadius: '12px',
                    background:
                      selectedWeek >= availableWeeks.length
                        ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                        : 'rgba(34,211,238,0.15)',
                    border: `1px solid ${
                      selectedWeek >= availableWeeks.length
                        ? 'rgba(245,158,11,0.5)'
                        : 'rgba(34,211,238,0.35)'
                    }`,
                    color: selectedWeek >= availableWeeks.length ? '#000000' : '#22d3ee',
                    fontSize: '0.86rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    touchAction: 'manipulation',
                  }}
                >
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                      {selectedWeek >= availableWeeks.length
                        ? 'Review Certificate'
                        : 'Next Lesson'}
                    </div>
                    {selectedWeek < availableWeeks.length && (
                      <div style={{ fontSize: '0.68rem', color: 'rgba(244,239,228,0.7)' }}>
                        Week {selectedWeek + 1}
                      </div>
                    )}
                  </div>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </main>
        </div>
      )}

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
              padding: '26px',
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
              <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc' }}>
                Track Completed! 🎉
              </h3>
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#fbbf24' }}>
                Congratulations! You have mastered 100% of the curriculum for {selectedSkill?.title}.
              </p>
            </div>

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
              <p style={{ margin: '2px 0', fontSize: '1.15rem', fontWeight: 800, color: '#22d3ee' }}>
                {selectedSkill?.title}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '0.78rem', color: 'rgba(244,239,228,0.6)' }}>
                <span>Certificate ID: <strong style={{ color: '#fff' }}>{celebrationCert.cert_id}</strong></span>
                <span>Score: <strong style={{ color: '#4ade80' }}>100% (Mastery)</strong></span>
              </div>
            </div>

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
                  fontWeight: 800,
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
