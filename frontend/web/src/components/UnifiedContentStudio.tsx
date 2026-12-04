import React, { useState, useEffect, useRef } from 'react'
import type { FormEvent, ChangeEvent, DragEvent } from 'react'
import axios from 'axios'
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Film,
  Play,
  Trash2,
  RefreshCw,
  Plus,
  BookOpen,
  Clock,
  ChevronDown,
  Sparkles,
  Link2,
  FileText,
  ListChecks,
  X,
  FolderPlus,
  CheckSquare,
  HelpCircle,
  Copy,
  Check,
} from 'lucide-react'
import { BASE_URL, API_ORIGIN } from '../api/config'
import { getStoredToken } from '../lib/auth'
import {
  resolveVideoSource,
  resolvePlayableMediaUrl,
  isYouTubeResolvedSource,
  UNIVERSAL_IFRAME_ALLOW,
  type VideoSourceProvider,
} from '../lib/videoSource'
import {
  validateVideoFile,
  sanitizeVideoFileForFormData,
  formatFileSizeMb,
  formatUploadError,
  VIDEO_UPLOAD_TIMEOUT_MS,
  MAX_VIDEO_UPLOAD_MB,
} from '../lib/videoUpload'
import type { QuizQuestion } from '../data/quizzes/trackQuizzes'
import {
  FIREBASE_CONFIG,
  INITIAL_VOCATIONAL_VIDEO_PACKAGES,
  generateVocationalProductionPackage,
  buildCuratedWeekProductionPackage,
  buildWeekQuizQuestions,
  formatLeaddeVoiceoverScript,
  resolveCurriculumWeekSpec,
  type VocationalProductionPackage,
} from '../lib/firebase'

export interface VocationalTrackMeta {
  id: number
  slug: string
  title: string
  category: string
  total_weeks: number
  total_chapters: number
  weeks_with_videos: number[]
  bayelsa_focus?: boolean
}

export interface ChapterVideoItem {
  id: number
  vocational_skill_id: number
  week_number: number
  title: string
  video_url: string
  stream_url?: string
  youtube_url?: string
  embed_url?: string
  thumbnail_url?: string
  duration_seconds?: number
  order_index?: number
  sop?: string
  reading_material?: string
  quiz_questions?: QuizQuestion[]
  quiz_json?: QuizQuestion[]
  checklist_items?: Array<{ id: number; text: string; order_index: number }>
  created_at?: string
}

export interface VideoQueueEntry {
  id: string
  sourceType: 'file' | 'url'
  file: File | null
  videoUrl: string
  partTitle: string
}

function getProviderBadgeClasses(provider?: VideoSourceProvider): string {
  switch (provider) {
    case 'Synthesia':
      return 'text-violet-300 bg-violet-500/15 border border-violet-500/35'
    case 'YouTube':
      return 'text-red-300 bg-red-500/15 border border-red-500/35'
    case 'Vimeo':
      return 'text-sky-300 bg-sky-500/15 border border-sky-500/35'
    case 'Loom':
      return 'text-indigo-300 bg-indigo-500/15 border border-indigo-500/35'
    case 'Google Drive':
      return 'text-amber-300 bg-amber-500/15 border border-amber-500/35'
    case 'MP4':
    case 'WebM':
    case 'OGG':
    case 'MOV':
    case 'HLS':
    case 'Direct Video':
      return 'text-emerald-300 bg-emerald-500/15 border border-emerald-500/35'
    default:
      return 'text-cyan-300 bg-cyan-500/15 border border-cyan-500/35'
  }
}

  const DEFAULT_TRACKS: VocationalTrackMeta[] = [
  { id: 1, slug: 'barbing', title: 'Barbing & Modern Grooming', category: 'Personal Services', total_weeks: 8, total_chapters: 0, weeks_with_videos: [1] },
  { id: 2, slug: 'catering', title: 'Catering & Culinary Arts', category: 'Hospitality', total_weeks: 8, total_chapters: 0, weeks_with_videos: [] },
  { id: 3, slug: 'hairdressing', title: 'Hairdressing & Cosmetology', category: 'Personal Services', total_weeks: 8, total_chapters: 0, weeks_with_videos: [] },
  { id: 4, slug: 'tailoring', title: 'Fashion Design & Tailoring', category: 'Creative', total_weeks: 8, total_chapters: 0, weeks_with_videos: [] },
  { id: 5, slug: 'solar', title: 'Solar Energy Installation', category: 'Energy', total_weeks: 8, total_chapters: 0, weeks_with_videos: [] },
  { id: 6, slug: 'marine-engine', title: 'Marine Engine Maintenance', category: 'Technical', total_weeks: 8, total_chapters: 0, weeks_with_videos: [] },
  { id: 7, slug: 'aquaculture', title: 'Aquaculture & Fish Farming', category: 'Agriculture', total_weeks: 8, total_chapters: 0, weeks_with_videos: [] },
  { id: 8, slug: 'welding', title: 'Welding & Fabrication', category: 'Technical', total_weeks: 8, total_chapters: 0, weeks_with_videos: [] },
  { id: 9, slug: 'plumbing', title: 'Plumbing & Pipefitting', category: 'Technical', total_weeks: 8, total_chapters: 0, weeks_with_videos: [] },
]

