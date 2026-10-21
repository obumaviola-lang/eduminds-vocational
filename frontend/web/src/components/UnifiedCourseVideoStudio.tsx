import { useState, useEffect, useRef } from 'react'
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
  Sliders,
  Sparkles,
  Zap,
  Layers,
  CheckSquare,
  Plus,
  BookOpen,
  Clock,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Globe2,
  Copy,
  Check,
  Loader2,
  Languages,
} from 'lucide-react'
import { BASE_URL, API_ORIGIN } from '../api/config'
import { getStoredToken } from '../lib/auth'
import { previewChapterTranslation, translateText, type PreviewTranslationResult } from '../services/translationApi'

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

export interface VideoModuleItem {
  id: number
  vocational_skill_id: number
  week_number: number
  title: string
  video_url: string
  stream_url?: string
  thumbnail_url?: string
  duration_seconds?: number
  order_index?: number
  sop?: string
  reading_material?: string
  checklist_items?: Array<{ id: number; text: string; order_index: number }>
  created_at?: string
}

export type UploadPhase = 'idle' | 'uploading' | 'processing' | 'ready' | 'error'

const DEFAULT_TRACKS: VocationalTrackMeta[] = [
  { id: 1, slug: 'barbing', title: 'Professional Barbing', category: 'Personal Services', total_weeks: 8, total_chapters: 0, weeks_with_videos: [1] },
  { id: 2, slug: 'catering', title: 'Professional Catering & Culinary Arts', category: 'Hospitality', total_weeks: 12, total_chapters: 0, weeks_with_videos: [] },
  { id: 3, slug: 'hairdressing', title: 'Hairdressing & Beauty Therapy', category: 'Personal Services', total_weeks: 12, total_chapters: 0, weeks_with_videos: [] },
  { id: 4, slug: 'tailoring', title: 'Tailoring & Fashion Design', category: 'Creative', total_weeks: 12, total_chapters: 0, weeks_with_videos: [] },
  { id: 5, slug: 'solar', title: 'Solar Power Installation & Maintenance', category: 'Energy', total_weeks: 12, total_chapters: 0, weeks_with_videos: [] },
  { id: 6, slug: 'marine-engine', title: 'Marine Engine Repair', category: 'Technical', total_weeks: 12, total_chapters: 0, weeks_with_videos: [] },
  { id: 7, slug: 'aquaculture', title: 'Sustainable Aquaculture', category: 'Agriculture', total_weeks: 12, total_chapters: 0, weeks_with_videos: [] },
  { id: 8, slug: 'welding', title: 'Welding & Fabrication', category: 'Technical', total_weeks: 12, total_chapters: 0, weeks_with_videos: [] },
  { id: 9, slug: 'plumbing', title: 'Plumbing & Irrigation Systems', category: 'Technical', total_weeks: 12, total_chapters: 0, weeks_with_videos: [] },
]

