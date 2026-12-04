import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Film,
  Play,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Send,
  X,
  Layers,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Upload,
  Trash2,
  FileVideo,
  ListOrdered,
  HardDrive,
  Link2,
  Plus,
} from 'lucide-react'
import { API_ORIGIN, BASE_URL } from '../api/config'
import { getStoredToken } from '../lib/auth'
import {
  resolveVideoSource,
  resolvePlayableMediaUrl,
  UNIVERSAL_IFRAME_ALLOW,
} from '../lib/videoSource'
import {
  validateVideoFile,
  sanitizeVideoFileForFormData,
  formatFileSizeMb,
  formatUploadError,
  VIDEO_UPLOAD_TIMEOUT_MS,
  MAX_VIDEO_UPLOAD_MB,
} from '../lib/videoUpload'

export function YoutubeIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

export interface VideoSequenceItem {
  id: number
  title: string
  week_number: number
  order_index: number
  video_url: string
  stream_url?: string
  embed_url?: string
  youtube_url?: string
  thumbnail_url?: string
  duration_seconds?: number
  reading_material?: string
}

export interface CourseTrackItem {
  id: number
  slug: string
  title: string
  category?: string
  total_weeks: number
}

export const VOCATIONAL_COURSES: CourseTrackItem[] = [
  { id: 7, slug: 'barbing', title: 'Barbing & Modern Grooming', category: 'Personal Services', total_weeks: 12 },
  { id: 8, slug: 'catering', title: 'Catering & Culinary Arts', category: 'Hospitality', total_weeks: 12 },
  { id: 6, slug: 'hairdressing', title: 'Hairdressing & Cosmetology', category: 'Personal Services', total_weeks: 12 },
  { id: 5, slug: 'tailoring', title: 'Fashion Design & Tailoring', category: 'Creative', total_weeks: 12 },
  { id: 9, slug: 'solar', title: 'Solar Energy Installation', category: 'Energy', total_weeks: 12 },
  { id: 1, slug: 'marine-engine', title: 'Marine Engine Maintenance', category: 'Technical', total_weeks: 12 },
  { id: 2, slug: 'aquaculture', title: 'Aquaculture & Fish Farming', category: 'Agriculture', total_weeks: 12 },
  { id: 3, slug: 'welding', title: 'Welding & Fabrication', category: 'Technical', total_weeks: 12 },
  { id: 4, slug: 'plumbing', title: 'Plumbing & Pipefitting', category: 'Technical', total_weeks: 12 },
]

export function parseYouTubeEmbedUrl(url: string): string | null {
  const resolved = resolveVideoSource(url)
  return resolved.type !== 'invalid' ? resolved.src : null
}

function normalizeSlug(slugOrTitle?: string): string {
  if (!slugOrTitle) return 'barbing'
  const s = slugOrTitle.toLowerCase()
  if (s.includes('barb') || s.includes('groom')) return 'barbing'
  if (s.includes('cater') || s.includes('culinary')) return 'catering'
  if (s.includes('hair')) return 'hairdressing'
  if (s.includes('tailor') || s.includes('fashion') || s.includes('garment')) return 'tailoring'
  if (s.includes('solar') || s.includes('inverter')) return 'solar'
  if (s.includes('marine') || s.includes('engine')) return 'marine-engine'
  if (s.includes('aqua') || s.includes('fish')) return 'aquaculture'
  if (s.includes('weld')) return 'welding'
  if (s.includes('plumb')) return 'plumbing'
  return slugOrTitle
}

export interface VideoFormItem {
  id: string
  title: string
  sourceType: 'file' | 'youtube'
  file: File | null
  url: string
  status: 'idle' | 'uploading' | 'completed' | 'error'
  progress: number
  errorMessage?: string
}

export interface AdminVideoUploaderProps {
  initialCourseSlug?: string
  initialCourseId?: number
  initialWeekNumber?: number
  currentVideoUrl?: string
  variant?: 'standalone' | 'inline'
  isCollapsible?: boolean
  defaultExpanded?: boolean
  onVideoUpdated?: (data: any) => void
  onWeekSelect?: (week: number) => void
  onCourseSelect?: (course: CourseTrackItem) => void
  onClose?: () => void
}

