/**
 * LearnersVisitorAnalyticsWidget.tsx
 *
 * Founder & Executive Dashboard Widget:
 * - Real-time Registered Learners Roster with Chosen Vocational Course, Course-Demand Strip,
 *   Course Filter, Sorting & Inline Course Grouping in a single unified table
 * - Separated Visitor Telemetry distinguishing Anonymous / Unregistered Visitors from
 *   Authenticated Learner Sessions, plus 7-Day Velocity, Top Routes, CSV Export & Live Stream
 * - 3-Stage Soft-Delete -> Trash (30-Day Retention) -> Cold Archive (Owner Mode) Lifecycle
 */

import { Fragment, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import {
  Users,
  UserCheck,
  UserX,
  Eye,
  Activity,
  TrendingUp,
  Search,
  Filter,
  Download,
  RefreshCw,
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
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Fingerprint,
  Trash2,
  RotateCcw,
  Archive,
  Lock,
  AlertTriangle,
} from 'lucide-react'
import { BASE_URL } from '../api/config'
import { getStoredToken, isOwnerUser } from '../lib/auth'
import ColdArchiveDrawer from './ColdArchiveDrawer'

// ── Types ─────────────────────────────────────────────────────────────────────

const NO_COURSE_LABEL = 'No Course Selected'

export interface CourseDemandItem {
  course_id?: number | null
  course_name: string
  learner_count: number
  percentage: number
}

export interface LearnerItem {
  id: number
  username: string
  email: string
  role: string
  course_id?: number | null
  course_name?: string | null
  selected_course_id?: number | null
  selected_course_name?: string | null
  has_course_selected?: boolean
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
  anonymous_visits?: number
  authenticated_visits?: number
}

export interface VisitorLog {
  id: number
  user_id?: number | null
  username?: string | null
  course_name?: string | null
  visitor_fingerprint?: string | null
  ip_hash?: string | null
  is_authenticated?: boolean
  ip_address?: string | null
  user_agent?: string | null
  path?: string | null
  referrer?: string | null
  visited_at?: string | null
}

export interface AnonymousVisitorSession {
  visitor_id: string
  ip_hash?: string | null
  first_visited_path: string
  last_visited_path: string
  visited_paths: string[]
  log_ids?: number[]
  total_pageviews: number
  referrer?: string | null
  user_agent?: string | null
  first_seen_at?: string | null
  last_seen_at?: string | null
}

export interface AuthenticatedLearnerSession {
  user_id: number
  username: string
  email: string
  role: string
  course_id?: number | null
  course_name?: string | null
  pages_visited: string[]
  log_ids?: number[]
  last_visited_path: string
  total_pageviews: number
  first_active_at?: string | null
  last_active_at?: string | null
}

export interface VisitorStatsSummary {
  total_pageviews: number
  unique_visitors: number
  anonymous_visitors_count?: number
  anonymous_pageviews_count?: number
  authenticated_sessions_count?: number
  authenticated_pageviews_count?: number
  today_visits: number
  last_7_days_visits: number
  top_paths: TopPath[]
  daily_trends: DailyTrend[]
  recent_visitors: VisitorLog[]
  anonymous_visitors?: AnonymousVisitorSession[]
  authenticated_sessions?: AuthenticatedLearnerSession[]
  conversion_rate_percentage: number
}

export interface LearnersAndVisitorAnalyticsData {
  total_learners_count: number
  active_learners_count: number
  learners_with_course_count?: number
  trashed_count?: number
  trashed_learners_count?: number
  trashed_visitors_count?: number
  archived_count?: number
  retention_days?: number
  course_demand_summary?: CourseDemandItem[]
  learners: LearnerItem[]
  visitor_stats: VisitorStatsSummary
}

interface TrashedLearnerItem {
  id: number
  username: string
  email: string
  role: string
  course_name: string
  is_verified: boolean
  xp: number
  level: number
  total_tasks_completed: number
  created_at?: string | null
  deleted_at?: string | null
  days_remaining: number
  retention_days: number
}

interface TrashedVisitorItem {
  id: number
  user_id?: number | null
  username?: string | null
  visitor_fingerprint?: string | null
  ip_hash?: string | null
  is_authenticated: boolean
  path?: string | null
  referrer?: string | null
  visited_at?: string | null
  deleted_at?: string | null
  days_remaining: number
  retention_days: number
}

interface TrashSummaryData {
  retention_days: number
  trashed_learners_count: number
  trashed_visitors_count: number
  total_trashed_count: number
  learners: TrashedLearnerItem[]
  visitors: TrashedVisitorItem[]
}

interface ConfirmDeletePayload {
  kind:
    | 'learner'
    | 'visitor_single'
    | 'visitor_fingerprint'
    | 'visitor_user'
    | 'visitor_bulk_ids'
    | 'visitor_older_30d'
  title: string
  subtitle: string
  learnerId?: number
  visitorId?: number
  visitorIds?: number[]
  fingerprint?: string
  userId?: number
}

interface LearnersVisitorAnalyticsWidgetProps {
  className?: string
  defaultView?: 'all' | 'learners' | 'visitors' | 'trash'
}

type SortField = 'created_at' | 'username' | 'course' | 'xp' | 'tasks' | 'streak'
type SortOrder = 'asc' | 'desc'
type TelemetryAudienceFilter = 'both' | 'anonymous' | 'authenticated'

// ── Helpers ───────────────────────────────────────────────────────────────────

function resolveCourseName(primary?: string | null, fallback?: string | null): string {
  const cleanedPrimary = (primary || '').trim()
  if (cleanedPrimary) return cleanedPrimary
  const cleanedFallback = (fallback || '').trim()
  if (cleanedFallback) return cleanedFallback
  return NO_COURSE_LABEL
}

function getCourseBadgeClasses(courseName: string): string {
  const lower = courseName.toLowerCase()
  if (!courseName || lower === NO_COURSE_LABEL.toLowerCase()) {
    return 'border-white/10 bg-white/5 text-slate-400 italic'
  }
  if (lower.includes('barb') || lower.includes('groom')) {
    return 'border-cyan-400/35 bg-cyan-400/12 text-cyan-200'
  }
  if (lower.includes('solar') || lower.includes('electric')) {
    return 'border-amber-400/35 bg-amber-400/12 text-amber-200'
  }
  if (lower.includes('tailor') || lower.includes('fashion')) {
    return 'border-fuchsia-400/35 bg-fuchsia-400/12 text-fuchsia-200'
  }
  if (lower.includes('cater') || lower.includes('culinar')) {
    return 'border-emerald-400/35 bg-emerald-400/12 text-emerald-200'
  }
  if (lower.includes('hair') || lower.includes('cosmet') || lower.includes('styl')) {
    return 'border-rose-400/35 bg-rose-400/12 text-rose-200'
  }
  return 'border-indigo-400/35 bg-indigo-400/12 text-indigo-200'
}

function formatReferrerLabel(referrer?: string | null): string {
  const raw = (referrer || '').trim()
  if (!raw) return 'Direct / Bookmark'
  try {
    const parsed = new URL(raw)
    return parsed.hostname.replace(/^www\./, '')
  } catch {
    return raw.length > 32 ? `${raw.slice(0, 32)}…` : raw
  }
}

function shortenFingerprint(value?: string | null): string {
  const raw = (value || '').trim()
  if (!raw) return 'anon-session'
  if (raw.length <= 16) return raw
  return `${raw.slice(0, 8)}…${raw.slice(-4)}`
}

function getDaysRemainingBadgeClasses(days: number): string {
  if (days <= 5) return 'border-rose-500/40 bg-rose-500/15 text-rose-200'
  if (days <= 14) return 'border-amber-400/40 bg-amber-400/15 text-amber-200'
  return 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200'
}

export default function LearnersVisitorAnalyticsWidget({
  className = '',
  defaultView = 'all',
}: LearnersVisitorAnalyticsWidgetProps) {
  const [data, setData] = useState<LearnersAndVisitorAnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Action feedback banner
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Filters & State
  const [activeTab, setActiveTab] = useState<'all' | 'learners' | 'visitors' | 'trash'>(defaultView)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'admin' | 'owner'>('all')
  const [verifiedFilter, setVerifiedFilter] = useState<'all' | 'verified' | 'unverified'>('all')
  const [courseFilter, setCourseFilter] = useState<string>('all')
  const [groupByCourse, setGroupByCourse] = useState(false)
  const [sortField, setSortField] = useState<SortField>('created_at')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)

  // Visitor Telemetry Filters & Bulk Selection
  const [telemetryAudience, setTelemetryAudience] = useState<TelemetryAudienceFilter>('both')
  const [telemetrySearch, setTelemetrySearch] = useState('')
  const [selectedVisitorLogIds, setSelectedVisitorLogIds] = useState<number[]>([])

  // Stage 1 Confirm Modal
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeletePayload | null>(null)
  const [submittingDelete, setSubmittingDelete] = useState(false)

  // Stage 2 Trash State
  const [trashData, setTrashData] = useState<TrashSummaryData | null>(null)
  const [loadingTrash, setLoadingTrash] = useState(false)
  const [busyTrashKey, setBusyTrashKey] = useState<string | null>(null)
  const [selectedTrashedVisitorIds, setSelectedTrashedVisitorIds] = useState<number[]>([])

  // Stage 3 Cold Archive Drawer (Owner Mode)
  const [archiveDrawerOpen, setArchiveDrawerOpen] = useState(false)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = groupByCourse ? 25 : 10

  const token = getStoredToken()
  const canViewColdArchive = isOwnerUser(token)

  useEffect(() => {
    fetchData()
  }, [token])

  useEffect(() => {
    if (activeTab === 'trash') {
      fetchTrash()
    }
  }, [activeTab, token])

  function showNotice(type: 'success' | 'error', text: string) {
    setActionNotice({ type, text })
    setTimeout(() => {
      setActionNotice((prev) => (prev?.text === text ? null : prev))
    }, 6000)
  }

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
      const res = await axios.get<LearnersAndVisitorAnalyticsData>(`${BASE_URL}/admin/learners`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 500 },
        timeout: 12000,
      })
      setData(res.data)
    } catch (err: unknown) {
      console.error('Failed to load learners and visitor analytics', err)
      const detail =
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : null
      setError(
        detail ||
          'Failed to load live learner & visitor analytics. Please ensure you have executive privileges.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  async function fetchTrash() {
    if (!token) return
    setLoadingTrash(true)
    try {
      const res = await axios.get<TrashSummaryData>(`${BASE_URL}/admin/trash`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 500 },
        timeout: 12000,
      })
      setTrashData(res.data)
    } catch (err: unknown) {
      const detail =
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : null
      showNotice('error', detail || 'Failed to load Trash records.')
    } finally {
      setLoadingTrash(false)
    }
  }

  async function refreshAllViews() {
    await fetchData(true)
    if (activeTab === 'trash') {
      await fetchTrash()
    }
  }

  // Stage 1: Execute confirmed soft-delete
  async function executeConfirmedDelete() {
    if (!confirmDelete || !token) return
    setSubmittingDelete(true)
    try {
      let responseMsg = 'Moved record to Trash.'
      if (confirmDelete.kind === 'learner' && confirmDelete.learnerId !== undefined) {
        const res = await axios.post<{ message: string }>(
          `${BASE_URL}/admin/learners/${confirmDelete.learnerId}/soft-delete`,
          {},
          { headers: { Authorization: `Bearer ${token}` }, timeout: 12000 }
        )
        responseMsg = res.data.message
      } else if (confirmDelete.kind === 'visitor_single' && confirmDelete.visitorId !== undefined) {
        const res = await axios.delete<{ message: string }>(
          `${BASE_URL}/admin/visitors/${confirmDelete.visitorId}`,
          { headers: { Authorization: `Bearer ${token}` }, timeout: 12000 }
        )
        responseMsg = res.data.message
      } else if (confirmDelete.kind === 'visitor_fingerprint' && confirmDelete.fingerprint) {
        const res = await axios.post<{ message: string }>(
          `${BASE_URL}/admin/visitors/soft-delete`,
          { visitor_fingerprints: [confirmDelete.fingerprint] },
          { headers: { Authorization: `Bearer ${token}` }, timeout: 12000 }
        )
        responseMsg = res.data.message
      } else if (confirmDelete.kind === 'visitor_user' && confirmDelete.userId !== undefined) {
        const res = await axios.post<{ message: string }>(
          `${BASE_URL}/admin/visitors/soft-delete`,
          { user_ids: [confirmDelete.userId] },
          { headers: { Authorization: `Bearer ${token}` }, timeout: 12000 }
        )
        responseMsg = res.data.message
      } else if (confirmDelete.kind === 'visitor_bulk_ids' && confirmDelete.visitorIds?.length) {
        const res = await axios.post<{ message: string }>(
          `${BASE_URL}/admin/visitors/soft-delete`,
          { visitor_log_ids: confirmDelete.visitorIds },
          { headers: { Authorization: `Bearer ${token}` }, timeout: 12000 }
        )
        responseMsg = res.data.message
        setSelectedVisitorLogIds([])
      } else if (confirmDelete.kind === 'visitor_older_30d') {
        const res = await axios.post<{ message: string }>(
          `${BASE_URL}/admin/visitors/soft-delete`,
          { older_than_days: 30 },
          { headers: { Authorization: `Bearer ${token}` }, timeout: 12000 }
        )
        responseMsg = res.data.message
        setSelectedVisitorLogIds([])
      }

      setConfirmDelete(null)
      showNotice('success', responseMsg)
      await fetchData(true)
      if (activeTab === 'trash') await fetchTrash()
    } catch (err: unknown) {
      const detail =
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : null
      showNotice('error', detail || 'Failed to move record to Trash.')
      setConfirmDelete(null)
    } finally {
      setSubmittingDelete(false)
    }
  }

  // Stage 2: Restore or Archive Now from Trash
  async function handleTrashAction(
    recordType: 'learner' | 'visitor',
    id: number,
    action: 'restore' | 'archive-now'
  ) {
    if (!token) return
    const key = `${recordType}-${id}-${action}`
    setBusyTrashKey(key)
    try {
      const pathSegment = recordType === 'learner' ? 'learners' : 'visitors'
      const res = await axios.post<{ message: string }>(
        `${BASE_URL}/admin/trash/${pathSegment}/${id}/${action}`,
        {},
        { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 }
      )
      showNotice('success', res.data.message)
      setSelectedTrashedVisitorIds((prev) => prev.filter((item) => item !== id))
      await Promise.all([fetchTrash(), fetchData(true)])
    } catch (err: unknown) {
      const detail =
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : null
      showNotice('error', detail || `Failed to ${action === 'restore' ? 'restore' : 'archive'} record.`)
    } finally {
      setBusyTrashKey(null)
    }
  }

  async function handleBulkTrashVisitors(action: 'restore-bulk' | 'archive-bulk') {
    if (!token || !selectedTrashedVisitorIds.length) return
    setBusyTrashKey(`bulk-${action}`)
    try {
      const res = await axios.post<{ message: string }>(
        `${BASE_URL}/admin/trash/visitors/${action}`,
        { visitor_log_ids: selectedTrashedVisitorIds },
        { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 }
      )
      showNotice('success', res.data.message)
      setSelectedTrashedVisitorIds([])
      await Promise.all([fetchTrash(), fetchData(true)])
    } catch (err: unknown) {
      const detail =
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : null
      showNotice('error', detail || 'Bulk Trash action failed.')
    } finally {
      setBusyTrashKey(null)
    }
  }

  function toggleVisitorLogSelection(ids: number[]) {
    if (!ids.length) return
    setSelectedVisitorLogIds((prev) => {
      const allPresent = ids.every((id) => prev.includes(id))
      if (allPresent) {
        return prev.filter((id) => !ids.includes(id))
      }
      const merged = new Set([...prev, ...ids])
      return Array.from(merged)
    })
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

  // Course-Demand Summary (backend-provided with graceful client-side fallback)
  const courseDemandSummary = useMemo<CourseDemandItem[]>(() => {
    if (data?.course_demand_summary && data.course_demand_summary.length > 0) {
      return data.course_demand_summary
    }
    const learners = data?.learners || []
    if (!learners.length) return []

    const counts = new Map<string, { course_id: number | null; count: number }>()
    for (const learner of learners) {
      const name = resolveCourseName(learner.course_name, learner.selected_course_name)
      const prev = counts.get(name)
      if (prev) {
        prev.count += 1
      } else {
        counts.set(name, {
          course_id: learner.course_id ?? learner.selected_course_id ?? null,
          count: 1,
        })
      }
    }

    const total = learners.length
    return Array.from(counts.entries())
      .map(([course_name, info]) => ({
        course_id: info.course_id,
        course_name,
        learner_count: info.count,
        percentage: total > 0 ? Math.round((info.count / total) * 1000) / 10 : 0,
      }))
      .sort((a, b) => {
        if (a.course_name === NO_COURSE_LABEL && b.course_name !== NO_COURSE_LABEL) return 1
        if (b.course_name === NO_COURSE_LABEL && a.course_name !== NO_COURSE_LABEL) return -1
        return b.learner_count - a.learner_count || a.course_name.localeCompare(b.course_name)
      })
  }, [data?.course_demand_summary, data?.learners])

  const courseOptions = useMemo<string[]>(() => {
    const names = new Set<string>()
    for (const item of courseDemandSummary) {
      if (item.course_name && item.course_name !== NO_COURSE_LABEL) {
        names.add(item.course_name)
      }
    }
    for (const learner of data?.learners || []) {
      const name = resolveCourseName(learner.course_name, learner.selected_course_name)
      if (name !== NO_COURSE_LABEL) names.add(name)
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b))
  }, [courseDemandSummary, data?.learners])

  // Filtered & Sorted Learners (Unified single table, with optional inline Course Grouping)
  const filteredLearners = useMemo(() => {
    if (!data?.learners) return []

    const compareBySortField = (a: LearnerItem, b: LearnerItem): number => {
      let diff = 0
      if (sortField === 'created_at') {
        const dateA = a.created_at ? new Date(a.created_at).getTime() : 0
        const dateB = b.created_at ? new Date(b.created_at).getTime() : 0
        diff = dateA - dateB
      } else if (sortField === 'username') {
        diff = a.username.localeCompare(b.username)
      } else if (sortField === 'course') {
        const courseA = resolveCourseName(a.course_name, a.selected_course_name)
        const courseB = resolveCourseName(b.course_name, b.selected_course_name)
        if (courseA === NO_COURSE_LABEL && courseB !== NO_COURSE_LABEL) return 1
        if (courseB === NO_COURSE_LABEL && courseA !== NO_COURSE_LABEL) return -1
        diff = courseA.localeCompare(courseB)
      } else if (sortField === 'xp') {
        diff = a.xp - b.xp
      } else if (sortField === 'tasks') {
        diff = a.total_tasks_completed - b.total_tasks_completed
      } else if (sortField === 'streak') {
        diff = a.streak_days - b.streak_days
      }
      return sortOrder === 'asc' ? diff : -diff
    }

    return data.learners
      .filter((learner) => {
        const resolvedCourse = resolveCourseName(learner.course_name, learner.selected_course_name)
        const q = searchQuery.toLowerCase().trim()
        const matchesSearch =
          q === '' ||
          learner.username.toLowerCase().includes(q) ||
          learner.email.toLowerCase().includes(q) ||
          learner.role.toLowerCase().includes(q) ||
          resolvedCourse.toLowerCase().includes(q)

        const matchesRole =
          roleFilter === 'all' ||
          (roleFilter === 'student' && learner.role.toLowerCase() === 'student') ||
          (roleFilter === 'admin' && learner.role.toLowerCase() === 'admin') ||
          (roleFilter === 'owner' && learner.role.toLowerCase() === 'owner')

        const matchesVerified =
          verifiedFilter === 'all' ||
          (verifiedFilter === 'verified' && learner.is_verified) ||
          (verifiedFilter === 'unverified' && !learner.is_verified)

        const matchesCourse =
          courseFilter === 'all' ||
          (courseFilter === NO_COURSE_LABEL && resolvedCourse === NO_COURSE_LABEL) ||
          resolvedCourse.toLowerCase() === courseFilter.toLowerCase()

        return matchesSearch && matchesRole && matchesVerified && matchesCourse
      })
      .sort((a, b) => {
        if (groupByCourse) {
          const courseA = resolveCourseName(a.course_name, a.selected_course_name)
          const courseB = resolveCourseName(b.course_name, b.selected_course_name)
          if (courseA !== courseB) {
            if (courseA === NO_COURSE_LABEL) return 1
            if (courseB === NO_COURSE_LABEL) return -1
            return courseA.localeCompare(courseB)
          }
        }
        return compareBySortField(a, b)
      })
  }, [
    data?.learners,
    searchQuery,
    roleFilter,
    verifiedFilter,
    courseFilter,
    groupByCourse,
    sortField,
    sortOrder,
  ])

  const filteredCourseGroupCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const learner of filteredLearners) {
      const courseName = resolveCourseName(learner.course_name, learner.selected_course_name)
      map.set(courseName, (map.get(courseName) || 0) + 1)
    }
    return map
  }, [filteredLearners])

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredLearners.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedLearners = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredLearners.slice(start, start + pageSize)
  }, [filteredLearners, safePage, pageSize])

  // Separated Visitor Telemetry lists (with client search)
  const anonymousSessions = useMemo(() => {
    const raw = data?.visitor_stats?.anonymous_visitors || []
    const q = telemetrySearch.toLowerCase().trim()
    if (!q) return raw
    return raw.filter((v) => {
      return (
        v.visitor_id.toLowerCase().includes(q) ||
        (v.ip_hash || '').toLowerCase().includes(q) ||
        v.first_visited_path.toLowerCase().includes(q) ||
        v.last_visited_path.toLowerCase().includes(q) ||
        (v.referrer || '').toLowerCase().includes(q) ||
        v.visited_paths.some((p) => p.toLowerCase().includes(q))
      )
    })
  }, [data?.visitor_stats?.anonymous_visitors, telemetrySearch])

  const authenticatedSessions = useMemo(() => {
    const raw = data?.visitor_stats?.authenticated_sessions || []
    const q = telemetrySearch.toLowerCase().trim()
    if (!q) return raw
    return raw.filter((s) => {
      const courseName = resolveCourseName(s.course_name)
      return (
        s.username.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        courseName.toLowerCase().includes(q) ||
        s.last_visited_path.toLowerCase().includes(q) ||
        s.pages_visited.some((p) => p.toLowerCase().includes(q))
      )
    })
  }, [data?.visitor_stats?.authenticated_sessions, telemetrySearch])

  const filteredRecentLogs = useMemo(() => {
    const raw = data?.visitor_stats?.recent_visitors || []
    const q = telemetrySearch.toLowerCase().trim()
    return raw.filter((log) => {
      const isAuth = Boolean(log.is_authenticated || log.user_id)
      if (telemetryAudience === 'anonymous' && isAuth) return false
      if (telemetryAudience === 'authenticated' && !isAuth) return false
      if (!q) return true
      return (
        (log.path || '').toLowerCase().includes(q) ||
        (log.username || '').toLowerCase().includes(q) ||
        (log.course_name || '').toLowerCase().includes(q) ||
        (log.referrer || '').toLowerCase().includes(q) ||
        (log.visitor_fingerprint || '').toLowerCase().includes(q) ||
        (log.ip_hash || '').toLowerCase().includes(q)
      )
    })
  }, [data?.visitor_stats?.recent_visitors, telemetryAudience, telemetrySearch])

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortOrder(field === 'username' || field === 'course' ? 'asc' : 'desc')
    }
    setCurrentPage(1)
  }

  function exportToCSV() {
    if (!filteredLearners.length) return
    const headers = [
      'ID',
      'Username',
      'Email',
      'Registered Course',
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
    const rows = filteredLearners.map((l) => {
      const resolvedCourse = resolveCourseName(l.course_name, l.selected_course_name)
      return [
        l.id,
        `"${l.username.replace(/"/g, '""')}"`,
        `"${l.email.replace(/"/g, '""')}"`,
        `"${resolvedCourse.replace(/"/g, '""')}"`,
        l.role,
        l.created_at || '',
        l.is_verified ? 'Yes' : 'No',
        l.xp,
        l.level,
        l.streak_days,
        l.total_tasks_completed,
        l.enrolled_skills_count,
        l.certificates_count,
      ]
    })
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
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
            <h3 className="text-lg font-bold text-slate-100">
              Connecting to Vocational Analytics Engine…
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Aggregating registered learners, chosen courses, and separated visitor telemetry from PostgreSQL.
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
  const retentionDays = data?.retention_days ?? 30
  const trashedCount = data?.trashed_count ?? trashData?.total_trashed_count ?? 0
  const archivedCount = data?.archived_count ?? 0
  const learnersWithCourse =
    data?.learners_with_course_count ??
    (data?.learners || []).filter(
      (l) => resolveCourseName(l.course_name, l.selected_course_name) !== NO_COURSE_LABEL
    ).length
  const anonymousVisitorsCount =
    vStats?.anonymous_visitors_count ?? (vStats?.anonymous_visitors?.length || 0)
  const anonymousPageviewsCount = vStats?.anonymous_pageviews_count ?? 0
  const authenticatedSessionsCount =
    vStats?.authenticated_sessions_count ?? (vStats?.authenticated_sessions?.length || 0)
  const authenticatedPageviewsCount = vStats?.authenticated_pageviews_count ?? 0
  const maxTrendVisits = Math.max(...(vStats?.daily_trends?.map((t) => t.visits) || [1]), 1)
  const topNamedCourse = courseDemandSummary.find((c) => c.course_name !== NO_COURSE_LABEL)

  const allVisibleRawIds = filteredRecentLogs.map((l) => l.id)
  const allVisibleRawSelected =
    allVisibleRawIds.length > 0 && allVisibleRawIds.every((id) => selectedVisitorLogIds.includes(id))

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
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                Learners & Visitor Analytics
              </h2>
              <span className="rounded-md border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Live Postgres Stream
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Course demand, active learner roster, separated visitor telemetry, and 30-day Trash → Cold Archive lifecycle.
            </p>
          </div>
        </div>

        {/* Action Controls: Cold Archive (Owner Mode), CSV Export & Refresh */}
        <div className="flex flex-wrap items-center gap-2">
          {canViewColdArchive && (
            <button
              type="button"
              onClick={() => setArchiveDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3 py-2 text-xs font-bold text-indigo-200 transition hover:bg-indigo-500/25"
              title="Open read-only Cold Archive Vault (Owner Mode)"
            >
              <Archive size={14} />
              <span>Cold Archive ({archivedCount})</span>
            </button>
          )}

          <button
            onClick={exportToCSV}
            disabled={!filteredLearners.length}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 disabled:opacity-40"
            title="Export filtered learners (including Registered Course) to CSV"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            onClick={refreshAllViews}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-2 text-xs font-bold text-cyan-300 transition hover:bg-cyan-400/20 disabled:opacity-60"
            title="Refresh analytics data"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Syncing…' : 'Refresh'}</span>
          </button>
        </div>
      </header>

      {/* Action Feedback Banner */}
      {actionNotice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold ${
            actionNotice.type === 'success'
              ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionNotice.type === 'success' ? (
              <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle size={15} className="shrink-0 text-rose-400" />
            )}
            <span>{actionNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="text-[11px] opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── KPI Overview Cards (Distinguishing Registered Learners vs Anonymous Visitors) ── */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* Card 1: Total Registered Learners + Course Selection */}
        <div className="flex flex-col justify-between rounded-2xl border border-cyan-400/25 bg-gradient-to-b from-slate-950/85 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
              Registered
            </span>
            <Users size={16} className="text-cyan-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{totalLearners}</span>
          </div>
          <div className="flex flex-col gap-0.5 text-[10px] text-cyan-300">
            <span className="inline-flex items-center gap-1">
              <UserCheck size={11} />
              {learnersWithCourse}/{totalLearners} picked a course
            </span>
            {topNamedCourse && (
              <span
                className="truncate text-[9px] text-slate-400"
                title={`Top: ${topNamedCourse.course_name}`}
              >
                Top: {topNamedCourse.course_name} ({topNamedCourse.learner_count})
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Active Learners */}
        <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/20 bg-gradient-to-b from-slate-950/85 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              Active
            </span>
            <Flame size={16} className="text-emerald-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{activeLearners}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-emerald-300">
            <TrendingUp size={11} />
            <span>
              {totalLearners > 0 ? `${Math.round((activeLearners / totalLearners) * 100)}%` : '0%'}{' '}
              engaged
            </span>
          </div>
        </div>

        {/* Card 3: Anonymous / Unregistered Visitors */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-400/25 bg-gradient-to-b from-slate-950/85 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
              Anonymous
            </span>
            <UserX size={16} className="text-amber-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{anonymousVisitorsCount}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-amber-300">
            <Eye size={11} />
            <span>{anonymousPageviewsCount} public hits</span>
          </div>
        </div>

        {/* Card 4: Authenticated Learner Sessions */}
        <div className="flex flex-col justify-between rounded-2xl border border-purple-400/25 bg-gradient-to-b from-slate-950/85 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-200">
              Logged-In
            </span>
            <ShieldCheck size={16} className="text-purple-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{authenticatedSessionsCount}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-purple-300">
            <Activity size={11} />
            <span>{authenticatedPageviewsCount} auth hits</span>
          </div>
        </div>

        {/* Card 5: Total Pageviews / 7-Day */}
        <div className="flex flex-col justify-between rounded-2xl border border-blue-400/20 bg-gradient-to-b from-slate-950/85 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
              Pageviews
            </span>
            <Activity size={16} className="text-blue-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">{vStats?.total_pageviews || 0}</span>
          </div>
          <div className="text-[10px] text-blue-300">
            <span>
              +{vStats?.today_visits || 0} 24h · {vStats?.last_7_days_visits || 0} (7d)
            </span>
          </div>
        </div>

        {/* Card 6: Pre-Registration Conversion Rate */}
        <div className="flex flex-col justify-between rounded-2xl border border-teal-400/20 bg-gradient-to-b from-slate-950/85 to-slate-900/60 p-3.5 shadow-md">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-200">
              Conversion
            </span>
            <Zap size={16} className="text-teal-400" />
          </div>
          <div className="my-2">
            <span className="text-2xl font-black text-white">
              {vStats?.conversion_rate_percentage !== undefined
                ? `${vStats.conversion_rate_percentage}%`
                : '0%'}
            </span>
          </div>
          <div className="text-[10px] text-teal-300">
            <span>Visitors to Registered</span>
          </div>
        </div>
      </section>

      {/* ── View Switcher Navigation Tabs (Including Stage 2 Trash Tab) ─────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-1.5">
        <div className="flex flex-wrap items-center gap-1">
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
            <span>
              Visitor Telemetry ({anonymousVisitorsCount} Anon · {authenticatedSessionsCount} Auth)
            </span>
          </button>

          <button
            onClick={() => setActiveTab('trash')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'trash'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
                : 'text-rose-200/90 hover:bg-rose-500/10 hover:text-rose-200'
            }`}
          >
            <Trash2 size={14} />
            <span>Trash (Deleted)</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                activeTab === 'trash'
                  ? 'bg-rose-950/60 text-white'
                  : 'bg-rose-500/20 text-rose-200'
              }`}
            >
              {trashedCount}
            </span>
          </button>
        </div>

        {/* Real-time sync badge */}
        <div className="hidden items-center gap-2 px-3 text-[11px] text-slate-400 md:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{retentionDays}d Trash → Cold Archive active</span>
        </div>
      </div>

      {/* ── Section: Visitor Traffic Insights & 7-Day Velocity (Shown in 'all' or 'visitors') ── */}
      {(activeTab === 'all' || activeTab === 'visitors') && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* 7-Day Traffic Spark-Graph */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-cyan-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  7-Day Visitor Traffic Velocity
                </h3>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-amber-400" />
                  Anonymous
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-cyan-400" />
                  Logged-In
                </span>
                <span className="font-semibold text-slate-300">Peak: {maxTrendVisits} hits</span>
              </div>
            </div>

            <div className="mt-2 flex items-end justify-between gap-2 pt-4">
              {vStats?.daily_trends?.map((item, idx) => {
                const totalHeight =
                  maxTrendVisits > 0 ? Math.max((item.visits / maxTrendVisits) * 100, 8) : 8
                const anonCount = item.anonymous_visits ?? 0
                const authCount = item.authenticated_visits ?? 0
                const splitTotal = anonCount + authCount
                const authPct = splitTotal > 0 ? (authCount / splitTotal) * 100 : 100
                const anonPct = splitTotal > 0 ? (anonCount / splitTotal) * 100 : 0

                return (
                  <div key={idx} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-bold text-cyan-300">{item.visits}</span>
                    <div
                      className="relative flex h-24 w-full max-w-[42px] items-end justify-center rounded-lg bg-white/5 p-1"
                      title={`${item.date}: ${item.visits} total hits (${anonCount} anonymous, ${authCount} logged-in, ${item.unique_visitors} unique)`}
                    >
                      <div
                        className="flex w-full flex-col justify-end overflow-hidden rounded-md shadow-sm shadow-cyan-500/15 transition-all duration-500"
                        style={{ height: `${totalHeight}%` }}
                      >
                        {anonPct > 0 && (
                          <div
                            className="w-full bg-gradient-to-t from-amber-500 to-amber-300"
                            style={{ height: `${anonPct}%` }}
                          />
                        )}
                        {authPct > 0 && (
                          <div
                            className="w-full bg-gradient-to-t from-cyan-600 to-cyan-400"
                            style={{ height: `${authPct}%` }}
                          />
                        )}
                      </div>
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

            <div className="mt-1 flex max-h-48 flex-col gap-2.5 overflow-y-auto pr-1">
              {vStats?.top_paths?.length ? (
                vStats.top_paths.map((p, idx) => {
                  const maxCount = vStats.top_paths[0]?.count || 1
                  const widthPercent = Math.max((p.count / maxCount) * 100, 10)
                  return (
                    <div key={idx} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className="max-w-[170px] truncate font-mono text-[11px] text-slate-300"
                          title={p.path}
                        >
                          {p.path}
                        </span>
                        <span className="font-bold text-amber-300">{p.count}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
                          style={{ width: `${widthPercent}%` }}
                        />
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="py-6 text-center text-xs text-slate-400">
                  No route telemetry recorded yet.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── Section: Registered Learners Unified Table (Shown in 'all' or 'learners') ── */}
      {(activeTab === 'all' || activeTab === 'learners') && (
        <section className="flex flex-col gap-4">
          {/* Compact Course-Demand Summary Strip */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-cyan-500/20 bg-slate-950/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen size={15} className="text-cyan-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                  Course Demand Summary
                </span>
                <span className="text-[10px] text-slate-400">
                  Click any track to filter the unified learners table
                </span>
              </div>
              {courseFilter !== 'all' && (
                <button
                  onClick={() => {
                    setCourseFilter('all')
                    setCurrentPage(1)
                  }}
                  className="text-[11px] font-semibold text-cyan-300 underline hover:text-cyan-200"
                >
                  Clear course filter
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setCourseFilter('all')
                  setCurrentPage(1)
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  courseFilter === 'all'
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/15'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                <span>All Courses</span>
                <span className="rounded-md bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-white">
                  {totalLearners}
                </span>
              </button>

              {courseDemandSummary.map((item) => {
                const isSelected = courseFilter.toLowerCase() === item.course_name.toLowerCase()
                const isUnassigned = item.course_name === NO_COURSE_LABEL
                return (
                  <button
                    key={item.course_name}
                    onClick={() => {
                      setCourseFilter(isSelected ? 'all' : item.course_name)
                      setCurrentPage(1)
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500/20 text-white ring-1 ring-cyan-400/50'
                        : isUnassigned
                          ? 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200'
                          : 'border-white/10 bg-slate-900/70 text-slate-200 hover:border-cyan-400/40 hover:bg-slate-800/80'
                    }`}
                    title={`${item.course_name}: ${item.learner_count} learner(s) (${item.percentage}%)`}
                  >
                    <span className={isUnassigned ? 'italic' : ''}>{item.course_name}</span>
                    <span className="rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                      {item.learner_count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Search and Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-3">
            <div className="relative min-w-[220px] flex-1">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search by learner name, email, role, or chosen course…"
                className="w-full rounded-xl border border-white/10 bg-slate-900/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 transition focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Filter size={14} className="hidden text-slate-400 sm:block" />

              <select
                aria-label="Filter by Registered Course"
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="rounded-xl border border-cyan-400/30 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-cyan-100 transition focus:border-cyan-400 focus:outline-none"
              >
                <option value="all">All Courses</option>
                {courseOptions.map((courseName) => (
                  <option key={courseName} value={courseName}>
                    {courseName}
                  </option>
                ))}
                <option value={NO_COURSE_LABEL}>{NO_COURSE_LABEL}</option>
              </select>

              <select
                aria-label="Filter by Role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as 'all' | 'student' | 'admin' | 'owner')
                  setCurrentPage(1)
                }}
                className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 transition focus:border-cyan-400 focus:outline-none"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="admin">Admins</option>
                <option value="owner">Founder & Owner</option>
              </select>

              <select
                aria-label="Filter by Verification Status"
                value={verifiedFilter}
                onChange={(e) => {
                  setVerifiedFilter(e.target.value as 'all' | 'verified' | 'unverified')
                  setCurrentPage(1)
                }}
                className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 transition focus:border-cyan-400 focus:outline-none"
              >
                <option value="all">All Verification</option>
                <option value="verified">Verified Only</option>
                <option value="unverified">Pending Verification</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setGroupByCourse((prev) => !prev)
                  setCurrentPage(1)
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  groupByCourse
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/15'
                    : 'border-white/10 bg-slate-900/80 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                }`}
                title="Group learners inline by their registered vocational course inside this unified table"
              >
                <Layers size={13} />
                <span>{groupByCourse ? 'Grouped by Course' : 'Group by Course'}</span>
              </button>
            </div>
          </div>

          {/* Unified Responsive Learners Data Table */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-slate-900/90 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th
                      className="cursor-pointer px-4 py-3.5 text-slate-300 transition hover:text-white"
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
                      className="cursor-pointer px-4 py-3.5 text-cyan-200 transition hover:text-white"
                      onClick={() => handleSort('course')}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Registered Course</span>
                        {sortField === 'course' && (
                          <span className="text-cyan-400">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3.5 text-slate-300 transition hover:text-white"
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
                      className="cursor-pointer px-4 py-3.5 text-slate-300 transition hover:text-white"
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
                      className="cursor-pointer px-4 py-3.5 text-slate-300 transition hover:text-white"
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
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {paginatedLearners.length > 0 ? (
                    paginatedLearners.map((learner, rowIndex) => {
                      const { date, relative } = formatTimestamp(learner.created_at)
                      const initials = (learner.username || learner.email)
                        .slice(0, 2)
                        .toUpperCase()
                      const isOwnerRole =
                        learner.role.toLowerCase() === 'owner' ||
                        learner.username.toLowerCase().includes('obuma')
                      const isExecutiveRole = learner.role.toLowerCase() === 'admin'
                      const resolvedCourse = resolveCourseName(
                        learner.course_name,
                        learner.selected_course_name
                      )
                      const prevCourse =
                        rowIndex > 0
                          ? resolveCourseName(
                              paginatedLearners[rowIndex - 1].course_name,
                              paginatedLearners[rowIndex - 1].selected_course_name
                            )
                          : null
                      const showGroupHeader = groupByCourse && resolvedCourse !== prevCourse

                      return (
                        <Fragment key={learner.id}>
                          {showGroupHeader && (
                            <tr className="border-t border-cyan-500/20 bg-slate-900/95">
                              <td colSpan={8} className="px-4 py-2">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <BookOpen size={13} className="text-cyan-400" />
                                    <span className="text-xs font-bold text-cyan-200">
                                      {resolvedCourse}
                                    </span>
                                    <span className="rounded-md border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                                      {filteredCourseGroupCounts.get(resolvedCourse) || 0} learner
                                      {(filteredCourseGroupCounts.get(resolvedCourse) || 0) === 1
                                        ? ''
                                        : 's'}
                                    </span>
                                  </div>
                                  {courseFilter === 'all' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCourseFilter(resolvedCourse)
                                        setCurrentPage(1)
                                      }}
                                      className="text-[10px] font-semibold text-slate-400 hover:text-cyan-300"
                                    >
                                      Isolate track →
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}

                          <tr className="group transition hover:bg-cyan-500/[0.04]">
                            {/* Learner Info */}
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black shadow-sm ${
                                    isOwnerRole
                                      ? 'border border-amber-400/40 bg-amber-400/20 text-amber-300'
                                      : isExecutiveRole
                                        ? 'border border-purple-400/40 bg-purple-400/20 text-purple-300'
                                        : 'border border-cyan-400/30 bg-cyan-400/20 text-cyan-300'
                                  }`}
                                >
                                  {initials}
                                </div>
                                <div className="flex flex-col">
                                  <div className="flex items-center gap-1.5">
                                    <strong className="text-slate-100 transition group-hover:text-cyan-300">
                                      {learner.username}
                                    </strong>
                                    {isOwnerRole && (
                                      <span className="rounded border border-amber-400/30 bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                                        Founder
                                      </span>
                                    )}
                                    {isExecutiveRole && !isOwnerRole && (
                                      <span className="rounded border border-purple-400/30 bg-purple-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-purple-300">
                                        Executive
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] capitalize text-slate-400">
                                    Role: {learner.role} · ID #{learner.id}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Email & Credentials */}
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs text-slate-300">
                                  {learner.email}
                                </span>
                                <button
                                  onClick={() => handleCopyEmail(learner.email)}
                                  className="rounded p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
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

                            {/* Registered Course */}
                            <td className="px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setCourseFilter(
                                    courseFilter.toLowerCase() === resolvedCourse.toLowerCase()
                                      ? 'all'
                                      : resolvedCourse
                                  )
                                  setCurrentPage(1)
                                }}
                                className={`inline-flex max-w-[210px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition hover:brightness-110 ${getCourseBadgeClasses(
                                  resolvedCourse
                                )}`}
                                title={`Filter learners in: ${resolvedCourse}`}
                              >
                                <BookOpen size={11} className="shrink-0 opacity-80" />
                                <span className="truncate">{resolvedCourse}</span>
                              </button>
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
                                  <span
                                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-orange-400"
                                    title={`${learner.streak_days} days streak`}
                                  >
                                    <Flame size={11} />
                                    {learner.streak_days}d
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Tasks Completed */}
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-200">
                                  {learner.total_tasks_completed} tasks
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {learner.certificates_count} certs ·{' '}
                                  {learner.enrolled_skills_count} tracks
                                </span>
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

                            {/* Stage 1 Delete Action (Owner Accounts Protected) */}
                            <td className="px-4 py-3.5 text-right">
                              {isOwnerRole ? (
                                <span
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[10px] font-bold text-amber-300/90"
                                  title="Platform Owner accounts (role='owner') are permanently protected from deletion."
                                >
                                  <Lock size={11} />
                                  Protected
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDelete({
                                      kind: 'learner',
                                      learnerId: learner.id,
                                      title: `Move learner "${learner.username}" to Trash?`,
                                      subtitle: `${learner.email} · ${resolvedCourse}. Login access will be blocked immediately while in Trash.`,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-300 transition hover:border-rose-400/60 hover:bg-rose-500/20"
                                  title="Move learner to Trash (30-day retention)"
                                >
                                  <Trash2 size={12} />
                                  <span>Delete</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        </Fragment>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <Users size={32} className="mx-auto mb-2 text-slate-600" />
                        <p className="text-sm font-semibold">
                          No registered learners match your filter criteria.
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Try adjusting your search query or reset course, role, and verification filters.
                        </p>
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
                  Showing {Math.min((safePage - 1) * pageSize + 1, filteredLearners.length)} to{' '}
                  {Math.min(safePage * pageSize, filteredLearners.length)} of{' '}
                  {filteredLearners.length} learners
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 disabled:opacity-30"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-2 font-bold text-slate-200">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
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

      {/* ── Section: Separated Visitor Telemetry with Row & Bulk Delete Controls ── */}
      {activeTab === 'visitors' && (
        <section className="flex flex-col gap-5">
          {/* Telemetry Audience Filter, Bulk Delete & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTelemetryAudience('both')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  telemetryAudience === 'both'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                All Cohorts
              </button>
              <button
                type="button"
                onClick={() => setTelemetryAudience('anonymous')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  telemetryAudience === 'anonymous'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                }`}
              >
                <UserX size={13} />
                Anonymous / Unregistered ({anonymousSessions.length})
              </button>
              <button
                type="button"
                onClick={() => setTelemetryAudience('authenticated')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  telemetryAudience === 'authenticated'
                    ? 'bg-purple-400 text-slate-950'
                    : 'bg-purple-500/10 text-purple-200 hover:bg-purple-500/20'
                }`}
              >
                <UserCheck size={13} />
                Authenticated Learners ({authenticatedSessions.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedVisitorLogIds.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDelete({
                      kind: 'visitor_bulk_ids',
                      visitorIds: selectedVisitorLogIds,
                      title: `Move ${selectedVisitorLogIds.length} selected visitor log(s) to Trash?`,
                      subtitle: `Selected telemetry records will be hidden from active analytics immediately.`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/30"
                >
                  <Trash2 size={13} />
                  <span>Delete Selected ({selectedVisitorLogIds.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setConfirmDelete({
                    kind: 'visitor_older_30d',
                    title: 'Clean up old visitor logs (30+ days)?',
                    subtitle: 'Moves all active visitor telemetry rows older than 30 days into Trash.',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20"
                title="Bulk soft-delete active visitor telemetry older than 30 days"
              >
                <Trash2 size={12} />
                <span>Clean Old Logs (30d+)</span>
              </button>

              <div className="relative min-w-[200px]">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={telemetrySearch}
                  onChange={(e) => setTelemetrySearch(e.target.value)}
                  placeholder="Filter by route, fingerprint, learner…"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/80 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Panel A: Anonymous / Unregistered Visitors */}
          {(telemetryAudience === 'both' || telemetryAudience === 'anonymous') && (
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-400/25 bg-slate-950/60 p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/15 text-amber-300">
                    <UserX size={16} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                      Anonymous / Unregistered Visitors ({anonymousSessions.length})
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Pre-registration prospects browsing public routes (
                      <code className="text-amber-200/90">/</code>,{' '}
                      <code className="text-amber-200/90">/login</code>,{' '}
                      <code className="text-amber-200/90">/signup</code>) without signing in.
                    </p>
                  </div>
                </div>
                <span className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                  {anonymousPageviewsCount} total public pageviews
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="w-8 px-3 py-2.5">
                        <span className="sr-only">Select</span>
                      </th>
                      <th className="px-3.5 py-2.5">Visitor Fingerprint / IP Hash</th>
                      <th className="px-3.5 py-2.5">First → Last Visited Route</th>
                      <th className="px-3.5 py-2.5 text-center">Pageviews</th>
                      <th className="px-3.5 py-2.5">Referrer / Source</th>
                      <th className="px-3.5 py-2.5 text-right">First & Last Seen</th>
                      <th className="px-3.5 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-[11px]">
                    {anonymousSessions.length > 0 ? (
                      anonymousSessions.map((visitor) => {
                        const firstSeen = formatTimestamp(visitor.first_seen_at)
                        const lastSeen = formatTimestamp(visitor.last_seen_at)
                        const rowLogIds = visitor.log_ids || []
                        const isChecked =
                          rowLogIds.length > 0 &&
                          rowLogIds.every((id) => selectedVisitorLogIds.includes(id))

                        return (
                          <tr
                            key={visitor.visitor_id}
                            className="transition hover:bg-amber-500/[0.04]"
                          >
                            <td className="px-3 py-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                disabled={rowLogIds.length === 0}
                                onChange={() => toggleVisitorLogSelection(rowLogIds)}
                                aria-label={`Select anonymous visitor ${visitor.visitor_id}`}
                                className="h-3.5 w-3.5 rounded border-white/20 bg-slate-900 accent-amber-400"
                              />
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="flex flex-col gap-0.5">
                                <span
                                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-amber-200"
                                  title={visitor.visitor_id}
                                >
                                  <Fingerprint size={12} className="text-amber-400" />
                                  {shortenFingerprint(visitor.visitor_id)}
                                </span>
                                {visitor.ip_hash && (
                                  <span
                                    className="font-mono text-[10px] text-slate-500"
                                    title={`Privacy IP Hash: ${visitor.ip_hash}`}
                                  >
                                    IP#{visitor.ip_hash.slice(0, 10)}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-3.5 py-3">
                              <div className="flex flex-col gap-1">
                                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-slate-200">
                                    {visitor.first_visited_path || '/'}
                                  </span>
                                  <ArrowRight size={11} className="text-amber-400" />
                                  <span className="rounded bg-amber-400/15 px-1.5 py-0.5 font-bold text-amber-200">
                                    {visitor.last_visited_path || '/'}
                                  </span>
                                </div>
                                {visitor.visited_paths.length > 1 && (
                                  <span className="text-[10px] text-slate-500">
                                    {visitor.visited_paths.length} unique routes visited
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-3.5 py-3 text-center">
                              <span className="inline-flex min-w-[28px] justify-center rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 font-bold text-amber-200">
                                {visitor.total_pageviews}
                              </span>
                            </td>

                            <td className="px-3.5 py-3">
                              <span
                                className="inline-flex items-center gap-1 text-slate-300"
                                title={visitor.referrer || 'Direct / Bookmark'}
                              >
                                <Globe size={11} className="text-slate-500" />
                                {formatReferrerLabel(visitor.referrer)}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-3.5 py-3 text-right">
                              <div className="flex flex-col items-end">
                                <span className="font-semibold text-slate-200">
                                  Last: {lastSeen.relative}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  First: {firstSeen.date} ({firstSeen.relative})
                                </span>
                              </div>
                            </td>

                            <td className="px-3.5 py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete(
                                    rowLogIds.length > 0
                                      ? {
                                          kind: 'visitor_bulk_ids',
                                          visitorIds: rowLogIds,
                                          title: `Move anonymous visitor "${shortenFingerprint(visitor.visitor_id)}" to Trash?`,
                                          subtitle: `Removes ${visitor.total_pageviews} pageview log(s) from active telemetry.`,
                                        }
                                      : {
                                          kind: 'visitor_fingerprint',
                                          fingerprint: visitor.visitor_id,
                                          title: `Move anonymous visitor "${shortenFingerprint(visitor.visitor_id)}" to Trash?`,
                                          subtitle: `Removes ${visitor.total_pageviews} pageview log(s) from active telemetry.`,
                                        }
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2 py-1 text-[10px] font-bold text-rose-300 transition hover:bg-rose-500/20"
                                title="Move visitor session logs to Trash"
                              >
                                <Trash2 size={11} />
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                          No anonymous public visitor sessions recorded yet. Visits to{' '}
                          <code className="text-slate-300">/</code>,{' '}
                          <code className="text-slate-300">/login</code>, and{' '}
                          <code className="text-slate-300">/signup</code> will appear here automatically.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Panel B: Authenticated Learner Sessions */}
          {(telemetryAudience === 'both' || telemetryAudience === 'authenticated') && (
            <div className="flex flex-col gap-3 rounded-2xl border border-purple-400/25 bg-slate-950/60 p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-purple-400/30 bg-purple-400/15 text-purple-300">
                    <ShieldCheck size={16} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-purple-200">
                      Authenticated Learner Sessions ({authenticatedSessions.length})
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Signed-in learners actively navigating{' '}
                      <code className="text-purple-200/90">/dashboard</code>,{' '}
                      <code className="text-purple-200/90">/classroom</code>, and training modules.
                    </p>
                  </div>
                </div>
                <span className="rounded-lg border border-purple-400/25 bg-purple-400/10 px-2.5 py-1 text-[11px] font-bold text-purple-200">
                  {authenticatedPageviewsCount} authenticated pageviews
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-3.5 py-2.5">Learner & Email</th>
                      <th className="px-3.5 py-2.5">Chosen Course</th>
                      <th className="px-3.5 py-2.5">Pages Visited</th>
                      <th className="px-3.5 py-2.5 text-center">Hits</th>
                      <th className="px-3.5 py-2.5 text-right">Last Active</th>
                      <th className="px-3.5 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-[11px]">
                    {authenticatedSessions.length > 0 ? (
                      authenticatedSessions.map((session) => {
                        const lastActive = formatTimestamp(session.last_active_at)
                        const resolvedCourse = resolveCourseName(session.course_name)
                        const visiblePages = session.pages_visited.slice(0, 4)
                        const remainingCount = Math.max(
                          0,
                          session.pages_visited.length - visiblePages.length
                        )

                        return (
                          <tr
                            key={session.user_id}
                            className="transition hover:bg-purple-500/[0.04]"
                          >
                            <td className="px-3.5 py-3">
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1.5">
                                  <strong className="text-slate-100">{session.username}</strong>
                                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] uppercase text-slate-400">
                                    {session.role}
                                  </span>
                                </div>
                                <span className="font-mono text-[10px] text-slate-400">
                                  {session.email}
                                </span>
                              </div>
                            </td>

                            <td className="px-3.5 py-3">
                              <span
                                className={`inline-flex max-w-[190px] items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${getCourseBadgeClasses(
                                  resolvedCourse
                                )}`}
                              >
                                <BookOpen size={10} className="shrink-0 opacity-80" />
                                <span className="truncate">{resolvedCourse}</span>
                              </span>
                            </td>

                            <td className="px-3.5 py-3">
                              <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
                                {visiblePages.map((page) => (
                                  <span
                                    key={page}
                                    className={`rounded px-1.5 py-0.5 ${
                                      page === session.last_visited_path
                                        ? 'bg-cyan-400/15 font-bold text-cyan-200'
                                        : 'bg-white/5 text-slate-300'
                                    }`}
                                  >
                                    {page}
                                  </span>
                                ))}
                                {remainingCount > 0 && (
                                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-slate-400">
                                    +{remainingCount} more
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-3.5 py-3 text-center">
                              <span className="inline-flex min-w-[28px] justify-center rounded-md border border-purple-400/25 bg-purple-400/10 px-2 py-0.5 font-bold text-purple-200">
                                {session.total_pageviews}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-3.5 py-3 text-right">
                              <div className="flex flex-col items-end">
                                <span className="font-semibold text-cyan-200">
                                  {lastActive.relative}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {lastActive.date}
                                </span>
                              </div>
                            </td>

                            <td className="px-3.5 py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    kind: 'visitor_user',
                                    userId: session.user_id,
                                    title: `Clear telemetry logs for "${session.username}"?`,
                                    subtitle: `Moves ${session.total_pageviews} session pageview log(s) to Trash without deleting the learner's account.`,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2 py-1 text-[10px] font-bold text-rose-300 transition hover:bg-rose-500/20"
                                title="Move this learner's visitor telemetry logs to Trash"
                              >
                                <Trash2 size={11} />
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                          No authenticated learner sessions recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Panel C: Raw Telemetry Stream with Bulk-Select Checkboxes & Row Delete */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity size={16} className="text-cyan-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Recent Raw Telemetry Feed (Latest {filteredRecentLogs.length} Events)
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">
                Select rows to bulk-delete or click Delete per event
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/5">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="w-8 px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={allVisibleRawSelected}
                        onChange={() => {
                          if (allVisibleRawSelected) {
                            setSelectedVisitorLogIds((prev) =>
                              prev.filter((id) => !allVisibleRawIds.includes(id))
                            )
                          } else {
                            setSelectedVisitorLogIds((prev) =>
                              Array.from(new Set([...prev, ...allVisibleRawIds]))
                            )
                          }
                        }}
                        aria-label="Select all visible telemetry rows"
                        className="h-3.5 w-3.5 rounded border-white/20 bg-slate-900 accent-cyan-400"
                      />
                    </th>
                    <th className="px-3 py-2.5">Time</th>
                    <th className="px-3 py-2.5">Audience</th>
                    <th className="px-3 py-2.5">Path Visited</th>
                    <th className="px-3 py-2.5">Referrer</th>
                    <th className="px-3 py-2.5">Fingerprint / Client</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                  {filteredRecentLogs.length > 0 ? (
                    filteredRecentLogs.map((v) => {
                      const { date, relative } = formatTimestamp(v.visited_at)
                      const isAuth = Boolean(v.is_authenticated || v.user_id)
                      const isChecked = selectedVisitorLogIds.includes(v.id)
                      return (
                        <tr key={v.id} className="hover:bg-white/[0.02]">
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleVisitorLogSelection([v.id])}
                              aria-label={`Select visitor log #${v.id}`}
                              className="h-3.5 w-3.5 rounded border-white/20 bg-slate-900 accent-cyan-400"
                            />
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-slate-400">
                            {relative} <span className="text-[10px] text-slate-500">({date})</span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 font-sans">
                            {isAuth ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/30 bg-purple-400/15 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                                <UserCheck size={10} />
                                {v.username || `User #${v.user_id}`}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                                <UserX size={10} />
                                Anonymous
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-bold text-cyan-300">{v.path || '/'}</td>
                          <td className="max-w-[140px] truncate px-3 py-2 text-slate-400">
                            {formatReferrerLabel(v.referrer)}
                          </td>
                          <td
                            className="max-w-[200px] truncate px-3 py-2 text-slate-400"
                            title={v.user_agent || v.visitor_fingerprint || ''}
                          >
                            {v.visitor_fingerprint
                              ? shortenFingerprint(v.visitor_fingerprint)
                              : v.ip_hash
                                ? `IP#${v.ip_hash.slice(0, 10)}`
                                : v.user_agent || 'Unknown'}
                          </td>
                          <td className="px-3 py-2 text-right font-sans">
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  kind: 'visitor_single',
                                  visitorId: v.id,
                                  title: `Move visitor log #${v.id} to Trash?`,
                                  subtitle: `Route ${v.path || '/'} (${isAuth ? v.username || 'Authenticated' : 'Anonymous'}).`,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/20 bg-rose-500/10 px-2 py-1 text-[10px] font-bold text-rose-300 transition hover:bg-rose-500/20"
                            >
                              <Trash2 size={10} />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-xs text-slate-400">
                        No recent visitor logs match the selected audience filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ── Section: Stage 2 — Trash / Recently Deleted Tab (30-Day Holding Window) ── */}
      {activeTab === 'trash' && (
        <section className="flex flex-col gap-5">
          {/* Retention Policy Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/25 bg-gradient-to-r from-rose-950/40 via-slate-950/70 to-indigo-950/40 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-400/35 bg-rose-500/15 text-rose-300">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Trash — {trashData?.retention_days ?? retentionDays}-Day Recovery Holding Window
                </h3>
                <p className="mt-0.5 text-xs text-slate-300">
                  Soft-deleted records are excluded from live KPIs and login access. Restore any record cleanly, or move it immediately to Cold Archive to keep active tables lean.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canViewColdArchive && (
                <button
                  type="button"
                  onClick={() => setArchiveDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3 py-2 text-xs font-bold text-indigo-200 transition hover:bg-indigo-500/25"
                >
                  <Archive size={13} />
                  <span>Open Cold Archive ({archivedCount})</span>
                </button>
              )}
              <button
                type="button"
                onClick={fetchTrash}
                disabled={loadingTrash}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
              >
                <RefreshCw size={13} className={loadingTrash ? 'animate-spin' : ''} />
                <span>Reload Trash</span>
              </button>
            </div>
          </div>

          {loadingTrash && !trashData ? (
            <div className="flex items-center justify-center gap-3 py-14 text-slate-400">
              <Loader2 size={24} className="animate-spin text-rose-400" />
              <span className="text-xs">Loading soft-deleted records…</span>
            </div>
          ) : (
            <>
              {/* Trashed Learners Table */}
              <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={15} className="text-rose-300" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Deleted Learners ({trashData?.trashed_learners_count ?? 0})
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Login blocked until restored
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900/90 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-3.5 py-2.5">Learner & Email</th>
                        <th className="px-3.5 py-2.5">Registered Course</th>
                        <th className="px-3.5 py-2.5">Deleted At</th>
                        <th className="px-3.5 py-2.5">Time Left</th>
                        <th className="px-3.5 py-2.5 text-right">Recovery / Archive</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-[11px]">
                      {trashData?.learners?.length ? (
                        trashData.learners.map((learner) => {
                          const delInfo = formatTimestamp(learner.deleted_at)
                          const isRestoring = busyTrashKey === `learner-${learner.id}-restore`
                          const isArchiving = busyTrashKey === `learner-${learner.id}-archive-now`
                          return (
                            <tr key={learner.id} className="hover:bg-white/[0.02]">
                              <td className="px-3.5 py-3">
                                <div className="flex flex-col">
                                  <strong className="text-slate-100">{learner.username}</strong>
                                  <span className="font-mono text-[10px] text-slate-400">
                                    {learner.email}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3.5 py-3">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${getCourseBadgeClasses(
                                    learner.course_name
                                  )}`}
                                >
                                  <BookOpen size={10} />
                                  {learner.course_name}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-3 text-slate-300">
                                <div>{delInfo.date}</div>
                                <div className="text-[10px] text-slate-500">{delInfo.relative}</div>
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-3">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getDaysRemainingBadgeClasses(
                                    learner.days_remaining
                                  )}`}
                                >
                                  <Clock size={10} />
                                  {learner.days_remaining}d left
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isRestoring || isArchiving}
                                    onClick={() =>
                                      handleTrashAction('learner', learner.id, 'restore')
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
                                  >
                                    {isRestoring ? (
                                      <Loader2 size={11} className="animate-spin" />
                                    ) : (
                                      <RotateCcw size={11} />
                                    )}
                                    <span>Restore</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isRestoring || isArchiving}
                                    onClick={() =>
                                      handleTrashAction('learner', learner.id, 'archive-now')
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-bold text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-50"
                                    title="Move immediately to Cold Archive and purge from active users table"
                                  >
                                    {isArchiving ? (
                                      <Loader2 size={11} className="animate-spin" />
                                    ) : (
                                      <Archive size={11} />
                                    )}
                                    <span>Archive Now</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                            No deleted learners in Trash.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Trashed Visitor Telemetry Logs Table */}
              <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Eye size={15} className="text-amber-300" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Deleted Visitor Telemetry ({trashData?.trashed_visitors_count ?? 0})
                    </h4>
                  </div>

                  {selectedTrashedVisitorIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyTrashKey !== null}
                        onClick={() => handleBulkTrashVisitors('restore-bulk')}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
                      >
                        <RotateCcw size={11} />
                        <span>Restore Selected ({selectedTrashedVisitorIds.length})</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyTrashKey !== null}
                        onClick={() => handleBulkTrashVisitors('archive-bulk')}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-bold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
                      >
                        <Archive size={11} />
                        <span>Archive Selected Now</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900/90 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="w-8 px-3 py-2.5">
                          <input
                            type="checkbox"
                            checked={
                              Boolean(trashData?.visitors?.length) &&
                              (trashData?.visitors || []).every((v) =>
                                selectedTrashedVisitorIds.includes(v.id)
                              )
                            }
                            onChange={() => {
                              const allIds = (trashData?.visitors || []).map((v) => v.id)
                              const allSelected =
                                allIds.length > 0 &&
                                allIds.every((id) => selectedTrashedVisitorIds.includes(id))
                              setSelectedTrashedVisitorIds(allSelected ? [] : allIds)
                            }}
                            aria-label="Select all trashed visitor logs"
                            className="h-3.5 w-3.5 rounded border-white/20 bg-slate-900 accent-rose-400"
                          />
                        </th>
                        <th className="px-3.5 py-2.5">Audience & Fingerprint</th>
                        <th className="px-3.5 py-2.5">Visited Route</th>
                        <th className="px-3.5 py-2.5">Deleted At</th>
                        <th className="px-3.5 py-2.5">Time Left</th>
                        <th className="px-3.5 py-2.5 text-right">Recovery / Archive</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-[11px]">
                      {trashData?.visitors?.length ? (
                        trashData.visitors.map((log) => {
                          const delInfo = formatTimestamp(log.deleted_at)
                          const isRestoring = busyTrashKey === `visitor-${log.id}-restore`
                          const isArchiving = busyTrashKey === `visitor-${log.id}-archive-now`
                          const isChecked = selectedTrashedVisitorIds.includes(log.id)

                          return (
                            <tr key={log.id} className="hover:bg-white/[0.02]">
                              <td className="px-3 py-2.5">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() =>
                                    setSelectedTrashedVisitorIds((prev) =>
                                      prev.includes(log.id)
                                        ? prev.filter((item) => item !== log.id)
                                        : [...prev, log.id]
                                    )
                                  }
                                  aria-label={`Select trashed visitor log #${log.id}`}
                                  className="h-3.5 w-3.5 rounded border-white/20 bg-slate-900 accent-rose-400"
                                />
                              </td>
                              <td className="px-3.5 py-2.5">
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-semibold text-slate-200">
                                    {log.is_authenticated
                                      ? log.username || `User #${log.user_id}`
                                      : 'Anonymous Visitor'}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-500">
                                    {shortenFingerprint(log.visitor_fingerprint || log.ip_hash)}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3.5 py-2.5 font-mono text-cyan-300">
                                {log.path || '/'}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-300">
                                <div>{delInfo.date}</div>
                                <div className="text-[10px] text-slate-500">{delInfo.relative}</div>
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getDaysRemainingBadgeClasses(
                                    log.days_remaining
                                  )}`}
                                >
                                  <Clock size={10} />
                                  {log.days_remaining}d left
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isRestoring || isArchiving}
                                    onClick={() =>
                                      handleTrashAction('visitor', log.id, 'restore')
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
                                  >
                                    {isRestoring ? (
                                      <Loader2 size={10} className="animate-spin" />
                                    ) : (
                                      <RotateCcw size={10} />
                                    )}
                                    <span>Restore</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isRestoring || isArchiving}
                                    onClick={() =>
                                      handleTrashAction('visitor', log.id, 'archive-now')
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-1 text-[10px] font-bold text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-50"
                                  >
                                    {isArchiving ? (
                                      <Loader2 size={10} className="animate-spin" />
                                    ) : (
                                      <Archive size={10} />
                                    )}
                                    <span>Archive Now</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                            No deleted visitor telemetry logs in Trash.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* ── Stage 1 Confirmation Dialog Modal ────────────────────────────────── */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => !submittingDelete && setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-rose-500/35 bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/15 text-rose-400">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="text-base font-black text-white">{confirmDelete.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Move this record to Trash? It will stay in Trash for {retentionDays} days before moving to Cold Archive.
                </p>
                {confirmDelete.subtitle && (
                  <p className="mt-2 rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-400">
                    {confirmDelete.subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={submittingDelete}
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingDelete}
                onClick={executeConfirmedDelete}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-rose-500/25 transition hover:bg-rose-400 disabled:opacity-50"
              >
                {submittingDelete ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Trash2 size={14} />
                )}
                <span>{submittingDelete ? 'Moving to Trash…' : 'Move to Trash'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Stage 3 Owner-Mode Read-Only Cold Archive Drawer ─────────────────── */}
      {canViewColdArchive && (
        <ColdArchiveDrawer
          isOpen={archiveDrawerOpen}
          onClose={() => setArchiveDrawerOpen(false)}
          onDataChanged={refreshAllViews}
        />
      )}
    </div>
  )
}
