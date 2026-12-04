import React, { useState, useEffect } from 'react'
import axios from 'axios'
import {
  BookOpen,
  Film,
  Play,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Link2,
  Plus,
  Trash2,
  Save,
  Layers,
  Calendar,
  FileText,
  ListChecks,
  X,
  Edit3,
  FolderPlus,
} from 'lucide-react'
import { API_ORIGIN, BASE_URL } from '../api/config'
import { getStoredToken } from '../lib/auth'
import {
  resolveVideoSource,
  resolvePlayableMediaUrl,
  UNIVERSAL_IFRAME_ALLOW,
} from '../lib/videoSource'
import { formatUploadError } from '../lib/videoUpload'

function YoutubeIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

export interface CourseTrack {
  id: number
  title: string
  category: string
  bayelsa_focus?: boolean
  total_chapters?: number
}

export interface ChapterItem {
  id: number
  vocational_skill_id: number
  title: string
  week_number: number
  video_url?: string
  stream_url?: string
  embed_url?: string
  youtube_url?: string
  duration_seconds?: number
  reading_material?: string
  sop?: string
  checklist_items?: Array<{ id: number; text: string; order_index: number }>
}

const INITIAL_TRACKS: CourseTrack[] = [
  { id: 4, title: 'Barbing & Modern Grooming', category: 'Personal Services', total_chapters: 8 },
  { id: 5, title: 'Catering & Culinary Arts', category: 'Hospitality', total_chapters: 8 },
  { id: 6, title: 'Hairdressing & Cosmetology', category: 'Personal Services', total_chapters: 8 },
  { id: 10, title: 'Fashion Design & Tailoring', category: 'Creative', total_chapters: 8 },
  { id: 9, title: 'Solar Energy Installation', category: 'Energy', total_chapters: 8 },
  { id: 1, title: 'Marine Engine Maintenance', category: 'Technical', total_chapters: 8 },
  { id: 2, title: 'Aquaculture & Fish Farming', category: 'Agriculture', total_chapters: 8 },
  { id: 3, title: 'Welding & Fabrication', category: 'Technical', total_chapters: 8 },
  { id: 7, title: 'Plumbing & Pipefitting', category: 'Technical', total_chapters: 8 },
]