export default function UnifiedCourseVideoStudio() {
  const token = getStoredToken()

  // Track & Week selections
  const [tracks, setTracks] = useState<VocationalTrackMeta[]>(DEFAULT_TRACKS)
  const [selectedTrackSlug, setSelectedTrackSlug] = useState<string>('barbing')
  const [selectedWeek, setSelectedWeek] = useState<number>(1)
  const [viewMode, setViewMode] = useState<'selected_week' | 'all_weeks'>('selected_week')

  // Video list state
  const [videos, setVideos] = useState<VideoModuleItem[]>([])
  const [loadingList, setLoadingList] = useState(false)
  const [selectedVideo, setSelectedVideo] = useState<VideoModuleItem | null>(null)

  // Upload form state
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [orderIndex, setOrderIndex] = useState(1)
  const [sop, setSop] = useState('')
  const [readingMaterial, setReadingMaterial] = useState('')

  // Upload & transcoding state
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>('idle')
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  // Practical checklist state
  const [newChecklistText, setNewChecklistText] = useState('')
  const [isAddingChecklist, setIsAddingChecklist] = useState(false)

  // AI Translation Preview (NKENNEAi) state
  const [showTranslationPreview, setShowTranslationPreview] = useState(false)
  const [translationTargetLang, setTranslationTargetLang] = useState('pcm')
  const [isTranslatingPreview, setIsTranslatingPreview] = useState(false)
  const [previewResult, setPreviewResult] = useState<PreviewTranslationResult | null>(null)
  const [sandboxPhrase, setSandboxPhrase] = useState('')
  const [sandboxResult, setSandboxResult] = useState<string | null>(null)
  const [isTranslatingSandbox, setIsTranslatingSandbox] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  async function handleGeneratePreview() {
    setIsTranslatingPreview(true)
    try {
      const res = await previewChapterTranslation({
        title: title || selectedVideo?.title,
        sop: sop || selectedVideo?.sop,
        reading_material: readingMaterial || selectedVideo?.reading_material,
        target_lang: translationTargetLang,
      })
      setPreviewResult(res)
    } catch (err: any) {
      console.warn('AI translation preview error:', err)
      alert(err?.response?.data?.detail || 'Could not fetch NKENNEAi translation preview.')
    } finally {
      setIsTranslatingPreview(false)
    }
  }

  async function handleTestSandbox() {
    if (!sandboxPhrase.trim()) return
    setIsTranslatingSandbox(true)
    try {
      const res = await translateText(sandboxPhrase, translationTargetLang, 'vocational technical shop instruction')
      setSandboxResult(res.translated)
    } catch (err: any) {
      console.warn('Sandbox translation error:', err)
    } finally {
      setIsTranslatingSandbox(false)
    }
  }

  function handleCopyText(text: string, fieldId: string) {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text)
    }
    setCopiedField(fieldId)
    setTimeout(() => setCopiedField(null), 2000)
  }

  // HTML5 Video Player controls
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1)

  // Active track object
  const activeTrack = tracks.find((t) => t.slug === selectedTrackSlug) || tracks[0]

  // Default lesson title presets based on course & week
  useEffect(() => {
    if (!title || title.startsWith('Week ')) {
      setTitle(`Week ${selectedWeek}: ${activeTrack.title} Practical Lab`)
    }
  }, [selectedTrackSlug, selectedWeek, activeTrack.title])

  // Fetch available courses
  useEffect(() => {
    fetchTracks()
  }, [])

  // Fetch videos whenever track or week selection changes
  useEffect(() => {
    fetchVideos()
  }, [selectedTrackSlug, selectedWeek, viewMode])

  async function fetchTracks() {
    try {
      const res = await axios.get(`${BASE_URL}/admin/courses/tracks`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.data && res.data.tracks && res.data.tracks.length > 0) {
        setTracks(res.data.tracks)
      }
    } catch (err) {
      console.warn('Could not fetch dynamic track list, using default roster:', err)
    }
  }

  async function fetchVideos() {
    setLoadingList(true)
    try {
      let endpoint = `${BASE_URL}/admin/courses/${selectedTrackSlug}/weeks/${selectedWeek}/videos`
      if (viewMode === 'all_weeks') {
        endpoint = `${BASE_URL}/admin/courses/${selectedTrackSlug}/videos`
      }

      const res = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (res.data && res.data.videos) {
        setVideos(res.data.videos)
        if (res.data.videos.length > 0) {
          // If no video selected or selected is from another track, pick first
          if (!selectedVideo || !res.data.videos.some((v: VideoModuleItem) => v.id === selectedVideo.id)) {
            setSelectedVideo(res.data.videos[0])
          }
        } else {
          setSelectedVideo(null)
        }
      }
    } catch (err: any) {
      console.error('Failed to load course videos:', err)
      setVideos([])
    } finally {
      setLoadingList(false)
    }
  }

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
      setErrorMessage(null)
    }
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(true)
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(false)
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const dropped = e.dataTransfer.files[0]
      if (dropped.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi)$/i.test(dropped.name)) {
        setFile(dropped)
        setErrorMessage(null)
      } else {
        setErrorMessage('Please drop a valid video file (.mp4, .mov, .webm, .mkv).')
      }
    }
  }

  async function handleUploadSubmit(e: FormEvent) {
    e.preventDefault()
    if (!file) {
      setErrorMessage('Please select or drag a video file to upload.')
      return
    }

    setErrorMessage(null)
    setUploadPhase('uploading')
    setUploadProgress(0)
    setStatusMessage(`Uploading video to ${activeTrack.title} Week ${selectedWeek}...`)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('title', title)
    formData.append('order_index', String(orderIndex))
    if (sop) formData.append('sop', sop)
    if (readingMaterial) formData.append('reading_material', readingMaterial)

    try {
      const res = await axios.post(
        `${BASE_URL}/admin/courses/${selectedTrackSlug}/weeks/${selectedWeek}/videos`,
        formData,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: 0,
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
              setUploadProgress(percent)
              if (percent >= 100) {
                setUploadPhase('processing')
                setStatusMessage(
                  'Transcoding: H.264 AVC, AAC Stereo 48kHz, 1080p @ 30fps, FastStart moov header...'
                )
              }
            }
          },
        }
      )

      if (res.status === 201 || res.status === 200) {
        setUploadPhase('ready')
        setStatusMessage(`Successfully published to ${activeTrack.title} Week ${selectedWeek}!`)
        setFile(null)
        await fetchTracks()
        await fetchVideos()
        if (res.data && res.data.chapter) {
          setSelectedVideo(res.data.chapter)
        }
      }
    } catch (err: any) {
      setUploadPhase('error')
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        'An error occurred during video upload and FFmpeg transcoding.'
      setErrorMessage(msg)
    }
  }

  async function handleDelete(chapterId: number) {
    if (!window.confirm('Are you sure you want to delete this video chapter from the curriculum?')) {
      return
    }

    try {
      await axios.delete(
        `${BASE_URL}/admin/courses/${selectedTrackSlug}/weeks/${selectedWeek}/videos/${chapterId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (selectedVideo?.id === chapterId) {
        setSelectedVideo(null)
      }
      await fetchTracks()
      await fetchVideos()
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to delete video chapter.')
    }
  }

  async function handleAddChecklist(e: FormEvent) {
    e.preventDefault()
    if (!selectedVideo || !newChecklistText.trim()) return

    setIsAddingChecklist(true)
    try {
      const form = new FormData()
      form.append('text', newChecklistText.trim())
      form.append('order_index', String((selectedVideo.checklist_items?.length || 0) + 1))

      await axios.post(
        `${BASE_URL}/admin/courses/${selectedTrackSlug}/weeks/${selectedVideo.week_number}/videos/${selectedVideo.id}/checklist`,
        form,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setNewChecklistText('')
      await fetchVideos()
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to add checklist item.')
    } finally {
      setIsAddingChecklist(false)
    }
  }

  function handleSpeedChange(speed: number) {
    setPlaybackSpeed(speed)
    if (videoRef.current) {
      videoRef.current.playbackRate = speed
    }
  }

  function resolveVideoSrc(url?: string): string {
    if (!url) return ''
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }
    return `${API_ORIGIN}${url}`
  }

  const weekOptions = Array.from({ length: activeTrack.total_weeks || 12 }, (_, i) => i + 1)

  return (
    <div className="space-y-8 text-slate-100">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 p-6 md:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs uppercase tracking-wider mb-2">
              <Film className="w-4 h-4" />
              <span>Universal Vocational Video Engine & Curriculum Studio</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              Course Video Management & Transcoding Studio
            </h1>
            <p className="text-slate-300 text-sm md:text-base mt-2 max-w-3xl leading-relaxed">
              Dynamically upload, transcode, and publish high-definition vocational lessons for any course and week.
              Every video is automatically standardized to 1080p @ 30fps H.264 AVC with HTML5 FastStart moov headers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                fetchTracks()
                fetchVideos()
              }}
              disabled={loadingList}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 text-sm font-medium transition-all shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${loadingList ? 'animate-spin text-indigo-400' : ''}`} />
              <span>Refresh Studio</span>
            </button>
          </div>
        </div>

        {/* Global Standard Badges */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Zap className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>
              <strong>Video Codec:</strong> H.264 High Profile 4.1
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Layers className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>
              <strong>Resolution:</strong> 1080p @ 30fps
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Sliders className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>
              <strong>Audio:</strong> AAC Stereo 48kHz
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>
              <strong>Header:</strong> HTML5 FastStart (+faststart)
            </span>
          </div>
        </div>
      </div>

      {/* Dynamic Course & Week Selector Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Course Selector Dropdown */}
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Select Vocational Course Track:
            </label>
            <div className="relative">
              <select
                value={selectedTrackSlug}
                onChange={(e) => {
                  setSelectedTrackSlug(e.target.value)
                  setSelectedWeek(1)
                }}
                className="w-full appearance-none bg-slate-950 border border-slate-700 text-white font-semibold py-3 px-4 pr-10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              >
                {tracks.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title} ({t.category}) — {t.total_weeks} Weeks
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Week Selector Chips */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Target Curriculum Week:
              </label>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('selected_week')}
                  className={`px-2.5 py-1 rounded-md transition ${
                    viewMode === 'selected_week' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Week {selectedWeek} Only
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('all_weeks')}
                  className={`px-2.5 py-1 rounded-md transition ${
                    viewMode === 'all_weeks' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All Weeks ({videos.length})
                </button>
              </div>
            </div>

            {/* Week Pills */}
            <div className="flex flex-wrap gap-1.5">
              {weekOptions.map((wk) => {
                const isSelected = selectedWeek === wk
                const hasVideos = activeTrack.weeks_with_videos?.includes(wk)
                return (
                  <button
                    key={wk}
                    type="button"
                    onClick={() => {
                      setSelectedWeek(wk)
                      setViewMode('selected_week')
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all relative ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                        : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                  >
                    <span>W{wk}</span>
                    {hasVideos && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute top-1 right-1" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Course Quick Summary */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-200">Active Course:</span>
            <span className="text-indigo-400 font-bold">{activeTrack.title}</span>
            <span className="text-slate-600">•</span>
            <span>{activeTrack.category}</span>
          </div>
          <div className="flex items-center gap-3">
            <span>
              Targeting: <strong className="text-white">Week {selectedWeek}</strong>
            </span>
            <span>
              Published Lessons: <strong className="text-emerald-400">{videos.length}</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Upload Form */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-indigo-400" />
                <span>Upload & Transcode Training Lesson</span>
              </h2>
              <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full">
                {activeTrack.slug} • Week {selectedWeek}
              </span>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              {/* Drag & Drop Area */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
                  isDragOver
                    ? 'border-indigo-400 bg-indigo-950/20'
                    : file
                    ? 'border-indigo-500/60 bg-slate-800/50'
                    : 'border-slate-700 hover:border-slate-600 bg-slate-950/40'
                }`}
                onClick={() => document.getElementById('universal-video-file-input')?.click()}
              >
                <input
                  id="universal-video-file-input"
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm,video/x-matroska,video/avi"
                  className="hidden"
                  onChange={handleFileSelect}
                />

                <div className="flex flex-col items-center justify-center space-y-2">
                  <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-full ring-4 ring-indigo-500/5">
                    <Film className="w-6 h-6" />
                  </div>
                  {file ? (
                    <div>
                      <p className="text-sm font-semibold text-indigo-300">{file.name}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready to transcode
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-slate-200">
                        Drag and drop your training video here, or <span className="text-indigo-400 underline">browse</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        MP4, MOV, WebM, MKV (Standardized to 1080p @ 30fps H.264 / AAC)
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Lesson Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Lesson Module Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`e.g. ${activeTrack.title} Fundamentals`}
                  required
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Order Index */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Lesson Order Index
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Course & Week Target Indicator */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Assigned Curriculum
                  </label>
                  <input
                    type="text"
                    disabled
                    value={`${activeTrack.slug} • Week ${selectedWeek}`}
                    className="w-full px-4 py-2.5 bg-slate-800/60 border border-slate-700 rounded-xl text-indigo-300 font-medium text-sm cursor-not-allowed"
                  />
                </div>
              </div>

              {/* SOP Protocol */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Standard Operating Procedure (SOP) Protocol
                </label>
                <textarea
                  rows={2}
                  value={sop}
                  onChange={(e) => setSop(e.target.value)}
                  placeholder="e.g. Mandatory safety calibration protocol before practical execution..."
                  className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-xs"
                />
              </div>

              {/* Reading Material */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Reading Notes / Workshop Handbook Guide
                </label>
                <textarea
                  rows={2}
                  value={readingMaterial}
                  onChange={(e) => setReadingMaterial(e.target.value)}
                  placeholder="Essential theory, regional industry contexts, and tool setup..."
                  className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-xs"
                />
              </div>

              {/* Optional AI Translation Preview (NKENNEAi Nigerian Pidgin) */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <Languages className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-white">AI Translation Preview</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-semibold">
                          NKENNEAi Pidgin
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Preview chapter text in Nigerian Pidgin before publishing
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowTranslationPreview((p) => !p)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                  >
                    <span>{showTranslationPreview ? 'Hide' : 'Test Preview'}</span>
                    {showTranslationPreview ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                </div>

                {showTranslationPreview && (
                  <div className="pt-3 border-t border-slate-800/80 space-y-3">
                    {/* Controls & Generate Button */}
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                      <div className="flex items-center gap-1.5">
                        <label className="text-[11px] font-semibold text-slate-300">Dialect:</label>
                        <select
                          value={translationTargetLang}
                          onChange={(e) => setTranslationTargetLang(e.target.value)}
                          className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        >
                          <option value="pcm">🇳🇬 Nigerian Pidgin (Default)</option>
                          <option value="ha">🇳🇬 Hausa (HA)</option>
                          <option value="yo">🇳🇬 Yoruba (YO)</option>
                          <option value="ig">🇳🇬 Igbo (IG)</option>
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={handleGeneratePreview}
                        disabled={isTranslatingPreview}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-950/50 disabled:opacity-50 transition"
                      >
                        {isTranslatingPreview ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>{isTranslatingPreview ? 'Translating...' : 'Generate Preview'}</span>
                      </button>
                    </div>

                    {/* Preview Results */}
                    {previewResult && (
                      <div className="space-y-2.5 bg-slate-900/40 p-3 rounded-xl border border-emerald-500/20">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-400">
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Preview Generated ({previewResult.language_name})</span>
                          </span>
                          <span className="text-slate-500 font-mono text-[9px]">NKENNEAi Test Mode</span>
                        </div>

                        {previewResult.preview.title_pidgin && (
                          <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-bold text-slate-400">Title (Pidgin)</span>
                              <button
                                type="button"
                                onClick={() => handleCopyText(previewResult.preview.title_pidgin!, 'title')}
                                className="text-[10px] text-slate-400 hover:text-emerald-300 flex items-center gap-1"
                              >
                                {copiedField === 'title' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedField === 'title' ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                            <p className="text-xs font-medium text-emerald-300">{previewResult.preview.title_pidgin}</p>
                          </div>
                        )}

                        {previewResult.preview.sop_pidgin && (
                          <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-bold text-slate-400">SOP Protocol (Pidgin)</span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSop(previewResult.preview.sop_pidgin!)
                                    handleCopyText(previewResult.preview.sop_pidgin!, 'sop-use')
                                  }}
                                  className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 hover:bg-emerald-900 transition flex items-center gap-1"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>{copiedField === 'sop-use' ? 'Applied!' : 'Apply to SOP Field'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(previewResult.preview.sop_pidgin!, 'sop')}
                                  className="text-[10px] text-slate-400 hover:text-emerald-300 flex items-center gap-1"
                                >
                                  {copiedField === 'sop' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                  <span>{copiedField === 'sop' ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">{previewResult.preview.sop_pidgin}</p>
                          </div>
                        )}

                        {previewResult.preview.reading_material_pidgin && (
                          <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-bold text-slate-400">Reading Notes (Pidgin)</span>
                              <button
                                type="button"
                                onClick={() => handleCopyText(previewResult.preview.reading_material_pidgin!, 'reading')}
                                className="text-[10px] text-slate-400 hover:text-emerald-300 flex items-center gap-1"
                              >
                                {copiedField === 'reading' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedField === 'reading' ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{previewResult.preview.reading_material_pidgin}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Quick Sandbox Tester */}
                    <div className="p-2.5 bg-slate-900/50 rounded-xl border border-slate-800 space-y-2">
                      <label className="block text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                        Quick Phrase Sandbox (Test Custom Instruction)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={sandboxPhrase}
                          onChange={(e) => setSandboxPhrase(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleTestSandbox(); } }}
                          placeholder="e.g. Ensure you disconnect power before starting to clean clipper blades..."
                          className="flex-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        />
                        <button
                          type="button"
                          onClick={handleTestSandbox}
                          disabled={isTranslatingSandbox || !sandboxPhrase.trim()}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 rounded text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
                        >
                          {isTranslatingSandbox ? <Loader2 className="w-3 h-3 animate-spin" /> : <Globe2 className="w-3 h-3" />}
                          <span>Test</span>
                        </button>
                      </div>

                      {sandboxResult && (
                        <div className="p-2 bg-slate-950 rounded border border-emerald-500/30 flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <span className="text-[9px] font-bold text-emerald-400 uppercase">Naijá:</span>
                            <p className="text-xs text-slate-100">{sandboxResult}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyText(sandboxResult, 'sandbox')}
                            className="p-1 text-slate-400 hover:text-emerald-300 shrink-0"
                            title="Copy"
                          >
                            {copiedField === 'sandbox' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Upload & Progress Tracker */}
              {uploadPhase !== 'idle' && (
                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-300 flex items-center gap-1.5">
                      {uploadPhase === 'uploading' && <UploadCloud className="w-4 h-4 text-indigo-400 animate-bounce" />}
                      {uploadPhase === 'processing' && <RefreshCw className="w-4 h-4 text-teal-400 animate-spin" />}
                      {uploadPhase === 'ready' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      {uploadPhase === 'error' && <AlertCircle className="w-4 h-4 text-rose-400" />}
                      <span>{statusMessage}</span>
                    </span>
                    <span className="text-indigo-400 font-bold">{uploadProgress}%</span>
                  </div>

                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        uploadPhase === 'error'
                          ? 'bg-rose-500'
                          : uploadPhase === 'processing'
                          ? 'bg-gradient-to-r from-indigo-500 via-teal-400 to-emerald-400 animate-pulse'
                          : 'bg-indigo-500'
                      }`}
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl flex items-center gap-2 text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Action Button */}
              <button
                type="submit"
                disabled={uploadPhase === 'uploading' || uploadPhase === 'processing'}
                className="w-full py-3 px-5 bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-950/50 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UploadCloud className="w-5 h-5" />
                <span>
                  {uploadPhase === 'uploading'
                    ? 'Uploading File...'
                    : uploadPhase === 'processing'
                    ? 'Transcoding 1080p @ 30fps...'
                    : `Process & Publish to ${activeTrack.title} W${selectedWeek}`}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: HTML5 Video Preview Player */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Play className="w-5 h-5 text-indigo-400" />
                <span>HTML5 Inline Video Preview Player</span>
              </h2>
              {selectedVideo && (
                <span className="text-xs px-2.5 py-0.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded font-mono">
                  W{selectedVideo.week_number} • Lesson #{selectedVideo.order_index}
                </span>
              )}
            </div>

            {selectedVideo ? (
              <div className="space-y-4">
                {(() => {
                  const effectiveUrl = (selectedVideo as any).embed_url || (selectedVideo as any).youtube_url || selectedVideo.video_url || ''
                  const isYouTube = effectiveUrl.includes('youtu')
                  const ytEmbed = isYouTube ? (
                    effectiveUrl.includes('embed/')
                      ? effectiveUrl
                      : effectiveUrl.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/)
                      ? `https://www.youtube.com/embed/${effectiveUrl.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/)![1]}`
                      : effectiveUrl.match(/[?&]v=([a-zA-Z0-9_-]{11})/)
                      ? `https://www.youtube.com/embed/${effectiveUrl.match(/[?&]v=([a-zA-Z0-9_-]{11})/)![1]}`
                      : effectiveUrl
                  ) : null

                  return ytEmbed ? (
                    <div className="relative rounded-xl overflow-hidden bg-black border border-slate-800 shadow-2xl aspect-video group">
                      <iframe
                        src={ytEmbed}
                        title={selectedVideo.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none opacity-90 group-hover:opacity-100 transition-opacity">
                        <span className="px-2 py-0.5 bg-red-600/90 backdrop-blur text-[10px] font-mono text-white rounded border border-red-400/40 font-bold">
                          YouTube Embed
                        </span>
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-emerald-400 rounded border border-emerald-500/30">
                          1080p HD
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden bg-black border border-slate-800 shadow-2xl aspect-video group">
                      <video
                        ref={videoRef}
                        key={selectedVideo.video_url}
                        controls
                        playsInline
                        webkit-playsinline="true"
                        preload="metadata"
                        poster={selectedVideo.thumbnail_url ? resolveVideoSrc(selectedVideo.thumbnail_url) : undefined}
                        className="w-full h-full object-contain"
                      >
                        <source
                          src={resolveVideoSrc(selectedVideo.stream_url || selectedVideo.video_url)}
                          type="video/mp4; codecs=avc1.640028,mp4a.40.2"
                        />
                        <p className="p-4 text-center text-xs text-slate-400">
                          Your browser does not support HTML5 video streaming.
                        </p>
                      </video>

                      {/* Specification Overlay Badges */}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none opacity-90 group-hover:opacity-100 transition-opacity">
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-indigo-300 rounded border border-indigo-500/30">
                          1080p • 30fps
                        </span>
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-teal-300 rounded border border-teal-500/30">
                          H.264 (AVC)
                        </span>
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-emerald-300 rounded border border-emerald-500/30">
                          AAC 48kHz
                        </span>
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-amber-300 rounded border border-amber-500/30">
                          +FastStart
                        </span>
                      </div>
                    </div>
                  )
                })()}

                {/* Speed Controls */}
                <div className="flex items-center justify-between bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs">
                  <span className="text-slate-400 font-medium">Playback Rate:</span>
                  <div className="flex items-center gap-1.5">
                    {[0.75, 1, 1.25, 1.5, 2].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => handleSpeedChange(spd)}
                        className={`px-2.5 py-1 rounded font-mono text-xs transition-colors ${
                          playbackSpeed === spd
                            ? 'bg-indigo-600 text-white font-bold'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected Lesson Metadata */}
                <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800 space-y-2">
                  <h3 className="text-base font-bold text-white">{selectedVideo.title}</h3>
                  {selectedVideo.sop && (
                    <div className="text-xs text-amber-300/90 bg-amber-950/20 border border-amber-500/20 p-2.5 rounded-lg flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-amber-200">Mandatory SOP:</strong> {selectedVideo.sop}
                      </div>
                    </div>
                  )}
                  {selectedVideo.reading_material && (
                    <p className="text-xs text-slate-300 leading-relaxed">{selectedVideo.reading_material}</p>
                  )}
                </div>

                {/* Checklist Task Manager */}
                <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800 space-y-3">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
                    <CheckSquare className="w-4 h-4 text-indigo-400" />
                    <span>Practical Tasks ({selectedVideo.checklist_items?.length || 0})</span>
                  </span>

                  <ul className="space-y-1.5">
                    {selectedVideo.checklist_items && selectedVideo.checklist_items.length > 0 ? (
                      selectedVideo.checklist_items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center gap-2 text-xs text-slate-300 bg-slate-900/60 p-2 rounded-lg border border-slate-800"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          <span>{item.text}</span>
                        </li>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 italic">No checklist tasks added yet for this lesson.</p>
                    )}
                  </ul>

                  <form onSubmit={handleAddChecklist} className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Add practical task (e.g. Verify blade clearance)..."
                      value={newChecklistText}
                      onChange={(e) => setNewChecklistText(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                    />
                    <button
                      type="submit"
                      disabled={isAddingChecklist || !newChecklistText.trim()}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="text-center py-16 px-4 border border-dashed border-slate-800 rounded-xl bg-slate-950/30">
                <Film className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm font-medium">No video lesson selected</p>
                <p className="text-slate-500 text-xs mt-1">
                  Select a video from the curriculum roster below or upload a new lesson above.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Published Videos Roster */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              <span>
                {activeTrack.title} — {viewMode === 'all_weeks' ? 'All Weeks Library' : `Week ${selectedWeek} Lessons`}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Live curriculum modules published and accessible in student classrooms.
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 bg-slate-800 text-indigo-400 border border-slate-700 rounded-full self-start">
            Total Modules: {videos.length}
          </span>
        </div>

        {videos.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-800 rounded-xl">
            <p className="text-sm text-slate-400">
              No videos published for {activeTrack.title}{' '}
              {viewMode === 'all_weeks' ? 'yet.' : `in Week ${selectedWeek}.`}
            </p>
            <p className="text-xs text-slate-500 mt-1">Upload the first practical lesson using the studio above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {videos.map((vid) => {
              const isSelected = selectedVideo?.id === vid.id
              return (
                <div
                  key={vid.id}
                  className={`rounded-xl border p-4 transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'bg-slate-800/80 border-indigo-500 ring-2 ring-indigo-500/20'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded">
                        Week {vid.week_number} • Lesson #{vid.order_index || 1}
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{vid.duration_seconds ? Math.round(vid.duration_seconds) : 180}s</span>
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white line-clamp-2">{vid.title}</h4>
                    {vid.sop && (
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                        <strong>SOP:</strong> {vid.sop}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                    <button
                      onClick={() => setSelectedVideo(vid)}
                      className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isSelected ? 'In Player' : 'Preview'}</span>
                    </button>

                    <button
                      onClick={() => handleDelete(vid.id)}
                      className="p-1.5 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 rounded-lg transition-colors"
                      title="Delete Video Lesson"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