function createEmptyVideoRow(index: number, defaultTitle = ''): VideoQueueEntry {
  return {
    id: `vid-row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    sourceType: 'file',
    file: null,
    videoUrl: '',
    partTitle: defaultTitle,
  }
}

/**
 * Strips any legacy Naira pricing figures (₦...), pricing headers, and raw Markdown
 * symbols (##, ###, **, >) so Studio notes, form fields, and preview cards render
 * clean, readable technical text.
 */
function sanitizeStudioText(raw?: string | null): string {
  if (!raw) return ''
  const cleaned = raw
    .replace(
      /In Yenagoa\s*\([^)]*\),?\s*salons displaying visible hospital-grade sanitation command\s*₦[\d,]+(?:\s*[–-]\s*₦?[\d,]+)?\s*per executive haircut\.?/gi,
      'Consistent 10-minute Barbicide immersion, 0.2mm blade clearance calibration, and dry corrosion-free tool storage protect client scalp health and preserve clipper motor longevity in humid coastal workshops.'
    )
    .replace(/BAYELSA\s+REGIONAL\s+ENTERPRISE\s*&\s*PRICING\s+NOTE\s*:/gi, 'TECHNICAL CRAFTSMANSHIP & HYGIENE NOTE:')
    .replace(/\[Bayelsa\s+Market\s*&\s*Pricing\s+Note\]/gi, '[Technical Craftsmanship & Hygiene Note]')
    .replace(/[^.!?\n]*₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?[^.!?\n]*[.!?]?/gi, '')
    .replace(/₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?/g, '')

  const lines = cleaned.split('\n').map((line) => {
    const s = line.trim()
    if (!s) return ''
    return s
      .replace(/^#{1,6}\s*/, '')
      .replace(/^>\s*/, '')
      .replace(/^\s*[-*]\s+\*\*([^*]+)\*\*/, '• $1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
  })

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

/**
 * Deduplicates stacked "— Video 2 — Video 2" / "— Video 3" suffixes and repeated
 * "Week N: Week N:" prefixes on module and preview card titles.
 */
function sanitizeStudioLessonTitle(
  rawTitle?: string | null,
  weekNum = 1,
  trackSlug = 'barbing'
): string {
  let cleaned = (rawTitle || '')
    .replace(/^(?:Week\s+\d+\s*[:\-–—•]\s*)+/i, '')
    .replace(/(\s*[—–-]\s*(?:Video|Part)\s*\d+)+$/i, '')
    .trim()

  const isBarbing = trackSlug.toLowerCase().includes('barb') || trackSlug.toLowerCase().includes('groom')
  if (isBarbing && Number(weekNum) === 1) {
    if (
      !cleaned ||
      cleaned.toLowerCase().includes('barbicide') ||
      cleaned.toLowerCase().includes('clipper sanitation') ||
      cleaned.toLowerCase().includes('sanitation, sterilization')
    ) {
      cleaned = 'Hospital-Grade Clipper Sanitation, Zero-Gap Calibration & Bald Fade Foundations'
    }
  } else if (isBarbing && Number(weekNum) === 2) {
    if (
      !cleaned ||
      cleaned.toLowerCase().includes('scalp anatomy') ||
      cleaned.toLowerCase().includes('cranial landmarks')
    ) {
      cleaned = 'Scalp Anatomy, Hair Follicle Dynamics & 4C Texture Analysis'
    }
  }

  return `Week ${weekNum}: ${cleaned || `Practical Workshop Module`}`
}

export default function UnifiedContentStudio({
  onContentChanged,
}: {
  onContentChanged?: () => void
}) {
  const token = getStoredToken()

  // Track & Week selection
  const [tracks, setTracks] = useState<VocationalTrackMeta[]>(DEFAULT_TRACKS)
  const [selectedTrackSlug, setSelectedTrackSlug] = useState<string>('barbing')
  const [selectedWeek, setSelectedWeek] = useState<number>(1)

  // Dynamic Multi-Video Rows State (supports 1, 3, 5+ videos without limit)
  const [videoEntries, setVideoEntries] = useState<VideoQueueEntry[]>(() => [
    createEmptyVideoRow(1, ''),
  ])
  const [dragOverRowId, setDragOverRowId] = useState<string | null>(null)
  const [appendMode, setAppendMode] = useState<boolean>(true)

  // Module Metadata Form state
  const [title, setTitle] = useState<string>('')
  const [sop, setSop] = useState<string>('')
  const [readingMaterial, setReadingMaterial] = useState<string>('')
  const [checklistItems, setChecklistItems] = useState<string[]>([])
  const [newChecklistText, setNewChecklistText] = useState<string>('')
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([])
  const [newQuestionText, setNewQuestionText] = useState<string>('')

  // Published Video list state
  const [videos, setVideos] = useState<ChapterVideoItem[]>([])
  const [loadingList, setLoadingList] = useState<boolean>(false)
  const [selectedVideo, setSelectedVideo] = useState<ChapterVideoItem | null>(null)
  const [deletingVideoId, setDeletingVideoId] = useState<number | null>(null)
  const [autoPlayLive, setAutoPlayLive] = useState<boolean>(false)
  const liveVideoRef = useRef<HTMLVideoElement | null>(null)
  const liveYtIframeRef = useRef<HTMLIFrameElement | null>(null)

  // Upload/Saving state
  const [uploadPhase, setUploadPhase] = useState<'idle' | 'uploading' | 'processing' | 'ready' | 'error'>('idle')
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showToast, setShowToast] = useState<boolean>(false)

  // Track creation modal
  const [showNewCourseModal, setShowNewCourseModal] = useState<boolean>(false)
  const [newCourseTitle, setNewCourseTitle] = useState<string>('')
  const [newCourseCategory, setNewCourseCategory] = useState<string>('Technical')
  const [isCreatingCourse, setIsCreatingCourse] = useState<boolean>(false)

  // Firebase / Gemini Vocational Video Production Packages State
  const [videoPackages, setVideoPackages] = useState<VocationalProductionPackage[]>(INITIAL_VOCATIONAL_VIDEO_PACKAGES)
  const [activePackageId, setActivePackageId] = useState<string>(INITIAL_VOCATIONAL_VIDEO_PACKAGES[0].packageId)
  const [isGeneratingPackage, setIsGeneratingPackage] = useState<boolean>(false)
  const [copiedVoiceoverId, setCopiedVoiceoverId] = useState<string | null>(null)
  const [appliedPackageQuiz, setAppliedPackageQuiz] = useState<QuizQuestion[] | null>(null)

  const activeTrack = tracks.find((t) => t.slug === selectedTrackSlug) || tracks[0]

  // Ensure the active production package card always reflects the selected track & week (Week 1–8)
  const activePackage =
    videoPackages.find(
      (p) =>
        p.packageId === activePackageId &&
        p.trackSlug === selectedTrackSlug &&
        Number(p.weekNumber) === Number(selectedWeek)
    ) ||
    videoPackages.find(
      (p) => p.trackSlug === selectedTrackSlug && Number(p.weekNumber) === Number(selectedWeek)
    ) ||
    buildCuratedWeekProductionPackage({
      trackSlug: selectedTrackSlug,
      courseTitle: activeTrack.title,
      category: activeTrack.category,
      weekNumber: selectedWeek,
    })

  // Synchronize videoPackages list & activePackageId whenever track or week changes so the top cards & storyboard always show the selected week's authentic scenes
  useEffect(() => {
    const curatedForWeek = buildCuratedWeekProductionPackage({
      trackSlug: selectedTrackSlug,
      courseTitle: activeTrack.title,
      category: activeTrack.category,
      weekNumber: selectedWeek,
    })
    setVideoPackages((prev) => {
      const exists = prev.some(
        (p) => p.trackSlug === selectedTrackSlug && Number(p.weekNumber) === Number(selectedWeek)
      )
      if (exists) return prev
      return [curatedForWeek, ...prev]
    })
    setActivePackageId(curatedForWeek.packageId)
  }, [selectedTrackSlug, selectedWeek, activeTrack.title, activeTrack.category])

  // Videos published specifically for the currently selected week
  const weekVideos = videos
    .filter((v) => Number(v.week_number) === Number(selectedWeek))
    .sort((a, b) => (a.order_index || 0) - (b.order_index || 0) || a.id - b.id)

  // Determine whether at least 1 video is present (either in the upload queue or already published for this week)
  const hasAtLeastOneVideoReady =
    weekVideos.length > 0 ||
    videoEntries.some(
      (entry) =>
        (entry.sourceType === 'file' && entry.file !== null) ||
        (entry.sourceType === 'url' && resolveVideoSource(entry.videoUrl).type !== 'invalid')
    )

  // Live preview source from the first valid Video Link entry in queue if present
  const firstUrlEntry = videoEntries.find(
    (entry) => entry.sourceType === 'url' && resolveVideoSource(entry.videoUrl).type !== 'invalid'
  )
  const previewResolvedSource = firstUrlEntry ? resolveVideoSource(firstUrlEntry.videoUrl) : null

  function handleCopyLeaddeScript(pkg: VocationalProductionPackage) {
    const scriptText = formatLeaddeVoiceoverScript(pkg)
    if (navigator?.clipboard) {
      void navigator.clipboard.writeText(scriptText)
    }
    setCopiedVoiceoverId(pkg.packageId)
    setStatusMessage(`Copied full English + Nigerian Pidgin Leadde.ai voiceover script for "${pkg.courseTitle}"!`)
    setShowToast(true)
    setTimeout(() => setCopiedVoiceoverId(null), 3000)
  }

  function normalizeFiveQuizQuestions(
    rawList: Array<Partial<QuizQuestion>> | undefined | null,
    trackSlug: string,
    courseTitle: string,
    weekNum: number,
    lessonTitle?: string
  ): QuizQuestion[] {
    const fallbackFive = buildWeekQuizQuestions(trackSlug, courseTitle, weekNum, lessonTitle)
    const source = Array.isArray(rawList) && rawList.length > 0 ? rawList : fallbackFive
    const result: QuizQuestion[] = []

    for (let i = 0; i < 5; i++) {
      const candidate = source[i]
      const fb = fallbackFive[i] || fallbackFive[0]
      const qText = (candidate?.question || '').trim() || fb.question
      const rawOpts = Array.isArray(candidate?.options) ? candidate!.options : []
      const cleanOpts: string[] = [0, 1, 2, 3].map((optIdx) => {
        const val = (rawOpts[optIdx] || '').trim()
        return val || fb.options[optIdx] || `Option ${String.fromCharCode(65 + optIdx)}`
      })
      const cIdx =
        typeof candidate?.correctIndex === 'number' &&
        candidate.correctIndex >= 0 &&
        candidate.correctIndex <= 3
          ? candidate.correctIndex
          : fb.correctIndex
      const expl = (candidate?.explanation || '').trim() || fb.explanation

      result.push({
        id: candidate?.id || `${trackSlug}-w${weekNum}-q${i + 1}`,
        question: qText,
        options: cleanOpts,
        correctIndex: cIdx,
        explanation: expl,
      })
    }

    return result
  }

  function handleApplyPackageToStudio(pkg: VocationalProductionPackage) {
    const mappedQuiz = normalizeFiveQuizQuestions(
      pkg.quizQuestions,
      pkg.trackSlug,
      pkg.courseTitle,
      pkg.weekNumber,
      pkg.lessonTitle
    )

    const weekSpec = resolveCurriculumWeekSpec(pkg.trackSlug, pkg.courseTitle, pkg.weekNumber)
    const fullStudyGuideNotes = [
      `LEARNING OBJECTIVES (WEEK ${pkg.weekNumber}):\n${pkg.learningObjectives.map((o, i) => `${i + 1}. ${o}`).join('\n')}`,
      `\nTOOLS & MATERIALS:\n${pkg.toolsAndMaterials.map((t) => `• ${t}`).join('\n')}`,
      weekSpec.readingMaterial ? `\nTECHNICAL STUDY GUIDE:\n${weekSpec.readingMaterial}` : '',
      `\nTECHNICAL CRAFTSMANSHIP & HYGIENE NOTE:\n${pkg.bayelsaMarketNote}`,
      `\nLEADDE.AI VIDEO VOICEOVER SCRIPT:\n${formatLeaddeVoiceoverScript(pkg)}`,
    ]
      .filter(Boolean)
      .join('\n')

    const threeChecklistTasks =
      pkg.practicalChecklist && pkg.practicalChecklist.length >= 3
        ? pkg.practicalChecklist.slice(0, 3)
        : weekSpec.practicalChecklist.slice(0, 3)

    setAppliedPackageQuiz(mappedQuiz)
    setSelectedTrackSlug(pkg.trackSlug)
    setSelectedWeek(pkg.weekNumber)
    setTitle(sanitizeStudioLessonTitle(pkg.lessonTitle, pkg.weekNumber, pkg.trackSlug))
    setSop(sanitizeStudioText(pkg.safetyProtocolSop))
    setReadingMaterial(sanitizeStudioText(fullStudyGuideNotes))
    setChecklistItems(threeChecklistTasks.map((t) => sanitizeStudioText(t)))
    setQuizQuestions(mappedQuiz)
    setStatusMessage(
      `Loaded "${pkg.lessonTitle}" (Week ${pkg.weekNumber}) SOP, Study Notes, 3-Step Checklist, Leadde.ai Script & 5 Quiz Questions (Q1–Q5) into Studio!`
    )
    setShowToast(true)
  }

  async function saveGeneratedPackageToWeekBackend(pkg: VocationalProductionPackage) {
    const mappedQuiz: QuizQuestion[] = (pkg.quizQuestions || []).map((q, idx) => ({
      id: q.id || `pkg-${pkg.trackSlug}-w${pkg.weekNumber}-q${idx + 1}`,
      question: q.question,
      options: [...q.options],
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    }))

    const weekSpec = resolveCurriculumWeekSpec(pkg.trackSlug, pkg.courseTitle, pkg.weekNumber)
    const fullStudyGuideNotes = [
      weekSpec.readingMaterial ? `${weekSpec.readingMaterial}\n` : '',
      `LEARNING OBJECTIVES (WEEK ${pkg.weekNumber}):\n${pkg.learningObjectives.map((o, i) => `${i + 1}. ${o}`).join('\n')}`,
      `\nTOOLS & MATERIALS:\n${pkg.toolsAndMaterials.map((t) => `• ${t}`).join('\n')}`,
      `\nTECHNICAL CRAFTSMANSHIP & HYGIENE NOTE:\n${pkg.bayelsaMarketNote}`,
      `\nLEADDE.AI VIDEO VOICEOVER SCRIPT:\n${formatLeaddeVoiceoverScript(pkg)}`,
    ]
      .filter(Boolean)
      .join('\n')

    const existingWeekVid = videos
      .filter((v) => Number(v.week_number) === Number(pkg.weekNumber))
      .sort((a, b) => (a.order_index || 0) - (b.order_index || 0) || a.id - b.id)[0]

    const formData = new FormData()
    formData.append('course_id', String(activeTrack.id))
    formData.append('course_slug', pkg.trackSlug)
    formData.append('course_name', pkg.courseTitle)
    formData.append('week_number', String(pkg.weekNumber))
    formData.append('title', pkg.lessonTitle)
    formData.append('order_index', String(existingWeekVid?.order_index || 1))
    formData.append('replace_existing', 'true')
    formData.append('reading_material', fullStudyGuideNotes)
    formData.append('sop', pkg.safetyProtocolSop)
    formData.append('checklist_items', JSON.stringify(pkg.practicalChecklist.slice(0, 3)))
    formData.append('quiz_questions', JSON.stringify(mappedQuiz))

    // Preserve any existing uploaded video for this week; otherwise leave video_url empty so Week 2+ shows clean "Coming Soon" video placeholder until video is uploaded
    if (existingWeekVid) {
      const existingRaw =
        existingWeekVid.video_url ||
        existingWeekVid.stream_url ||
        existingWeekVid.embed_url ||
        existingWeekVid.youtube_url ||
        ''
      const existingResolved = resolveVideoSource(existingRaw)
      if (existingResolved.type !== 'invalid') {
        formData.append('source_type', existingResolved.type === 'video' ? 'file' : 'url')
        formData.append('video_url', existingResolved.src)
        if (existingResolved.provider === 'YouTube') {
          formData.append('youtube_url', existingWeekVid.youtube_url || existingResolved.src)
        }
      }
    }

    try {
      await axios.post(`${BASE_URL}/admin/content/upload`, formData, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      await fetchTracks()
      await fetchVideos()
      if (onContentChanged) onContentChanged()
    } catch (err) {
      console.warn('Auto-save of generated week package to backend deferred until manual publish:', err)
    }
  }

  async function handleGenerateGeminiPackage() {
    setIsGeneratingPackage(true)
    try {
      const weekSpec = resolveCurriculumWeekSpec(selectedTrackSlug, activeTrack.title, selectedWeek)
      const generated = await generateVocationalProductionPackage({
        trackSlug: selectedTrackSlug,
        courseTitle: activeTrack.title,
        category: activeTrack.category,
        weekNumber: selectedWeek,
        customTopic: weekSpec.lessonTitle,
        backendOrigin: API_ORIGIN,
        authToken: token,
      })
      setVideoPackages((prev) => {
        const filtered = prev.filter(
          (p) =>
            p.packageId !== generated.packageId &&
            !(p.trackSlug === generated.trackSlug && Number(p.weekNumber) === Number(generated.weekNumber))
        )
        return [generated, ...filtered]
      })
      setActivePackageId(generated.packageId)
      handleApplyPackageToStudio(generated)
      await saveGeneratedPackageToWeekBackend(generated)
      setStatusMessage(
        `Generated & saved "${generated.lessonTitle}" (SOP, Study Guide, 3-Step Checklist, 5 Quiz Qs & Leadde.ai Script) directly to Week ${selectedWeek}!`
      )
      setShowToast(true)
    } finally {
      setIsGeneratingPackage(false)
    }
  }

  // Fetch courses on mount
  useEffect(() => {
    fetchTracks()
  }, [])

  // Fetch videos whenever track or week selection changes
  useEffect(() => {
    setAutoPlayLive(false)
    fetchVideos()
  }, [selectedTrackSlug, selectedWeek])

  // Continuous auto-advance handler when a video finishes in Live Player
  function handleLiveVideoEnded() {
    if (!selectedVideo || weekVideos.length <= 1) {
      setAutoPlayLive(false)
      return
    }
    const currentIdx = weekVideos.findIndex((v) => v.id === selectedVideo.id)
    if (currentIdx >= 0 && currentIdx + 1 < weekVideos.length) {
      const nextVideo = weekVideos[currentIdx + 1]
      setAutoPlayLive(true)
      setSelectedVideo(nextVideo)
    } else {
      // Final video in the module finished
      setAutoPlayLive(false)
    }
  }

  // Trigger HTML5 video .play() when auto-advancing to the next video in sequence
  useEffect(() => {
    if (!autoPlayLive || !liveVideoRef.current) return
    const vid = liveVideoRef.current
    const startPlay = () => {
      vid.play().catch(() => undefined)
    }
    if (vid.readyState >= 2) {
      startPlay()
    } else {
      vid.addEventListener('loadeddata', startPlay, { once: true })
    }
  }, [selectedVideo?.id, autoPlayLive])

  const selectedVideoResolved = selectedVideo
    ? resolveVideoSource(
        selectedVideo.video_url ||
          selectedVideo.stream_url ||
          selectedVideo.embed_url ||
          selectedVideo.youtube_url ||
          ''
      )
    : null

  // Listen for YouTube IFrame Player API state === 0 (ENDED) in Live Player
  useEffect(() => {
    if (!isYouTubeResolvedSource(selectedVideoResolved)) return

    function onYtMessage(event: MessageEvent) {
      if (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com')) return
      if (liveYtIframeRef.current?.contentWindow && event.source && event.source !== liveYtIframeRef.current.contentWindow) return
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
        if (!data) return
        const isEnded =
          (data.event === 'onStateChange' && data.info === 0) ||
          (data.event === 'infoDelivery' && data.info && data.info.playerState === 0)
        if (isEnded) {
          handleLiveVideoEnded()
        }
      } catch {
        // Ignore non-JSON postMessage payloads
      }
    }

    window.addEventListener('message', onYtMessage)
    return () => window.removeEventListener('message', onYtMessage)
  }, [selectedVideo?.id, selectedVideo?.video_url, selectedVideoResolved?.src, selectedVideoResolved?.provider, weekVideos.length])

  function registerLiveYtBridge() {
    const win = liveYtIframeRef.current?.contentWindow
    if (!win) return
    try {
      win.postMessage(JSON.stringify({ event: 'listening', id: 'eduminds-studio-yt' }), '*')
      win.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), '*')
    } catch {
      // Ignore cross-origin errors
    }
  }

  // Populate title & metadata when track/week changes (Strictly isolated per week 1..8, always populating 3 checklist tasks & 5 full Q1-Q5 quiz questions)
  useEffect(() => {
    const curatedPkg = buildCuratedWeekProductionPackage({
      trackSlug: selectedTrackSlug,
      courseTitle: activeTrack.title,
      category: activeTrack.category,
      weekNumber: selectedWeek,
    })
    const weekSpec = resolveCurriculumWeekSpec(selectedTrackSlug, activeTrack.title, selectedWeek)
    const matchingPkg =
      videoPackages.find(
        (p) => p.trackSlug === selectedTrackSlug && Number(p.weekNumber) === Number(selectedWeek)
      ) || curatedPkg

    const structuredReading = [
      `LEARNING OBJECTIVES (WEEK ${selectedWeek}):\n${matchingPkg.learningObjectives.map((o, i) => `${i + 1}. ${o}`).join('\n')}`,
      `\nTOOLS & MATERIALS:\n${matchingPkg.toolsAndMaterials.map((t) => `• ${t}`).join('\n')}`,
      weekSpec.readingMaterial ? `\nTECHNICAL STUDY GUIDE:\n${weekSpec.readingMaterial}` : '',
      `\nTECHNICAL CRAFTSMANSHIP & HYGIENE NOTE:\n${matchingPkg.bayelsaMarketNote}`,
    ]
      .filter(Boolean)
      .join('\n')

    const existingForWeek = videos
      .filter((v) => Number(v.week_number) === Number(selectedWeek))
      .sort((a, b) => (a.order_index || 0) - (b.order_index || 0) || a.id - b.id)
    const primaryExisting = existingForWeek[0]

    if (primaryExisting) {
      const rawExistingTitle = (primaryExisting.title || '').trim()
      const isLeakedWeek1Title =
        selectedWeek > 1 &&
        (rawExistingTitle.toLowerCase().includes('week 1') ||
          rawExistingTitle.toLowerCase().includes('barbicide'))

      const cleanedTitle = sanitizeStudioLessonTitle(
        !rawExistingTitle || isLeakedWeek1Title ? matchingPkg.lessonTitle : rawExistingTitle,
        selectedWeek,
        selectedTrackSlug
      )

      setTitle(cleanedTitle)
      setReadingMaterial(
        sanitizeStudioText((primaryExisting.reading_material || '').trim() || structuredReading)
      )
      setSop(
        sanitizeStudioText((primaryExisting.sop || '').trim() || matchingPkg.safetyProtocolSop)
      )

      if (primaryExisting.checklist_items && primaryExisting.checklist_items.length >= 3) {
        setChecklistItems(
          primaryExisting.checklist_items.map((c) => sanitizeStudioText(c.text)).slice(0, 3)
        )
      } else {
        setChecklistItems(matchingPkg.practicalChecklist.slice(0, 3).map((t) => sanitizeStudioText(t)))
      }

      if (appliedPackageQuiz && appliedPackageQuiz.length >= 5) {
        setQuizQuestions(appliedPackageQuiz)
        setAppliedPackageQuiz(null)
      } else {
        const dbQuiz =
          Array.isArray(primaryExisting.quiz_questions) && primaryExisting.quiz_questions.length > 0
            ? primaryExisting.quiz_questions
            : Array.isArray(primaryExisting.quiz_json) && primaryExisting.quiz_json.length > 0
            ? primaryExisting.quiz_json
            : matchingPkg.quizQuestions
        setQuizQuestions(
          normalizeFiveQuizQuestions(
            dbQuiz,
            selectedTrackSlug,
            activeTrack.title,
            selectedWeek,
            matchingPkg.lessonTitle
          )
        )
      }
    } else {
      setTitle(sanitizeStudioLessonTitle(matchingPkg.lessonTitle, selectedWeek, selectedTrackSlug))
      setSop(sanitizeStudioText(matchingPkg.safetyProtocolSop))
      setReadingMaterial(sanitizeStudioText(structuredReading))
      setChecklistItems(matchingPkg.practicalChecklist.slice(0, 3).map((t) => sanitizeStudioText(t)))

      if (appliedPackageQuiz && appliedPackageQuiz.length >= 5) {
        setQuizQuestions(appliedPackageQuiz)
        setAppliedPackageQuiz(null)
      } else {
        setQuizQuestions(
          normalizeFiveQuizQuestions(
            matchingPkg.quizQuestions,
            selectedTrackSlug,
            activeTrack.title,
            selectedWeek,
            matchingPkg.lessonTitle
          )
        )
      }
    }
  }, [selectedTrackSlug, selectedWeek, activeTrack.title, activeTrack.category, videos])

  // Auto-hide toast
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 5000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  async function fetchTracks() {
    try {
      const res = await axios.get(`${BASE_URL}/admin/courses/tracks`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (res.data && res.data.tracks && res.data.tracks.length > 0) {
        setTracks(res.data.tracks)
      }
    } catch (err) {
      console.warn('Using default track roster:', err)
    }
  }

  async function fetchVideos() {
    setLoadingList(true)
    try {
      const res = await axios.get(
        `${BASE_URL}/admin/courses/${selectedTrackSlug}/videos`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      )
      if (res.data && Array.isArray(res.data.videos)) {
        const sanitizedVideos: ChapterVideoItem[] = res.data.videos.map((v: ChapterVideoItem) => ({
          ...v,
          title: sanitizeStudioLessonTitle(v.title, Number(v.week_number) || 1, selectedTrackSlug),
          reading_material: sanitizeStudioText(v.reading_material),
          sop: sanitizeStudioText(v.sop),
        }))
        const sortedAll = [...sanitizedVideos].sort(
          (a: ChapterVideoItem, b: ChapterVideoItem) =>
            (a.order_index || 0) - (b.order_index || 0) || a.id - b.id
        )
        setVideos(sortedAll)
        const currentWeekVids = sortedAll.filter(
          (v: ChapterVideoItem) => Number(v.week_number) === Number(selectedWeek)
        )
        if (currentWeekVids.length > 0) {
          setSelectedVideo((prev) => {
            const matched = prev ? currentWeekVids.find((v: ChapterVideoItem) => v.id === prev.id) : null
            return matched || currentWeekVids[0]
          })
        } else {
          setSelectedVideo(null)
        }
      }
    } catch {
      setVideos([])
    } finally {
      setLoadingList(false)
    }
  }

  // ── Multi-Video Queue Handlers ─────────────────────────────────────────────

  function handleAddAnotherVideoRow() {
    setVideoEntries((prev) => [
      ...prev,
      createEmptyVideoRow(prev.length + 1, ''),
    ])
  }

  function handleRemoveVideoRow(rowId: string) {
    setVideoEntries((prev) => {
      if (prev.length <= 1) {
        return [createEmptyVideoRow(1, '')]
      }
      return prev.filter((r) => r.id !== rowId)
    })
  }

  function handleUpdateVideoRow(rowId: string, patch: Partial<VideoQueueEntry>) {
    setVideoEntries((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, ...patch } : row))
    )
  }

  function handleRowFileSelect(rowId: string, e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      const validation = validateVideoFile(selectedFile)
      if (!validation.ok || !validation.file) {
        setStatusMessage(null)
        setErrorMessage(validation.error || 'Invalid video file selected.')
        setShowToast(true)
        e.target.value = ''
        return
      }
      handleUpdateVideoRow(rowId, { file: validation.file })
      setErrorMessage(null)
    }
  }

  function handleRowDragOver(rowId: string, e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOverRowId(rowId)
  }

  function handleRowDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOverRowId(null)
  }

  function handleRowDrop(rowId: string, e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOverRowId(null)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const dropped = e.dataTransfer.files[0]
      const validation = validateVideoFile(dropped)
      if (validation.ok && validation.file) {
        handleUpdateVideoRow(rowId, { sourceType: 'file', file: validation.file })
        setErrorMessage(null)
      } else {
        setStatusMessage(null)
        setErrorMessage(validation.error || 'Please drop a valid video file (MP4, WebM, or MOV).')
        setShowToast(true)
      }
    }
  }

  function handleAddChecklistItem() {
    if (newChecklistText.trim()) {
      setChecklistItems((prev) => [...prev, newChecklistText.trim()])
      setNewChecklistText('')
    }
  }

  function handleRemoveChecklistItem(idx: number) {
    setChecklistItems((prev) => prev.filter((_, i) => i !== idx))
  }

  function handleAddQuestion() {
    if (!newQuestionText.trim()) return
    const newQ: QuizQuestion = {
      id: `q-${Date.now()}`,
      question: newQuestionText.trim(),
      options: ['Option A (Correct)', 'Option B', 'Option C', 'Option D'],
      correctIndex: 0,
      explanation: 'Key concept from the weekly practical training.',
    }
    setQuizQuestions((prev) => [...prev, newQ])
    setNewQuestionText('')
  }

  function handleRemoveQuestion(qIndex: number) {
    setQuizQuestions((prev) => prev.filter((_, idx) => idx !== qIndex))
  }

  function handleUpdateQuestionText(qIndex: number, text: string) {
    setQuizQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, question: text } : q))
    )
  }

  function handleUpdateOption(qIndex: number, optIndex: number, optText: string) {
    setQuizQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q
        const newOpts = [...q.options]
        newOpts[optIndex] = optText
        return { ...q, options: newOpts }
      })
    )
  }

  function handleUpdateCorrectOption(qIndex: number, optIndex: number) {
    setQuizQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, correctIndex: optIndex } : q))
    )
  }

  function handleUpdateExplanation(qIndex: number, explanation: string) {
    setQuizQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, explanation } : q))
    )
  }

  async function handleCreateNewCourse(e: React.FormEvent) {
    e.preventDefault()
    if (!newCourseTitle.trim()) return

    setIsCreatingCourse(true)
    try {
      const res = await axios.post(
        `${BASE_URL}/admin/courses`,
        {
          title: newCourseTitle.trim(),
          category: newCourseCategory,
          bayelsa_focus: true,
        },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      )
      if (res.data) {
        setShowNewCourseModal(false)
        setNewCourseTitle('')
        setStatusMessage(`Course "${res.data.title}" created successfully!`)
        setShowToast(true)
        await fetchTracks()
        if (onContentChanged) onContentChanged()
      }
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.detail || 'Failed to create new course.')
      setShowToast(true)
    } finally {
      setIsCreatingCourse(false)
    }
  }

  // ── Unified Multi-Video Submission Handler ─────────────────────────────────
  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    if (!title.trim()) {
      setErrorMessage('Please enter a lesson title.')
      setShowToast(true)
      return
    }

    // Validate any entered Video Link rows using resolveVideoSource (no YouTube-only restriction)
    const invalidUrlEntry = videoEntries.find(
      (entry) =>
        entry.sourceType === 'url' &&
        entry.videoUrl.trim().length > 0 &&
        resolveVideoSource(entry.videoUrl).type === 'invalid'
    )
    if (invalidUrlEntry) {
      setErrorMessage(
        'Please enter a valid video link (Synthesia, YouTube, Vimeo, Loom, Google Drive, direct .mp4/.webm/.mov, <iframe> embed snippet, or https:// URL).'
      )
      setShowToast(true)
      return
    }

    // Filter valid video entries that have a file or a valid resolved video URL
    const validEntries = videoEntries.filter(
      (entry) =>
        (entry.sourceType === 'file' && entry.file !== null) ||
        (entry.sourceType === 'url' && resolveVideoSource(entry.videoUrl).type !== 'invalid')
    )

    // Allow saving week-specific SOP, reading material, checklist, and quiz even before a video is uploaded for Week 2–8
    if (
      validEntries.length === 0 &&
      weekVideos.length === 0 &&
      !sop.trim() &&
      !readingMaterial.trim() &&
      quizQuestions.length === 0
    ) {
      setErrorMessage('Please select a video file (.mp4), paste a valid video link (Synthesia, YouTube, Vimeo, Drive, or .mp4), or generate/fill module SOP & Quiz content.')
      setShowToast(true)
      return
    }

    setErrorMessage(null)
    setUploadPhase('uploading')
    setUploadProgress(0)

    const entriesToUpload: Array<VideoQueueEntry | null> =
      validEntries.length > 0 ? validEntries : [null]

    try {
      let lastPublishedChapter: ChapterVideoItem | null = null
      const startingOrder = appendMode ? weekVideos.length : 0

      for (let idx = 0; idx < entriesToUpload.length; idx++) {
        const entry = entriesToUpload[idx]
        const partNumber = startingOrder + idx + 1
        const totalParts = entriesToUpload.length

        const baseCleanTitle = sanitizeStudioLessonTitle(
          title.trim(),
          selectedWeek,
          selectedTrackSlug
        )

        const resolvedPartTitle =
          entry?.partTitle?.trim()
            ? sanitizeStudioLessonTitle(entry.partTitle.trim(), selectedWeek, selectedTrackSlug)
            : baseCleanTitle

        setStatusMessage(
          entry
            ? `Publishing Video ${idx + 1} of ${totalParts}: "${resolvedPartTitle}"...`
            : `Updating Week ${selectedWeek} lesson metadata & quiz...`
        )

        const formData = new FormData()
        formData.append('course_id', String(activeTrack.id))
        formData.append('course_slug', selectedTrackSlug)
        formData.append('course_name', activeTrack.title)
        formData.append('week_number', String(selectedWeek))
        formData.append('title', resolvedPartTitle)
        formData.append('order_index', String(partNumber))

        // When adding multiple videos or appending to existing videos, set replace_existing=false
        const shouldReplaceExisting =
          entry === null
            ? true
            : !appendMode && idx === 0

        formData.append('replace_existing', String(shouldReplaceExisting))

        if (entry) {
          if (entry.sourceType === 'file' && entry.file) {
            const safeFile = sanitizeVideoFileForFormData(entry.file)
            formData.append('source_type', 'file')
            formData.append('file', safeFile, safeFile.name)
          } else if (entry.sourceType === 'url') {
            const resolvedEntry = resolveVideoSource(entry.videoUrl)
            formData.append('source_type', resolvedEntry.type === 'video' ? 'video' : 'url')
            formData.append('video_url', resolvedEntry.src)
            if (resolvedEntry.provider === 'YouTube') {
              formData.append('youtube_url', resolvedEntry.src)
            }
          }
        } else if (weekVideos[0]) {
          const existingRaw =
            weekVideos[0].video_url ||
            weekVideos[0].stream_url ||
            weekVideos[0].embed_url ||
            weekVideos[0].youtube_url ||
            ''
          const existingResolved = resolveVideoSource(existingRaw)
          if (existingResolved.type !== 'invalid') {
            formData.append('source_type', existingResolved.type === 'video' ? 'file' : 'url')
            formData.append('video_url', existingResolved.src)
            if (existingResolved.provider === 'YouTube') {
              formData.append('youtube_url', weekVideos[0].youtube_url || existingResolved.src)
            }
          }
        }

        if (readingMaterial.trim()) formData.append('reading_material', readingMaterial.trim())
        if (sop.trim()) formData.append('sop', sop.trim())
        if (checklistItems.length > 0) {
          formData.append(
            'checklist_items',
            JSON.stringify(checklistItems.filter((i) => i.trim().length > 0))
          )
        }
        if (quizQuestions.length > 0) {
          formData.append('quiz_questions', JSON.stringify(quizQuestions))
        }

        const res = await axios.post(`${BASE_URL}/admin/content/upload`, formData, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: VIDEO_UPLOAD_TIMEOUT_MS,
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const itemPercent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
              const overallPercent = Math.round(
                ((idx + itemPercent / 100) / totalParts) * 100
              )
              setUploadProgress(overallPercent)
              if (itemPercent >= 100 && entry?.sourceType === 'file') {
                setUploadPhase('processing')
                setStatusMessage(
                  `Finalizing Video ${idx + 1}/${totalParts} on server (FastStart MP4 optimization)...`
                )
              }
            }
          },
        })

        if (res.data?.chapter) {
          lastPublishedChapter = res.data.chapter
        }
      }

      setUploadPhase('ready')
      setUploadProgress(100)
      setErrorMessage(null)
      setStatusMessage(
        validEntries.length > 0
          ? `Successfully published ${validEntries.length} video(s) to ${activeTrack.title} Week ${selectedWeek}!`
          : `Successfully updated ${activeTrack.title} Week ${selectedWeek}!`
      )
      setShowToast(true)
      // Reset queue to a clean single row ready for adding more videos
      setVideoEntries([createEmptyVideoRow(1, '')])
      await fetchTracks()
      await fetchVideos()
      if (lastPublishedChapter) {
        setSelectedVideo(lastPublishedChapter)
      }
      if (onContentChanged) onContentChanged()
    } catch (err: any) {
      setUploadPhase('error')
      setStatusMessage(null)
      const msg = formatUploadError(err, 'Failed to save and publish course content.')
      setErrorMessage(msg)
      setShowToast(true)
    }
  }

  async function handleDeleteChapter(chapterId: number) {
    if (!window.confirm('Are you sure you want to delete this video from the module?')) return

    setDeletingVideoId(chapterId)
    try {
      try {
        await axios.delete(
          `${BASE_URL}/admin/courses/${selectedTrackSlug}/weeks/${selectedWeek}/videos/${chapterId}`,
          { headers: token ? { Authorization: `Bearer ${token}` } : {} }
        )
      } catch {
        // Fallback direct chapter delete endpoint
        await axios.delete(`${BASE_URL}/admin/chapters/${chapterId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        })
      }

      // Immediately update local UI state
      setVideos((prev) => prev.filter((v) => v.id !== chapterId))
      if (selectedVideo?.id === chapterId) {
        const remaining = weekVideos.filter((v) => v.id !== chapterId)
        setSelectedVideo(remaining[0] || null)
      }

      setStatusMessage('Video successfully deleted from PostgreSQL and removed from Live Player.')
      setShowToast(true)
      await fetchTracks()
      await fetchVideos()
      if (onContentChanged) onContentChanged()
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.detail || 'Failed to delete video chapter.')
      setShowToast(true)
    } finally {
      setDeletingVideoId(null)
    }
  }

  function resolveVideoSrc(url?: string): string {
    if (!url) return ''
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }
    return `${API_ORIGIN}${url}`
  }

  return (
    <div className="space-y-6">
      {/* Floating Toast Alert — always prioritize errors so failed uploads never display a stale green toast */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md animate-in fade-in slide-in-from-bottom-5 duration-300">
          {errorMessage ? (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-950/95 border border-rose-500/40 text-rose-100 shadow-2xl backdrop-blur-md">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-bold text-sm text-rose-200">Upload / Publishing Error</p>
                <p className="break-words">{errorMessage}</p>
              </div>
              <button onClick={() => setShowToast(false)} className="text-rose-400/70 hover:text-rose-200 ml-auto shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : statusMessage ? (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-950/95 border border-emerald-500/40 text-emerald-100 shadow-2xl backdrop-blur-md">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-bold text-sm text-emerald-200">Studio Update</p>
                <p>{statusMessage}</p>
              </div>
              <button onClick={() => setShowToast(false)} className="text-emerald-400/70 hover:text-emerald-200 ml-auto shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : null}
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 p-6 rounded-3xl shadow-xl backdrop-blur">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-inner">
              <Film className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Unified Course Content &amp; Multi-Video Studio</h2>
                <span className="px-2 py-0.5 bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold uppercase tracking-wider rounded">
                  Unlimited Module Videos (1, 3, 5+)
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Upload 1 or multiple 1080p MP4 training videos (up to 500MB each) or paste Synthesia, YouTube, Vimeo, Loom, Google Drive, direct .mp4/.webm/.mov, or embed links per week module.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewCourseModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 text-xs font-bold hover:brightness-110 shadow-lg shadow-amber-500/20 transition"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Create New Track</span>
            </button>
            <button
              type="button"
              onClick={() => {
                fetchTracks()
                fetchVideos()
              }}
              className="p-2 rounded-xl border border-white/10 bg-slate-800 text-slate-300 hover:text-white transition"
              title="Refresh Roster"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Top Track & Week Selector Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Vocational Track Dropdown */}
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Select Vocational Skill Track
            </label>
            <div className="relative">
              <select
                value={selectedTrackSlug}
                onChange={(e) => setSelectedTrackSlug(e.target.value)}
                className="w-full appearance-none bg-slate-800/90 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-indigo-500 transition"
              >
                {tracks.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title} ({t.category}) — {t.total_chapters} published videos
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
            </div>
          </div>

          {/* Track Summary Stats */}
          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs">
              <span className="text-slate-400">Week {selectedWeek} Videos:</span>{' '}
              <span className="font-bold text-cyan-400">{weekVideos.length}</span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs">
              <span className="text-slate-400">Track Total:</span>{' '}
              <span className="font-bold text-emerald-400">{videos.length}</span>
            </div>
          </div>
        </div>

        {/* 12-Week Curriculum Navigation Pills */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Curriculum Week Selection
          </label>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: activeTrack.total_weeks || 12 }, (_, i) => i + 1).map((w) => {
              const isSelected = selectedWeek === w
              const weekCount = videos.filter((v) => Number(v.week_number) === w).length
              const hasVideo = weekCount > 0 || activeTrack.weeks_with_videos.includes(w)
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => setSelectedWeek(w)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    isSelected
                      ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/25 border border-indigo-400/50'
                      : hasVideo
                      ? 'bg-slate-800/90 text-emerald-300 border border-emerald-500/30 hover:bg-slate-800'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:bg-slate-800/60'
                  }`}
                >
                  <span>Week {w}</span>
                  {weekCount > 0 ? (
                    <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px]">
                      {weekCount}
                    </span>
                  ) : hasVideo ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-sm" />
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Firebase AI & Gemini Vocational Course + Video Production Packages ── */}
      <div className="bg-gradient-to-br from-slate-900/95 via-indigo-950/30 to-slate-900/95 border border-indigo-500/30 rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-base font-bold text-white">
                Firebase &amp; Gemini AI — Vocational Course &amp; Video Production Packages
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Project: {FIREBASE_CONFIG.projectId}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                App Check / Fraud Defense Active
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Ready-to-shoot 1080p video production scripts, bilingual English + Nigerian Pidgin voiceovers, Veo prompts, and SOP checklists for our first 3 flagship vocational courses.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleGenerateGeminiPackage()}
              disabled={isGeneratingPackage}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/20 hover:brightness-110 disabled:opacity-50 transition"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingPackage ? 'animate-spin' : ''}`} />
              <span>
                {isGeneratingPackage
                  ? `Generating Week ${selectedWeek} via Gemini...`
                  : `Generate ${activeTrack.title} — Week ${selectedWeek} Package`}
              </span>
            </button>
          </div>
        </div>

        {/* Package Selector Tabs (Active Week Package + Flagship Courses) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(() => {
            const displayedPackages: VocationalProductionPackage[] = [
              activePackage,
              ...videoPackages.filter((p) => p.packageId !== activePackage.packageId),
            ].slice(0, 3)

            return displayedPackages.map((pkg, idx) => {
              const isSelected = pkg.packageId === activePackage.packageId
              return (
                <div
                  key={pkg.packageId}
                  onClick={() => {
                    setActivePackageId(pkg.packageId)
                    handleApplyPackageToStudio(pkg)
                  }}
                  className={`cursor-pointer rounded-2xl border p-4 transition flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-amber-400/70 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                        Week {pkg.weekNumber} • {pkg.category}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-400">{pkg.targetDuration}</span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{pkg.courseTitle}</h4>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2">{pkg.lessonTitle}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-[10px] text-slate-400">
                      {pkg.scenes.length} Scenes • {pkg.quizQuestions?.length || 5} Quiz Qs (Idx #{idx + 1})
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setActivePackageId(pkg.packageId)
                        handleApplyPackageToStudio(pkg)
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 text-[11px] font-bold transition"
                    >
                      Load into Studio →
                    </button>
                  </div>
                </div>
              )
            })
          })()}
        </div>

        {/* Active Production Package Breakdown */}
        {activePackage && (
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Active Production Package • {activePackage.videoSpecs.resolution} • {activePackage.videoSpecs.codec}
                </span>
                <h4 className="text-base font-bold text-white mt-0.5">{activePackage.lessonTitle}</h4>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyLeaddeScript(activePackage)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-500/40 text-xs font-bold transition"
                >
                  {copiedVoiceoverId === activePackage.packageId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copied Leadde.ai Script!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-indigo-300" />
                      <span>Copy Full Leadde.ai / Video Voiceover Script</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPackageToStudio(activePackage)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Apply SOP, Objectives, Checklist &amp; Quiz (Q1–Q5) to Editor</span>
                </button>
              </div>
            </div>

            {/* Scene-by-Scene Storyboard & Dual-Language Script */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {activePackage.scenes.map((scene) => (
                <div
                  key={scene.sceneNumber}
                  className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-300">
                      Scene {scene.sceneNumber} ({scene.timestamp})
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {scene.shotType}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    <strong className="text-slate-300">Visual:</strong> {scene.visualDirection}
                  </p>
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 space-y-1">
                    <p className="text-[11px] text-slate-200">
                      <strong className="text-cyan-400">EN Script:</strong> &ldquo;{scene.narrationScriptEn}&rdquo;
                    </p>
                    <p className="text-[11px] text-emerald-300">
                      <strong className="text-emerald-400">Pidgin (PCM):</strong> &ldquo;{scene.narrationScriptPidgin}&rdquo;
                    </p>
                  </div>
                  <div className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded">
                    {scene.onScreenCallout}
                  </div>
                </div>
              ))}
            </div>

            {/* Veo / AI Video Prompt & Technical Craftsmanship Note */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 block mb-1">
                  Gemini / Veo 1080p Video Generation Prompt
                </span>
                <p className="text-slate-300 text-[11px] leading-relaxed">{activePackage.veoPrompt}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block mb-1">
                  Technical Craftsmanship &amp; Hygiene Standard
                </span>
                <p className="text-slate-300 text-[11px] leading-relaxed">{activePackage.bayelsaMarketNote}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Upload Block & Live Video Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Dynamic Multi-Video Upload Panel */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Publish Lesson Content &amp; Videos</span>
                <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold">
                  Week {selectedWeek}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Target Track: <strong className="text-slate-200">{activeTrack.title}</strong> • Add 1, 3, 5, or more videos to this module
              </p>
            </div>

            {/* Append vs Replace Mode Toggle when week already has videos */}
            {weekVideos.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-slate-300 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={appendMode}
                  onChange={(e) => setAppendMode(e.target.checked)}
                  className="rounded border-slate-700 text-indigo-500 focus:ring-indigo-500"
                />
                <span>Append to existing Week {selectedWeek} videos ({weekVideos.length})</span>
              </label>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Base Lesson / Module Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Module / Week Lesson Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Week 1: Hospital-Grade Clipper Sanitation, Zero-Gap Calibration & Bald Fade Foundations"
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>

            {/* ── Dynamic Multi-Video Rows (Unlimited: 1, 3, 5+) ─────────────── */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Module Video Playlist Queue ({videoEntries.length} {videoEntries.length === 1 ? 'Video' : 'Videos'})</span>
                </label>
                {weekVideos.length > 0 && (
                  <span className="text-[11px] text-emerald-400 font-semibold">
                    {weekVideos.length} video(s) already live in Week {selectedWeek}
                  </span>
                )}
              </div>

              {videoEntries.map((row, idx) => {
                const displayNum = (appendMode ? weekVideos.length : 0) + idx + 1
                const rowResolved =
                  row.sourceType === 'url' ? resolveVideoSource(row.videoUrl) : null
                const isRowValidUrl = Boolean(rowResolved && rowResolved.type !== 'invalid')
                const isRowInvalidUrl = Boolean(
                  row.sourceType === 'url' && row.videoUrl.trim().length > 0 && !isRowValidUrl
                )
                const isRowReady =
                  (row.sourceType === 'file' && row.file !== null) ||
                  (row.sourceType === 'url' && isRowValidUrl)

                return (
                  <div
                    key={row.id}
                    className={`rounded-2xl border p-4 space-y-3 transition ${
                      isRowReady
                        ? 'border-emerald-500/40 bg-slate-950/90'
                        : isRowInvalidUrl
                        ? 'border-rose-500/40 bg-slate-950/80'
                        : 'border-slate-800 bg-slate-950/60'
                    }`}
                  >
                    {/* Video Row Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-extrabold">
                          Video #{displayNum}
                        </span>
                        {isRowReady && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Ready
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Per-Video Source Toggle: File Upload vs Universal Video Link */}
                        <div className="flex items-center p-0.5 rounded-xl bg-slate-900 border border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleUpdateVideoRow(row.id, { sourceType: 'file' })}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                              row.sourceType === 'file'
                                ? 'bg-indigo-600 text-white shadow'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <UploadCloud className="w-3 h-3" />
                            <span>MP4 File</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateVideoRow(row.id, { sourceType: 'url' })}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                              row.sourceType === 'url'
                                ? 'bg-cyan-600 text-white shadow'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <Link2 className="w-3 h-3" />
                            <span>Video Link</span>
                          </button>
                        </div>

                        {/* Remove Video Row Button */}
                        {(videoEntries.length > 1 || isRowReady) && (
                          <button
                            type="button"
                            onClick={() => handleRemoveVideoRow(row.id)}
                            title="Remove this video row"
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Optional Video Part Title */}
                    <div>
                      <input
                        type="text"
                        value={row.partTitle}
                        onChange={(e) => handleUpdateVideoRow(row.id, { partTitle: e.target.value })}
                        placeholder={`Optional Video #${displayNum} Part Title (e.g., Part ${displayNum}: Practical Demonstration)`}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    {/* File Dropzone OR Universal Video Link Input */}
                    {row.sourceType === 'file' ? (
                      <div
                        onDragOver={(e) => handleRowDragOver(row.id, e)}
                        onDragLeave={handleRowDragLeave}
                        onDrop={(e) => handleRowDrop(row.id, e)}
                        className={`border-2 border-dashed rounded-xl p-4 text-center transition cursor-pointer ${
                          dragOverRowId === row.id
                            ? 'border-indigo-500 bg-indigo-500/10'
                            : row.file
                            ? 'border-emerald-500/50 bg-emerald-950/10'
                            : 'border-slate-700/80 bg-slate-900/50 hover:border-slate-600'
                        }`}
                        onClick={() => document.getElementById(`video-file-input-${row.id}`)?.click()}
                      >
                        <input
                          id={`video-file-input-${row.id}`}
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                          onChange={(e) => handleRowFileSelect(row.id, e)}
                          className="hidden"
                        />
                        {row.file ? (
                          <div className="flex items-center justify-between gap-3 text-left">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-emerald-300 truncate">{row.file.name}</p>
                                <p className="text-[11px] text-slate-400">
                                  {formatFileSizeMb(row.file.size)} • {row.file.type || 'video/mp4'} • Sanitized &amp; FastStart ready
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] text-slate-400 hover:text-white underline shrink-0">
                              Replace file
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 py-2">
                            <UploadCloud className="w-6 h-6 text-indigo-400" />
                            <p className="text-xs font-bold text-white">
                              Drag &amp; drop Video #{displayNum} (.mp4, .webm, .mov) or click to browse
                            </p>
                            <span className="text-[10px] text-slate-400">
                              Accepted: video/mp4, video/webm, video/quicktime • Up to {MAX_VIDEO_UPLOAD_MB} MB
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={row.videoUrl}
                            onChange={(e) => handleUpdateVideoRow(row.id, { videoUrl: e.target.value })}
                            placeholder="Paste Synthesia, YouTube, Vimeo, Drive, or .mp4 link..."
                            className={`flex-1 min-w-0 bg-slate-900 border rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition ${
                              isRowInvalidUrl
                                ? 'border-rose-500/70 focus:border-rose-400'
                                : 'border-slate-700 focus:border-cyan-500'
                            }`}
                          />
                          {isRowValidUrl && rowResolved?.provider && (
                            <span
                              className={`shrink-0 text-[10px] font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap ${getProviderBadgeClasses(
                                rowResolved.provider
                              )}`}
                            >
                              {rowResolved.provider}
                            </span>
                          )}
                        </div>
                        {isRowValidUrl && rowResolved && (
                          <p className="text-[11px] text-emerald-400 flex items-center gap-1 break-all">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>
                              Detected {rowResolved.provider}: {rowResolved.src}
                            </span>
                          </p>
                        )}
                        {isRowInvalidUrl && (
                          <p className="text-[11px] text-rose-400 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>
                              Enter a valid https:// video link, direct .mp4/.webm/.mov URL, or &lt;iframe&gt; embed snippet.
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}

              {/* ── Prominent "+ Add Another Video" Button (Shown whenever >=1 video is added/published) ── */}
              {hasAtLeastOneVideoReady && (
                <button
                  type="button"
                  onClick={handleAddAnotherVideoRow}
                  className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-950/30"
                >
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>+ Add Another Video to Week {selectedWeek} (Unlimited — 1, 3, 5+ Videos)</span>
                </button>
              )}
            </div>

            {/* Reading Material / SOP Accordion */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Standard Operating Procedure (SOP)</span>
                </label>
                <textarea
                  value={sop}
                  onChange={(e) => setSop(e.target.value)}
                  placeholder="Mandatory workshop safety rules and step-by-step procedures..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Reading Material / Notes</span>
                </label>
                <textarea
                  value={readingMaterial}
                  onChange={(e) => setReadingMaterial(e.target.value)}
                  placeholder="Key technical notes, handbook references, and workshop theory..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500 transition"
                />
              </div>
            </div>

            {/* Hands-on Practical Checklist Items */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Practical Lab Checklist Tasks ({checklistItems.length})</span>
                </span>
              </label>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {checklistItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300"
                  >
                    <span className="flex items-center gap-2">
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{item}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistItem(idx)}
                      className="text-slate-500 hover:text-rose-400 transition shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newChecklistText}
                  onChange={(e) => setNewChecklistText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddChecklistItem()
                    }
                  }}
                  placeholder="Add a new checklist task (e.g., Sanitize clippers in disinfectant)..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleAddChecklistItem}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-bold border border-slate-700 transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 3. Interactive Quiz & Summary Questions Builder */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Module Certification Quiz &amp; Summary Questions ({quizQuestions.length})</span>
                </label>
                <span className="text-[10px] text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded font-bold">
                  75% Pass Engine
                </span>
              </div>

              {/* Questions List */}
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {quizQuestions.map((q, qIdx) => (
                  <div
                    key={q.id || qIdx}
                    className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-cyan-300 text-[11px]">Q{qIdx + 1}:</span>
                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => handleUpdateQuestionText(qIdx, e.target.value)}
                        placeholder="Enter question text..."
                        className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(qIdx)}
                        className="text-slate-500 hover:text-rose-400 transition"
                        title="Delete question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* 4 Options */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {q.options.map((opt, optIdx) => (
                        <div
                          key={optIdx}
                          onClick={() => handleUpdateCorrectOption(qIdx, optIdx)}
                          className={`flex items-center gap-1.5 p-1.5 rounded-lg border cursor-pointer transition text-[11px] ${
                            q.correctIndex === optIdx
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-bold'
                              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${
                              q.correctIndex === optIdx ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <input
                            type="text"
                            value={opt}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                            className="flex-1 bg-transparent border-none p-0 text-[11px] text-white focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Explanation */}
                    <input
                      type="text"
                      value={q.explanation || ''}
                      onChange={(e) => handleUpdateExplanation(qIdx, e.target.value)}
                      placeholder="Answer explanation for student review..."
                      className="w-full bg-slate-900/50 border border-slate-800/80 rounded-lg px-2.5 py-1 text-[11px] text-slate-400 italic focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                ))}
              </div>

              {/* Add New Question Input */}
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddQuestion()
                    }
                  }}
                  placeholder="Add a new summary quiz question..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-bold border border-slate-700 transition flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Upload Progress Bar & Inline Error Banner */}
            {uploadPhase !== 'idle' && (
              <div
                className={`p-4 rounded-2xl border space-y-2 ${
                  uploadPhase === 'error'
                    ? 'bg-rose-950/50 border-rose-500/40'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-medium break-words ${
                      uploadPhase === 'error' ? 'text-rose-200' : 'text-slate-300'
                    }`}
                  >
                    {uploadPhase === 'error'
                      ? errorMessage || 'Upload failed.'
                      : statusMessage || 'Processing upload...'}
                  </span>
                  <span
                    className={`font-bold shrink-0 ${
                      uploadPhase === 'error' ? 'text-rose-400' : 'text-indigo-400'
                    }`}
                  >
                    {uploadProgress}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      uploadPhase === 'error'
                        ? 'bg-rose-500'
                        : uploadPhase === 'ready'
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
                    }`}
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {errorMessage && uploadPhase !== 'error' && (
              <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/40 flex items-start gap-2.5 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="break-words flex-1">{errorMessage}</span>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-rose-400/70 hover:text-rose-200 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={uploadPhase === 'uploading' || uploadPhase === 'processing'}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 text-white text-sm font-bold shadow-xl shadow-indigo-500/25 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 transition"
            >
              {uploadPhase === 'uploading' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Uploading Videos ({uploadProgress}%)...</span>
                </>
              ) : uploadPhase === 'processing' ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Transcoding 1080p MP4...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Publish to {activeTrack.title} (Week {selectedWeek})</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right: Live Player & Multi-Video Playlist for Selected Week */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Play className="w-4 h-4 text-emerald-400" />
              <span>Week {selectedWeek} Live Player ({weekVideos.length} {weekVideos.length === 1 ? 'Video' : 'Videos'})</span>
              {loadingList && <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400 ml-1" />}
            </h3>
            {selectedVideo && (
              <button
                type="button"
                disabled={deletingVideoId === selectedVideo.id}
                onClick={() => void handleDeleteChapter(selectedVideo.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold transition disabled:opacity-50"
                title="Delete currently active video from PostgreSQL"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deletingVideoId === selectedVideo.id ? 'Deleting...' : 'Delete Video'}</span>
              </button>
            )}
          </div>

          {/* Video Player Display */}
          <div className="aspect-video w-full rounded-2xl bg-black overflow-hidden border border-slate-800 shadow-inner relative flex items-center justify-center">
            {previewResolvedSource && previewResolvedSource.type !== 'invalid' ? (
              previewResolvedSource.type === 'video' ? (
                <video
                  key={`preview-video-${previewResolvedSource.src}`}
                  src={resolvePlayableMediaUrl(previewResolvedSource.src, API_ORIGIN)}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain"
                />
              ) : (
                <iframe
                  key={`preview-iframe-${previewResolvedSource.src}`}
                  src={previewResolvedSource.src}
                  title={`${previewResolvedSource.provider || 'Video'} Preview`}
                  className="w-full h-full border-0"
                  allow={UNIVERSAL_IFRAME_ALLOW}
                  allowFullScreen
                />
              )
            ) : selectedVideo && selectedVideoResolved && selectedVideoResolved.type !== 'invalid' ? (
              selectedVideoResolved.type === 'iframe' ? (
                (() => {
                  const isYt = isYouTubeResolvedSource(selectedVideoResolved)
                  const iframeSrc = isYt
                    ? `${selectedVideoResolved.src}${selectedVideoResolved.src.includes('?') ? '&' : '?'}enablejsapi=1&rel=0${autoPlayLive ? '&autoplay=1' : ''}`
                    : selectedVideoResolved.src
                  return (
                    <iframe
                      key={`embed-${selectedVideo.id}-${selectedVideoResolved.src}`}
                      ref={isYt ? liveYtIframeRef : undefined}
                      src={iframeSrc}
                      onLoad={isYt ? registerLiveYtBridge : undefined}
                      title={selectedVideo.title || `${selectedVideoResolved.provider || 'Video'} Player`}
                      className="w-full h-full border-0"
                      allow={UNIVERSAL_IFRAME_ALLOW}
                      allowFullScreen
                    />
                  )
                })()
              ) : (
                <video
                  key={`mp4-${selectedVideo.id}-${selectedVideoResolved.src}`}
                  ref={liveVideoRef}
                  src={resolvePlayableMediaUrl(selectedVideoResolved.src, API_ORIGIN)}
                  controls
                  autoPlay={autoPlayLive}
                  playsInline
                  preload="auto"
                  onPlay={() => {
                    const v = liveVideoRef.current
                    console.info('[Studio LivePlayer Diagnostics] event=playing', {
                      currentTime: v?.currentTime ?? 0,
                      readyState: v?.readyState ?? 0,
                    })
                  }}
                  onPause={() => {
                    const v = liveVideoRef.current
                    if (!v || v.ended) return
                    console.info('[Studio LivePlayer Diagnostics] event=pause', {
                      currentTime: v.currentTime,
                      readyState: v.readyState,
                    })
                    if (v.readyState < 3 && !document.hidden) {
                      window.setTimeout(() => {
                        if (v && v.paused && !v.ended) {
                          v.play().catch(() => undefined)
                        }
                      }, 1000)
                    }
                  }}
                  onWaiting={() => {
                    const v = liveVideoRef.current
                    console.warn('[Studio LivePlayer Diagnostics] event=waiting', {
                      currentTime: v?.currentTime ?? 0,
                      readyState: v?.readyState ?? 0,
                    })
                  }}
                  onStalled={() => {
                    const v = liveVideoRef.current
                    console.warn('[Studio LivePlayer Diagnostics] event=stalled — auto-resuming', {
                      currentTime: v?.currentTime ?? 0,
                      readyState: v?.readyState ?? 0,
                    })
                    window.setTimeout(() => {
                      if (v && v.paused && !v.ended) {
                        v.play().catch(() => undefined)
                      }
                    }, 1000)
                  }}
                  onEnded={handleLiveVideoEnded}
                  poster={selectedVideo.thumbnail_url ? resolveVideoSrc(selectedVideo.thumbnail_url) : undefined}
                  className="w-full h-full object-contain"
                />
              )
            ) : (
              <div className="text-center p-6 space-y-2">
                <Film className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">No video published yet for Week {selectedWeek}.</p>
                <p className="text-[11px] text-slate-500">
                  Upload 1 or more MP4 files or paste Synthesia, YouTube, Vimeo, Drive, or .mp4 links on the left to deploy.
                </p>
              </div>
            )}
          </div>

          {/* ── Published Week Video Playlist (Supports 1, 3, 5+ Videos with Trash Delete) ── */}
          {weekVideos.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Published Week {selectedWeek} Playlist ({weekVideos.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddAnotherVideoRow}
                  className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Another Video</span>
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(() => {
                  const activeIdx = weekVideos.findIndex((v) => v.id === selectedVideo?.id)
                  return weekVideos.map((vid, idx) => {
                    const isCurrent = selectedVideo?.id === vid.id
                    const isUpNext = activeIdx >= 0 && idx === activeIdx + 1
                    const isDeleting = deletingVideoId === vid.id
                    return (
                      <div
                        key={vid.id}
                        onClick={() => {
                          setAutoPlayLive(true)
                          setSelectedVideo(vid)
                        }}
                        className={`flex items-center justify-between gap-2.5 p-3 rounded-2xl border cursor-pointer transition ${
                          isCurrent
                            ? 'border-emerald-500/60 bg-emerald-500/10 text-white shadow'
                            : isUpNext
                            ? 'border-cyan-500/50 bg-cyan-500/10 text-slate-100'
                            : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                              isCurrent
                                ? 'bg-emerald-500 text-slate-950'
                                : isUpNext
                                ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-bold truncate">
                                {sanitizeStudioLessonTitle(vid.title, Number(vid.week_number) || selectedWeek, selectedTrackSlug)}
                              </p>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black uppercase tracking-wider shrink-0">
                                  ▶ Now Playing
                                </span>
                              )}
                              {isUpNext && (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[9px] font-extrabold uppercase tracking-wider shrink-0">
                                  Up Next
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 truncate">
                              {(() => {
                                const resolvedItem = resolveVideoSource(
                                  vid.video_url || vid.stream_url || vid.embed_url || vid.youtube_url || ''
                                )
                                return resolvedItem.provider || (resolvedItem.type === 'video' ? '1080p MP4' : 'Video Stream')
                              })()} • Order #{idx + 1} (ID #{vid.id})
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={(e) => {
                            e.stopPropagation()
                            void handleDeleteChapter(vid.id)
                          }}
                          title="Delete this video from PostgreSQL"
                          className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/20 transition shrink-0 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )
                  })
                })()}
              </div>
            </div>
          )}

          {/* Active Video Metadata Card */}
          {selectedVideo ? (
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                    Week {selectedVideo.week_number} Online • Video ID #{selectedVideo.id}
                  </span>
                  <h4 className="text-sm font-bold text-white mt-1">
                    {sanitizeStudioLessonTitle(
                      selectedVideo.title,
                      Number(selectedVideo.week_number) || selectedWeek,
                      selectedTrackSlug
                    )}
                  </h4>
                </div>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  {Math.round((selectedVideo.duration_seconds || 180) / 60)} min
                </span>
              </div>

              {selectedVideo.sop && (
                <div className="text-xs text-slate-300 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <strong className="text-slate-400 block text-[10px] uppercase">SOP Protocol:</strong>
                  {sanitizeStudioText(selectedVideo.sop)}
                </div>
              )}

              {selectedVideo.reading_material && (
                <p className="text-xs text-slate-400 line-clamp-3">
                  {sanitizeStudioText(selectedVideo.reading_material)}
                </p>
              )}

              {selectedVideo.checklist_items && selectedVideo.checklist_items.length > 0 && (
                <div className="space-y-1 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Practical Tasks ({selectedVideo.checklist_items.length})
                  </span>
                  <div className="space-y-1">
                    {selectedVideo.checklist_items.map((it) => (
                      <div key={it.id} className="text-xs text-slate-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>{it.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {((selectedVideo.quiz_questions && selectedVideo.quiz_questions.length > 0) || (selectedVideo.quiz_json && selectedVideo.quiz_json.length > 0)) && (
                <div className="space-y-1 pt-1 border-t border-slate-900">
                  <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1">
                    <HelpCircle className="w-3 h-3" />
                    <span>Certification Assessment ({(selectedVideo.quiz_questions || selectedVideo.quiz_json || []).length} Questions)</span>
                  </span>
                  <p className="text-[11px] text-slate-400">
                    Linear quiz automatically embedded in Step 3 for student grading &amp; badge unlock.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-center">
              <p className="text-xs text-slate-400">Week {selectedWeek} content is currently blank.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Create New Course Track */}
      {showNewCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-amber-400" />
                <span>Create New Vocational Track</span>
              </h3>
              <button onClick={() => setShowNewCourseModal(false)} className="text-slate-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Track Title *</label>
                <input
                  type="text"
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  placeholder="e.g. Electric Vehicle Maintenance & Battery Repair"
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                <select
                  value={newCourseCategory}
                  onChange={(e) => setNewCourseCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="Technical">Technical</option>
                  <option value="Energy">Energy</option>
                  <option value="Agriculture">Agriculture</option>
                  <option value="Personal Services">Personal Services</option>
                  <option value="Hospitality">Hospitality</option>
                  <option value="Creative">Creative</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCourseModal(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCourse}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow"
                >
                  {isCreatingCourse ? 'Creating...' : 'Create Track'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
