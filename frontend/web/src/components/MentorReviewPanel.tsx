/**
 * MentorReviewPanel.tsx
 *
 * Mentorship Bridge — renders AI feedback alongside any Master Mentor reviews,
 * and allows mentors/admins to submit a new text review (+ optional voice note URL).
 *
 * Usage:
 *   <MentorReviewPanel
 *     skillAccessId={number}
 *     submissionType="barbing" | "catering" | "tailoring" | "video"
 *     aiSummary={string}
 *   />
 */

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import axios from 'axios'
import { Loader2, MessageSquare, Send, Mic } from 'lucide-react'
import { getStoredToken, decodeRoleFromToken } from '../lib/auth'

const BACKEND_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

interface MentorReview {
  id: number
  submission_id: number
  submission_type: string
  reviewer_id: number
  comment: string
  voice_note_url: string | null
  created_at: string
}

interface Props {
  submissionId: number
  submissionType: 'barbing' | 'catering' | 'tailoring' | 'video'
  aiSummary?: string
}

export default function MentorReviewPanel({ submissionId, submissionType, aiSummary }: Props) {
  const [reviews, setReviews]         = useState<MentorReview[]>([])
  const [loadingReviews, setLoadingReviews] = useState(true)
  const [comment, setComment]         = useState('')
  const [voiceUrl, setVoiceUrl]       = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const token = getStoredToken()
  const role  = token ? decodeRoleFromToken(token).toLowerCase() : 'unknown'
  const isMentor = role === 'mentor' || role === 'admin'

  useEffect(() => {
    if (!token) { setLoadingReviews(false); return }

    axios
      .get<MentorReview[]>(`${BACKEND_URL}/api/v1/mentor-reviews/${submissionType}/${submissionId}`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 10_000,
      })
      .then((res) => setReviews(res.data ?? []))
      .catch(() => { /* silently skip — reviews are supplementary */ })
      .finally(() => setLoadingReviews(false))
  }, [submissionId, submissionType, token])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!comment.trim()) return

    setIsSubmitting(true)
    setSubmitError('')
    setSubmitSuccess(false)

    try {
      const res = await axios.post<MentorReview>(
        `${BACKEND_URL}/api/v1/mentor-reviews`,
        {
          submission_id: submissionId,
          submission_type: submissionType,
          comment: comment.trim(),
          voice_note_url: voiceUrl.trim() || null,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          timeout: 15_000,
        },
      )
      setReviews((prev) => [...prev, res.data])
      setComment('')
      setVoiceUrl('')
      setSubmitSuccess(true)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setSubmitError(err.response?.data?.detail ?? 'Failed to submit review.')
      } else {
        setSubmitError('An unexpected error occurred.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function formatDate(iso: string) {
    try {
      return new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    } catch {
      return iso
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        padding: '20px',
        borderRadius: '20px',
        border: '1px solid rgba(99,102,241,0.2)',
        background: 'rgba(99,102,241,0.05)',
      }}
    >
      {/* Section header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <MessageSquare size={18} style={{ color: '#6366f1' }} />
        <p
          style={{
            margin: 0,
            fontSize: '0.78rem',
            fontWeight: 700,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            color: '#6366f1',
          }}
        >
          Mentor Feedback
        </p>
      </div>

      {/* AI Summary (for context) */}
      {aiSummary && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            border: '1px solid rgba(244,239,228,0.08)',
            background: 'rgba(244,239,228,0.04)',
          }}
        >
          <p
            style={{
              margin: '0 0 4px',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              color: 'rgba(244,239,228,0.35)',
            }}
          >
            AI Summary
          </p>
          <p style={{ margin: 0, fontSize: '0.875rem', color: '#f4efe4', fontStyle: 'italic', lineHeight: 1.5 }}>
            "{aiSummary}"
          </p>
        </div>
      )}

      {/* Existing reviews */}
      {loadingReviews ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'rgba(244,239,228,0.4)' }}>
          <Loader2 size={14} className="spin" />
          <span style={{ fontSize: '0.8rem' }}>Loading mentor reviews…</span>
        </div>
      ) : reviews.length === 0 ? (
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(244,239,228,0.35)' }}>
          No mentor reviews yet.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {reviews.map((review) => (
            <div
              key={review.id}
              style={{
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid rgba(99,102,241,0.18)',
                background: 'rgba(99,102,241,0.07)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    background: 'rgba(99,102,241,0.2)',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: '#818cf8',
                    textTransform: 'uppercase',
                  }}
                >
                  Master Mentor
                </span>
                <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.35)' }}>
                  {formatDate(review.created_at)}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#f4efe4', lineHeight: 1.6 }}>
                {review.comment}
              </p>
              {review.voice_note_url && (
                <div style={{ marginTop: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <Mic size={12} style={{ color: '#6366f1' }} />
                    <span style={{ fontSize: '0.72rem', color: '#818cf8', fontWeight: 600 }}>Voice Note</span>
                  </div>
                  <audio
                    controls
                    src={review.voice_note_url}
                    style={{ width: '100%', height: '36px' }}
                    aria-label="Mentor voice note"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Review form — mentors and admins only */}
      {isMentor && (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
            Add Your Mentor Review
          </p>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
            placeholder="Share your expert feedback on this student's technique…"
            rows={4}
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: '12px',
              border: '1px solid rgba(244,239,228,0.15)',
              background: 'rgba(244,239,228,0.06)',
              color: '#f4efe4',
              fontSize: '0.875rem',
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'rgba(244,239,228,0.4)', textTransform: 'uppercase' }}>
              Voice Note URL (optional)
            </span>
            <input
              type="url"
              value={voiceUrl}
              onChange={(e) => setVoiceUrl(e.target.value)}
              placeholder="https://…"
              style={{
                padding: '10px 14px',
                borderRadius: '12px',
                border: '1px solid rgba(244,239,228,0.12)',
                background: 'rgba(244,239,228,0.04)',
                color: '#f4efe4',
                fontSize: '0.875rem',
                outline: 'none',
              }}
            />
          </label>

          {submitError && (
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#fca5a5' }}>{submitError}</p>
          )}
          {submitSuccess && (
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#86efac' }}>Review submitted successfully.</p>
          )}

          <button
            type="submit"
            className="primary-button"
            disabled={!comment.trim() || isSubmitting}
            style={{ alignSelf: 'flex-start' }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="spin" />
                <span>Submitting…</span>
              </>
            ) : (
              <>
                <Send size={14} />
                <span>Submit Review</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  )
}
