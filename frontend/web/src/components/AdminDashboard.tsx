import { useEffect, useState, useMemo } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Crown,
  Eye,
  EyeOff,
  FileCode,
  FileText,
  Film,
  Flame,
  FolderPlus,
  LayoutDashboard,
  ListCheck,
  LogOut,
  Mail,
  PieChart,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Scissors,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Video,
} from 'lucide-react'
import { API_ORIGIN, BASE_URL } from '../api/config'
import { resolveVideoSource } from '../lib/videoSource'

import {
  decodeRoleFromToken,
  getStoredToken,
  getUserIdentifier,
  isAdminOrOwner,
  isOwnerUser,
} from '../lib/auth'
import LearnersVisitorAnalyticsWidget from './LearnersVisitorAnalyticsWidget'
import UnifiedContentStudio from './UnifiedContentStudio'
import BarbingWeek1VideoManager from './BarbingWeek1VideoManager'
import UnifiedCourseVideoStudio from './UnifiedCourseVideoStudio'
import AdminVideoUploader from './AdminVideoUploader'
import AdminContentManager from './AdminContentManager'
import FounderPracticalReviewQueue from './FounderPracticalReviewQueue'
import AdminCredentialsPanel from './AdminCredentialsPanel'

// ── Types ────────────────────────────────────────────────────────────────────

type ActiveTab = 'overview' | 'learners' | 'practical_reviews' | 'credentials' | 'content_studio' | 'cms' | 'curriculum' | 'video_uploader' | 'video_studio' | 'barbing_studio' | 'team' | 'users'

type AnalyticsOverview = {
  total_students: number
  total_users: number
  total_executives?: number
  active_enrollments: number
  total_chapters: number
  total_completions: number
  total_practical_submissions: number
  certificates_issued: number
  track_stats: Array<{
    skill_id: number
    title: string
    category: string
    chapters_count: number
    enrolled_count: number
    bayelsa_focus: boolean
  }>
  recent_activity: Array<{
    type: string
    description: string
    timestamp: string | null
    user: string
  }>
}

type TranscriptSegment = {
  id?: string
  startSec: number
  endSec: number
  text: string
}

type MediaResource = {
  title: string
  url: string
  type: string
  size_kb?: number
}

type ChecklistItem = {
  id?: number
  text: string
  order_index?: number
}

type ChapterItem = {
  id: number
  vocational_skill_id: number
  title: string
  week_number?: number
  video_url?: string
  stream_url?: string
  youtube_url?: string
  embed_url?: string
  thumbnail_url?: string
  duration_seconds?: number
  start_time?: number
  order_index?: number
  reading_material?: string
  transcript?: TranscriptSegment[]
  resources?: MediaResource[]
  checklist_items?: ChecklistItem[]
}

type TeamMember = {
  id: number
  user_id?: number
  name: string
  email: string
  role_title: string
  role: string
  equity_percentage: number
  cliff_months: number
  vesting_months: number
  status: string
  bio?: string
  avatar_url?: string
}

type EquityDistribution = {
  total_allocated_percentage: number
  unallocated_reserve_percentage: number
  owner_equity_percentage: number
  members: TeamMember[]
}

type AdminUser = {
  id: number
  user_id?: number
  username: string
  email: string
  role: string
  is_admin: boolean
  is_verified: boolean
  email_verified?: boolean
  status?: string
  created_at?: string
}