function createEmptyVideoItem(): VideoFormItem {
  return {
    id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title: '',
    sourceType: 'file',
    file: null,
    url: '',
    status: 'idle',
    progress: 0,
  }
}

export default function AdminVideoUploader({
  initialCourseSlug = 'barbing',
  initialCourseId,
  initialWeekNumber = 1,
  currentVideoUrl = '',
  variant = 'standalone',
  isCollapsible = variant === 'inline',
  defaultExpanded = true,
  onVideoUpdated,
  onWeekSelect,
  onCourseSelect,
  onClose,
}: AdminVideoUploaderProps) {
  const token = getStoredToken()

  const [courses, setCourses] = useState<CourseTrackItem[]>(VOCATIONAL_COURSES)
  const [courseSlug, setCourseSlug] = useState<string>(normalizeSlug(initialCourseSlug))
  const [weekNumber, setWeekNumber] = useState<number>(initialWeekNumber)
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded)

  // Dynamic Video List (Multiple items in a sequence)
  const [videoItems, setVideoItems] = useState<VideoFormItem[]>([createEmptyVideoItem()])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [overallProgress, setOverallProgress] = useState(0)

  // Live Sequence Playlist for selected course & week
  const [existingVideos, setExistingVideos] = useState<VideoSequenceItem[]>([])
  const [loadingVideos, setLoadingVideos] = useState(false)
  const [previewVideoItem, setPreviewVideoItem] = useState<VideoSequenceItem | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  // Notification / Toast
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showToast, setShowToast] = useState(false)

  // Sync props
  useEffect(() => {
    if (initialCourseSlug) {
      setCourseSlug(normalizeSlug(initialCourseSlug))
    }
  }, [initialCourseSlug])

  useEffect(() => {
    if (initialWeekNumber && initialWeekNumber !== weekNumber) {
      setWeekNumber(initialWeekNumber)
    }
  }, [initialWeekNumber])

  const activeCourse =
    courses.find((c) => c.slug === courseSlug || normalizeSlug(c.slug) === courseSlug) ||
    courses[0]

  // Auto-dismiss toast
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 6000)
      return () => clearTimeout(timer)
    }
  }, [showToast])

  // Load active course tracks list from backend
  useEffect(() => {
    async function loadTracks() {
      try {
        const res = await axios.get(`${BASE_URL}/admin/courses/tracks`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        })
        if (res.data && res.data.tracks && Array.isArray(res.data.tracks) && res.data.tracks.length > 0) {
          const serverTracks: CourseTrackItem[] = res.data.tracks.map((t: any) => ({
            id: t.id,
            slug: t.slug,
            title: t.title,
            category: t.category,
            total_weeks: 12,
          }))
          setCourses(serverTracks)
        }
      } catch {
        // canonical fallback
      }
    }
    loadTracks()
  }, [token])

  // Fetch live video sequence for current course and week
  useEffect(() => {
    let isMounted = true
    async function fetchCourseWeekVideos() {
      if (!courseSlug || !weekNumber) return
      setLoadingVideos(true)
      try {
        let res
        try {
          res = await axios.get(
            `${BASE_URL}/admin/courses/${courseSlug}/weeks/${weekNumber}/videos`,
            {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            }
          )
        } catch {
          res = await axios.get(
            `${BASE_URL}/api/v1/admin/courses/${courseSlug}/weeks/${weekNumber}/videos`,
            {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            }
          )
        }
        if (isMounted && res.data && Array.isArray(res.data.videos)) {
          setExistingVideos(res.data.videos)
          if (res.data.videos.length > 0 && !previewVideoItem) {
            setPreviewVideoItem(res.data.videos[0])
          }
        }
      } catch {
        if (isMounted) {
          setExistingVideos([])
        }
      } finally {
        if (isMounted) setLoadingVideos(false)
      }
    }

    fetchCourseWeekVideos()
    return () => {
      isMounted = false
    }
  }, [courseSlug, weekNumber, token])

  function handleSelectWeek(w: number) {
    setWeekNumber(w)
    setPreviewVideoItem(null)
    if (onWeekSelect) {
      onWeekSelect(w)
    }
  }

  // ── Dynamic Video Array Controls ──────────────────────────────────────────
  function handleAddAnotherVideo() {
    setVideoItems((prev) => [...prev, createEmptyVideoItem()])
  }

  function handleRemoveVideo(id: string) {
    if (isSubmitting) return
    setVideoItems((prev) => {
      if (prev.length <= 1) return prev
      return prev.filter((item) => item.id !== id)
    })
  }

  function handleUpdateItem(id: string, updates: Partial<VideoFormItem>) {
    setVideoItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    )
  }

  // ── Form Submission (/api/admin/videos/upload) ─────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (isSubmitting) return

    // Validation
    const invalidItems = videoItems.filter((item) => {
      if (item.sourceType === 'file' && !item.file) return true
      if (item.sourceType === 'youtube' && resolveVideoSource(item.url).type === 'invalid') return true
      return false
    })

    if (invalidItems.length > 0) {
      setErrorMessage('Please provide a video file or a valid video link (Synthesia, YouTube, Vimeo, Loom, Drive, direct .mp4/.webm/.mov, or <iframe> embed) for all video entries.')
      setShowToast(true)
      return
    }

    setIsSubmitting(true)
    setOverallProgress(0)
    setErrorMessage(null)
    setStatusMessage(null)

    // Construct Multipart FormData payload
    const formData = new FormData()
    formData.append('course_id', String(initialCourseId || activeCourse.id))
    formData.append('course_slug', courseSlug)
    formData.append('course_name', activeCourse.title)
    formData.append('week_number', String(weekNumber))

    const manifest: any[] = []
    let fileIndex = 0

    videoItems.forEach((item, idx) => {
      const partTitle = item.title.trim() || `${activeCourse.title} - Week ${weekNumber} (Part ${idx + 1})`

      if (item.sourceType === 'file' && item.file) {
        const safeFile = sanitizeVideoFileForFormData(item.file)
        formData.append('files', safeFile, safeFile.name)
        manifest.push({
          title: partTitle,
          type: 'file',
          file_index: fileIndex,
          order: idx + 1,
        })
        fileIndex++
      } else {
        const resolvedUrl = resolveVideoSource(item.url)
        const normalizedUrl = resolvedUrl.type !== 'invalid' ? resolvedUrl.src : item.url.trim()
        manifest.push({
          title: partTitle,
          type: resolvedUrl.type === 'video' ? 'video' : 'url',
          url: normalizedUrl,
          order: idx + 1,
        })
      }

      const resolvedFormUrl = item.sourceType === 'youtube' ? resolveVideoSource(item.url) : null
      formData.append('titles', partTitle)
      formData.append('source_types', item.sourceType === 'file' ? 'file' : 'url')
      formData.append(
        'urls',
        item.sourceType === 'youtube'
          ? (resolvedFormUrl && resolvedFormUrl.type !== 'invalid' ? resolvedFormUrl.src : item.url.trim())
          : ''
      )
    })

    formData.append('manifest', JSON.stringify(manifest))

    // Mark items as uploading
    setVideoItems((prev) =>
      prev.map((item) => ({ ...item, status: 'uploading', progress: 0 }))
    )

    try {
      let response
      const reqConfig = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: VIDEO_UPLOAD_TIMEOUT_MS,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        onUploadProgress: (progressEvent: any) => {
          const total = progressEvent.total || 1
          const current = progressEvent.loaded
          const percent = Math.round((current * 100) / total)
          setOverallProgress(percent)
          setVideoItems((prev) =>
            prev.map((item) => ({ ...item, progress: percent }))
          )
        },
      }
      try {
        response = await axios.post(`${BASE_URL}/admin/videos/upload`, formData, reqConfig)
      } catch (primaryErr: any) {
        // Only fall back to /api/admin alias if the primary route returned 404/405 (never mask 413/422/500/502)
        const primaryStatus = primaryErr?.response?.status
        if (primaryStatus === 404 || primaryStatus === 405) {
          response = await axios.post(`${BASE_URL}/api/admin/videos/upload`, formData, reqConfig)
        } else {
          throw primaryErr
        }
      }

      if (response && response.data) {
        setVideoItems((prev) =>
          prev.map((item) => ({ ...item, status: 'completed', progress: 100 }))
        )

        const count = response.data.videos?.length || videoItems.length
        const msg =
          response.data.message ||
          `Successfully processed and uploaded ${count} video(s) for ${activeCourse.title} Week ${weekNumber}!`
        setErrorMessage(null)
        setStatusMessage(msg)
        setShowToast(true)

        // Refetch videos playlist
        try {
          const res = await axios.get(
            `${BASE_URL}/admin/courses/${courseSlug}/weeks/${weekNumber}/videos`,
            {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            }
          )
          if (res.data && Array.isArray(res.data.videos)) {
            setExistingVideos(res.data.videos)
            if (res.data.videos.length > 0) {
              setPreviewVideoItem(res.data.videos[res.data.videos.length - 1])
            }
          }
        } catch {
          // ignore
        }

        if (onVideoUpdated) {
          onVideoUpdated(response.data)
        }
      }
    } catch (err: any) {
      setStatusMessage(null)
      const errorDetail = formatUploadError(err, 'Failed to upload and save video sequence.')
      setErrorMessage(errorDetail)
      setShowToast(true)
      setVideoItems((prev) =>
        prev.map((item) => ({ ...item, status: 'error', errorMessage: errorDetail }))
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // ── Delete Video Sequence Item ────────────────────────────────────────────
  async function handleDeleteVideo(chapterId: number) {
    if (!window.confirm('Are you sure you want to remove this video sequence part?')) return
    setDeletingId(chapterId)
    try {
      await axios.delete(`${BASE_URL}/admin/chapters/${chapterId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setExistingVideos((prev) => prev.filter((v) => v.id !== chapterId))
      if (previewVideoItem?.id === chapterId) {
        setPreviewVideoItem(null)
      }
      setStatusMessage('Video part deleted from sequence.')
      setShowToast(true)
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Failed to delete video chapter.'
      setErrorMessage(msg)
      setShowToast(true)
    } finally {
      setDeletingId(null)
    }
  }

  // ── Render Individual Video Form Row (Tailwind UI) ────────────────────────
  const renderVideoFormItem = (item: VideoFormItem, index: number) => {
    return (
      <div
        key={item.id}
        className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition space-y-3 relative shadow-md"
      >
        {/* Header: Part Index + Remove Button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-xs font-black">
              Video #{index + 1}
            </span>
            <span className="text-xs font-bold text-slate-300">
              Part {index + 1} Configuration
            </span>
          </div>

          <div className="flex items-center gap-2">
            {item.status === 'completed' && (
              <span className="text-emerald-400 text-xs font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
              </span>
            )}
            {item.status === 'uploading' && (
              <span className="text-amber-400 text-xs font-mono font-bold flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" /> {item.progress}%
              </span>
            )}
            {item.status === 'error' && (
              <span className="text-rose-400 text-xs font-bold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Error
              </span>
            )}

            {videoItems.length > 1 && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleRemoveVideo(item.id)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                title="Remove video entry"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Video Title Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Video Title
          </label>
          <input
            type="text"
            value={item.title}
            disabled={isSubmitting}
            onChange={(e) => handleUpdateItem(item.id, { title: e.target.value })}
            placeholder={`Part ${index + 1}: Workshop Demonstration & Safety Overview`}
            className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          />
        </div>

        {/* Source Type Selector (Radio Buttons / Toggle) */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Source Type
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label
              className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                item.sourceType === 'file'
                  ? 'bg-amber-950/30 border-amber-500 text-amber-200 shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <input
                type="radio"
                name={`sourceType_${item.id}`}
                checked={item.sourceType === 'file'}
                disabled={isSubmitting}
                onChange={() => handleUpdateItem(item.id, { sourceType: 'file', url: '' })}
                className="text-amber-500 focus:ring-amber-500"
              />
              <HardDrive className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold">Direct File Upload (MP4 / WebM)</span>
            </label>

            <label
              className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                item.sourceType === 'youtube'
                  ? 'bg-cyan-950/30 border-cyan-500 text-cyan-200 shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <input
                type="radio"
                name={`sourceType_${item.id}`}
                checked={item.sourceType === 'youtube'}
                disabled={isSubmitting}
                onChange={() => handleUpdateItem(item.id, { sourceType: 'youtube', file: null })}
                className="text-cyan-500 focus:ring-cyan-500"
              />
              <Link2 className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold">Video Link</span>
            </label>
          </div>
        </div>

        {/* Conditional Input based on Source Type */}
        {item.sourceType === 'file' ? (
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Select Video File
            </label>
            <label className="block cursor-pointer">
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                disabled={isSubmitting}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) {
                    const validation = validateVideoFile(f)
                    if (!validation.ok || !validation.file) {
                      setStatusMessage(null)
                      setErrorMessage(validation.error || 'Unsupported video file.')
                      setShowToast(true)
                      handleUpdateItem(item.id, {
                        file: null,
                        status: 'error',
                        errorMessage: validation.error || 'Unsupported video file.',
                      })
                      e.target.value = ''
                      return
                    }
                    setErrorMessage(null)
                    handleUpdateItem(item.id, {
                      file: validation.file,
                      title: item.title || f.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
                      status: 'idle',
                      errorMessage: undefined,
                    })
                  }
                }}
              />
              <div
                className={`px-4 py-2.5 rounded-xl border flex items-center justify-between text-xs transition ${
                  item.file
                    ? 'bg-amber-950/40 border-amber-500/50 text-amber-200'
                    : 'bg-slate-950 border-dashed border-slate-700 hover:border-amber-500/60 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 overflow-hidden truncate">
                  <Upload className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="truncate font-medium">
                    {item.file ? item.file.name : `Choose file (.mp4, .webm, .mov — max ${MAX_VIDEO_UPLOAD_MB} MB)`}
                  </span>
                </div>
                {item.file && (
                  <span className="text-[11px] text-slate-400 font-mono shrink-0">
                    {formatFileSizeMb(item.file.size)}
                  </span>
                )}
              </div>
            </label>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Video Link or Embed Snippet
            </label>
            {(() => {
              const resolvedItemUrl = resolveVideoSource(item.url)
              const isValid = resolvedItemUrl.type !== 'invalid'
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      <input
                        type="text"
                        value={item.url}
                        disabled={isSubmitting}
                        onChange={(e) => handleUpdateItem(item.id, { url: e.target.value, errorMessage: undefined })}
                        placeholder="Paste Synthesia, YouTube, Vimeo, Drive, or .mp4 link..."
                        className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                      />
                      <Link2 className="w-4 h-4 text-cyan-400 absolute left-3 top-2.5" />
                    </div>
                    {isValid && resolvedItemUrl.provider && (
                      <span className="shrink-0 text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 whitespace-nowrap">
                        {resolvedItemUrl.provider}
                      </span>
                    )}
                  </div>
                  {item.url.trim().length > 0 && !isValid && (
                    <p className="text-[11px] text-rose-400">
                      Enter a valid https:// video link, direct .mp4/.webm/.mov URL, or &lt;iframe&gt; snippet.
                    </p>
                  )}
                </div>
              )
            })()}
          </div>
        )}

        {/* Individual Item Progress Bar & Exact Error Details */}
        {item.status === 'uploading' && (
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-150"
              style={{ width: `${item.progress}%` }}
            />
          </div>
        )}
        {item.errorMessage && (
          <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-[11px] flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
            <span className="break-words">{item.errorMessage}</span>
          </div>
        )}
      </div>
    )
  }

  // ── INLINE VARIANT (Classroom Embedded) ──────────────────────────────────
  if (variant === 'inline') {
    return (
      <div
        className="rounded-2xl overflow-hidden transition-all duration-300"
        style={{
          background: 'linear-gradient(145deg, rgba(15, 23, 42, 0.95) 0%, rgba(20, 28, 45, 0.98) 100%)',
          border: '1px solid rgba(245, 158, 11, 0.4)',
          boxShadow: '0 8px 32px -4px rgba(245, 158, 11, 0.15), 0 4px 16px rgba(0, 0, 0, 0.5)',
        }}
      >
        {/* Toast Alert */}
        {showToast && (
          <div
            className={`p-3 border-b flex items-center justify-between text-xs animate-in fade-in ${
              errorMessage
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {errorMessage ? (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{errorMessage || statusMessage}</span>
            </div>
            <button onClick={() => setShowToast(false)} className="opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Collapsible Header */}
        <div
          onClick={() => isCollapsible && setIsExpanded((prev) => !prev)}
          className={`flex items-center justify-between px-4 py-3 bg-gradient-to-r from-amber-950/40 via-slate-900/90 to-slate-900/90 border-b border-amber-500/20 ${
            isCollapsible ? 'cursor-pointer select-none hover:bg-amber-950/60 transition-colors' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-inner">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                  Founder &amp; Admin Video Studio
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-mono font-bold text-amber-300">
                  W{weekNumber} • {activeCourse.title}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {existingVideos.length > 0
                  ? `${existingVideos.length} sequential video part(s) configured for Week ${weekNumber}.`
                  : 'Add and upload multiple video parts one after another with single-click deploy.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                existingVideos.length > 0 || currentVideoUrl
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}
            >
              {existingVideos.length > 0 ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> {existingVideos.length} Parts Live
                </>
              ) : (
                <>
                  <Upload className="w-3 h-3" /> Ready to Add
                </>
              )}
            </span>

            {isCollapsible && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setIsExpanded((prev) => !prev)
                  if (onClose && isExpanded) onClose()
                }}
                className="p-1.5 rounded-lg bg-slate-800 text-amber-400 hover:text-amber-200 border border-slate-700"
                aria-label={isExpanded ? 'Collapse uploader' : 'Expand uploader'}
              >
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Body */}
        {isExpanded && (
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            {/* Course & Week Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    <span>Vocational Track (9 Tracks)</span>
                  </span>
                  <span className="text-[10px] text-amber-400 font-mono">
                    {activeCourse.category || 'Vocational'}
                  </span>
                </label>
                <select
                  value={courseSlug}
                  onChange={(e) => {
                    const newSlug = e.target.value
                    setCourseSlug(newSlug)
                    const found = courses.find((c) => c.slug === newSlug)
                    if (found && onCourseSelect) {
                      onCourseSelect(found)
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                >
                  {courses.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.title} ({c.category || 'Vocational'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    <span>Curriculum Week (1–12)</span>
                  </span>
                  <span className="text-[10px] font-mono text-amber-400">Week {weekNumber}</span>
                </label>
                <div className="grid grid-cols-6 gap-1">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => (
                    <button
                      type="button"
                      key={w}
                      onClick={() => handleSelectWeek(w)}
                      className={`py-1 rounded-lg text-[11px] font-mono font-bold transition-all flex items-center justify-center ${
                        weekNumber === w
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md'
                          : 'bg-slate-950/80 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      W{w}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Dynamic Video Sequence Items */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <ListOrdered className="w-3.5 h-3.5 text-amber-400" />
                  <span>Video Sequence Items ({videoItems.length})</span>
                </span>

                <button
                  type="button"
                  onClick={handleAddAnotherVideo}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Another Video</span>
                </button>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {videoItems.map((item, idx) => renderVideoFormItem(item, idx))}
              </div>

              {/* Inline Upload Error Banner */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span className="break-words flex-1">{errorMessage}</span>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    className="text-rose-400/70 hover:text-rose-200 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleAddAnotherVideo}
                  className="w-full sm:flex-1 py-2.5 rounded-xl border border-dashed border-amber-500/40 hover:border-amber-500/80 bg-amber-950/20 hover:bg-amber-950/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add Another Video Part</span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:flex-1 py-2.5 bg-gradient-to-r from-amber-500 via-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black rounded-xl shadow-md transition flex items-center justify-center gap-2 text-xs uppercase tracking-wider disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading Videos ({overallProgress}%)...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Upload &amp; Save All ({videoItems.length} videos)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ── LIVE SEQUENCE PLAYLIST FOR THIS WEEK ── */}
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Live Video Sequence for Week {weekNumber}</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {existingVideos.length} part(s) active
                </span>
              </div>

              {loadingVideos ? (
                <div className="py-4 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Loading playlist...
                </div>
              ) : existingVideos.length > 0 ? (
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {existingVideos.map((ch, idx) => (
                    <div
                      key={ch.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                        previewVideoItem?.id === ch.id
                          ? 'bg-emerald-950/30 border-emerald-500/50'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div
                        className="flex items-center gap-2.5 overflow-hidden flex-1 cursor-pointer"
                        onClick={() => setPreviewVideoItem(ch)}
                      >
                        <div className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono text-[10px] font-bold shrink-0">
                          {ch.order_index || idx + 1}
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-200 truncate">
                            {ch.title || `Week ${ch.week_number} Part ${ch.order_index || idx + 1}`}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">
                            {ch.stream_url || ch.video_url || ch.embed_url}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewVideoItem(ch)}
                          title="Preview video"
                          className="p-1.5 rounded-lg bg-slate-800 text-emerald-400 hover:bg-emerald-500/20"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === ch.id}
                          onClick={() => handleDeleteVideo(ch.id)}
                          title="Delete part"
                          className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          {deletingId === ch.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-3 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-lg">
                  No video sequence parts uploaded for Week {weekNumber} yet.
                </div>
              )}
            </div>

            {/* Live Video Preview (Player) */}
            {previewVideoItem && (
              <div className="p-3 bg-black/60 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
                    <Play className="w-3.5 h-3.5" />
                    <span>Now Previewing: {previewVideoItem.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewVideoItem(null)}
                    className="text-slate-400 hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="relative aspect-video w-full max-w-md mx-auto rounded-lg overflow-hidden bg-black border border-slate-800">
                  {(() => {
                    const resolvedPreview = resolveVideoSource(
                      previewVideoItem.video_url ||
                        previewVideoItem.stream_url ||
                        previewVideoItem.embed_url ||
                        previewVideoItem.youtube_url ||
                        ''
                    )
                    if (resolvedPreview.type === 'iframe') {
                      return (
                        <iframe
                          src={resolvedPreview.src}
                          title={previewVideoItem.title}
                          className="w-full h-full border-0"
                          allow={UNIVERSAL_IFRAME_ALLOW}
                          allowFullScreen
                        />
                      )
                    }
                    if (resolvedPreview.type === 'video') {
                      return (
                        <video
                          src={resolvePlayableMediaUrl(resolvedPreview.src, API_ORIGIN)}
                          controls
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      )
                    }
                    return null
                  })()}
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    )
  }

  // ── STANDALONE VARIANT (Admin Dashboard Studio) ───────────────────────────
  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div
            className={`flex items-start gap-3 p-4 rounded-2xl border shadow-2xl backdrop-blur-md ${
              errorMessage
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-100'
                : 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100'
            }`}
          >
            {errorMessage ? (
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 text-xs">
              <p className="font-bold text-sm">
                {errorMessage ? 'Video Upload Issue' : 'Video Deployed Successfully'}
              </p>
              <p>{errorMessage || statusMessage}</p>
            </div>
            <button onClick={() => setShowToast(false)} className="opacity-70 hover:opacity-100 ml-auto shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 p-6 rounded-3xl shadow-xl backdrop-blur">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <HardDrive className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">
                  Vocational Video Sequence Studio &amp; Storage Manager
                </h2>
                <span className="px-2 py-0.5 bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider rounded">
                  POST /api/admin/videos/upload
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Add and manage multiple videos per course week sequentially. Upload files directly to server storage or link YouTube streams.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-amber-400/90 bg-amber-950/40 border border-amber-500/30 px-3.5 py-1.5 rounded-xl self-start">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Multi-Video Sequence Engine</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form & Dynamic Video Array */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Video Sequence Manifest</span>
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              POST /api/admin/videos/upload
            </span>
          </div>

          {/* Vocational Track Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>Select Vocational Course Track</span>
            </label>
            <select
              value={courseSlug}
              onChange={(e) => {
                setCourseSlug(e.target.value)
                setWeekNumber(1)
              }}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-2xl text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            >
              {courses.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.title} ({c.category || 'Vocational'})
                </option>
              ))}
            </select>
          </div>

          {/* Curriculum Week Selector (Weeks 1 to 12) */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>Curriculum Week (1 to 12)</span>
              </span>
              <span className="text-[11px] text-amber-400 font-mono">Week {weekNumber} Active</span>
            </label>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => (
                <button
                  type="button"
                  key={w}
                  onClick={() => handleSelectWeek(w)}
                  className={`py-2 rounded-xl text-xs font-mono font-bold transition-all flex items-center justify-center gap-1 ${
                    weekNumber === w
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <span>W{w}</span>
                  {weekNumber === w && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Video Items List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <ListOrdered className="w-4 h-4 text-amber-400" />
                <span>Video Sequence Items ({videoItems.length})</span>
              </span>

              <button
                type="button"
                onClick={handleAddAnotherVideo}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Another Video</span>
              </button>
            </div>

            <div className="space-y-3.5 max-h-[480px] overflow-y-auto pr-1">
              {videoItems.map((item, idx) => renderVideoFormItem(item, idx))}
            </div>

            {/* Inline Upload Error Banner */}
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="break-words flex-1">{errorMessage}</span>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-rose-400/70 hover:text-rose-200 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Bottom Row Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleAddAnotherVideo}
                className="w-full sm:flex-1 py-3.5 rounded-2xl border-2 border-dashed border-amber-500/40 hover:border-amber-500/80 bg-amber-950/20 hover:bg-amber-950/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Another Video</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:flex-1 py-3.5 bg-gradient-to-r from-amber-500 via-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black rounded-2xl shadow-xl transition flex items-center justify-center gap-2 text-xs uppercase tracking-wider disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Uploading Videos ({overallProgress}%)...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Upload &amp; Save Sequence ({videoItems.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Right Column: Live Playlist & Player Preview */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Film className="w-4 h-4 text-emerald-400" />
              <span>Week {weekNumber} Video Sequence</span>
            </h3>
            <span className="text-[11px] px-2.5 py-0.5 bg-slate-800 text-slate-300 border border-slate-700 rounded-lg font-mono">
              {activeCourse.title}
            </span>
          </div>

          {/* Existing Video Sequence List */}
          <div className="space-y-2">
            {loadingVideos ? (
              <div className="py-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Loading video sequence playlist...</span>
              </div>
            ) : existingVideos.length > 0 ? (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {existingVideos.map((ch, idx) => (
                  <div
                    key={ch.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition ${
                      previewVideoItem?.id === ch.id
                        ? 'bg-emerald-950/30 border-emerald-500/50 shadow-md shadow-emerald-500/10'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div
                      className="flex items-center gap-3 overflow-hidden flex-1 cursor-pointer"
                      onClick={() => setPreviewVideoItem(ch)}
                    >
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono text-xs font-bold shrink-0">
                        {ch.order_index || idx + 1}
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-bold text-slate-200 truncate">
                          {ch.title || `Week ${ch.week_number} (Part ${ch.order_index || idx + 1})`}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono truncate">
                          {ch.stream_url || ch.video_url || ch.embed_url}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewVideoItem(ch)}
                        title="Preview video"
                        className="p-2 rounded-xl bg-slate-800 text-emerald-400 hover:bg-emerald-500/20 transition"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === ch.id}
                        onClick={() => handleDeleteVideo(ch.id)}
                        title="Delete part"
                        className="p-2 rounded-xl bg-slate-800 text-rose-400 hover:bg-rose-500/20 disabled:opacity-50 transition"
                      >
                        {deletingId === ch.id ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-5 border border-dashed border-slate-800 rounded-2xl text-center text-xs text-slate-500 space-y-1">
                <FileVideo className="w-6 h-6 mx-auto opacity-40 mb-1" />
                <p>No video sequence parts uploaded for Week {weekNumber} yet.</p>
                <p className="text-[11px] text-slate-600">
                  Add direct MP4 files or YouTube links using the form on the left.
                </p>
              </div>
            )}
          </div>

          {/* Live Preview Player */}
          {previewVideoItem && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Play className="w-4 h-4" />
                  <span>Preview: {previewVideoItem.title}</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                  Part {previewVideoItem.order_index}
                </span>
              </div>

              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-2xl">
                {(() => {
                  const resolvedPreview = resolveVideoSource(
                    previewVideoItem.video_url ||
                      previewVideoItem.stream_url ||
                      previewVideoItem.embed_url ||
                      previewVideoItem.youtube_url ||
                      ''
                  )
                  if (resolvedPreview.type === 'iframe') {
                    return (
                      <iframe
                        src={resolvedPreview.src}
                        title={previewVideoItem.title}
                        className="w-full h-full border-0"
                        allow={UNIVERSAL_IFRAME_ALLOW}
                        allowFullScreen
                      />
                    )
                  }
                  if (resolvedPreview.type === 'video') {
                    return (
                      <video
                        src={resolvePlayableMediaUrl(resolvedPreview.src, API_ORIGIN)}
                        controls
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    )
                  }
                  return null
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
