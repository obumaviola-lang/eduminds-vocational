/**
 * ColdArchiveDrawer.tsx
 *
 * Stage 3 — Owner-Mode Read-Only Cold Archive Explorer:
 * - Searches lightweight `archived_records` (JSONB) by identifier/email or record type
 * - Exports archived records to CSV or JSON
 * - Runs configurable 30-day or 60-day Trash -> Cold Archive cleanup on demand
 * - Allows the Platform Owner to restore an archived learner or visitor log if ever needed
 */

import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Archive,
  X,
  Search,
  Download,
  FileJson,
  RotateCcw,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Users,
  Eye,
  Clock,
  ShieldCheck,
} from 'lucide-react'
import { BASE_URL } from '../api/config'
import { getStoredToken } from '../lib/auth'

export interface ArchivedRecordItem {
  id: number
  record_type: 'learner' | 'visitor_log' | string
  original_id: number
  email_or_identifier: string
  payload: Record<string, unknown>
  deleted_at?: string | null
  archived_at?: string | null
}

interface ColdArchiveResponse {
  total_archived_count: number
  archived_learners_count: number
  archived_visitors_count: number
  retention_days: number
  records: ArchivedRecordItem[]
}

interface ColdArchiveDrawerProps {
  isOpen: boolean
  onClose: () => void
  onDataChanged: () => void
}

function formatDateShort(ts?: string | null): string {
  if (!ts) return '—'
  try {
    const d = new Date(ts)
    if (isNaN(d.getTime())) return ts
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return ts
  }
}

