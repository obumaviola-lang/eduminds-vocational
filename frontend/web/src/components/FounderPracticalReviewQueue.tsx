/**
 * FounderPracticalReviewQueue.tsx
 *
 * Founder / Admin review queue for all EduMinds practical assessments (Week >= 2).
 * Displays `course_slug`, `week_number`, and `task_title` alongside learner details,
 * `proof_url`, `status`, and `trainer_feedback` with inline approval / revision actions.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Filter,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  User,
  AlertTriangle,
} from 'lucide-react'
import { API_ORIGIN } from '../api/config'
import { getStoredToken } from '../lib/auth'
import {
  PRACTICAL_TRACK_DISPLAY_NAMES,
  type PracticalSubmissionRecord,
} from '../data/practicalTasks'

interface FounderPracticalReviewQueueProps {
  onPendingCountChange?: (pendingCount: number) => void
}

function resolveProofHref(proofUrl: string): string {
  if (!proofUrl) return '#'
  if (/^https?:\/\//i.test(proofUrl)) return proofUrl
  if (proofUrl.startsWith('/')) return `${API_ORIGIN}${proofUrl}`
  return proofUrl
}

function isLikelyImageUrl(url: string): boolean {
  return /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url)
}

export default function FounderPracticalReviewQueue({
  onPendingCountChange,
}: FounderPracticalReviewQueueProps) {
  const token = getStoredToken()

  const [submissions, setSubmissions] = useState<PracticalSubmissionRecord[]>([])
  const [loading, setLoading] = useState<boolean>(Boolean(token))
  const [error, setError] = useState<string | null>(null)
  const [banner, setBanner] = useState<string | null>(null)

  const [courseFilter, setCourseFilter] = useState<string>('all')
  const [weekFilter, setWeekFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const [draftFeedback, setDraftFeedback] = useState<Record<number, string>>({})
  const [draftStatus, setDraftStatus] = useState<Record<number, string>>({})
  const [savingId, setSavingId] = useState<number | null>(null)

  const applyQueueRows = useCallback(
    (rows: PracticalSubmissionRecord[]) => {
      setSubmissions(rows)
      const fbInit: Record<number, string> = {}
      const stInit: Record<number, string> = {}
      for (const row of rows) {
        fbInit[row.id] = row.trainer_feedback || ''
        stInit[row.id] = row.status || 'pending'
      }
      setDraftFeedback(fbInit)
      setDraftStatus(stInit)
      onPendingCountChange?.(rows.filter((r) => r.status === 'pending').length)
    },
    [onPendingCountChange]
  )

  const loadQueue = useCallback(async () => {
    if (!token) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await axios.get<PracticalSubmissionRecord[]>(
        `${API_ORIGIN}/api/practical-submissions/review-queue`,
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15000,
        }
      )
      applyQueueRows(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || 'Failed to load practical submissions review queue.')
      } else {
        setError('Unexpected error while loading practical submissions.')
      }
    } finally {
      setLoading(false)
    }
  }, [token, applyQueueRows])

  useEffect(() => {
    if (!token) return
    let cancelled = false

    axios
      .get<PracticalSubmissionRecord[]>(
        `${API_ORIGIN}/api/practical-submissions/review-queue`,
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15000,
        }
      )
      .then((res) => {
        if (!cancelled) {
          applyQueueRows(Array.isArray(res.data) ? res.data : [])
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (axios.isAxiosError(err)) {
            setError(err.response?.data?.detail || 'Failed to load practical submissions review queue.')
          } else {
            setError('Unexpected error while loading practical submissions.')
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, applyQueueRows])

  const availableCourseSlugs = useMemo(() => {
    const slugs = new Set<string>(Object.keys(PRACTICAL_TRACK_DISPLAY_NAMES))
    submissions.forEach((s) => {
      if (s.course_slug) slugs.add(s.course_slug)
    })
    return Array.from(slugs).sort()
  }, [submissions])

  const availableWeeks = useMemo(() => {
    const weeks = new Set<number>([2, 3, 4, 5, 6])
    submissions.forEach((s) => {
      if (s.week_number >= 2) weeks.add(s.week_number)
    })
    return Array.from(weeks).sort((a, b) => a - b)
  }, [submissions])

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((item) => {
      if (courseFilter !== 'all' && item.course_slug !== courseFilter) return false
      if (weekFilter !== 'all' && String(item.week_number) !== weekFilter) return false
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      return true
    })
  }, [submissions, courseFilter, weekFilter, statusFilter])

  const counts = useMemo(() => {
    const pending = submissions.filter((s) => s.status === 'pending').length
    const approved = submissions.filter((s) => s.status === 'approved').length
    const revision = submissions.filter((s) => s.status === 'needs_revision').length
    return { total: submissions.length, pending, approved, revision }
  }, [submissions])

  const handleSaveReview = async (submissionId: number, overrideStatus?: string) => {
    if (!token) return
    const nextStatus = overrideStatus || draftStatus[submissionId] || 'pending'
    const feedback = draftFeedback[submissionId] ?? ''

    setSavingId(submissionId)
    setError(null)
    setBanner(null)
    try {
      const res = await axios.patch<PracticalSubmissionRecord>(
        `${API_ORIGIN}/api/practical-submissions/${submissionId}/review`,
        {
          status: nextStatus,
          trainer_feedback: feedback,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        }
      )
      const updated = res.data
      setSubmissions((prev) => {
        const nextList = prev.map((row) => (row.id === submissionId ? updated : row))
        onPendingCountChange?.(nextList.filter((r) => r.status === 'pending').length)
        return nextList
      })
      setDraftStatus((prev) => ({ ...prev, [submissionId]: updated.status }))
      setDraftFeedback((prev) => ({ ...prev, [submissionId]: updated.trainer_feedback || '' }))
      setBanner(`Updated submission #${submissionId} (${updated.course_slug} · Week ${updated.week_number}) to "${updated.status}".`)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || 'Failed to save review update.')
      } else {
        setError('Unexpected error while saving review update.')
      }
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & KPI Strip */}
      <div className="rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-emerald-950/30 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <ClipboardCheck size={14} />
              Founder Practical Assessment Review Queue
            </div>
            <h2 className="mt-2 text-xl font-black text-white">
              Multi-Track Practical Submissions (Week 2+)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Review learner practical proof across every EduMinds vocational track with course slug, week number, task title, status, and trainer feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadQueue()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh Queue</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Total Submissions</p>
            <p className="mt-1 text-2xl font-black text-white">{counts.total}</p>
          </div>
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase text-amber-300">Pending Review</p>
            <p className="mt-1 text-2xl font-black text-amber-200">{counts.pending}</p>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase text-emerald-300">Approved</p>
            <p className="mt-1 text-2xl font-black text-emerald-200">{counts.approved}</p>
          </div>
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase text-rose-300">Needs Revision</p>
            <p className="mt-1 text-2xl font-black text-rose-200">{counts.revision}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-4">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
          <Filter size={14} className="text-cyan-400" />
          <span>Filters:</span>
        </div>

        <select
          aria-label="Filter by course_slug"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 outline-none focus:border-cyan-400"
        >
          <option value="all">All Courses (course_slug)</option>
          {availableCourseSlugs.map((slug) => (
            <option key={slug} value={slug}>
              {slug} — {PRACTICAL_TRACK_DISPLAY_NAMES[slug] || slug}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by week_number"
          value={weekFilter}
          onChange={(e) => setWeekFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 outline-none focus:border-cyan-400"
        >
          <option value="all">All Weeks (Week 2+)</option>
          {availableWeeks.map((wk) => (
            <option key={wk} value={String(wk)}>
              Week {wk}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 outline-none focus:border-cyan-400"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="needs_revision">Needs Revision</option>
        </select>

        {(courseFilter !== 'all' || weekFilter !== 'all' || statusFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setCourseFilter('all')
              setWeekFilter('all')
              setStatusFilter('all')
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        )}
      </div>

      {/* Feedback Banners */}
      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
          <AlertTriangle size={16} className="shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
      {banner && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
          <CheckCircle2 size={16} className="shrink-0 text-emerald-400" />
          <span>{banner}</span>
        </div>
      )}

      {/* Submission Cards List */}
      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-3xl border border-white/10 bg-slate-900/60 p-12 text-slate-300">
          <Loader2 size={20} className="animate-spin text-emerald-400" />
          <span className="text-sm font-medium">Loading practical review queue…</span>
        </div>
      ) : filteredSubmissions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-slate-900/50 p-12 text-center">
          <ClipboardCheck size={32} className="mx-auto text-slate-500" />
          <p className="mt-3 text-sm font-bold text-slate-200">No practical submissions match the active filters.</p>
          <p className="mt-1 text-xs text-slate-400">
            Learner submissions from Week 2+ across all EduMinds courses will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSubmissions.map((sub) => {
            const proofHref = resolveProofHref(sub.proof_url)
            const currentDraftStatus = draftStatus[sub.id] ?? sub.status
            const currentDraftFeedback = draftFeedback[sub.id] ?? (sub.trainer_feedback || '')
            const isSaving = savingId === sub.id

            const statusBadgeClass =
              sub.status === 'approved'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : sub.status === 'needs_revision'
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'

            return (
              <article
                key={sub.id}
                className="rounded-2xl border border-white/10 bg-slate-900/80 p-5 shadow-lg transition hover:border-cyan-500/30"
              >
                {/* Top Metadata Strip: course_slug, week_number, task_title, status */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-300">
                        {sub.course_slug}
                      </span>
                      <span className="rounded-lg border border-indigo-500/35 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-bold text-indigo-200">
                        Week {sub.week_number}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${statusBadgeClass}`}>
                        {sub.status.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-slate-500">#{sub.id}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-white">
                      {sub.task_title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Track: <span className="font-semibold text-slate-200">{sub.course_title}</span>
                    </p>
                  </div>

                  {/* Learner Details */}
                  <div className="rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-slate-100">
                      <User size={13} className="text-emerald-400" />
                      <span>{sub.learner_username}</span>
                      <span className="text-slate-500">(ID #{sub.learner_id})</span>
                    </div>
                    {sub.learner_email && (
                      <p className="mt-0.5 text-slate-400">{sub.learner_email}</p>
                    )}
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock size={11} />
                      <span>Submitted: {sub.created_at ? new Date(sub.created_at).toLocaleString() : '—'}</span>
                    </p>
                  </div>
                </div>

                {/* Middle Row: Proof URL + Learner Notes + Review Controls */}
                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Proof & Learner Notes */}
                  <div className="space-y-3 rounded-xl border border-white/10 bg-slate-950/60 p-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Submitted Proof (proof_url)
                      </p>
                      <a
                        href={proofHref}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 break-all text-xs font-semibold text-cyan-300 hover:text-cyan-200 hover:underline"
                      >
                        <ExternalLink size={13} className="shrink-0" />
                        <span>{sub.proof_url}</span>
                      </a>
                      {isLikelyImageUrl(sub.proof_url) && (
                        <div className="mt-2 overflow-hidden rounded-lg border border-white/10 bg-black/40">
                          <img
                            src={proofHref}
                            alt={`Practical proof for ${sub.course_slug} Week ${sub.week_number}`}
                            className="max-h-48 w-full object-contain"
                          />
                        </div>
                      )}
                    </div>

                    {sub.learner_notes && (
                      <div className="border-t border-white/10 pt-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Learner Work Notes
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                          {sub.learner_notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Founder / Trainer Review Controls */}
                  <div className="space-y-3 rounded-xl border border-white/10 bg-slate-950/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={`trainer-feedback-${sub.id}`}
                        className="text-[11px] font-bold uppercase tracking-wider text-emerald-300"
                      >
                        Trainer Feedback (trainer_feedback)
                      </label>
                      <select
                        aria-label={`Status for submission ${sub.id}`}
                        value={currentDraftStatus}
                        onChange={(e) =>
                          setDraftStatus((prev) => ({ ...prev, [sub.id]: e.target.value }))
                        }
                        className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-100 outline-none focus:border-emerald-400"
                      >
                        <option value="pending">pending</option>
                        <option value="approved">approved</option>
                        <option value="needs_revision">needs_revision</option>
                      </select>
                    </div>

                    <textarea
                      id={`trainer-feedback-${sub.id}`}
                      rows={3}
                      value={currentDraftFeedback}
                      onChange={(e) =>
                        setDraftFeedback((prev) => ({ ...prev, [sub.id]: e.target.value }))
                      }
                      placeholder="Write constructive technical feedback for the learner…"
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 p-3 text-xs text-slate-100 outline-none focus:border-emerald-400"
                    />

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleSaveReview(sub.id, 'needs_revision')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                      >
                        Needs Revision
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleSaveReview(sub.id, 'approved')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/30 disabled:opacity-50"
                      >
                        <CheckCircle2 size={13} />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleSaveReview(sub.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
                      >
                        {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                        <span>Save Review</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
