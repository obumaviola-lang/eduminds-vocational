/**
 * CateringSubmission.tsx
 *
 * "AI Chef's Eye" — lets a student take or upload a photo of their dish and
 * receive an instant AI Master Chef score (1-10) plus three improvement tips.
 *
 * Optimised for iPhone XR (828 × 1792 px, 326 ppi):
 *  - capture="environment"  → rear camera opens by default on iOS Safari
 *  - accept includes image/heic for native iPhone photo format
 *  - touch-friendly tap targets (min 48 px)
 *  - no horizontal overflow, single-column layout
 */

import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, Camera, CheckCircle, Loader2, Star } from 'lucide-react'
import MentorReviewPanel from './MentorReviewPanel'

const BYTES_PER_MB = 1024 * 1024
const MAX_IMAGE_MB = 5

const BACKEND_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

interface ChefFeedback {
  id: number
  ai_score: number
  ai_summary: string
  ai_tips: string[]
}

export default function CateringSubmission() {
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileError, setFileError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [feedback, setFeedback] = useState<ChefFeedback | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setFileError('')
    setSubmitError('')
    setFeedback(null)

    if (!file) {
      setImage(null)
      setPreview(null)
      return
    }

    if (file.size > MAX_IMAGE_MB * BYTES_PER_MB) {
      setFileError(`Photo exceeds ${MAX_IMAGE_MB} MB. Please compress and try again.`)
      e.target.value = ''
      return
    }

    setImage(file)
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!image) return

    setIsSubmitting(true)
    setSubmitError('')

    const formData = new FormData()
    formData.append('image', image)

    try {
      const token = localStorage.getItem('access_token')
      const res = await axios.post<ChefFeedback>(
        `${BACKEND_URL}/api/v1/grade/catering`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          timeout: 60_000, // Gemini Vision can take up to ~45 s; extra buffer for Bayelsa mobile
        },
      )
      setFeedback(res.data)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setSubmitError(
          err.response?.data?.detail ??
            'Grading failed. Please check your connection and try again.',
        )
      } else if (err instanceof Error) {
        setSubmitError(err.message)
      } else {
        setSubmitError('An unexpected error occurred.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleRetake() {
    setImage(null)
    setPreview(null)
    setFeedback(null)
    setFileError('')
    setSubmitError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const scoreColour = (score: number) => {
    if (score >= 8) return '#86efac'   // green
    if (score >= 5) return '#fbbf24'   // amber
    return '#fca5a5'                   // red
  }

  return (
    <section className="login-shell">
      <div
        style={{
          width: 'min(560px, 100%)',
          border: '1px solid rgba(244, 239, 228, 0.12)',
          borderRadius: '32px',
          background: 'rgba(8, 17, 24, 0.72)',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.28)',
          padding: 'clamp(24px, 5vw, 48px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '28px',
        }}
      >
        {/* ── Header ── */}
        <div>
          <p className="eyebrow">EduMinds · Catering Track</p>
          <h1
            style={{
              margin: '8px 0 10px',
              fontSize: 'clamp(1.4rem, 5vw, 2rem)',
              fontWeight: 800,
              lineHeight: 1.2,
              color: '#f4efe4',
            }}
          >
            AI Chef's{' '}
            <span
              style={{
                background: 'linear-gradient(90deg, #f28925, #f43f5e)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Eye
            </span>{' '}
            🍽️
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(244,239,228,0.55)' }}>
            Take a photo of your dish and get instant feedback from a Gemini-powered
            Master Chef. Score + 3 improvement tips — in seconds.
          </p>
        </div>

        {/* ── Feedback view ── */}
        {feedback ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Score badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '16px',
                padding: '24px',
                borderRadius: '20px',
                background: 'rgba(244,239,228,0.04)',
                border: '1px solid rgba(244,239,228,0.12)',
              }}
            >
              <CheckCircle size={36} style={{ color: scoreColour(feedback.ai_score), flexShrink: 0 }} />
              <div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 'clamp(2rem, 8vw, 2.8rem)',
                    fontWeight: 900,
                    color: scoreColour(feedback.ai_score),
                    lineHeight: 1,
                  }}
                >
                  {feedback.ai_score}
                  <span style={{ fontSize: '1.1rem', fontWeight: 500, color: 'rgba(244,239,228,0.5)' }}>
                    {' '}/ 10
                  </span>
                </p>
                <p
                  style={{
                    margin: '6px 0 0',
                    fontSize: '0.85rem',
                    color: 'rgba(244,239,228,0.55)',
                  }}
                >
                  Master Chef Score
                </p>
              </div>
            </div>

            {/* Summary */}
            <p
              style={{
                margin: 0,
                fontSize: '0.95rem',
                color: '#f4efe4',
                lineHeight: 1.6,
                fontStyle: 'italic',
              }}
            >
              "{feedback.ai_summary}"
            </p>

            {/* Tips */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244,239,228,0.45)',
                }}
              >
                3 Tips to Level Up
              </p>
              {feedback.ai_tips.map((tip, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '14px 16px',
                    borderRadius: '14px',
                    border: '1px solid rgba(242, 137, 37, 0.25)',
                    background: 'rgba(242, 137, 37, 0.07)',
                  }}
                >
                  <Star
                    size={14}
                    style={{ color: '#f28925', flexShrink: 0, marginTop: '3px' }}
                  />
                  <p style={{ margin: 0, fontSize: '0.875rem', color: '#f4efe4', lineHeight: 1.55 }}>
                    {tip}
                  </p>
                </div>
              ))}
            </div>

            {/* Mentor Review Panel */}
            <MentorReviewPanel
              submissionId={feedback.id}
              submissionType="catering"
              aiSummary={feedback.ai_summary}
            />

            {/* Actions */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleRetake}
                className="primary-button"
                style={{ flex: 1, minWidth: '140px' }}
              >
                <Camera size={16} />
                <span>Grade Another Dish</span>
              </button>
              <Link
                to="/dashboard"
                className="ghost-button"
                style={{ flex: 1, minWidth: '140px', textDecoration: 'none', display: 'inline-flex' }}
              >
                <ArrowLeft size={16} />
                <span>Dashboard</span>
              </Link>
            </div>
          </div>
        ) : (
          /* ── Submission form ── */
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Camera / file trigger */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244,239,228,0.55)',
                }}
              >
                Dish Photo
              </span>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  padding: '0',
                  borderRadius: '20px',
                  border: `2px dashed ${preview ? 'rgba(242,137,37,0.5)' : 'rgba(244,239,228,0.18)'}`,
                  background: 'transparent',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  minHeight: '220px',
                  width: '100%',
                  transition: 'border-color 0.2s',
                  // Minimum 48 px touch target height already covered by minHeight
                }}
                aria-label="Take or choose a dish photo"
              >
                {preview ? (
                  <img
                    src={preview}
                    alt="Dish preview"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: '18px',
                      maxHeight: '320px',
                    }}
                  />
                ) : (
                  <>
                    <Camera size={40} style={{ color: 'rgba(244,239,228,0.35)' }} />
                    <div style={{ textAlign: 'center', padding: '0 16px' }}>
                      <p style={{ margin: '0 0 4px', fontWeight: 600, color: 'rgba(244,239,228,0.7)', fontSize: '0.95rem' }}>
                        Tap to take or choose a photo
                      </p>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.4)' }}>
                        JPEG · PNG · HEIC · Max {MAX_IMAGE_MB} MB
                      </p>
                    </div>
                  </>
                )}
              </button>

              {/* Hidden input — capture="environment" opens iPhone rear camera */}
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/heic,image/heif,image/webp"
                capture="environment"
                onChange={handleImageChange}
                style={{ display: 'none' }}
                aria-label="Dish photo upload"
              />
            </label>

            {preview && (
              <button
                type="button"
                onClick={handleRetake}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'rgba(244,239,228,0.45)',
                  fontSize: '0.82rem',
                  textDecoration: 'underline',
                  padding: '0',
                  textAlign: 'left',
                  marginTop: '-10px',
                }}
              >
                Retake photo
              </button>
            )}

            {fileError && (
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#fca5a5' }}>{fileError}</p>
            )}
            {submitError && (
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#fca5a5' }}>{submitError}</p>
            )}

            {/* Catering tip */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid rgba(242,137,37,0.25)',
                background: 'rgba(242,137,37,0.07)',
              }}
            >
              <span style={{ fontSize: '1.1rem', lineHeight: 1, flexShrink: 0 }}>🍳</span>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.55 }}>
                <strong style={{ color: '#f4efe4' }}>Tip:</strong> Place your dish on a clean white plate
                in good natural light for the most accurate AI assessment.
              </p>
            </div>

            <button
              className="primary-button"
              type="submit"
              disabled={!image || isSubmitting}
              style={{ marginTop: '4px' }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="spin" />
                  <span>Asking the Master Chef…</span>
                </>
              ) : (
                <>
                  <Star size={18} />
                  <span>Get AI Chef's Grade</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Back link always visible */}
        {!feedback && (
          <Link
            to="/dashboard"
            className="ghost-button"
            style={{ display: 'inline-flex', textDecoration: 'none', width: 'fit-content' }}
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </Link>
        )}
      </div>
    </section>
  )
}
