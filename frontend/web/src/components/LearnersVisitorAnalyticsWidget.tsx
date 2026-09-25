/**
 * LearnersVisitorAnalyticsWidget.tsx
 *
 * Founder & Executive Dashboard Widget:
 * - Real-time Registered Learners Roster with Sign-up Timestamps, Roles, Verification & Gamification Stats
 * - Comprehensive Visitor Traffic Telemetry & Insights (Pageviews, Unique Visitors, Top Routes, 7-Day Velocity, Conversion Rate)
 * - Search, Filters, Sorting, Responsive Data Table, CSV Export, and Live Telemetry Stream
 */

import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import {
  Users,
  UserCheck,
  Eye,
  Activity,
  TrendingUp,
  Search,
  Filter,
  Download,
  RefreshCw,
  Calendar,
  Flame,
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  Layers,
} from 'lucide-react'
import { BASE_URL } from '../api/config'
import { getStoredToken } from '../lib/auth'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface LearnerItem {
  id: number
  username: string
  email: string
  role: string
  created_at?: string | null
  is_verified: boolean
  xp: number
  level: number
  streak_days: number
  total_tasks_completed: number
  last_active_date?: string | null
  enrolled_skills_count: number
  completed_chapters_count: number
  certificates_count: number
}

export interface TopPath {
  path: string
  count: number
}

export interface DailyTrend {
  date: string
  visits: number
  unique_visitors: number
}

export interface VisitorLog {
  id: number
  ip_address?: string | null
  user_agent?: string | null
  path?: string | null
  referrer?: string | null
  visited_at?: string | null
}

export interface VisitorStatsSummary {
  total_pageviews: number
  unique_visitors: number
  today_visits: number
  last_7_days_visits: number
  top_paths: TopPath[]
  daily_trends: DailyTrend[]
  recent_visitors: VisitorLog[]
  conversion_rate_percentage: number
}

export interface LearnersAndVisitorAnalyticsData {
  total_learners_count: number
  active_learners_count: number
  learners: LearnerItem[]
  visitor_stats: VisitorStatsSummary
}

interface LearnersVisitorAnalyticsWidgetProps {
  className?: string
  defaultView?: 'all' | 'learners' | 'visitors'
}

type SortField = 'created_at' | 'username' | 'xp' | 'tasks' | 'streak'
type SortOrder = 'asc' | 'desc'

