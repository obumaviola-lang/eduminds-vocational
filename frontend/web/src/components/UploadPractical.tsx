import { useRef, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ChangeEvent, FormEvent } from 'react'

import { Link } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, Upload, Video, CheckCircle, Loader2 } from 'lucide-react'
import { compressVideo } from '../lib/videoCompressor'
import { API_ORIGIN, getSkillTitle } from '../api/config'

const BYTES_PER_MB = 1024 * 1024
const MAX_FILE_SIZE_MB = 200
const COMPRESS_THRESHOLD_MB = 10

const SOLAR_TIP =
  'Tip: Ensure your video clearly shows the multimeter readings and the safety connection of the battery bank for AI grading.'

export default function UploadPractical() {
  const token = localStorage.getItem('access_token')
  const navigate = useNavigate()

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true, state: { message: 'Please sign up or log in to access personalized AI grading and progress tracking.' } })
    }
  }, [token, navigate])

  const [course, setCourse] = useState('')
  const [courses, setCourses] = useState<string[]>([])
  const [coursesLoading, setCoursesLoading] = useState(true)
  const [file, setFile] = useState<File | null>(null)
  const [originalSizeMB, setOriginalSizeMB] = useState<number | null>(null)
  const [isCompressing, setIsCompressing] = useState(false)
  const [compressionPct, setCompressionPct] = useState(0)
  const [fileError, setFileError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    axios
      .get<Array<{ title?: string; name?: string }>>(`${API_ORIGIN}/api/v1/skills`, { timeout: 10000 })
      .then((res) => {
        const titles = (res.data ?? []).map(getSkillTitle).filter(Boolean)
        setCourses(titles.length > 0 ? titles : [])
      })
      .catch(() => {
        // Fall back to a minimal default list if the API is unreachable
        setCourses([
          'Solar Power Installation & Maintenance',
          'Professional Barbing',
          'Tailoring & Fashion Design',
        ])
      })
      .finally(() => setCoursesLoading(false))
  }, [])

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null
    setFileError('')
    setUploadError('')
    setOriginalSizeMB(null)
    setCompressionPct(0)
    if (selected) {
      if (selected.size > MAX_FILE_SIZE_MB * BYTES_PER_MB) {
        setFileError(`File exceeds the ${MAX_FILE_SIZE_MB} MB limit. Please compress your video and try again.`)
        setFile(null)
        e.target.value = ''
        return
      }
      const rawMB = selected.size / BYTES_PER_MB
      // Auto-compress files above threshold
      if (rawMB > COMPRESS_THRESHOLD_MB) {
        setOriginalSizeMB(rawMB)
        setIsCompressing(true)
        compressVideo(selected, (pct) => setCompressionPct(pct))
          .then((compressed) => {
            setFile(compressed)
          })
          .catch(() => {
            // Compression failed — use original
            setFile(selected)
          })
          .finally(() => setIsCompressing(false))
        return
      }
    }
    setFile(selected)
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!file || !course) return

    setIsUploading(true)
    setUploadError('')

    const formData = new FormData()
    formData.append('file', file)

    try {
      const token = localStorage.getItem('access_token')
      await axios.post(`${API_ORIGIN}/api/v1/upload-video`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })
      setSubmitted(true)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setUploadError(err.response?.data?.detail ?? 'Upload failed. Please check your connection and try again.')
      } else if (err instanceof Error) {
        setUploadError(err.message)
      } else {
        setUploadError('An unexpected error occurred during upload.')
      }
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <section className="login-shell">
      <div
        style={{
          width: 'min(640px, 100%)',
          border: '1px solid rgba(244, 239, 228, 0.12)',
          borderRadius: '32px',
          background: 'rgba(8, 17, 24, 0.72)',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.28)',
          padding: 'clamp(20px, 5vw, 44px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* Header */}
        <div>
          <p className="eyebrow">EduMinds AI Grading</p>
          <h1
            style={{
              margin: '8px 0 10px',
              fontSize: 'clamp(1.5rem, 4vw, 2rem)',
              fontWeight: 800,
              lineHeight: 1.2,
              color: '#f4efe4',
            }}
          >
            Submit Your Practical for{' '}
            <span
              style={{
                background: 'linear-gradient(90deg, #f28925, #22d3ee)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              AI Grading
            </span>
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(244,239,228,0.55)' }}>
            Record your practical session, upload the video, and receive instant
            AI-powered feedback on your technique.
          </p>
        </div>

        {submitted ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              padding: '32px',
              borderRadius: '20px',
              background: 'rgba(34, 197, 94, 0.10)',
              border: '1px solid rgba(34, 197, 94, 0.25)',
              textAlign: 'center',
            }}
          >
            <CheckCircle size={48} style={{ color: '#86efac' }} />
            <div>
              <p style={{ margin: '0 0 6px', fontWeight: 700, fontSize: '1.1rem', color: '#86efac' }}>
                Submission Received!
              </p>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'rgba(244,239,228,0.55)' }}>
                Your practical for <strong style={{ color: '#f4efe4' }}>{course}</strong> has been
                queued for AI review. Results will appear in your dashboard shortly.
              </p>
            </div>
            <Link
              to="/dashboard"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginTop: '8px',
                padding: '10px 20px',
                borderRadius: '14px',
                border: '1px solid rgba(244,239,228,0.15)',
                background: 'rgba(244,239,228,0.06)',
                color: '#f4efe4',
                textDecoration: 'none',
                fontSize: '0.875rem',
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Course selector */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: 'rgba(244,239,228,0.55)',
                }}
              >
                Select Course
              </span>
              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                required
                disabled={coursesLoading}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '14px',
                  border: '1px solid rgba(244,239,228,0.15)',
                  background: 'rgba(244,239,228,0.06)',
                  color: course ? '#f4efe4' : 'rgba(244,239,228,0.35)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  cursor: coursesLoading ? 'wait' : 'pointer',
                  appearance: 'none',
                  WebkitAppearance: 'none',
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='rgba(244,239,228,0.4)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 14px center',
                  paddingRight: '40px',
                }}
              >
                <option value="" disabled style={{ background: '#0d1f2d' }}>
                  {coursesLoading ? 'Loading courses…' : 'Choose a course…'}
                </option>
                {courses.map((c) => (
                  <option key={c} value={c} style={{ background: '#0d1f2d', color: '#f4efe4' }}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            {/* Solar Power tip */}
            {course.toLowerCase().includes('solar') && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '14px 16px',
                  borderRadius: '14px',
                  border: '1px solid rgba(180, 83, 9, 0.35)',
                  background: 'rgba(180, 83, 9, 0.08)',
                }}
              >
                <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>⚡</span>
                <p style={{ margin: 0, fontSize: '0.875rem', color: '#b45309', lineHeight: 1.5 }}>
                  {SOLAR_TIP}
                </p>
              </div>
            )}

            {/* File upload */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: 'rgba(244,239,228,0.55)',
                }}
              >
                Upload Video
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  padding: '32px 20px',
                  borderRadius: '20px',
                  border: `2px dashed ${file ? 'rgba(34, 211, 238, 0.45)' : 'rgba(244,239,228,0.18)'}`,
                  background: file ? 'rgba(34, 211, 238, 0.06)' : 'rgba(244,239,228,0.03)',
                  cursor: 'pointer',
                  transition: 'border-color 0.2s, background 0.2s',
                  width: '100%',
                  textAlign: 'center',
                }}
              >
                {file ? (
                  <>
                    <Video size={32} style={{ color: '#22d3ee' }} />
                    <div>
                      <p style={{ margin: '0 0 4px', fontWeight: 600, color: '#22d3ee', fontSize: '0.95rem' }}>
                        {file.name}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.45)' }}>
                        {(file.size / BYTES_PER_MB).toFixed(1)} MB
                        {originalSizeMB && file.size / BYTES_PER_MB < originalSizeMB - 0.1 && (
                          <span style={{ color: '#86efac', marginLeft: '6px' }}>
                            (compressed from {originalSizeMB.toFixed(1)} MB)
                          </span>
                        )}
                        {' '}· Click to change
                      </p>
                    </div>
                  </>
                ) : isCompressing ? (
                  <>
                    <Loader2 size={32} className="spin" style={{ color: '#f28925' }} />
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ margin: '0 0 4px', fontWeight: 600, color: '#f28925', fontSize: '0.95rem' }}>
                        Compressing video… {compressionPct}%
                      </p>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.45)' }}>
                        Reducing file size for faster upload on your connection
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <Upload size={32} style={{ color: 'rgba(244,239,228,0.35)' }} />
                    <div>
                      <p style={{ margin: '0 0 4px', fontWeight: 600, color: 'rgba(244,239,228,0.7)', fontSize: '0.95rem' }}>
                        Click to select a video
                      </p>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.4)' }}>
                        Accepted formats: .mp4, .mov · Max {MAX_FILE_SIZE_MB} MB
                      </p>
                    </div>
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp4,.mov,video/mp4,video/quicktime"
                onChange={handleFileChange}
                required
                style={{ display: 'none' }}
                aria-label="Upload practical video"
              />
            </label>
            {fileError && (
              <p style={{ margin: '-8px 0 0', fontSize: '0.82rem', color: '#fca5a5' }}>
                {fileError}
              </p>
            )}

            {uploadError && (
              <p style={{ margin: '-8px 0 0', fontSize: '0.82rem', color: '#fca5a5' }}>
                {uploadError}
              </p>
            )}

            <button
              className="primary-button"
              type="submit"
              disabled={!course || !file || isUploading || isCompressing}
              style={{ marginTop: '4px' }}
            >
              {isCompressing ? (
                <>
                  <Loader2 size={18} className="spin" />
                  <span>Compressing… {compressionPct}%</span>
                </>
              ) : isUploading ? (
                <>
                  <Loader2 size={18} className="spin" />
                  <span>Uploading…</span>
                </>
              ) : (
                <>
                  <span>Submit for AI Review</span>
                  <Upload size={18} />
                </>
              )}
            </button>
          </form>
        )}

        <Link
          to="/dashboard"
          className="ghost-button"
          style={{ display: 'inline-flex', textDecoration: 'none', width: 'fit-content' }}
        >
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    </section>
  )
}