export default function AdminContentManager({
  onContentChanged,
}: {
  onContentChanged?: () => void
}) {
  const token = getStoredToken()

  const [courses, setCourses] = useState<CourseTrack[]>(INITIAL_TRACKS)
  const [selectedCourseId, setSelectedCourseId] = useState<number>(4)
  const [weekNumber, setWeekNumber] = useState<number>(1)
  const [title, setTitle] = useState<string>('')
  const [description, setDescription] = useState<string>('')
  const [videoUrl, setVideoUrl] = useState<string>('https://youtu.be/Cn0gMCt5814')
  const [checklistItems, setChecklistItems] = useState<string[]>([
    'Inspect personal protective equipment (PPE) before starting',
    'Perform tool sanitization and sterilization protocol',
    'Follow standard workshop safety rules',
  ])
  const [newChecklistText, setNewChecklistText] = useState<string>('')

  // Course creation modal/state
  const [showNewCourseModal, setShowNewCourseModal] = useState<boolean>(false)
  const [newCourseTitle, setNewCourseTitle] = useState<string>('')
  const [newCourseCategory, setNewCourseCategory] = useState<string>('Technical')
  const [isCreatingCourse, setIsCreatingCourse] = useState<boolean>(false)

  // Status & loading
  const [loading, setLoading] = useState<boolean>(false)
  const [loadingChapters, setLoadingChapters] = useState<boolean>(false)
  const [courseChapters, setCourseChapters] = useState<ChapterItem[]>([])
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showToast, setShowToast] = useState<boolean>(false)

  const activeCourse = courses.find((c) => c.id === selectedCourseId) || courses[0]
  const resolvedPreview = resolveVideoSource(videoUrl)
  const hasValidPreview = resolvedPreview.type !== 'invalid'

  // Load courses on mount
  useEffect(() => {
    async function fetchCourses() {
      try {
        const res = await axios.get(`${BASE_URL}/admin/courses`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          setCourses(res.data)
        }
      } catch (err) {
        // Fallback to INITIAL_TRACKS
      }
    }
    fetchCourses()
  }, [token])

  // Load chapters for selected course
  useEffect(() => {
    async function fetchChapters() {
      if (!selectedCourseId) return
      setLoadingChapters(true)
      try {
        const res = await axios.get(`${BASE_URL}/chapters/${selectedCourseId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.data && Array.isArray(res.data)) {
          setCourseChapters(res.data)
        }
      } catch (err) {
        setCourseChapters([])
      } finally {
        setLoadingChapters(false)
      }
    }
    fetchChapters()
  }, [selectedCourseId, token])

  // Auto-populate form when selecting week from existing chapters
  useEffect(() => {
    const existing = courseChapters.find((c) => c.week_number === weekNumber)
    if (existing) {
      setTitle(existing.title || '')
      setDescription(existing.reading_material || existing.sop || '')
      setVideoUrl(existing.youtube_url || existing.embed_url || existing.video_url || '')
      if (existing.checklist_items && existing.checklist_items.length > 0) {
        setChecklistItems(existing.checklist_items.map((i) => i.text))
      }
    } else {
      if (selectedCourseId === 4 && weekNumber === 1) {
        setTitle('Week 1: Sanitation, Sterilization, and Tool Safety')
        setDescription('Comprehensive standard operating procedures for professional barber hygiene, autoclave sterilization, and cross-contamination prevention.')
        setVideoUrl('https://youtu.be/Cn0gMCt5814')
      } else {
        setTitle(`${activeCourse?.title || 'Vocational Track'} - Week ${weekNumber} Practical`)
        setDescription('')
        setVideoUrl('')
      }
    }
  }, [weekNumber, courseChapters, selectedCourseId])

  // Auto-hide toast
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 5000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  function handleAddChecklistItem() {
    if (newChecklistText.trim()) {
      setChecklistItems((prev) => [...prev, newChecklistText.trim()])
      setNewChecklistText('')
    }
  }

  function handleRemoveChecklistItem(index: number) {
    setChecklistItems((prev) => prev.filter((_, i) => i !== index))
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
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      )
      if (res.data) {
        setCourses((prev) => [...prev, res.data])
        setSelectedCourseId(res.data.id)
        setShowNewCourseModal(false)
        setNewCourseTitle('')
        setStatusMessage(`Course "${res.data.title}" created successfully!`)
        setShowToast(true)
        if (onContentChanged) onContentChanged()
      }
    } catch (err: any) {
      setStatusMessage(null)
      setErrorMessage(formatUploadError(err, 'Failed to create new course.'))
      setShowToast(true)
    } finally {
      setIsCreatingCourse(false)
    }
  }

  async function handleSaveModuleContent(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setErrorMessage('Please provide a lesson/module title.')
      setShowToast(true)
      return
    }

    if (videoUrl.trim() && resolveVideoSource(videoUrl).type === 'invalid') {
      setErrorMessage('Please enter a valid video link (Synthesia, YouTube, Vimeo, Loom, Drive, direct .mp4/.webm/.mov, or <iframe> embed snippet).')
      setShowToast(true)
      return
    }

    const normalizedUrl = videoUrl.trim() ? resolveVideoSource(videoUrl).src : undefined

    setLoading(true)
    setErrorMessage(null)
    setStatusMessage(null)

    const payload = {
      week_number: Number(weekNumber),
      title: title.trim(),
      description: description.trim() || undefined,
      video_url: normalizedUrl,
      checklist_items: checklistItems.filter((i) => i.trim().length > 0),
    }

    try {
      const res = await axios.post(
        `${BASE_URL}/admin/courses/${selectedCourseId}/modules`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      )

      if (res.data) {
        setStatusMessage(`Successfully published Week ${weekNumber} for ${activeCourse.title}!`)
        setShowToast(true)

        // Refresh chapters
        const updatedRes = await axios.get(`${BASE_URL}/chapters/${selectedCourseId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (updatedRes.data) {
          setCourseChapters(updatedRes.data)
        }

        if (onContentChanged) onContentChanged()
      }
    } catch (err: any) {
      setStatusMessage(null)
      setErrorMessage(formatUploadError(err, 'Failed to publish module content.'))
      setShowToast(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Toast Alert — prioritize errors over status messages */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md animate-in fade-in slide-in-from-bottom-5 duration-300">
          {errorMessage ? (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-950/90 border border-rose-500/40 text-rose-100 shadow-2xl backdrop-blur-md">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-bold text-sm text-rose-200">Publishing Error</p>
                <p className="break-words">{errorMessage}</p>
              </div>
              <button
                onClick={() => setShowToast(false)}
                className="text-rose-400/70 hover:text-rose-200 ml-auto shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : statusMessage ? (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-950/90 border border-emerald-500/40 text-emerald-100 shadow-2xl backdrop-blur-md">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-bold text-sm text-emerald-200">Content Published Successfully</p>
                <p>{statusMessage}</p>
              </div>
              <button
                onClick={() => setShowToast(false)}
                className="text-emerald-400/70 hover:text-emerald-200 ml-auto shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : null}
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 p-6 rounded-3xl shadow-xl backdrop-blur">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Course Content Management Studio (CMS)</h2>
                <span className="px-2 py-0.5 bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider rounded">
                  Live Publishing
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Create new vocational courses, configure weekly modules, write lesson descriptions, and deploy YouTube video streams.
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
          </div>
        </div>
      </div>

      {/* Main Grid: CMS Editor + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form: Course & Module Editor */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-amber-400" />
              <span>Curriculum Lesson Builder</span>
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              POST /api/v1/admin/courses/{selectedCourseId}/modules
            </span>
          </div>

          <form onSubmit={handleSaveModuleContent} className="space-y-5">
            {/* Course Selector Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  <span>Vocational Track</span>
                </label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => {
                    setSelectedCourseId(Number(e.target.value))
                    setWeekNumber(1)
                  }}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  <span>Curriculum Week (1-12)</span>
                </label>
                <select
                  value={weekNumber}
                  onChange={(e) => setWeekNumber(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => (
                    <option key={w} value={w}>
                      Week {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick 12-Week Chips */}
            <div>
              <div className="grid grid-cols-6 sm:grid-cols-12 gap-1 mb-1">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => {
                  const hasModule = courseChapters.some((c) => c.week_number === w)
                  return (
                    <button
                      type="button"
                      key={w}
                      onClick={() => setWeekNumber(w)}
                      className={`py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex flex-col items-center justify-center ${
                        weekNumber === w
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md shadow-amber-500/20'
                          : hasModule
                          ? 'bg-slate-800/80 border border-slate-700 text-amber-300'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>W{w}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Lesson Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span>Lesson / Module Title *</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Week 1: Sanitation, Sterilization, and Tool Safety"
                required
                className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-2xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition"
              />
            </div>

            {/* Video URL */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Video Link or Embed URL</span>
                </span>
                <span className="text-[10px] text-amber-400/80">Auto-normalized</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="Paste Synthesia, YouTube, Vimeo, Drive, or .mp4 link..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-700 rounded-2xl text-slate-100 placeholder-slate-500 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  />
                  <Link2 className="w-5 h-5 text-cyan-400 absolute left-3.5 top-3.5" />
                </div>
                {hasValidPreview && resolvedPreview.provider && (
                  <span className="shrink-0 text-[11px] font-bold px-2.5 py-2 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 whitespace-nowrap">
                    {resolvedPreview.provider}
                  </span>
                )}
              </div>
            </div>

            {/* Lesson Description & SOP */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Lesson Description & Workshop Reading Material
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter learning objectives, step-by-step Standard Operating Procedures (SOP), tool specifications, and safety guidelines..."
                className="w-full p-3.5 bg-slate-950 border border-slate-700 rounded-2xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            {/* Workshop Practical Checklist Items */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5 text-amber-400" />
                  <span>Practical Workshop Checklist Criteria ({checklistItems.length})</span>
                </span>
              </label>

              <div className="space-y-2 mb-2">
                {checklistItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-mono flex items-center justify-center font-bold">
                        {idx + 1}
                      </span>
                      <span>{item}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistItem(idx)}
                      className="text-slate-500 hover:text-rose-400 p-1"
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
                  placeholder="Add workshop task (e.g. Verify blade alignment & sanitize clipper guards)"
                  className="flex-1 px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
                <button
                  type="button"
                  onClick={handleAddChecklistItem}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/40 flex items-start gap-2 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="break-words">{errorMessage}</span>
              </div>
            )}

            {/* Submit Action Button */}
            <button
              type="submit"
              disabled={loading || !title.trim()}
              className="w-full py-4 bg-gradient-to-r from-amber-500 via-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black rounded-2xl shadow-xl shadow-amber-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 uppercase tracking-wider text-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Publishing to Student Portal...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>Publish & Save Content</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Live Player Preview & Course Curriculum Directory */}
        <div className="lg:col-span-5 space-y-6">
          {/* Player Preview */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Play className="w-4 h-4 text-emerald-400" />
                <span>Live Video Embed Preview</span>
              </h3>
              <span className="text-[11px] px-2 py-0.5 bg-slate-800 text-slate-300 border border-slate-700 rounded-lg font-mono">
                Week {weekNumber}
              </span>
            </div>

            {hasValidPreview ? (
              <div className="space-y-3">
                <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-2xl">
                  {resolvedPreview.type === 'video' ? (
                    <video
                      src={resolvePlayableMediaUrl(resolvedPreview.src, API_ORIGIN)}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <iframe
                      src={resolvedPreview.src}
                      title={`${resolvedPreview.provider || 'Video'} Preview`}
                      className="w-full h-full border-0"
                      allow={UNIVERSAL_IFRAME_ALLOW}
                      allowFullScreen
                    />
                  )}
                </div>
                <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs space-y-1">
                  <span className="text-slate-400 font-semibold">
                    Live Stream Destination ({resolvedPreview.provider}):
                  </span>
                  <div className="font-mono text-[11px] text-emerald-400 break-all">
                    {resolvedPreview.src}
                  </div>
                </div>
              </div>
            ) : (
              <div className="aspect-video w-full rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 flex flex-col items-center justify-center text-center p-6 space-y-2">
                <Film className="w-8 h-8 text-slate-600" />
                <p className="text-xs font-semibold text-slate-300">No Video URL Configured</p>
                <p className="text-[11px] text-slate-500 max-w-xs">
                  Paste a Synthesia, YouTube, Vimeo, Loom, Google Drive, or direct .mp4/.webm/.mov link to stream on the student portal.
                </p>
              </div>
            )}
          </div>

          {/* Existing Modules Directory */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Track Modules ({courseChapters.length})</span>
              </h3>
              <span className="text-xs text-slate-400">{activeCourse.title}</span>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {loadingChapters ? (
                <div className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Loading modules...</span>
                </div>
              ) : courseChapters.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                  No modules created yet for this track. Use the editor to publish Week 1!
                </div>
              ) : (
                courseChapters.map((ch) => (
                  <div
                    key={ch.id}
                    onClick={() => setWeekNumber(ch.week_number)}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      weekNumber === ch.week_number
                        ? 'bg-amber-500/10 border-amber-500/40 text-white'
                        : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 bg-slate-800 text-amber-300 text-[10px] font-mono font-bold rounded">
                          W{ch.week_number}
                        </span>
                        <span className="text-xs font-semibold truncate">{ch.title}</span>
                      </div>
                      {ch.embed_url && (
                        <YoutubeIcon className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* New Course Modal */}
      {showNewCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-amber-400" />
                <span>Create New Course Track</span>
              </h3>
              <button
                onClick={() => setShowNewCourseModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Course Title *
                </label>
                <input
                  type="text"
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  placeholder="e.g. Drone Piloting & Precision Agriculture"
                  required
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Discipline Category
                </label>
                <select
                  value={newCourseCategory}
                  onChange={(e) => setNewCourseCategory(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Technical">Technical</option>
                  <option value="Personal Services">Personal Services</option>
                  <option value="Hospitality">Hospitality</option>
                  <option value="Creative">Creative</option>
                  <option value="Energy">Energy</option>
                  <option value="Agriculture">Agriculture</option>
                  <option value="Vocational">General Vocational</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCourseModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCourse || !newCourseTitle.trim()}
                  className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 rounded-xl text-xs font-bold hover:brightness-110 disabled:opacity-50"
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
