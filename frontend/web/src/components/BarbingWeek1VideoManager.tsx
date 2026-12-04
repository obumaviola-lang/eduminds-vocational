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
  Scissors,
  ShieldCheck,
  Zap,
  Sparkles,
  FileText,
  Clock,
  Layers,
  CheckSquare,
  Plus,
} from 'lucide-react'
import { BASE_URL, API_ORIGIN } from '../api/config'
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

export interface VideoModuleItem {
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
  checklist_items?: Array<{ id: number; text: string; order_index: number }>
  created_at?: string
}

export type UploadPhase = 'idle' | 'uploading' | 'processing' | 'ready' | 'error'

export function resolveYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null
  const resolved = resolveVideoSource(url)
  return resolved.type === 'iframe' ? resolved.src : null
}

export default function BarbingWeek1VideoManager() {
  const token = getStoredToken()

  // Video management states
  const [videos, setVideos] = useState<VideoModuleItem[]>([])
  const [loadingList, setLoadingList] = useState(false)
  const [selectedVideo, setSelectedVideo] = useState<VideoModuleItem | null>(null)

  // Upload form states
  const [file, setFile] = useState<File | null>(null)
  const [youtubeUrl, setYoutubeUrl] = useState('https://youtu.be/Cn0gMCt5814')
  const [title, setTitle] = useState('Week 1: Sanitation, Sterilization, and Tool Safety')
  const [orderIndex, setOrderIndex] = useState(1)
  const [sop, setSop] = useState(
    'All metal clipper blades and shears must be immersed in hospital-grade bactericidal solution for at least 10 minutes between clients. Apply 5-point clipper oil before operation.'
  )
  const [readingMaterial, setReadingMaterial] = useState(
    'Covers bactericidal chemical immersion, high-humidity coastal clipper maintenance, 5-point lubrication, and OSHA sharps safety disposal in Bayelsa barbershop environments.'
  )

  // Upload progress & transcoding states
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>('idle')
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  // Checklist adding state
  const [newChecklistText, setNewChecklistText] = useState('')
  const [isAddingChecklist, setIsAddingChecklist] = useState(false)

  // Player controls
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1)

  // Fetch Barbing Week 1 videos on mount
  useEffect(() => {
    fetchWeek1Videos()
  }, [])

  async function fetchWeek1Videos() {
    setLoadingList(true)
    try {
      const res = await axios.get(`${BASE_URL}/admin/courses/barbing/week1/videos`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.data && res.data.videos) {
        setVideos(res.data.videos)
        if (res.data.videos.length > 0 && !selectedVideo) {
          setSelectedVideo(res.data.videos[0])
        }
      }
    } catch (err: any) {
      console.error('Failed to load Barbing Week 1 videos:', err)
    } finally {
      setLoadingList(false)
    }
  }

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      const validation = validateVideoFile(e.target.files[0])
      if (!validation.ok || !validation.file) {
        setErrorMessage(validation.error || 'Please select a valid video file (MP4, WebM, or MOV).')
        e.target.value = ''
        return
      }
      setFile(validation.file)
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
      const validation = validateVideoFile(e.dataTransfer.files[0])
      if (validation.ok && validation.file) {
        setFile(validation.file)
        setErrorMessage(null)
      } else {
        setErrorMessage(validation.error || 'Please drop a valid video file (MP4, WebM, or MOV).')
      }
    }
  }

  async function handleUploadSubmit(e: FormEvent) {
    e.preventDefault()
    const resolvedInput = youtubeUrl.trim() ? resolveVideoSource(youtubeUrl) : null
    if (!file && (!resolvedInput || resolvedInput.type === 'invalid')) {
      setErrorMessage('Please select a video file or enter a valid video link (Synthesia, YouTube, Vimeo, Loom, Drive, direct .mp4/.webm/.mov, or <iframe> snippet).')
      return
    }

    setErrorMessage(null)
    setUploadPhase('uploading')
    setUploadProgress(0)
    setStatusMessage(
      file
        ? `Uploading "${file.name}" (${formatFileSizeMb(file.size)}) to EduMinds backend...`
        : `Linking ${resolvedInput?.provider || 'video'} stream...`
    )

    const formData = new FormData()
    if (file) {
      const safeFile = sanitizeVideoFileForFormData(file)
      formData.append('file', safeFile, safeFile.name)
    }
    if (resolvedInput && resolvedInput.type !== 'invalid') {
      formData.append('youtube_url', resolvedInput.src)
      if (resolvedInput.type === 'iframe') {
        formData.append('embed_url', resolvedInput.src)
      }
    }
    formData.append('title', title)
    formData.append('order_index', String(orderIndex))
    formData.append('sop', sop)
    formData.append('reading_material', readingMaterial)

    try {
      const res = await axios.post(`${BASE_URL}/admin/courses/barbing/week1/videos`, formData, {
        // Do NOT manually set Content-Type: multipart/form-data so the browser includes the multipart boundary
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: VIDEO_UPLOAD_TIMEOUT_MS,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
            setUploadProgress(percent)
            if (percent >= 100) {
              setUploadPhase('processing')
              setStatusMessage(
                file
                  ? 'Optimizing MP4 for FastStart streaming on server...'
                  : 'Registering video link in database...'
              )
            }
          }
        },
      })

      if (res.status === 201 || res.status === 200) {
        setUploadPhase('ready')
        setErrorMessage(null)
        setStatusMessage('Video successfully published to Barbing Week 1 curriculum!')
        setFile(null)
        await fetchWeek1Videos()
        if (res.data && res.data.chapter) {
          setSelectedVideo(res.data.chapter)
        }
      }
    } catch (err: any) {
      setUploadPhase('error')
      const msg = formatUploadError(err, 'An error occurred while publishing the video.')
      setStatusMessage(msg)
      setErrorMessage(msg)
    }
  }

  async function handleDelete(chapterId: number) {
    if (!window.confirm('Are you sure you want to delete this Barbing Week 1 video module?')) {
      return
    }

    try {
      await axios.delete(`${BASE_URL}/admin/courses/barbing/week1/videos/${chapterId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (selectedVideo?.id === chapterId) {
        setSelectedVideo(null)
      }
      await fetchWeek1Videos()
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to delete video.')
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
        `${BASE_URL}/admin/courses/barbing/week1/videos/${selectedVideo.id}/checklist`,
        form,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setNewChecklistText('')
      await fetchWeek1Videos()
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

  return (
    <div className="space-y-8 text-slate-100">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 border border-emerald-500/30 p-6 md:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm uppercase tracking-wider mb-2">
              <Scissors className="w-5 h-5" />
              <span>Barbing & Grooming Academy • Week 1 Curriculum</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Week 1 Video Studio: Sanitation, Sterilization & Tool Safety
            </h1>
            <p className="text-slate-300 text-sm md:text-base mt-2 max-w-3xl leading-relaxed">
              Upload, automatically transcode, and publish high-definition vocational training lessons directly into the
              Barbing Week 1 track. Optimized for instant HTML5 streaming across Bayelsa and mobile networks.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchWeek1Videos}
              disabled={loadingList}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 text-sm font-medium transition-all shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${loadingList ? 'animate-spin text-emerald-400' : ''}`} />
              <span>Refresh Studio</span>
            </button>
          </div>
        </div>

        {/* Transcode Standards Bar */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Video Codec:</strong> H.264 High Profile 4.1
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Resolution:</strong> 1080p @ 30fps
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Audio:</strong> AAC Stereo 48kHz
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Header:</strong> HTML5 FastStart (+faststart)
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Video Ingestion & Transcoding Form */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-emerald-400" />
                <span>Upload & Transcode Training Video</span>
              </h2>
              <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                Auto-Transcode Active
              </span>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              {/* Drag & Drop Box */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
                  isDragOver
                    ? 'border-emerald-400 bg-emerald-950/20'
                    : file
                    ? 'border-emerald-500/60 bg-slate-800/50'
                    : 'border-slate-700 hover:border-slate-600 bg-slate-950/40'
                }`}
                onClick={() => document.getElementById('barbing-video-file-input')?.click()}
              >
                <input
                  id="barbing-video-file-input"
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                  className="hidden"
                  onChange={handleFileSelect}
                />

                <div className="flex flex-col items-center justify-center space-y-2">
                  <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-full ring-4 ring-emerald-500/5">
                    <Film className="w-6 h-6" />
                  </div>
                  {file ? (
                    <div>
                      <p className="text-sm font-semibold text-emerald-300">{file.name}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {formatFileSizeMb(file.size)} • {file.type || 'video/mp4'} • Sanitized &amp; ready
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-slate-200">
                        Drag and drop your Barbing Week 1 video here, or <span className="text-emerald-400 underline">browse</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Accepts MP4, WebM, MOV (video/mp4, video/webm, video/quicktime) • Up to {MAX_VIDEO_UPLOAD_MB} MB
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Video Link / Embed URL Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>Video Link or Embed Snippet</span>
                  <span className="text-[10px] text-emerald-400 font-normal">All Video Sources Supported</span>
                </label>
                {(() => {
                  const resolvedLink = resolveVideoSource(youtubeUrl)
                  return (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                        placeholder="Paste Synthesia, YouTube, Vimeo, Drive, or .mp4 link..."
                        className="flex-1 min-w-0 px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      />
                      {resolvedLink.type !== 'invalid' && resolvedLink.provider && (
                        <span className="shrink-0 text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 whitespace-nowrap">
                          {resolvedLink.provider}
                        </span>
                      )}
                    </div>
                  )
                })()}
              </div>

              {/* Lesson Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Lesson Module Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Sanitation, Sterilization, and Tool Safety"
                  required
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Order Index */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Order Index
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Week Indicator */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Target Curriculum
                  </label>
                  <input
                    type="text"
                    disabled
                    value="Barbing - Week 1"
                    className="w-full px-4 py-2.5 bg-slate-800/60 border border-slate-700 rounded-xl text-emerald-400 font-medium text-sm cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Standard Operating Procedure (SOP) */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Standard Operating Procedure (SOP) Note
                </label>
                <textarea
                  rows={2}
                  value={sop}
                  onChange={(e) => setSop(e.target.value)}
                  placeholder="Mandatory standard hygiene protocol..."
                  className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-xs"
                />
              </div>

              {/* Reading Material & Practical Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Reading Notes / Bayelsa Environmental Context
                </label>
                <textarea
                  rows={2}
                  value={readingMaterial}
                  onChange={(e) => setReadingMaterial(e.target.value)}
                  placeholder="Detailed notes on disinfection and tool life..."
                  className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-xs"
                />
              </div>

              {/* Upload & Progress Indicator */}
              {uploadPhase !== 'idle' && (
                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-300 flex items-center gap-1.5">
                      {uploadPhase === 'uploading' && <UploadCloud className="w-4 h-4 text-indigo-400 animate-bounce" />}
                      {uploadPhase === 'processing' && <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin" />}
                      {uploadPhase === 'ready' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      {uploadPhase === 'error' && <AlertCircle className="w-4 h-4 text-rose-400" />}
                      <span>{statusMessage}</span>
                    </span>
                    <span className="text-emerald-400 font-bold">{uploadProgress}%</span>
                  </div>

                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        uploadPhase === 'error'
                          ? 'bg-rose-500'
                          : uploadPhase === 'processing'
                          ? 'bg-gradient-to-r from-indigo-500 via-emerald-400 to-teal-400 animate-pulse'
                          : 'bg-emerald-500'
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

              {/* Submit Button */}
              <button
                type="submit"
                disabled={uploadPhase === 'uploading' || uploadPhase === 'processing'}
                className="w-full py-3 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UploadCloud className="w-5 h-5" />
                <span>
                  {uploadPhase === 'uploading'
                    ? 'Uploading...'
                    : uploadPhase === 'processing'
                    ? 'FFmpeg Transcoding (1080p 30fps)...'
                    : 'Process & Publish Barbing Week 1 Video'}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Embedded HTML5 Video Player & Live Preview */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Play className="w-5 h-5 text-emerald-400" />
                <span>Synchronized Video Player</span>
              </h2>
              {selectedVideo && (
                <span className="text-xs px-2 py-0.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded font-mono">
                  Order #{selectedVideo.order_index}
                </span>
              )}
            </div>

            {selectedVideo ? (
              <div className="space-y-4">
                {/* Resolve video source universally (iframe embed vs HTML5 direct video) */}
                {(() => {
                  const resolvedSelected = resolveVideoSource(
                    selectedVideo.video_url ||
                      selectedVideo.stream_url ||
                      selectedVideo.embed_url ||
                      selectedVideo.youtube_url ||
                      ''
                  )
                  if (resolvedSelected.type === 'iframe') {
                    return (
                      <div className="relative rounded-xl overflow-hidden bg-black border border-slate-800 shadow-2xl aspect-video group">
                        <iframe
                          src={resolvedSelected.src}
                          title={selectedVideo.title}
                          className="w-full h-full border-0"
                          allow={UNIVERSAL_IFRAME_ALLOW}
                          allowFullScreen
                        />

                        {/* Technical Overlay Badges */}
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none opacity-90 group-hover:opacity-100 transition-opacity">
                          <span className="px-2 py-0.5 bg-indigo-600/90 backdrop-blur text-[10px] font-mono text-white rounded border border-indigo-400/40 font-bold">
                            {resolvedSelected.provider || 'Embedded Video'}
                          </span>
                          <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-emerald-400 rounded border border-emerald-500/30">
                            1080p HD
                          </span>
                          <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-teal-300 rounded border border-teal-500/30">
                            Mobile-Optimized
                          </span>
                        </div>
                      </div>
                    )
                  }
                  const playableSrc = resolvePlayableMediaUrl(
                    resolvedSelected.type === 'video'
                      ? resolvedSelected.src
                      : selectedVideo.stream_url || selectedVideo.video_url || '',
                    API_ORIGIN
                  )
                  return (
                    <div className="relative rounded-xl overflow-hidden bg-black border border-slate-800 shadow-2xl aspect-video group">
                      <video
                        ref={videoRef}
                        key={playableSrc}
                        src={playableSrc}
                        controls
                        playsInline
                        webkit-playsinline="true"
                        preload="metadata"
                        poster={selectedVideo.thumbnail_url ? resolveVideoSrc(selectedVideo.thumbnail_url) : undefined}
                        className="w-full h-full object-contain"
                      >
                        <p className="p-4 text-center text-xs text-slate-400">
                          Your browser does not support HTML5 video playback.
                        </p>
                      </video>

                      {/* Technical Overlay Badges */}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none opacity-90 group-hover:opacity-100 transition-opacity">
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-emerald-400 rounded border border-emerald-500/30">
                          {resolvedSelected.provider || 'MP4'} • 1080p
                        </span>
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-indigo-300 rounded border border-indigo-500/30">
                          H.264 (AVC)
                        </span>
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-teal-300 rounded border border-teal-500/30">
                          AAC 48kHz
                        </span>
                        <span className="px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] font-mono text-amber-300 rounded border border-amber-500/30">
                          +FastStart
                        </span>
                      </div>
                    </div>
                  )
                })()}

                {/* Playback Controls & Speed Toggle */}
                <div className="flex items-center justify-between bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs">
                  <span className="text-slate-400 font-medium">Playback Speed:</span>
                  <div className="flex items-center gap-1.5">
                    {[0.75, 1, 1.25, 1.5, 2].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => handleSpeedChange(spd)}
                        className={`px-2.5 py-1 rounded font-mono text-xs transition-colors ${
                          playbackSpeed === spd
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Active Lesson Details */}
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

                {/* Practical Checklist Manager */}
                <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
                      <CheckSquare className="w-4 h-4 text-emerald-400" />
                      <span>Practical Checklist Tasks ({selectedVideo.checklist_items?.length || 0})</span>
                    </span>
                  </div>

                  <ul className="space-y-1.5">
                    {selectedVideo.checklist_items && selectedVideo.checklist_items.length > 0 ? (
                      selectedVideo.checklist_items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center gap-2 text-xs text-slate-300 bg-slate-900/60 p-2 rounded-lg border border-slate-800"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{item.text}</span>
                        </li>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 italic">No checklist items defined yet for this lesson.</p>
                    )}
                  </ul>

                  <form onSubmit={handleAddChecklist} className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Add practical task (e.g., 5-point oiling demonstration)..."
                      value={newChecklistText}
                      onChange={(e) => setNewChecklistText(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    />
                    <button
                      type="submit"
                      disabled={isAddingChecklist || !newChecklistText.trim()}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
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
                <p className="text-slate-400 text-sm font-medium">No Barbing Week 1 lesson selected</p>
                <p className="text-slate-500 text-xs mt-1">
                  Upload a new lesson or select one from the curriculum roster below.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Published Barbing Week 1 Curriculum Roster */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              <span>Published Barbing Week 1 Modules</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Active vocational modules linked into students' classrooms and practical progression.
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 bg-slate-800 text-emerald-400 border border-slate-700 rounded-full self-start">
            Total Lessons: {videos.length}
          </span>
        </div>

        {videos.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-800 rounded-xl">
            <p className="text-sm text-slate-400">No videos published for Barbing Week 1 yet.</p>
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
                      ? 'bg-slate-800/80 border-emerald-500 ring-2 ring-emerald-500/20'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
                        Lesson #{vid.order_index || 1}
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
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isSelected ? 'Loaded in Player' : 'Preview'}</span>
                    </button>

                    <button
                      onClick={() => handleDelete(vid.id)}
                      className="p-1.5 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 rounded-lg transition-colors"
                      title="Delete Video"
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