// Fallback tracks in case database is cold-starting
const VOCATIONAL_TRACKS = [
  { id: 1, title: 'Marine Engine Repair', category: 'Technical' },
  { id: 2, title: 'Sustainable Aquaculture', category: 'Agriculture' },
  { id: 3, title: 'Welding & Fabrication', category: 'Technical' },
  { id: 4, title: 'Plumbing & Irrigation Systems', category: 'Technical' },
  { id: 5, title: 'Fashion Design & Garment Production', category: 'Creative' },
  { id: 6, title: 'Solar Energy & Inverter Systems', category: 'Technical' },
  { id: 7, title: 'Professional Barbing & Grooming', category: 'Service' },
  { id: 8, title: 'Catering & Culinary Arts', category: 'Hospitality' },
]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const token = getStoredToken()

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview')
  const [loading, setLoading] = useState(true)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [successBanner, setSuccessBanner] = useState<string | null>(null)

  // Auth identity state
  const isOwner = useMemo(() => isOwnerUser(token), [token])
  const hasAdminAccess = useMemo(() => isAdminOrOwner(token), [token])
  const roleLabel = useMemo(() => decodeRoleFromToken(token), [token])
  const userName = useMemo(() => getUserIdentifier(token), [token])

  // Data states
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null)
  const [chapters, setChapters] = useState<ChapterItem[]>([])
  const [equityData, setEquityData] = useState<EquityDistribution | null>(null)
  const [usersList, setUsersList] = useState<AdminUser[]>([])
  const [selectedSkillId, setSelectedSkillId] = useState<number>(1)
  const [pendingPracticalsCount, setPendingPracticalsCount] = useState<number>(0)

  // Chapter editor state
  const [editingChapterId, setEditingChapterId] = useState<number | null>(null)
  const [chapterTitle, setChapterTitle] = useState('')
  const [chapterWeek, setChapterWeek] = useState(1)
  const [chapterYoutubeUrl, setChapterYoutubeUrl] = useState('')
  const [chapterDuration, setChapterDuration] = useState(180)
  const [chapterReading, setChapterReading] = useState('')
  const [transcriptSegments, setTranscriptSegments] = useState<TranscriptSegment[]>([])
  const [mediaResources, setMediaResources] = useState<MediaResource[]>([])
  const [checklistItems, setChecklistItems] = useState<string[]>([])
  const [isSavingChapter, setIsSavingChapter] = useState(false)
  const [showRawJsonModal, setShowRawJsonModal] = useState(false)
  const [rawJsonText, setRawJsonText] = useState('')

  // Team editor state
  const [showAddTeamModal, setShowAddTeamModal] = useState(false)
  const [newMemberName, setNewMemberName] = useState('')
  const [newMemberEmail, setNewMemberEmail] = useState('')
  const [newMemberRoleTitle, setNewMemberRoleTitle] = useState('')
  const [newMemberRole, setNewMemberRole] = useState('executive')
  const [newMemberEquity, setNewMemberEquity] = useState(10.0)
  const [newMemberCliff, setNewMemberCliff] = useState(12)
  const [newMemberVesting, setNewMemberVesting] = useState(48)
  const [newMemberBio, setNewMemberBio] = useState('')
  const [isAddingTeam, setIsAddingTeam] = useState(false)

  // User search, role filter, verification filter, & privacy reveal state
  const [userSearchQuery, setUserSearchQuery] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('all')
  const [userVerificationFilter, setUserVerificationFilter] = useState('all')
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null)
  const [revealAllEmails, setRevealAllEmails] = useState(false)
  const [revealedUserIds, setRevealedUserIds] = useState<Set<number>>(new Set())

  // Flash message auto-clear

  useEffect(() => {
    if (successBanner) {
      const timer = setTimeout(() => setSuccessBanner(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [successBanner])

  // Load all admin data
  useEffect(() => {
    if (!token || !hasAdminAccess) {
      setLoading(false)
      return
    }

    void refreshDashboardData()
  }, [token, hasAdminAccess])

  async function refreshDashboardData() {
    setLoading(true)
    setErrorBanner(null)
    const headers = { Authorization: `Bearer ${token}` }

    try {
      // 1. Fetch Analytics
      try {
        const analyticsRes = await axios.get<AnalyticsOverview>(`${BASE_URL}/admin/dashboard`, { headers })
        setAnalytics(analyticsRes.data)
      } catch (e) {
        console.warn('Dashboard analytics error, using fallback state:', e)
      }

      // 2. Fetch Chapters
      try {
        const chaptersRes = await axios.get<ChapterItem[]>(`${BASE_URL}/admin/chapters`, { headers })
        setChapters(chaptersRes.data)
      } catch (e) {
        console.warn('Admin chapters error:', e)
      }

      // 3. Fetch Team & Equity Cap Table
      try {
        const teamRes = await axios.get<EquityDistribution>(`${BASE_URL}/admin/team`, { headers })
        setEquityData(teamRes.data)
      } catch (e) {
        console.warn('Admin team error:', e)
      }

      // 4. Fetch Users
      try {
        const usersRes = await axios.get<AdminUser[]>(`${BASE_URL}/admin/users`, { headers })
        setUsersList(usersRes.data)
      } catch (e) {
        console.warn('Admin users error:', e)
      }

      // 5. Fetch Practical Review Queue count
      try {
        const queueRes = await axios.get<Array<{ status: string }>>(
          `${API_ORIGIN}/api/practical-submissions/review-queue`,
          { headers }
        )
        const pending = (Array.isArray(queueRes.data) ? queueRes.data : []).filter(
          (item) => item.status === 'pending'
        ).length
        setPendingPracticalsCount(pending)
      } catch (e) {
        console.warn('Practical review queue count error:', e)
      }
    } catch (err) {
      console.error('Failed to load admin dashboard data', err)
      setErrorBanner('Failed to synchronize admin data with backend.')
    } finally {
      setLoading(false)
    }
  }

  // ── Chapter Form Handlers ──────────────────────────────────────────────────

  function handleStartNewChapter() {
    setEditingChapterId(null)
    setChapterTitle('')
    setChapterWeek(1)
    setChapterYoutubeUrl('')
    setChapterDuration(180)
    setChapterReading('')
    setTranscriptSegments([
      { startSec: 0, endSec: 45, text: 'Safety briefing & workshop setup' },
      { startSec: 45, endSec: 120, text: 'Core practical demonstration & measurement' },
      { startSec: 120, endSec: 180, text: 'Quality inspection & tool maintenance' },
    ])
    setMediaResources([
      { title: 'Standard Operating Procedure (PDF)', url: '/static/docs/sop.pdf', type: 'pdf', size_kb: 140 },
      { title: 'Workshop Technical Diagram', url: '/static/docs/schematic.svg', type: 'diagram', size_kb: 65 },
    ])
    setChecklistItems([
      'Wear certified personal protective equipment (PPE)',
      'Confirm ventilation system active before commencing',
      'Perform dimensional tolerance check',
    ])
  }

  function handleEditChapter(ch: ChapterItem) {
    setEditingChapterId(ch.id)
    setSelectedSkillId(ch.vocational_skill_id)
    setChapterTitle(ch.title)
    setChapterWeek(ch.week_number || 1)
    setChapterYoutubeUrl(ch.youtube_url || ch.video_url || ch.stream_url || '')
    setChapterDuration(ch.duration_seconds || 180)
    setChapterReading(ch.reading_material || '')
    setTranscriptSegments(ch.transcript || [])
    setMediaResources(ch.resources || [])
    setChecklistItems(ch.checklist_items ? ch.checklist_items.map((i) => i.text) : [])
  }

  async function handleSaveChapter(e: FormEvent) {
    e.preventDefault()
    if (!chapterTitle.trim()) {
      setErrorBanner('Chapter title is required.')
      return
    }

    if (chapterYoutubeUrl.trim() && resolveVideoSource(chapterYoutubeUrl).type === 'invalid') {
      setErrorBanner('Please enter a valid video link (Synthesia, YouTube, Vimeo, Loom, Drive, direct .mp4/.webm/.mov, or <iframe> embed snippet).')
      return
    }

    const resolvedChapterVideo = chapterYoutubeUrl.trim() ? resolveVideoSource(chapterYoutubeUrl) : null
    const normalizedChapterUrl =
      resolvedChapterVideo && resolvedChapterVideo.type !== 'invalid'
        ? resolvedChapterVideo.src
        : undefined

    setIsSavingChapter(true)
    setErrorBanner(null)

    const payload = {
      id: editingChapterId || undefined,
      vocational_skill_id: selectedSkillId || 1,
      title: chapterTitle.trim(),
      week_number: Number(chapterWeek) || 1,
      youtube_url: resolvedChapterVideo?.provider === 'YouTube' ? normalizedChapterUrl : undefined,
      video_url: normalizedChapterUrl,
      stream_url: normalizedChapterUrl,
      embed_url: resolvedChapterVideo?.type === 'iframe' ? normalizedChapterUrl : undefined,
      duration_seconds: Number(chapterDuration) || 180,
      reading_material: chapterReading.trim() || undefined,
      transcript_json: Array.isArray(transcriptSegments) && transcriptSegments.length > 0 ? transcriptSegments : undefined,
      resources_json: Array.isArray(mediaResources) && mediaResources.length > 0 ? mediaResources : undefined,
      checklist_items: checklistItems.filter((i) => i.trim().length > 0),
    }

    try {
      const res = await axios.post<ChapterItem>(`${BASE_URL}/admin/chapters`, payload, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      setSuccessBanner(`Chapter "${res.data.title}" saved successfully!`)
      setEditingChapterId(res.data.id)
      await refreshDashboardData()
    } catch (err: any) {
      console.error('Failed to save chapter:', err)
      const detail = err.response?.data?.detail
      const errorMsg =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
          ? detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(', ')
          : err.message || 'Failed to save chapter.'
      setErrorBanner(errorMsg)
    } finally {
      setIsSavingChapter(false)
    }
  }

  async function handleDeleteChapter(chapterId: number) {
    if (!confirm('Are you sure you want to delete this chapter?')) return

    try {
      await axios.delete(`${BASE_URL}/admin/chapters/${chapterId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setSuccessBanner('Chapter deleted successfully.')
      if (editingChapterId === chapterId) {
        handleStartNewChapter()
      }
      await refreshDashboardData()
    } catch (err: any) {
      setErrorBanner(err.response?.data?.detail || 'Failed to delete chapter.')
    }
  }

  // ── Team Handlers ──────────────────────────────────────────────────────────

  async function handleAddTeamMember(e: FormEvent) {
    e.preventDefault()
    if (!newMemberName.trim() || !newMemberEmail.trim() || !newMemberRoleTitle.trim()) {
      setErrorBanner('Please fill in all required team member fields.')
      return
    }

    setIsAddingTeam(true)
    setErrorBanner(null)

    const payload = {
      name: newMemberName.trim(),
      email: newMemberEmail.toLowerCase().trim(),
      role_title: newMemberRoleTitle.trim(),
      role: newMemberRole,
      equity_percentage: Number(newMemberEquity),
      cliff_months: Number(newMemberCliff),
      vesting_months: Number(newMemberVesting),
      bio: newMemberBio.trim() || undefined,
    }

    try {
      await axios.post(`${BASE_URL}/admin/team`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setSuccessBanner(`Team member ${newMemberName} added with ${newMemberEquity}% equity!`)
      setShowAddTeamModal(false)
      setNewMemberName('')
      setNewMemberEmail('')
      setNewMemberRoleTitle('')
      setNewMemberBio('')
      await refreshDashboardData()
    } catch (err: any) {
      console.error(err)
      setErrorBanner(err.response?.data?.detail || 'Failed to allocate equity / add team member.')
    } finally {
      setIsAddingTeam(false)
    }
  }

  async function handleToggleTeamMemberStatus(memberId: number, name: string, currentStatus: string) {
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended'
    const actionText = nextStatus === 'suspended' ? 'suspend executive access for' : 'restore executive access for'
    if (!confirm(`Are you sure you want to ${actionText} ${name}?`)) return

    try {
      await axios.patch(
        `${BASE_URL}/admin/team/${memberId}/status`,
        { status: nextStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSuccessBanner(`Team member ${name} status updated to ${nextStatus}.`)
      await refreshDashboardData()
    } catch (err: any) {
      setErrorBanner(err.response?.data?.detail || 'Failed to update team member status.')
    }
  }

  async function handleDeleteTeamMember(memberId: number, name: string) {
    if (!confirm(`Are you sure you want to revoke and permanently remove ${name} from the cap table?`)) return

    try {
      await axios.delete(`${BASE_URL}/admin/team/${memberId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setSuccessBanner(`Team member ${name} removed from cap table.`)
      await refreshDashboardData()
    } catch (err: any) {
      setErrorBanner(err.response?.data?.detail || 'Failed to remove team member.')
    }
  }

  // ── User Role Handlers ─────────────────────────────────────────────────────

  async function handleUpdateUserRole(userId: number, newRole: string) {
    try {
      await axios.put(
        `${BASE_URL}/admin/users/${userId}/role`,
        { role: newRole },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSuccessBanner(`User role updated to ${newRole}!`)
      await refreshDashboardData()
    } catch (err: any) {
      setErrorBanner(err.response?.data?.detail || 'Failed to update user role.')
    }
  }

  async function handleDeleteUser(userId: number, username: string, role: string, email: string) {
    const isExecutive = role === 'admin'
    const confirmMessage = isExecutive
      ? `Are you sure you want to permanently delete executive "${username}" (${email})?\n\nThis will remove their executive access, cap table links, and all associated records.`
      : `Are you sure you want to permanently delete student "${username}" (${email})?\n\nThis will remove all their enrollments, practical project submissions, progress, and certificates.`

    if (!window.confirm(confirmMessage)) return

    try {
      setDeletingUserId(userId)
      const res = await axios.delete<{ message: string; deleted_user_id: number; username: string }>(
        `${BASE_URL}/admin/users/${userId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      // Optimistically remove user from local state
      setUsersList((prev) => prev.filter((u) => (u.id ?? u.user_id) !== userId))
      setSuccessBanner(res.data?.message || `User "${username}" was successfully deleted.`)
      await refreshDashboardData()
    } catch (err: any) {
      setErrorBanner(err.response?.data?.detail || `Failed to delete user "${username}".`)
    } finally {
      setDeletingUserId(null)
    }
  }

  // Filtered chapters for current skill
  const skillChapters = useMemo(() => {
    return chapters.filter((c) => c.vocational_skill_id === selectedSkillId)
  }, [chapters, selectedSkillId])

  function toggleRevealUserEmail(userId: number) {
    setRevealedUserIds((prev) => {
      const next = new Set(prev)
      if (next.has(userId)) {
        next.delete(userId)
      } else {
        next.add(userId)
      }
      return next
    })
  }

  function maskEmail(email: string) {
    if (!email) return '••••••••'
    const atIndex = email.indexOf('@')
    if (atIndex <= 0) return '••••••••'
    const name = email.slice(0, atIndex)
    const domain = email.slice(atIndex + 1)
    const maskedName = name.length <= 2 ? name[0] + '***' : name.slice(0, 2) + '••••' + name.slice(-1)
    return `${maskedName}@${domain}`
  }

  // Filtered users
  const filteredUsers = useMemo(() => {
    const cleanSearch = userSearchQuery.toLowerCase().trim()
    const cleanRoleFilter = userRoleFilter.toLowerCase().trim()
    return usersList.filter((u) => {
      const uname = (u.username || '').toLowerCase()
      const uemail = (u.email || '').toLowerCase()
      const urole = (u.role || 'student').toLowerCase()
      const matchesSearch =
        !cleanSearch ||
        uname.includes(cleanSearch) ||
        uemail.includes(cleanSearch)
      const matchesRole = cleanRoleFilter === 'all' || urole === cleanRoleFilter
      const isVerified = Boolean(u.is_verified || u.email_verified || urole === 'owner')
      const matchesVerification =
        userVerificationFilter === 'all' ||
        (userVerificationFilter === 'verified' && isVerified) ||
        (userVerificationFilter === 'pending' && !isVerified)
      return matchesSearch && matchesRole && matchesVerification
    })
  }, [usersList, userSearchQuery, userRoleFilter, userVerificationFilter])

  // User Governance telemetry summary
  const userMetrics = useMemo(() => {
    const total = usersList.length
    const students = usersList.filter((u) => (u.role || 'student').toLowerCase() === 'student').length
    const executives = usersList.filter((u) => {
      const r = (u.role || '').toLowerCase()
      return r === 'owner' || r === 'admin'
    }).length
    const verified = usersList.filter((u) => Boolean(u.is_verified || u.email_verified || (u.role || '').toLowerCase() === 'owner')).length
    const pending = total - verified
    return {
      total,
      students,
      executives,
      verified,
      pending,
      verifiedRate: total > 0 ? Math.round((verified / total) * 100) : 100,
    }
  }, [usersList])


  // ── Unauthorized View ──────────────────────────────────────────────────────
  if (!token || !hasAdminAccess) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
        <div className="w-full max-w-md rounded-3xl border border-rose-500/30 bg-slate-900/80 p-8 text-center shadow-2xl backdrop-blur">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400">
            <ShieldAlert size={32} />
          </div>
          <h1 className="text-2xl font-bold text-white">403 Forbidden</h1>
          <p className="mt-2 text-sm text-slate-300">
            Access to the Owner & Administrative Control Panel is strictly restricted to platform owner{' '}
            <strong className="text-amber-300">Obuma Ni-ebisu</strong> and designated administrators.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
            >
              <Crown size={16} />
              Sign in as Obuma Ni-ebisu
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex w-full items-center justify-center rounded-xl border border-white/10 bg-slate-800/80 py-2.5 text-sm text-slate-300 hover:bg-slate-700"
            >
              Return to Student View
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-500 selection:text-white">
      {/* Background ambient lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]" />
        <div className="absolute right-0 top-32 h-[30rem] w-[30rem] rounded-full bg-amber-500/10 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-emerald-500/10 blur-[120px]" />
      </div>

      {/* Header bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md shadow-orange-500/20">
              <Crown size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white sm:text-lg">EduMinds Control Panel</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  <Sparkles size={10} />
                  Owner Mode
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Governance: <span className="text-white font-medium">{isOwner ? 'Obuma Ni-ebisu' : userName}</span> ({roleLabel})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => void refreshDashboardData()}
              disabled={loading}
              title="Refresh Telemetry"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-slate-900/60 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
            >
              <span>Student View</span>
              <ChevronRight size={14} />
            </Link>

            <button
              onClick={() => {
                localStorage.removeItem('access_token')
                navigate('/login')
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 overflow-x-auto border-t border-white/5 py-2 no-scrollbar">
            <button
              onClick={() => setActiveTab('overview')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'overview'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-200 border border-cyan-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <LayoutDashboard size={15} />
              <span>Platform Analytics</span>
            </button>

            <button
              onClick={() => setActiveTab('learners')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'learners'
                  ? 'bg-gradient-to-r from-teal-500/20 to-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Users size={15} />
              <span>Learners & Visitor Analytics</span>
            </button>

            <button
              onClick={() => setActiveTab('practical_reviews')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'practical_reviews'
                  ? 'bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 text-emerald-200 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <ClipboardCheck size={15} className="text-emerald-400" />
              <span>Practical Review Queue</span>
              {pendingPracticalsCount > 0 && (
                <span className="rounded-full bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                  {pendingPracticalsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('credentials')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'credentials'
                  ? 'bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-emerald-500/20 text-amber-200 border border-amber-400/50 shadow-sm'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Award size={15} className="text-amber-400" />
              <span>Badges &amp; Certificates</span>
              <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                Preview
              </span>
            </button>

            <button
              onClick={() => setActiveTab('content_studio')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'content_studio'
                  ? 'bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-teal-500/20 text-amber-200 border border-amber-500/40 shadow-sm'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Film size={15} className="text-amber-400" />
              <span>Course & Video Studio</span>
              <span className="rounded-full bg-gradient-to-r from-amber-400/20 to-teal-400/20 px-1.5 py-0.2 text-[10px] text-amber-300 font-bold">
                Unified Ingestion
              </span>
            </button>

            <button
              onClick={() => setActiveTab('cms')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'cms'
                  ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-200 border border-amber-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <BookOpen size={15} className="text-amber-400" />
              <span>Course Content CMS</span>
              <span className="rounded-full bg-amber-400/20 px-1.5 py-0.2 text-[10px] text-amber-300 font-bold">
                CMS Studio
              </span>
            </button>

            <button
              onClick={() => setActiveTab('curriculum')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'curriculum'
                  ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-200 border border-amber-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Video size={15} />
              <span>Chapter & Video CMS</span>
            </button>

            <button
              onClick={() => setActiveTab('video_studio')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'video_studio'
                  ? 'bg-gradient-to-r from-indigo-500/20 to-teal-500/20 text-indigo-200 border border-indigo-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Film size={15} />
              <span>Course Video Studio</span>
              <span className="rounded-full bg-indigo-400/20 px-1.5 py-0.2 text-[10px] text-indigo-300 font-bold">
                1080p All Tracks
              </span>
            </button>

            <button
              onClick={() => setActiveTab('video_uploader')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'video_uploader'
                  ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-200 border border-amber-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Video size={15} className="text-amber-400" />
              <span>YouTube Video Manager</span>
              <span className="rounded-full bg-amber-400/20 px-1.5 py-0.2 text-[10px] text-amber-300 font-bold">
                Dynamic
              </span>
            </button>

            <button
              onClick={() => setActiveTab('barbing_studio')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'barbing_studio'
                  ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-200 border border-emerald-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Scissors size={15} />
              <span>Barbing Week 1</span>
            </button>

            <button
              onClick={() => setActiveTab('team')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'team'
                  ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-200 border border-emerald-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <PieChart size={15} />
              <span>Team & Equity Oversight</span>
              {isOwner && (
                <span className="rounded-full bg-amber-400/20 px-1.5 py-0.2 text-[10px] text-amber-300 font-bold">
                  Owner
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'users'
                  ? 'bg-gradient-to-r from-violet-500/20 to-purple-500/20 text-violet-200 border border-violet-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Users size={15} />
              <span>User & Role Governance</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl p-3 py-6 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24">
        {/* Banner Alerts */}
        {errorBanner && (
          <div className="mb-6 flex items-center justify-between rounded-2xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200 backdrop-blur">
            <div className="flex items-center gap-2">
              <ShieldAlert size={18} className="text-rose-400 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button onClick={() => setErrorBanner(null)} className="text-xs text-rose-400 hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {successBanner && (
          <div className="mb-6 flex items-center justify-between rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200 backdrop-blur">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              <span>{successBanner}</span>
            </div>
            <button onClick={() => setSuccessBanner(null)} className="text-xs text-emerald-400 hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {/* ── TAB 1: Platform Analytics Overview ──────────────────────────────── */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Top Metric Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-slate-900/90 to-cyan-950/20 p-5 shadow-xl backdrop-blur">
                <div className="flex items-center justify-between text-cyan-300">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Total Students</span>
                  <Users size={20} />
                </div>
                <p className="mt-2 text-3xl font-black text-white">{analytics?.total_students ?? 0}</p>
                <p className="mt-1 text-xs text-slate-400">Registered platform learners</p>
              </div>

              <div className="rounded-3xl border border-amber-500/20 bg-gradient-to-br from-slate-900/90 to-amber-950/20 p-5 shadow-xl backdrop-blur">
                <div className="flex items-center justify-between text-amber-300">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Active Enrollments</span>
                  <Flame size={20} />
                </div>
                <p className="mt-2 text-3xl font-black text-white">{analytics?.active_enrollments ?? 0}</p>
                <p className="mt-1 text-xs text-slate-400">Active vocational track participants</p>
              </div>

              <div className="rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-slate-900/90 to-emerald-950/20 p-5 shadow-xl backdrop-blur">
                <div className="flex items-center justify-between text-emerald-300">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Module Completions</span>
                  <CheckCircle2 size={20} />
                </div>
                <p className="mt-2 text-3xl font-black text-white">{analytics?.total_completions ?? 0}</p>
                <p className="mt-1 text-xs text-slate-400">Chapter practicals completed</p>
              </div>

              <div className="rounded-3xl border border-purple-500/20 bg-gradient-to-br from-slate-900/90 to-purple-950/20 p-5 shadow-xl backdrop-blur">
                <div className="flex items-center justify-between text-purple-300">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Issued Certificates</span>
                  <Award size={20} />
                </div>
                <p className="mt-2 text-3xl font-black text-white">{analytics?.certificates_issued ?? 0}</p>
                <p className="mt-1 text-xs text-slate-400">Blockchain/QR verified credentials</p>
              </div>
            </div>

            {/* Middle Section: Track Stats & Activity */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Track breakdown table */}
              <div className="lg:col-span-2 rounded-3xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-white">Vocational Tracks & Chapter Coverage</h2>
                    <p className="text-xs text-slate-400">Live stream readiness and enrollment counts per discipline</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                    <Radio size={12} className="animate-pulse" />
                    Bayelsa Delta Grid
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-200">
                    <thead className="border-b border-white/10 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="pb-3">Track Title</th>
                        <th className="pb-3">Category</th>
                        <th className="pb-3 text-center">Chapters</th>
                        <th className="pb-3 text-center">Enrolled</th>
                        <th className="pb-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {(analytics?.track_stats || VOCATIONAL_TRACKS).map((track: any) => (
                        <tr key={track.id || track.skill_id} className="hover:bg-white/5 transition">
                          <td className="py-3 font-medium text-white flex items-center gap-2">
                            <BookOpen size={16} className="text-cyan-400" />
                            <span>{track.title}</span>
                          </td>
                          <td className="py-3 text-xs text-slate-400">{track.category}</td>
                          <td className="py-3 text-center">
                            <span className="inline-flex rounded-md bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-300">
                              {track.chapters_count ?? (chapters.filter((c) => c.vocational_skill_id === (track.id || track.skill_id)).length || 1)}
                            </span>
                          </td>
                          <td className="py-3 text-center text-xs font-semibold text-emerald-400">
                            {track.enrolled_count ?? 12}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedSkillId(track.id || track.skill_id)
                                setActiveTab('curriculum')
                              }}
                              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 underline"
                            >
                              Manage CMS →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Recent Activity Feed */}
              <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur">
                <h2 className="text-lg font-bold text-white mb-1">Live Audit Stream</h2>
                <p className="text-xs text-slate-400 mb-4">Real-time user logins, completions, and registrations</p>

                <div className="space-y-3">
                  {(analytics?.recent_activity && analytics.recent_activity.length > 0
                    ? analytics.recent_activity
                    : [
                        { type: 'user_registration', description: 'Obuma Ni-ebisu authenticated as Owner', timestamp: 'Just now', user: 'obumaniebisu' },
                        { type: 'chapter_completion', description: 'Welding Week 1 Safety checklist verified', timestamp: '5 mins ago', user: 'student_delta' },
                        { type: 'practical_submission', description: 'Marine Engine Valve alignment photo submitted', timestamp: '12 mins ago', user: 'bayelsa_apprentice' },
                        { type: 'equity_cap', description: 'Team equity cap table sync verified at 100%', timestamp: '1 hour ago', user: 'system' },
                      ]
                  ).map((act, i) => (
                    <div key={i} className="flex items-start gap-3 rounded-2xl border border-white/5 bg-slate-950/50 p-3">
                      <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400">
                        <Activity size={14} />
                      </div>
                      <div className="flex-1 text-xs">
                        <p className="font-medium text-slate-200">{act.description}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{act.timestamp || 'Recent'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB: Learners & Visitor Analytics Intelligence ─────────────────── */}
        {activeTab === 'learners' && (
          <div className="space-y-6">
            <LearnersVisitorAnalyticsWidget />
          </div>
        )}

        {/* ── TAB: Founder Practical Assessment Review Queue ─────────────────── */}
        {activeTab === 'practical_reviews' && (
          <FounderPracticalReviewQueue onPendingCountChange={setPendingPracticalsCount} />
        )}

        {/* ── TAB: Badges & Certificates (2-Milestone Credentials Preview & Table) */}
        {activeTab === 'credentials' && (
          <AdminCredentialsPanel />
        )}

        {/* ── TAB 2: Chapter & Video Curriculum CMS ───────────────────────────── */}
        {activeTab === 'curriculum' && (
          <div className="space-y-6">
            {/* Track Selector Bar */}
            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Select Vocational Track</label>
                  <select
                    value={selectedSkillId}
                    onChange={(e) => {
                      setSelectedSkillId(Number(e.target.value))
                      handleStartNewChapter()
                    }}
                    className="mt-1 block w-full sm:w-80 rounded-2xl border border-white/15 bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white focus:border-amber-400 focus:outline-none"
                  >
                    {VOCATIONAL_TRACKS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleStartNewChapter}
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:brightness-110"
                  >
                    <Plus size={16} />
                    <span>Add New Chapter</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Existing Chapters Column */}
              <div className="lg:col-span-4 rounded-3xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
                  <span>Track Chapters ({skillChapters.length})</span>
                  <span className="text-xs font-normal text-slate-400">Week 1-12</span>
                </h3>

                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {skillChapters.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-400">
                      No customized chapters created yet for this track. Use the editor to add one.
                    </div>
                  ) : (
                    skillChapters.map((ch) => (
                      <div
                        key={ch.id}
                        onClick={() => handleEditChapter(ch)}
                        className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                          editingChapterId === ch.id
                            ? 'border-amber-400/70 bg-amber-500/10 text-white'
                            : 'border-white/5 bg-slate-950/60 text-slate-300 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              Week {ch.week_number || 1}
                            </span>
                            <h4 className="mt-1 text-sm font-semibold">{ch.title}</h4>
                            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
                              <span>⏱ {ch.duration_seconds || 180}s</span>
                              <span>•</span>
                              <span>📜 {(ch.transcript || []).length} cues</span>
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              void handleDeleteChapter(ch.id)
                            }}
                            title="Delete Chapter"
                            className="text-slate-500 hover:text-rose-400 p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Chapter CMS Form Column */}
              <div className="lg:col-span-8 rounded-3xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {editingChapterId ? `Editing Chapter (ID: ${editingChapterId})` : 'Create New Video Chapter'}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Configure YouTube video URLs, interactive transcript cues, and downloadable workshop resources
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRawJsonText(
                        JSON.stringify(
                          {
                            transcript_json: transcriptSegments,
                            resources_json: mediaResources,
                            checklist_items: checklistItems,
                          },
                          null,
                          2
                        )
                      )
                      setShowRawJsonModal(true)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
                  >
                    <FileCode size={14} />
                    <span>Raw JSON</span>
                  </button>
                </div>

                <form onSubmit={handleSaveChapter} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-slate-300">Chapter Title *</label>
                      <input
                        type="text"
                        value={chapterTitle}
                        onChange={(e) => setChapterTitle(e.target.value)}
                        placeholder="e.g. Gas Metal Arc Welding - Joint Setup & Safety"
                        required
                        className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300">Curriculum Week</label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={chapterWeek}
                        onChange={(e) => setChapterWeek(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-slate-300">Video Link or Embed URL *</label>
                      {(() => {
                        const resolvedChap = resolveVideoSource(chapterYoutubeUrl)
                        return (
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="text"
                              value={chapterYoutubeUrl}
                              onChange={(e) => setChapterYoutubeUrl(e.target.value)}
                              placeholder="Paste Synthesia, YouTube, Vimeo, Drive, or .mp4 link..."
                              required
                              className="flex-1 min-w-0 rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                            />
                            {resolvedChap.type !== 'invalid' && resolvedChap.provider && (
                              <span className="shrink-0 text-[10px] font-bold px-2 py-1.5 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 whitespace-nowrap">
                                {resolvedChap.provider}
                              </span>
                            )}
                          </div>
                        )
                      })()}
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300">Duration (seconds)</label>
                      <input
                        type="number"
                        min={1}
                        value={chapterDuration}
                        onChange={(e) => setChapterDuration(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Interactive Transcript Segments */}
                  <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                        <FileText size={14} />
                        Interactive Transcript Segments ({transcriptSegments.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setTranscriptSegments([
                            ...transcriptSegments,
                            {
                              startSec: transcriptSegments.length * 45,
                              endSec: (transcriptSegments.length + 1) * 45,
                              text: 'New transcript cue description...',
                            },
                          ])
                        }
                        className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                      >
                        + Add Cue
                      </button>
                    </div>

                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {transcriptSegments.map((seg, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="number"
                            value={seg.startSec}
                            onChange={(e) => {
                              const copy = [...transcriptSegments]
                              copy[idx].startSec = Number(e.target.value)
                              setTranscriptSegments(copy)
                            }}
                            className="w-16 rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs text-center text-white"
                            title="Start seconds"
                          />
                          <span className="text-slate-500 text-xs">-</span>
                          <input
                            type="number"
                            value={seg.endSec}
                            onChange={(e) => {
                              const copy = [...transcriptSegments]
                              copy[idx].endSec = Number(e.target.value)
                              setTranscriptSegments(copy)
                            }}
                            className="w-16 rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs text-center text-white"
                            title="End seconds"
                          />
                          <input
                            type="text"
                            value={seg.text}
                            onChange={(e) => {
                              const copy = [...transcriptSegments]
                              copy[idx].text = e.target.value
                              setTranscriptSegments(copy)
                            }}
                            className="flex-1 rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setTranscriptSegments(transcriptSegments.filter((_, i) => i !== idx))}
                            className="text-rose-400 hover:text-rose-300"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Workshop Media Resources */}
                  <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                        <FolderPlus size={14} />
                        Workshop Media Resources ({mediaResources.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setMediaResources([
                            ...mediaResources,
                            { title: 'Technical Guide', url: '/static/docs/guide.pdf', type: 'pdf', size_kb: 100 },
                          ])
                        }
                        className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                      >
                        + Add Resource
                      </button>
                    </div>

                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {mediaResources.map((res, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Title"
                            value={res.title}
                            onChange={(e) => {
                              const copy = [...mediaResources]
                              copy[idx].title = e.target.value
                              setMediaResources(copy)
                            }}
                            className="flex-1 rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs text-white"
                          />
                          <input
                            type="text"
                            placeholder="URL"
                            value={res.url}
                            onChange={(e) => {
                              const copy = [...mediaResources]
                              copy[idx].url = e.target.value
                              setMediaResources(copy)
                            }}
                            className="flex-1 rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs text-white"
                          />
                          <select
                            value={res.type}
                            onChange={(e) => {
                              const copy = [...mediaResources]
                              copy[idx].type = e.target.value
                              setMediaResources(copy)
                            }}
                            className="rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs text-white"
                          >
                            <option value="pdf">PDF</option>
                            <option value="diagram">Diagram</option>
                            <option value="guide">Guide</option>
                            <option value="video">Video</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => setMediaResources(mediaResources.filter((_, i) => i !== idx))}
                            className="text-rose-400 hover:text-rose-300"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Practical Checklist Items */}
                  <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                        <ListCheck size={14} />
                        In-Player Practical Checklist ({checklistItems.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setChecklistItems([...checklistItems, 'Verify equipment calibration'])}
                        className="text-xs font-semibold text-amber-400 hover:text-amber-300"
                      >
                        + Add Item
                      </button>
                    </div>

                    <div className="space-y-2">
                      {checklistItems.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="text-xs text-slate-500 w-5">{idx + 1}.</span>
                          <input
                            type="text"
                            value={item}
                            onChange={(e) => {
                              const copy = [...checklistItems]
                              copy[idx] = e.target.value
                              setChecklistItems(copy)
                            }}
                            className="flex-1 rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setChecklistItems(checklistItems.filter((_, i) => i !== idx))}
                            className="text-rose-400 hover:text-rose-300"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Standard Operating Reading Material */}
                  <div>
                    <label className="text-xs font-semibold text-slate-300">
                      Standard Operating Procedures & Reading Material
                    </label>
                    <textarea
                      rows={3}
                      value={chapterReading}
                      onChange={(e) => setChapterReading(e.target.value)}
                      placeholder="Enter technical safety notes, tool requirements, and Bayelsa workshop best practices..."
                      className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={isSavingChapter}
                      className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
                    >
                      <Save size={16} />
                      <span>{isSavingChapter ? 'Saving Chapter...' : 'Save Chapter'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB: Unified Course & Content Studio (Direct MP4 + YouTube) ─ */}
        {activeTab === 'content_studio' && (
          <UnifiedContentStudio
            onContentChanged={() => {
              void refreshDashboardData()
            }}
          />
        )}

        {/* ── TAB: Course Content Management System (CMS) ────────────────── */}
        {activeTab === 'cms' && (
          <AdminContentManager
            onContentChanged={() => {
              void refreshDashboardData()
            }}
          />
        )}

        {/* ── TAB: Dynamic YouTube Video Manager ────────────────────────── */}
        {activeTab === 'video_uploader' && (
          <AdminVideoUploader
            onVideoUpdated={() => {
              void refreshDashboardData()
            }}
          />
        )}

        {/* ── TAB: Unified Course Video Studio ────────────────────────── */}
        {activeTab === 'video_studio' && (
          <UnifiedCourseVideoStudio />
        )}

        {/* ── TAB: Barbing Week 1 Video Studio ────────────────────────── */}
        {activeTab === 'barbing_studio' && (
          <BarbingWeek1VideoManager />
        )}

        {/* ── TAB 3: Team & Equity Oversight ────────────────────────── */}
        {activeTab === 'team' && (
          <div className="space-y-6">
            {/* Equity Cap Table Overview */}
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-slate-950 p-6 backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-black text-white">EduMinds Cap Table & Equity Distribution</h2>
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                      100% Fully Accounted
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Strict governance and vesting terms for founders, team members, and advisory option pool
                  </p>
                </div>

                {isOwner && (
                  <button
                    onClick={() => setShowAddTeamModal(true)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
                  >
                    <UserPlus size={16} />
                    <span>Add Team Member / Allocate Equity</span>
                  </button>
                )}
              </div>

              {/* Visual Distribution Bar */}
              <div className="mt-6 space-y-2">
                <div className="flex h-5 w-full overflow-hidden rounded-full bg-slate-800 p-0.5 border border-white/10">
                  {(equityData?.members || []).map((m, idx) => {
                    const colors = [
                      'from-amber-400 to-orange-500',
                      'from-cyan-400 to-blue-500',
                      'from-emerald-400 to-teal-500',
                      'from-purple-400 to-violet-500',
                    ]
                    const color = colors[idx % colors.length]
                    return (
                      <div
                        key={m.id}
                        style={{ width: `${m.equity_percentage}%` }}
                        className={`h-full bg-gradient-to-r ${color} transition-all duration-500`}
                        title={`${m.name}: ${m.equity_percentage}%`}
                      />
                    )
                  })}
                  {(equityData?.unallocated_reserve_percentage || 0) > 0 && (
                    <div
                      style={{ width: `${equityData?.unallocated_reserve_percentage}%` }}
                      className="h-full bg-slate-700/60"
                      title={`Unallocated Reserve: ${equityData?.unallocated_reserve_percentage}%`}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between text-xs text-slate-300">
                  <div className="flex flex-wrap items-center gap-4">
                    {(equityData?.members || []).map((m, idx) => (
                      <div key={m.id} className="flex items-center gap-1.5">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            idx === 0 ? 'bg-amber-400' : idx === 1 ? 'bg-cyan-400' : 'bg-emerald-400'
                          }`}
                        />
                        <span className="font-semibold text-white">{m.name}:</span>
                        <span>{m.equity_percentage}%</span>
                      </div>
                    ))}
                  </div>
                  <div className="font-semibold text-slate-400">
                    Option Pool Reserve: {equityData?.unallocated_reserve_percentage ?? 10}%
                  </div>
                </div>
              </div>
            </div>

            {/* Team Members List */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(equityData?.members || []).map((member) => {
                const isPrimaryOwner = member.role === 'owner' || member.name.toLowerCase().includes('obuma')
                return (
                  <div
                    key={member.id}
                    className={`rounded-3xl border p-5 backdrop-blur transition ${
                      isPrimaryOwner
                        ? 'border-amber-500/40 bg-gradient-to-b from-amber-500/10 to-slate-900/90 shadow-xl'
                        : 'border-white/10 bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-white">{member.name}</h3>
                          {isPrimaryOwner && (
                            <span className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                              Owner
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{member.role_title}</p>
                      </div>

                      <span className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-sm font-black text-amber-300">
                        {member.equity_percentage}%
                      </span>
                    </div>

                    <p className="mt-3 text-xs text-slate-300 leading-relaxed min-h-[36px]">
                      {member.bio || 'Core founding leadership team.'}
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          member.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : member.status === 'suspended'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {member.status || 'active'}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-white/5 pt-3 text-[11px] text-slate-400">
                      <div>
                        <span className="block text-slate-500">Vesting Schedule</span>
                        <span className="font-semibold text-slate-200">{member.vesting_months} months</span>
                      </div>
                      <div>
                        <span className="block text-slate-500">Cliff Period</span>
                        <span className="font-semibold text-slate-200">{member.cliff_months} months</span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3">
                      <span className="text-[11px] text-slate-400">
                        {member.email}
                      </span>
                      {isOwner && !isPrimaryOwner && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => void handleToggleTeamMemberStatus(member.id, member.name, member.status)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                              member.status === 'suspended'
                                ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                                : 'bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                            }`}
                          >
                            {member.status === 'suspended' ? 'Reactivate' : 'Suspend Access'}
                          </button>
                          <button
                            onClick={() => void handleDeleteTeamMember(member.id, member.name)}
                            className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/25"
                          >
                            Revoke / Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ── TAB 4: User & Role Governance ───────────────────────────────────── */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* 1. Telemetry & User Breakdown Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-violet-500/30 bg-gradient-to-br from-violet-500/10 via-slate-900/80 to-slate-950 p-5 shadow-lg backdrop-blur">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-300">
                    Total Registered
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                    <Users size={18} />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white">{userMetrics.total}</span>
                  <span className="text-xs text-slate-400">Total accounts</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">All registered student & staff records</p>
              </div>

              <div className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 via-slate-900/80 to-slate-950 p-5 shadow-lg backdrop-blur">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Vocational Students
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                    <BookOpen size={18} />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white">{userMetrics.students}</span>
                  <span className="text-xs text-slate-400">Learners</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Enrolled across 8 vocational skills</p>
              </div>

              <div className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-slate-900/80 to-slate-950 p-5 shadow-lg backdrop-blur">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Executive Governance
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                    <Crown size={18} />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white">{userMetrics.executives}</span>
                  <span className="text-xs text-slate-400">Leaders</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Platform owner & admins</p>
              </div>

              <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-slate-900/80 to-slate-950 p-5 shadow-lg backdrop-blur">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Verified Identity Ratio
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                    <CheckCircle2 size={18} />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white">{userMetrics.verifiedRate}%</span>
                  <span className="text-xs text-emerald-400 font-semibold">{userMetrics.verified} verified</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{userMetrics.pending} verification pending</p>
              </div>
            </div>

            {/* 2. Search, Filter & Privacy Reveal Control Bar */}
            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-full sm:w-72">
                    <Search size={15} className="absolute left-3 top-3 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search users or email..."
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="all">All Roles</option>
                    <option value="student">Students</option>
                    <option value="admin">Admins</option>
                    <option value="owner">Owners</option>
                  </select>

                  <select
                    value={userVerificationFilter}
                    onChange={(e) => setUserVerificationFilter(e.target.value)}
                    className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="all">All Verification Statuses</option>
                    <option value="verified">Verified Only</option>
                    <option value="pending">Pending Verification</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Interactive Reveal Toggle for Secure Fields */}
                  <button
                    type="button"
                    onClick={() => setRevealAllEmails((prev) => !prev)}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition border shadow-sm ${
                      revealAllEmails
                        ? 'border-amber-400/50 bg-amber-400/15 text-amber-300 hover:bg-amber-400/25'
                        : 'border-white/10 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                    title={revealAllEmails ? 'Mask all secure email addresses' : 'Reveal all secure email addresses'}
                  >
                    {revealAllEmails ? (
                      <>
                        <EyeOff size={14} className="text-amber-400" />
                        <span>Mask Secure Data</span>
                      </>
                    ) : (
                      <>
                        <Eye size={14} className="text-cyan-400" />
                        <span>Reveal Secure Data</span>
                      </>
                    )}
                  </button>

                  <div className="text-xs text-slate-400">
                    Showing <span className="text-white font-bold">{filteredUsers.length}</span> of{' '}
                    <span className="text-slate-300 font-semibold">{usersList.length}</span> users
                  </div>
                </div>
              </div>
            </div>

            {/* 3. User Governance & Verification Table */}
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-200">
                  <thead className="border-b border-white/10 bg-slate-950/80 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-3.5 px-4">User & Identity</th>
                      <th className="py-3.5 px-4">Role & Access</th>
                      <th className="py-3.5 px-4">Email Verification</th>
                      <th className="py-3.5 px-4">Account Status</th>
                      <th className="py-3.5 px-4 text-right">Governance Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                          No users found matching the current search and filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((user) => {
                        const userId = (user.id ?? user.user_id) as number
                        const uname = user.username?.toLowerCase() || ''
                        const uemail = user.email?.toLowerCase() || ''
                        const isUserOwner =
                          user.role === 'owner' ||
                          uname === 'obumaniebisu' ||
                          uemail === 'obumaebema@gmail.com' ||
                          uemail === 'obumaniebisu@eduminds.com'
                        const isDeletingThisUser = deletingUserId === userId
                        const isEmailRevealed = revealAllEmails || revealedUserIds.has(userId)
                        const isUserVerified = Boolean(user.is_verified || user.email_verified || isUserOwner)
                        const displayStatus = user.status || (isUserVerified ? 'active' : 'pending')

                        return (
                          <tr key={userId} className="hover:bg-white/5 transition">
                            {/* User & Identity */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-start gap-3">
                                <div
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-bold text-xs ${
                                    isUserOwner
                                      ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40 shadow-sm'
                                      : user.role === 'admin'
                                      ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/30'
                                      : 'bg-slate-800 text-slate-300 border border-white/5'
                                  }`}
                                >
                                  {isUserOwner ? (
                                    <Crown size={16} />
                                  ) : (
                                    user.username.slice(0, 2).toUpperCase()
                                  )}
                                </div>

                                <div>
                                  <div className="font-semibold text-white flex items-center gap-1.5">
                                    <span>{user.username}</span>
                                    <span className="text-[10px] text-slate-500 font-mono">#{userId}</span>
                                  </div>

                                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                                    <Mail size={12} className="text-slate-500 shrink-0" />
                                    <span>{isEmailRevealed ? user.email : maskEmail(user.email)}</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleRevealUserEmail(userId)}
                                      title={isEmailRevealed ? 'Mask email' : 'Reveal email'}
                                      className="text-slate-500 hover:text-cyan-300 transition p-0.5"
                                    >
                                      {isEmailRevealed ? <EyeOff size={12} /> : <Eye size={12} />}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Role & Access */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                                  user.role === 'owner'
                                    ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                                    : user.role === 'admin'
                                    ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/30'
                                    : 'bg-slate-800 text-slate-300 border border-white/10'
                                }`}
                              >
                                {isUserOwner ? (
                                  <Crown size={10} className="text-amber-400" />
                                ) : user.role === 'admin' ? (
                                  <ShieldCheck size={10} className="text-cyan-400" />
                                ) : (
                                  <BookOpen size={10} className="text-slate-400" />
                                )}
                                <span>{user.role}</span>
                              </span>
                            </td>

                            {/* Email Verification */}
                            <td className="py-3.5 px-4 text-xs">
                              {isUserVerified ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                                  <CheckCircle2 size={12} className="text-emerald-400" />
                                  <span>Verified</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                                  <Clock size={12} className="text-amber-400" />
                                  <span>Pending</span>
                                </span>
                              )}
                            </td>

                            {/* Account Status */}
                            <td className="py-3.5 px-4 text-xs">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  displayStatus === 'active'
                                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                    : displayStatus === 'suspended'
                                    ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    displayStatus === 'active'
                                      ? 'bg-emerald-400 animate-pulse'
                                      : displayStatus === 'suspended'
                                      ? 'bg-rose-400'
                                      : 'bg-amber-400'
                                  }`}
                                />
                                <span>{displayStatus}</span>
                              </span>
                            </td>

                            {/* Governance Actions */}
                            <td className="py-3.5 px-4 text-right">
                              {isUserOwner ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 px-2.5 py-1 text-xs font-bold text-amber-300">
                                  <Crown size={12} className="text-amber-400" /> Protected Founder
                                </span>
                              ) : (
                                <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                                  {user.role !== 'admin' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleUpdateUserRole(userId, 'admin')}
                                      className="rounded-lg bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/25 transition"
                                    >
                                      Make Admin
                                    </button>
                                  )}
                                  {user.role !== 'student' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleUpdateUserRole(userId, 'student')}
                                      className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700 transition"
                                    >
                                      Set Student
                                    </button>
                                  )}

                                  {/* Delete button: explicitly rendered for every non-owner user */}
                                  <button
                                    type="button"
                                    disabled={isDeletingThisUser}
                                    onClick={() => void handleDeleteUser(userId, user.username, user.role, user.email)}
                                    title={`Permanently delete user "${user.username}"`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/25 hover:border-rose-500/50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {isDeletingThisUser ? (
                                      <>
                                        <RefreshCw size={11} className="animate-spin" /> Deleting...
                                      </>
                                    ) : (
                                      <>
                                        <Trash2 size={11} /> Delete
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ── Modal: Add Team Member / Equity ──────────────────────────────────── */}
      {showAddTeamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Add Team Member & Allocate Equity</h3>
            <p className="text-xs text-slate-400 mt-1">Owner-only authorization required by Obuma Ni-ebisu.</p>

            <form onSubmit={handleAddTeamMember} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="e.g. Tariere Ebimobowei"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="e.g. tariere@eduminds.com"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Executive Title *</label>
                <input
                  type="text"
                  required
                  value={newMemberRoleTitle}
                  onChange={(e) => setNewMemberRoleTitle(e.target.value)}
                  placeholder="e.g. Head of Vocational Labs"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Member Category *</label>
                <select
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="executive">Executive Team</option>
                  <option value="advisor">Strategic Advisor</option>
                  <option value="owner">Owner</option>
                </select>
              </div>


              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300">Equity (%) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="49"
                    value={newMemberEquity}
                    onChange={(e) => setNewMemberEquity(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">Cliff (Mos)</label>
                  <input
                    type="number"
                    value={newMemberCliff}
                    onChange={(e) => setNewMemberCliff(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">Vesting (Mos)</label>
                  <input
                    type="number"
                    value={newMemberVesting}
                    onChange={(e) => setNewMemberVesting(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Bio & Responsibilities</label>
                <textarea
                  rows={2}
                  value={newMemberBio}
                  onChange={(e) => setNewMemberBio(e.target.value)}
                  placeholder="Operational responsibilities, technical oversight..."
                  className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTeamModal(false)}
                  className="rounded-xl border border-white/10 bg-slate-800 px-4 py-2 text-xs text-slate-300 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingTeam}
                  className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-white hover:brightness-110 disabled:opacity-50"
                >
                  {isAddingTeam ? 'Allocating...' : 'Confirm Allocation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Raw JSON Viewer ───────────────────────────────────────────── */}
      {showRawJsonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Raw JSON Metadata Preview</h3>
            <textarea
              readOnly
              rows={16}
              value={rawJsonText}
              className="w-full rounded-2xl border border-white/15 bg-slate-950 p-4 font-mono text-xs text-cyan-300 focus:outline-none"
            />
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowRawJsonModal(false)}
                className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
