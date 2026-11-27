/**
 * PracticalAssessmentCard.tsx
 *
 * Reusable Week >= 2 Practical Assessment component across all EduMinds courses.
 * Accepts active `courseSlug` and `weekNumber`, resolves track/week task config
 * (`task_title`, `task_instructions`, `proof_guidance`), submits proof to
 * `POST /api/practical-submissions`, and shows submission status + `trainer_feedback`.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import axios from 'axios'
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Link as LinkIcon,
  Loader2,
  MessageSquare,
  Send,
  AlertTriangle,
  Upload,
} from 'lucide-react'
import { API_ORIGIN } from '../api/config'
import { getStoredToken } from '../lib/auth'
import {
  MIN_PRACTICAL_WEEK,
  getPracticalTaskConfig,
  normalizePracticalCourseSlug,
  type PracticalSubmissionRecord,
  type ResolvedPracticalTaskConfig,
} from '../data/practicalTasks'

export interface PracticalAssessmentCardProps {
  courseSlug: string
  weekNumber: number
  courseTitle?: string | null
  onSubmitted?: (submission: PracticalSubmissionRecord) => void
}

function resolveProofHref(proofUrl: string): string {
  if (!proofUrl) return '#'
  if (/^https?:\/\//i.test(proofUrl)) return proofUrl
  if (proofUrl.startsWith('/')) return `${API_ORIGIN}${proofUrl}`
  return proofUrl
}

function statusPillStyle(status: string): { bg: string; border: string; color: string; label: string } {
  const norm = (status || 'pending').toLowerCase()
  if (norm === 'approved') {
    return {
      bg: 'rgba(16, 185, 129, 0.16)',
      border: 'rgba(16, 185, 129, 0.4)',
      color: '#34d399',
      label: 'Approved',
    }
  }
  if (norm === 'needs_revision') {
    return {
      bg: 'rgba(244, 63, 94, 0.16)',
      border: 'rgba(244, 63, 94, 0.4)',
      color: '#fda4af',
      label: 'Needs Revision',
    }
  }
  return {
    bg: 'rgba(245, 158, 11, 0.16)',
    border: 'rgba(245, 158, 11, 0.4)',
    color: '#fbbf24',
    label: 'Pending Trainer Review',
  }
}

export default function PracticalAssessmentCard({
  courseSlug,
  weekNumber,
  courseTitle,
  onSubmitted,
}: PracticalAssessmentCardProps) {
  const token = getStoredToken()
  const canonicalSlug = useMemo(() => normalizePracticalCourseSlug(courseSlug), [courseSlug])

  const localConfig = useMemo<ResolvedPracticalTaskConfig | null>(() => {
    if (weekNumber < MIN_PRACTICAL_WEEK) return null
    return getPracticalTaskConfig(canonicalSlug, weekNumber, courseTitle)
  }, [canonicalSlug, weekNumber, courseTitle])

  const [remoteConfig, setRemoteConfig] = useState<ResolvedPracticalTaskConfig | null>(null)
  const [submissions, setSubmissions] = useState<PracticalSubmissionRecord[]>([])
  const [loadingSubmissions, setLoadingSubmissions] = useState(false)

  const [proofMode, setProofMode] = useState<'url' | 'file'>('url')
  const [proofUrl, setProofUrl] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [learnerNotes, setLearnerNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const taskConfig = useMemo<ResolvedPracticalTaskConfig | null>(() => {
    if (!localConfig) return null
    if (
      remoteConfig &&
      remoteConfig.course_slug === canonicalSlug &&
      remoteConfig.week_number === weekNumber
    ) {
      return remoteConfig
    }
    return localConfig
  }, [localConfig, remoteConfig, canonicalSlug, weekNumber])

  // Sync authoritative task config from backend (gracefully keeps localConfig if offline)
  useEffect(() => {
    if (weekNumber < MIN_PRACTICAL_WEEK) return
    let cancelled = false

    axios
      .get<ResolvedPracticalTaskConfig>(`${API_ORIGIN}/api/practical-submissions/config`, {
        params: { course_slug: canonicalSlug, week_number: weekNumber },
        timeout: 8000,
      })
      .then((res) => {
        if (!cancelled && res.data?.task_title) {
          setRemoteConfig(res.data)
        }
      })
      .catch(() => {
        // Offline or cold start: local config map is already populated
      })

    return () => {
      cancelled = true
    }
  }, [canonicalSlug, weekNumber])

  // Load learner's existing submissions for this (course_slug, week_number)
  useEffect(() => {
    if (weekNumber < MIN_PRACTICAL_WEEK || !token) {
      return
    }
    let cancelled = false

    Promise.resolve()
      .then(() => {
        if (!cancelled) setLoadingSubmissions(true)
        return axios.get<PracticalSubmissionRecord[]>(`${API_ORIGIN}/api/practical-submissions/me`, {
          params: { course_slug: canonicalSlug, week_number: weekNumber },
          headers: { Authorization: `Bearer ${token}` },
          timeout: 10000,
        })
      })
      .then((res) => {
        if (!cancelled) {
          setSubmissions(Array.isArray(res.data) ? res.data : [])
        }
      })
      .catch(() => {
        if (!cancelled) setSubmissions([])
      })
      .finally(() => {
        if (!cancelled) setLoadingSubmissions(false)
      })

    return () => {
      cancelled = true
    }
  }, [canonicalSlug, weekNumber, token])

  if (weekNumber < MIN_PRACTICAL_WEEK || !taskConfig) {
    return null
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null
    setProofFile(selected)
    setSubmitError(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    setSubmitSuccess(null)

    if (!token) {
      setSubmitError('Please log in to submit your practical assessment for Founder review.')
      return
    }

    if (proofMode === 'file' && !proofFile) {
      setSubmitError('Please select a photo, PDF, or short video file to upload.')
      return
    }
    if (proofMode === 'url' && !proofUrl.trim()) {
      setSubmitError('Please paste a valid proof URL (photo, video, or cloud folder link).')
      return
    }

    setIsSubmitting(true)
    try {
      let res
      if (proofMode === 'file' && proofFile) {
        const formData = new FormData()
        formData.append('course_slug', taskConfig.course_slug)
        formData.append('week_number', String(weekNumber))
        formData.append('task_title', taskConfig.task_title)
        formData.append('file', proofFile)
        if (learnerNotes.trim()) {
          formData.append('learner_notes', learnerNotes.trim())
        }
        res = await axios.post<PracticalSubmissionRecord>(
          `${API_ORIGIN}/api/practical-submissions`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data',
            },
            timeout: 30000,
          }
        )
      } else {
        res = await axios.post<PracticalSubmissionRecord>(
          `${API_ORIGIN}/api/practical-submissions`,
          {
            course_slug: taskConfig.course_slug,
            week_number: weekNumber,
            task_title: taskConfig.task_title,
            proof_url: proofUrl.trim(),
            learner_notes: learnerNotes.trim() || null,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            timeout: 15000,
          }
        )
      }

      const created = res.data
      setSubmissions((prev) => [created, ...prev])
      setProofUrl('')
      setProofFile(null)
      setLearnerNotes('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      setSubmitSuccess(
        `Submitted Week ${weekNumber} practical for ${taskConfig.course_title} (${taskConfig.course_slug}). It is now in the Founder review queue.`
      )
      onSubmitted?.(created)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail
        setSubmitError(typeof detail === 'string' ? detail : 'Failed to submit practical assessment. Please try again.')
      } else {
        setSubmitError('Unexpected error while submitting practical assessment.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section
      id="section-practical-assessment"
      aria-label={`Week ${weekNumber} Practical Assessment`}
      style={{
        scrollMarginTop: '80px',
        borderRadius: '22px',
        background: 'linear-gradient(145deg, rgba(15, 23, 42, 0.92) 0%, rgba(8, 17, 24, 0.96) 100%)',
        border: '1px solid rgba(6, 214, 160, 0.3)',
        boxShadow: '0 16px 42px rgba(0, 0, 0, 0.45)',
        padding: 'clamp(18px, 3vw, 28px)',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'rgba(6, 214, 160, 0.16)',
                border: '1px solid rgba(6, 214, 160, 0.35)',
                color: '#06d6a0',
                fontSize: '0.72rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              <ClipboardCheck size={13} />
              Week {weekNumber} Practical Assessment
            </span>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                color: '#38bdf8',
                fontSize: '0.72rem',
                fontWeight: 700,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              }}
            >
              {taskConfig.course_slug}
            </span>
          </div>
          <h3 style={{ margin: 0, fontSize: 'clamp(1.1rem, 2.5vw, 1.35rem)', fontWeight: 900, color: '#f8fafc' }}>
            {taskConfig.task_title}
          </h3>
        </div>
      </div>

      {/* Instructions & Proof Guidance */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: '14px',
        }}
      >
        <div
          style={{
            padding: '14px 16px',
            borderRadius: '14px',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <p
            style={{
              margin: '0 0 6px',
              fontSize: '0.72rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#38bdf8',
            }}
          >
            Task Instructions
          </p>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(244, 239, 228, 0.88)', lineHeight: 1.6 }}>
            {taskConfig.task_instructions}
          </p>
        </div>

        <div
          style={{
            padding: '14px 16px',
            borderRadius: '14px',
            background: 'rgba(6, 214, 160, 0.07)',
            border: '1px solid rgba(6, 214, 160, 0.24)',
          }}
        >
          <p
            style={{
              margin: '0 0 6px',
              fontSize: '0.72rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#06d6a0',
            }}
          >
            Proof Guidance
          </p>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(244, 239, 228, 0.88)', lineHeight: 1.6 }}>
            {taskConfig.proof_guidance}
          </p>
        </div>
      </div>

      {/* Submission Form */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setProofMode('url')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '10px',
              border: proofMode === 'url' ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.12)',
              background: proofMode === 'url' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255,255,255,0.03)',
              color: proofMode === 'url' ? '#e0f2fe' : '#94a3b8',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <LinkIcon size={14} />
            Submit Proof Link (URL)
          </button>
          <button
            type="button"
            onClick={() => setProofMode('file')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '10px',
              border: proofMode === 'file' ? '1px solid #06d6a0' : '1px solid rgba(255,255,255,0.12)',
              background: proofMode === 'file' ? 'rgba(6, 214, 160, 0.16)' : 'rgba(255,255,255,0.03)',
              color: proofMode === 'file' ? '#d1fae5' : '#94a3b8',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Camera size={14} />
            Upload Photo / Video / PDF
          </button>
        </div>

        {proofMode === 'url' ? (
          <div>
            <label
              htmlFor={`practical-proof-url-${canonicalSlug}-w${weekNumber}`}
              style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px' }}
            >
              Proof URL (Google Drive, YouTube Unlisted, or Image Link)
            </label>
            <input
              id={`practical-proof-url-${canonicalSlug}-w${weekNumber}`}
              type="url"
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="https://drive.google.com/... or https://youtu.be/..."
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: '10px',
                background: '#070b14',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                color: '#f8fafc',
                fontSize: '0.88rem',
                boxSizing: 'border-box',
              }}
            />
          </div>
        ) : (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/mp4,video/quicktime,video/webm,.pdf"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '100%',
                padding: '18px 14px',
                borderRadius: '12px',
                border: '2px dashed rgba(6, 214, 160, 0.35)',
                background: 'rgba(7, 11, 20, 0.7)',
                color: '#e2e8f0',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Upload size={20} style={{ color: '#06d6a0' }} />
              <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                {proofFile ? `Selected: ${proofFile.name}` : 'Click to choose workshop photo, PDF, or video (max 25 MB)'}
              </span>
            </button>
          </div>
        )}

        <div>
          <label
            htmlFor={`practical-notes-${canonicalSlug}-w${weekNumber}`}
            style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px' }}
          >
            Work Notes / Measurements / Tools Used (Optional)
          </label>
          <textarea
            id={`practical-notes-${canonicalSlug}-w${weekNumber}`}
            rows={2}
            value={learnerNotes}
            onChange={(e) => setLearnerNotes(e.target.value)}
            placeholder={`Summarize your Week ${weekNumber} ${taskConfig.course_title} execution, tools, and safety checks...`}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '10px',
              background: '#070b14',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#f8fafc',
              fontSize: '0.86rem',
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {submitError && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(244, 63, 94, 0.35)',
              color: '#fda4af',
              fontSize: '0.82rem',
            }}
          >
            <AlertTriangle size={15} style={{ flexShrink: 0 }} />
            <span>{submitError}</span>
          </div>
        )}

        {submitSuccess && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              color: '#6ee7b7',
              fontSize: '0.82rem',
            }}
          >
            <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
            <span>{submitSuccess}</span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '11px 22px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #06d6a0 0%, #0ea5e9 100%)',
              color: '#042f2e',
              fontSize: '0.86rem',
              fontWeight: 900,
              border: 'none',
              cursor: isSubmitting ? 'wait' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1,
            }}
          >
            {isSubmitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
            <span>{isSubmitting ? 'Submitting Practical…' : `Submit Week ${weekNumber} Practical`}</span>
          </button>
        </div>
      </form>

      {/* Learner Submission History for Active Track + Week */}
      {token && (
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Your Week {weekNumber} Submissions ({submissions.length})
            </span>
            {loadingSubmissions && <Loader2 size={14} className="spin" style={{ color: '#38bdf8' }} />}
          </div>

          {!loadingSubmissions && submissions.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(148, 163, 184, 0.8)' }}>
              No submission recorded yet for <code>{taskConfig.course_slug}</code> (Week {weekNumber}).
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {submissions.map((sub) => {
                const pill = statusPillStyle(sub.status)
                return (
                  <div
                    key={sub.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: 'rgba(15, 23, 42, 0.7)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: '999px',
                            background: pill.bg,
                            border: `1px solid ${pill.border}`,
                            color: pill.color,
                            fontSize: '0.72rem',
                            fontWeight: 800,
                          }}
                        >
                          {pill.label}
                        </span>
                        <span style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} />
                          {sub.created_at ? new Date(sub.created_at).toLocaleString() : 'Just now'}
                        </span>
                      </div>
                      <a
                        href={resolveProofHref(sub.proof_url)}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#38bdf8',
                          textDecoration: 'none',
                        }}
                      >
                        <ExternalLink size={13} />
                        View Submitted Proof
                      </a>
                    </div>

                    {sub.trainer_feedback && (
                      <div
                        style={{
                          padding: '10px 12px',
                          borderRadius: '10px',
                          background: 'rgba(56, 189, 248, 0.08)',
                          border: '1px solid rgba(56, 189, 248, 0.25)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                        }}
                      >
                        <MessageSquare size={14} style={{ color: '#38bdf8', marginTop: '2px', flexShrink: 0 }} />
                        <div style={{ fontSize: '0.82rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                          <strong style={{ color: '#38bdf8' }}>Trainer Feedback:</strong> {sub.trainer_feedback}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