export default function LearnersVisitorAnalyticsWidget({
  className = '',
  defaultView = 'all',
}: LearnersVisitorAnalyticsWidgetProps) {
  const [data, setData] = useState<LearnersAndVisitorAnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Filters & State
  const [activeTab, setActiveTab] = useState<'all' | 'learners' | 'visitors'>(defaultView)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'admin' | 'cofounder'>('all')
  const [verifiedFilter, setVerifiedFilter] = useState<'all' | 'verified' | 'unverified'>('all')
  const [sortField, setSortField] = useState<SortField>('created_at')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  const token = getStoredToken()

  useEffect(() => {
    fetchData()
  }, [token])

  async function fetchData(isRefresh = false) {
    if (!token) {
      setError('Authentication required to load executive learner & visitor telemetry.')
      setLoading(false)
      return
    }

    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)

    try {
      const res = await axios.get<LearnersAndVisitorAnalyticsData>(
        `${BASE_URL}/admin/learners`,
        {
          headers: { Authorization: `Bearer ${token}` },
          params: { limit: 500 },
          timeout: 10000,
        }
      )
      setData(res.data)
    } catch (err: any) {
      console.error('Failed to load learners and visitor analytics', err)
      setError(
        err.response?.data?.detail ||
          'Failed to load live learner & visitor analytics. Please ensure you have executive privileges.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  function handleCopyEmail(email: string) {
    navigator.clipboard.writeText(email)
    setCopiedEmail(email)
    setTimeout(() => setCopiedEmail(null), 2000)
  }

  function formatTimestamp(ts?: string | null): { date: string; relative: string } {
    if (!ts) return { date: 'Unknown', relative: 'N/A' }
    try {
      const d = new Date(ts)
      if (isNaN(d.getTime())) return { date: ts, relative: '' }
      
      const now = new Date()
      const diffMs = now.getTime() - d.getTime()
      const diffMins = Math.floor(diffMs / (1000 * 60))
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

      let relative = 'Just now'
      if (diffDays > 30) {
        relative = `${Math.floor(diffDays / 30)}mo ago`
      } else if (diffDays > 0) {
        relative = `${diffDays}d ago`
      } else if (diffHours > 0) {
        relative = `${diffHours}h ago`
      } else if (diffMins > 0) {
        relative = `${diffMins}m ago`
      }

      const formatted = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })

      return { date: formatted, relative }
    } catch {
      return { date: ts, relative: '' }
    }
  }

  // Filtered & Sorted Learners
  const filteredLearners = useMemo(() => {
    if (!data?.learners) return []
    return data.learners
      .filter((learner) => {
        const q = searchQuery.toLowerCase().trim()
        const matchesSearch =
          q === '' ||
          learner.username.toLowerCase().includes(q) ||
          learner.email.toLowerCase().includes(q) ||
          learner.role.toLowerCase().includes(q)

        const matchesRole =
          roleFilter === 'all' ||
          (roleFilter === 'student' && learner.role.toLowerCase() === 'student') ||
          (roleFilter === 'admin' && learner.role.toLowerCase() === 'admin') ||
          (roleFilter === 'cofounder' && (learner.role.toLowerCase() === 'cofounder' || learner.role.toLowerCase() === 'owner'))

        const matchesVerified =
          verifiedFilter === 'all' ||
          (verifiedFilter === 'verified' && learner.is_verified) ||
          (verifiedFilter === 'unverified' && !learner.is_verified)

        return matchesSearch && matchesRole && matchesVerified
      })
      .sort((a, b) => {
        let diff = 0
        if (sortField === 'created_at') {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0
          diff = dateA - dateB
        } else if (sortField === 'username') {
          diff = a.username.localeCompare(b.username)
        } else if (sortField === 'xp') {
          diff = a.xp - b.xp
        } else if (sortField === 'tasks') {
          diff = a.total_tasks_completed - b.total_tasks_completed
        } else if (sortField === 'streak') {
          diff = a.streak_days - b.streak_days
        }
        return sortOrder === 'asc' ? diff : -diff
      })
  }, [data?.learners, searchQuery, roleFilter, verifiedFilter, sortField, sortOrder])

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredLearners.length / pageSize))
  const paginatedLearners = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredLearners.slice(start, start + pageSize)
  }, [filteredLearners, currentPage, pageSize])

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
  }

  function exportToCSV() {
    if (!filteredLearners.length) return
    const headers = [
      'ID',
      'Username',
      'Email',
      'Role',
      'Sign Up Date',
      'Verified',
      'XP',
      'Level',
      'Streak Days',
      'Tasks Completed',
      'Enrolled Tracks',
      'Certificates',
    ]
    const rows = filteredLearners.map((l) => [
      l.id,
      `"${l.username.replace(/"/g, '""')}"`,
      `"${l.email.replace(/"/g, '""')}"`,
      l.role,
      l.created_at || '',
      l.is_verified ? 'Yes' : 'No',
      l.xp,
      l.level,
      l.streak_days,
      l.total_tasks_completed,
      l.enrolled_skills_count,
      l.certificates_count,
    ])
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `eduminds_learners_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // ── Render Loading State ───────────────────────────────────────────────────
  if (loading) {
    return (
      <div
        className={`rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl ${className}`}
        style={{ color: '#f4efe4' }}
      >
        <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <div className="relative">
            <Loader2 size={44} className="animate-spin text-cyan-400" />
            <div className="absolute inset-0 animate-ping rounded-full bg-cyan-400/20" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100">Connecting to Vocational Analytics Engine…</h3>
            <p className="mt-1 text-xs text-slate-400">
              Aggregating registered learners, verification records, and live visitor telemetry from Postgres/Supabase.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // ── Render Error State ─────────────────────────────────────────────────────
  if (error && !data) {
    return (
      <div
        className={`rounded-3xl border border-rose-500/30 bg-slate-900/85 p-6 shadow-2xl backdrop-blur-xl ${className}`}
        style={{ color: '#f4efe4' }}
      >
        <div className="flex flex-col items-center justify-center gap-4 py-8 text-center">
          <div className="rounded-full bg-rose-500/15 p-3 text-rose-400">
            <AlertCircle size={32} />
          </div>
          <div>
            <h3 className="text-base font-bold text-rose-300">Analytics Stream Disconnected</h3>
            <p className="mt-1 max-w-md text-xs text-slate-400">{error}</p>
          </div>
          <button
            onClick={() => fetchData(true)}
            className="mt-2 inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <RefreshCw size={14} />
            <span>Retry Telemetry Fetch</span>
          </button>
        </div>
      </div>
    )
  }

  const vStats = data?.visitor_stats
  const totalLearners = data?.total_learners_count || 0
  const activeLearners = data?.active_learners_count || 0
  const maxTrendVisits = Math.max(...(vStats?.daily_trends?.map((t) => t.visits) || [1]), 1)

  return (
    <div
      className={`flex flex-col gap-6 rounded-3xl border border-white/10 bg-slate-900/85 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:p-7 ${className}`}
      style={{
        fontFamily: "'Inter', system-ui, sans-serif",
        color: '#f4efe4',
      }}
    >
      {/* ── Widget Header ────────────────────────────────────────────────────── */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-cyan-300 shadow-lg shadow-cyan-500/10">
            <Users size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                Learners & Visitor Analytics
              </h2>
              <span className="rounded-md border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Live Postgres Stream
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Complete visibility into registered students, signup milestones, and platform traffic telemetry.
            </p>
          </div>
        </div>

        {/* Action Controls: Refresh & CSV Export */}
        <div className="flex items-center gap-2">
          <button
            onClick={exportToCSV}
            disabled={!filteredLearners.length}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 disabled:opacity-40"
            title="Export filtered learners to CSV"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-2 text-xs font-bold text-cyan-300 transition hover:bg-cyan-400/20 disabled:opacity-60"
            title="Refresh analytics data"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Syncing…' : 'Refresh'}</span>
          </button>
        </div>
      </header>

      {/* ── KPI Overview Cards ──────────────────────────────────────────────── */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* Card 1: Total Registered Learners */}
        <div className="flex flex-col justify-between rounded-2xl border border-cyan-400/20 bg-gradient-to-b from-slate-950/80 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">Learners</span>
            <Users size={16} className="text-cyan-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{totalLearners}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-cyan-300">
            <UserCheck size={11} />
            <span>{data?.learners.filter((l) => l.is_verified).length || 0} verified</span>
          </div>
        </div>

        {/* Card 2: Active Students */}
        <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/20 bg-gradient-to-b from-slate-950/80 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">Active</span>
            <Flame size={16} className="text-emerald-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{activeLearners}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-emerald-300">
            <TrendingUp size={11} />
            <span>
              {totalLearners > 0 ? `${Math.round((activeLearners / totalLearners) * 100)}%` : '0%'} engagement
            </span>
          </div>
        </div>

        {/* Card 3: Total Pageviews */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-400/20 bg-gradient-to-b from-slate-950/80 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200">Pageviews</span>
            <Eye size={16} className="text-amber-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{vStats?.total_pageviews || 0}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-amber-300">
            <Activity size={11} />
            <span>+{vStats?.today_visits || 0} past 24h</span>
          </div>
        </div>

        {/* Card 4: Unique Visitors */}
        <div className="flex flex-col justify-between rounded-2xl border border-purple-400/20 bg-gradient-to-b from-slate-950/80 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-200">Uniques</span>
            <Globe size={16} className="text-purple-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{vStats?.unique_visitors || 0}</span>
          </div>
          <div className="text-[10px] text-purple-300">
            <span>By IP / UA fingerprint</span>
          </div>
        </div>

        {/* Card 5: 7-Day Traffic */}
        <div className="flex flex-col justify-between rounded-2xl border border-blue-400/20 bg-gradient-to-b from-slate-950/80 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-200">7-Day Hits</span>
            <Calendar size={16} className="text-blue-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{vStats?.last_7_days_visits || 0}</span>
          </div>
          <div className="text-[10px] text-blue-300">
            <span>Weekly momentum</span>
          </div>
        </div>

        {/* Card 6: Conversion Rate */}
        <div className="flex flex-col justify-between rounded-2xl border border-teal-400/20 bg-gradient-to-b from-slate-950/80 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-200">Conversion</span>
            <Zap size={16} className="text-teal-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">
              {vStats?.conversion_rate_percentage !== undefined ? `${vStats.conversion_rate_percentage}%` : '0%'}
            </span>
          </div>
          <div className="text-[10px] text-teal-300">
            <span>Visitors to Signups</span>
          </div>
        </div>
      </section>

      {/* ── View Switcher Navigation Tabs ──────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-1.5">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setActiveTab('all')
              setCurrentPage(1)
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'all'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Layers size={14} />
            <span>Combined Overview</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('learners')
              setCurrentPage(1)
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'learners'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Users size={14} />
            <span>Registered Learners ({filteredLearners.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('visitors')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'visitors'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Eye size={14} />
            <span>Visitor Telemetry</span>
          </button>
        </div>

        {/* Real-time sync badge */}
        <div className="hidden items-center gap-2 px-3 text-[11px] text-slate-400 md:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Synced with PostgreSQL database</span>
        </div>
      </div>

      {/* ── Section: Visitor Traffic Insights & 7-Day Velocity (Shown in 'all' or 'visitors') ── */}
      {(activeTab === 'all' || activeTab === 'visitors') && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* 7-Day Traffic Spark-Graph */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-cyan-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  7-Day Visitor Traffic Velocity
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">
                Peak: {maxTrendVisits} hits
              </span>
            </div>

            {/* Daily Trend Bars */}
            <div className="mt-2 flex items-end justify-between gap-2 pt-4">
              {vStats?.daily_trends?.map((item, idx) => {
                const heightPercent = maxTrendVisits > 0 ? Math.max((item.visits / maxTrendVisits) * 100, 8) : 8
                return (
                  <div key={idx} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-bold text-cyan-300">{item.visits}</span>
                    <div className="relative flex h-24 w-full max-w-[40px] items-end justify-center rounded-lg bg-white/5 p-1">
                      <div
                        className="w-full rounded-md bg-gradient-to-t from-cyan-600 to-cyan-400 transition-all duration-500 shadow-sm shadow-cyan-500/20"
                        style={{ height: `${heightPercent}%` }}
                        title={`${item.date}: ${item.visits} visits (${item.unique_visitors} unique)`}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-slate-400">{item.date}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Top Landing Paths */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe size={16} className="text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Top Visited Routes
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">Route Hit Count</span>
            </div>

            <div className="mt-1 flex flex-col gap-2.5 overflow-y-auto max-h-48 pr-1">
              {vStats?.top_paths?.length ? (
                vStats.top_paths.map((p, idx) => {
                  const maxCount = vStats.top_paths[0]?.count || 1
                  const widthPercent = Math.max((p.count / maxCount) * 100, 10)
                  return (
                    <div key={idx} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[11px] text-slate-300 truncate max-w-[170px]" title={p.path}>
                          {p.path}
                        </span>
                        <span className="font-bold text-amber-300">{p.count}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
                          style={{ width: `${widthPercent}%` }}
                        />
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="py-6 text-center text-xs text-slate-400">No route telemetry recorded yet.</p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── Section: Learners Table & Filter Controls (Shown in 'all' or 'learners') ── */}
      {(activeTab === 'all' || activeTab === 'learners') && (
        <section className="flex flex-col gap-4">
          {/* Search and Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search by student name, email, role…"
                className="w-full rounded-xl border border-white/10 bg-slate-900/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 transition focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              />
            </div>

            {/* Role Filter */}
            <div className="flex items-center gap-1.5">
              <Filter size={14} className="text-slate-400" />
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as any)
                  setCurrentPage(1)
                }}
                className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 transition focus:border-cyan-400 focus:outline-none"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="admin">Admins</option>
                <option value="cofounder">Co-Founders & Owner</option>
              </select>

              {/* Verification Filter */}
              <select
                value={verifiedFilter}
                onChange={(e) => {
                  setVerifiedFilter(e.target.value as any)
                  setCurrentPage(1)
                }}
                className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 transition focus:border-cyan-400 focus:outline-none"
              >
                <option value="all">All Verification</option>
                <option value="verified">Verified Only</option>
                <option value="unverified">Pending Verification</option>
              </select>
            </div>
          </div>

          {/* Responsive Learners Data Table */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-slate-900/90 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th
                      className="cursor-pointer px-4 py-3.5 text-slate-300 hover:text-white transition"
                      onClick={() => handleSort('username')}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Learner</span>
                        {sortField === 'username' && (
                          <span className="text-cyan-400">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th className="px-4 py-3.5">Email & Credentials</th>
                    <th
                      className="cursor-pointer px-4 py-3.5 text-slate-300 hover:text-white transition"
                      onClick={() => handleSort('created_at')}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Signed Up</span>
                        {sortField === 'created_at' && (
                          <span className="text-cyan-400">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3.5 text-slate-300 hover:text-white transition"
                      onClick={() => handleSort('xp')}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>XP & Level</span>
                        {sortField === 'xp' && (
                          <span className="text-cyan-400">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3.5 text-slate-300 hover:text-white transition"
                      onClick={() => handleSort('tasks')}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Completed Tasks</span>
                        {sortField === 'tasks' && (
                          <span className="text-cyan-400">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th className="px-4 py-3.5 text-right">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {paginatedLearners.length > 0 ? (
                    paginatedLearners.map((learner) => {
                      const { date, relative } = formatTimestamp(learner.created_at)
                      const initials = (learner.username || learner.email)
                        .slice(0, 2)
                        .toUpperCase()
                      const isOwnerRole = learner.role === 'owner' || learner.username.toLowerCase().includes('obuma')
                      const isCoFounderRole = learner.role === 'cofounder' || learner.role === 'admin'

                      return (
                        <tr
                          key={learner.id}
                          className="group transition hover:bg-cyan-500/[0.04]"
                        >
                          {/* Learner Info */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black shadow-sm ${
                                  isOwnerRole
                                    ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                                    : isCoFounderRole
                                      ? 'bg-purple-400/20 text-purple-300 border border-purple-400/40'
                                      : 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/30'
                                }`}
                              >
                                {initials}
                              </div>
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1.5">
                                  <strong className="text-slate-100 group-hover:text-cyan-300 transition">
                                    {learner.username}
                                  </strong>
                                  {isOwnerRole && (
                                    <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300 border border-amber-400/30">
                                      Founder
                                    </span>
                                  )}
                                  {isCoFounderRole && !isOwnerRole && (
                                    <span className="rounded bg-purple-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-purple-300 border border-purple-400/30">
                                      Executive
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-400 capitalize">
                                  Role: {learner.role} · ID #{learner.id}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Email & Credentials */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-slate-300">{learner.email}</span>
                              <button
                                onClick={() => handleCopyEmail(learner.email)}
                                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white transition"
                                title="Copy student email"
                              >
                                {copiedEmail === learner.email ? (
                                  <Check size={12} className="text-emerald-400" />
                                ) : (
                                  <Copy size={12} />
                                )}
                              </button>
                            </div>
                          </td>

                          {/* Sign Up Timestamp */}
                          <td className="px-4 py-3.5">
                            <div className="flex flex-col">
                              <div className="flex items-center gap-1.5 text-slate-200">
                                <Clock size={12} className="text-cyan-400" />
                                <span>{date}</span>
                              </div>
                              <span className="text-[10px] text-slate-400">{relative}</span>
                            </div>
                          </td>

                          {/* XP & Level */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <span className="rounded-md border border-cyan-400/20 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                                Lvl {learner.level}
                              </span>
                              <span className="font-bold text-amber-300">{learner.xp} XP</span>
                              {learner.streak_days > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-orange-400" title={`${learner.streak_days} days streak`}>
                                  <Flame size={11} />
                                  {learner.streak_days}d
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Tasks Completed & Progress */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-200">
                                  {learner.total_tasks_completed} tasks
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {learner.certificates_count} certs · {learner.enrolled_skills_count} tracks
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Status Badge */}
                          <td className="px-4 py-3.5 text-right">
                            {learner.is_verified ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                                <CheckCircle2 size={11} />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                                <XCircle size={11} />
                                Pending
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <Users size={32} className="mx-auto text-slate-600 mb-2" />
                        <p className="text-sm font-semibold">No registered learners match your filter criteria.</p>
                        <p className="mt-1 text-xs text-slate-500">Try adjusting your search query or reset role filters.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-white/10 bg-slate-900/60 px-4 py-3 text-xs text-slate-400">
                <span>
                  Showing {Math.min((currentPage - 1) * pageSize + 1, filteredLearners.length)} to{' '}
                  {Math.min(currentPage * pageSize, filteredLearners.length)} of {filteredLearners.length} learners
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 disabled:opacity-30"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-2 font-bold text-slate-200">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 disabled:opacity-30"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── Section: Live Visitor Session Logs Feed (Shown in 'visitors') ── */}
      {activeTab === 'visitors' && (
        <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-purple-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Recent Visitor Telemetry Feed (Latest 20 Logs)
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">Owner Telemetry Stream</span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/5">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Path Visited</th>
                  <th className="px-3 py-2.5">Referrer</th>
                  <th className="px-3 py-2.5">Client User Agent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                {vStats?.recent_visitors?.length ? (
                  vStats.recent_visitors.map((v) => {
                    const { date, relative } = formatTimestamp(v.visited_at)
                    return (
                      <tr key={v.id} className="hover:bg-white/[0.02]">
                        <td className="px-3 py-2 text-slate-400 whitespace-nowrap">
                          {relative} <span className="text-[10px] text-slate-500">({date})</span>
                        </td>
                        <td className="px-3 py-2 font-bold text-cyan-300">{v.path || '/'}</td>
                        <td className="px-3 py-2 text-slate-400 truncate max-w-[150px]">
                          {v.referrer || 'Direct / Bookmark'}
                        </td>
                        <td className="px-3 py-2 text-slate-400 truncate max-w-[280px]" title={v.user_agent || ''}>
                          {v.user_agent || 'Unknown'}
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-400">
                      No recent visitor logs recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