export default function ColdArchiveDrawer({
  isOpen,
  onClose,
  onDataChanged,
}: ColdArchiveDrawerProps) {
  const [archiveData, setArchiveData] = useState<ColdArchiveResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'learner' | 'visitor_log'>('all')
  const [retentionDays, setRetentionDays] = useState<30 | 60>(30)
  const [runningCleanup, setRunningCleanup] = useState(false)
  const [restoringId, setRestoringId] = useState<number | null>(null)

  const token = getStoredToken()

  useEffect(() => {
    if (isOpen) {
      fetchArchive()
    }
  }, [isOpen, typeFilter])

  async function fetchArchive(overrideQuery?: string) {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const qVal = overrideQuery !== undefined ? overrideQuery : searchTerm
      const res = await axios.get<ColdArchiveResponse>(`${BASE_URL}/admin/cold-archive`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          q: qVal.trim() || undefined,
          record_type: typeFilter === 'all' ? undefined : typeFilter,
          limit: 500,
        },
        timeout: 12000,
      })
      setArchiveData(res.data)
    } catch (err: unknown) {
      const detail =
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : null
      setError(detail || 'Unable to load Cold Archive records. Owner Mode access is required.')
    } finally {
      setLoading(false)
    }
  }

  async function handleRunCleanup() {
    if (!token) return
    setRunningCleanup(true)
    setError(null)
    setNotice(null)
    try {
      const res = await axios.post<{ message: string; total_archived_count: number }>(
        `${BASE_URL}/admin/cold-archive/run-cleanup`,
        { retention_days: retentionDays },
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15000,
        }
      )
      setNotice(res.data.message)
      await fetchArchive()
      onDataChanged()
    } catch (err: unknown) {
      const detail =
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : null
      setError(detail || 'Failed to execute Cold Archive cleanup job.')
    } finally {
      setRunningCleanup(false)
    }
  }

  async function handleRestore(record: ArchivedRecordItem) {
    if (!token) return
    setRestoringId(record.id)
    setError(null)
    setNotice(null)
    try {
      const res = await axios.post<{ message: string }>(
        `${BASE_URL}/admin/cold-archive/${record.id}/restore`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 12000,
        }
      )
      setNotice(res.data.message)
      await fetchArchive()
      onDataChanged()
    } catch (err: unknown) {
      const detail =
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : null
      setError(detail || 'Unable to restore archived record.')
    } finally {
      setRestoringId(null)
    }
  }

  function handleExportJSON() {
    const records = archiveData?.records || []
    if (!records.length) return
    const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `eduminds_cold_archive_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  function handleExportCSV() {
    const records = archiveData?.records || []
    if (!records.length) return
    const headers = [
      'Archive ID',
      'Record Type',
      'Original ID',
      'Email / Identifier',
      'Deleted At',
      'Archived At',
      'Summary',
    ]
    const rows = records.map((r) => {
      const summary =
        r.record_type === 'learner'
          ? `${String(r.payload.username || '')} | ${String(r.payload.course_name || 'No Course Selected')}`
          : `${String(r.payload.path || '/')} | ${String(r.payload.referrer || 'Direct')}`
      return [
        r.id,
        r.record_type,
        r.original_id,
        `"${r.email_or_identifier.replace(/"/g, '""')}"`,
        r.deleted_at || '',
        r.archived_at || '',
        `"${summary.replace(/"/g, '""')}"`,
      ]
    })
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `eduminds_cold_archive_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (!isOpen) return null

  const records = archiveData?.records || []

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-3xl flex-col border-l border-indigo-400/25 bg-slate-900 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-slate-950/80 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-400/35 bg-indigo-500/15 text-indigo-300">
              <Archive size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white">Cold Archive Vault</h3>
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <ShieldCheck size={11} />
                  Owner Mode · Read-Only
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Lightweight JSONB archive indexed only by identifier and date — keeps active PostgreSQL tables fast.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close Cold Archive drawer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Retention Policy & Export Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-950/50 px-6 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-bold text-slate-200">
              Total: {archiveData?.total_archived_count ?? 0}
            </span>
            <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 font-semibold text-cyan-200">
              Learners: {archiveData?.archived_learners_count ?? 0}
            </span>
            <span className="rounded-lg border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 font-semibold text-amber-200">
              Visitors: {archiveData?.archived_visitors_count ?? 0}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Trash retention window"
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value) as 30 | 60)}
              className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 focus:border-indigo-400 focus:outline-none"
            >
              <option value={30}>30-Day Retention</option>
              <option value={60}>60-Day Retention</option>
            </select>

            <button
              type="button"
              onClick={handleRunCleanup}
              disabled={runningCleanup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/35 bg-indigo-500/15 px-3 py-1.5 text-[11px] font-bold text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-50"
            >
              {runningCleanup ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              <span>Run Auto-Archive Now</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={!records.length}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
              title="Export visible archived records as CSV"
            >
              <Download size={12} />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportJSON}
              disabled={!records.length}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
              title="Export full JSONB snapshots as JSON"
            >
              <FileJson size={12} />
              <span>JSON</span>
            </button>
          </div>
        </div>

        {/* Search & Record Type Filter */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-6 py-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') fetchArchive(searchTerm)
              }}
              placeholder="Search by email, fingerprint, or identifier…"
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => fetchArchive(searchTerm)}
            className="rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-3 py-2 text-xs font-bold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            Search
          </button>

          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1">
            {(['all', 'learner', 'visitor_log'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  typeFilter === t
                    ? 'bg-indigo-500 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t === 'all' ? 'All' : t === 'learner' ? 'Learners' : 'Visitors'}
              </button>
            ))}
          </div>
        </div>

        {/* Status Notices */}
        {(error || notice) && (
          <div className="px-6 pt-3">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertCircle size={15} className="shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
                <span>{notice}</span>
              </div>
            )}
          </div>
        )}

        {/* Archived Records List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-400">
              <Loader2 size={32} className="animate-spin text-indigo-400" />
              <span className="text-xs">Querying Cold Archive vault…</span>
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-slate-950/50 py-14 text-center">
              <Archive size={32} className="text-slate-600" />
              <p className="text-sm font-semibold text-slate-300">No archived records found</p>
              <p className="max-w-sm text-xs text-slate-500">
                Records stay in Trash for {retentionDays} days before automatically moving here, or can be moved immediately using &ldquo;Archive Now&rdquo;.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {records.map((rec) => {
                const isLearner = rec.record_type === 'learner'
                const username = String(rec.payload.username || '')
                const courseName = String(rec.payload.course_name || 'No Course Selected')
                const visitedPath = String(rec.payload.path || '/')
                const isRestoring = restoringId === rec.id

                return (
                  <div
                    key={rec.id}
                    className="flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-slate-950/70 p-4 transition hover:border-indigo-400/30"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isLearner
                              ? 'border-cyan-400/30 bg-cyan-400/15 text-cyan-200'
                              : 'border-amber-400/30 bg-amber-400/15 text-amber-200'
                          }`}
                        >
                          {isLearner ? <Users size={11} /> : <Eye size={11} />}
                          {isLearner ? 'Learner' : 'Visitor Log'}
                        </span>
                        <span className="font-mono text-xs font-bold text-white">
                          {rec.email_or_identifier}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          Orig #{rec.original_id}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRestore(rec)}
                        disabled={isRestoring}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50"
                        title="Restore this record from Cold Archive back into active PostgreSQL tables"
                      >
                        {isRestoring ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <RotateCcw size={12} />
                        )}
                        <span>Restore</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                      {isLearner ? (
                        <>
                          <span>
                            User: <strong className="text-slate-200">{username || '—'}</strong>
                          </span>
                          <span>
                            Course: <strong className="text-cyan-200">{courseName}</strong>
                          </span>
                          <span>
                            XP: <strong className="text-amber-300">{String(rec.payload.xp ?? 0)}</strong>
                          </span>
                        </>
                      ) : (
                        <>
                          <span>
                            Route: <code className="text-cyan-300">{visitedPath}</code>
                          </span>
                          <span>
                            Referrer:{' '}
                            <strong className="text-slate-200">
                              {String(rec.payload.referrer || 'Direct')}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 border-t border-white/5 pt-2 text-[10px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        Deleted: {formatDateShort(rec.deleted_at)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-indigo-300/80">
                        <Archive size={11} />
                        Archived: {formatDateShort(rec.archived_at)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
