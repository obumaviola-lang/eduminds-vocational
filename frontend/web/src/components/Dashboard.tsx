import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { Activity, Award, BookOpenCheck, Building2, Camera, ChartColumnIncreasing, ClipboardCheck, Cpu, Crown, Library, LogOut, PlayCircle, Rocket, Sparkles, TrendingUp, Upload, Briefcase } from 'lucide-react'
import { API_ORIGIN, BASE_URL } from '../api/config'
import { decodeRoleFromToken, isAdminOrOwner, isExecutiveTier, isOwnerUser } from '../lib/auth'
import GamificationHUD from './GamificationHUD'
import RoleSwitcherBar from './RoleSwitcherBar'


type DashboardProps = {
  role?: string
  onLogout: () => void
}

type AnalyticsOverview = {
  completion_percentage: number
  total_quizzes_passed: number
  handbook_download_tally: number
}

type ApiStatus = 'checking' | 'online' | 'offline'

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value))
}

function formatPercent(value: number) {
  return `${clamp(value).toFixed(0)}%`
}

function DashboardMetric({
  label,
  value,
  helper,
  icon,
}: {
  label: string
  value: string
  helper: string
  icon: ReactNode
}) {
  return (
    <article className="rounded-3xl border border-white/10 bg-slate-900/50 p-4 shadow-[0_14px_40px_-18px_rgba(0,0,0,0.7)] backdrop-blur">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">{label}</p>
        <span className="text-amber-300">{icon}</span>
      </div>
      <p className="text-3xl font-bold leading-none text-white">{value}</p>
      <p className="mt-2 text-sm text-slate-300">{helper}</p>
    </article>
  )
}

function SystemStatus() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')

  useEffect(() => {
    let cancelled = false

    async function ping() {
      if (document.hidden) {
        return
      }
      try {
        const res = await fetch(`${API_ORIGIN}/health`, { method: 'GET' })
        if (!cancelled) {
          setApiStatus(res.ok ? 'online' : 'offline')
        }
      } catch {
        if (!cancelled) {
          setApiStatus('offline')
        }
      }
    }

    void ping()
    const interval = setInterval(() => {
      void ping()
    }, 30000)

    document.addEventListener('visibilitychange', ping)
    return () => {
      cancelled = true
      clearInterval(interval)
      document.removeEventListener('visibilitychange', ping)
    }
  }, [])

  const indicatorClass =
    apiStatus === 'online'
      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse'
      : apiStatus === 'offline'
        ? 'bg-rose-400'
        : 'bg-amber-300'

  const label =
    apiStatus === 'online'
      ? 'DigitalOcean Droplet Live'
      : apiStatus === 'offline'
        ? 'DigitalOcean Droplet Offline'
        : 'Checking Droplet Status...'

  return (
    <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/60 px-3 py-1 text-xs font-medium text-slate-200">
      <span className={`h-2.5 w-2.5 rounded-full ${indicatorClass}`} aria-hidden="true" />
      <span className={apiStatus === 'online' ? 'font-semibold text-emerald-300' : ''}>{label}</span>
    </div>
  )
}

export default function Dashboard({ role, onLogout }: DashboardProps) {
  const [currentRole, setCurrentRole] = useState(() => role || decodeRoleFromToken())
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function handleOverride() {
      setCurrentRole(decodeRoleFromToken())
    }

    window.addEventListener('eduminds:role-override-changed', handleOverride)
    window.addEventListener('storage', handleOverride)

    return () => {
      window.removeEventListener('eduminds:role-override-changed', handleOverride)
      window.removeEventListener('storage', handleOverride)
    }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token) {
      setError('Sign in to load your analytics insights.')
      setLoading(false)
      return
    }

    async function loadOverview() {
      try {
        const res = await axios.get<AnalyticsOverview>(`${BASE_URL}/analytics/overview`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 10000,
        })
        setOverview(res.data)
      } catch (requestError) {
        console.error('Failed to load analytics overview', requestError)
        setError('Unable to load analytics right now. Please retry on a stable connection.')
      } finally {
        setLoading(false)
      }
    }

    void loadOverview()
  }, [])

  const completionPercent = useMemo(() => clamp(overview?.completion_percentage ?? 0), [overview])

  return (
    <section className="relative min-h-screen overflow-hidden bg-slate-950 px-4 pb-8 pt-6 text-slate-100 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -left-20 top-0 h-60 w-60 rounded-full bg-cyan-400/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute right-0 top-20 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-52 w-52 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-4">
        <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/85 via-slate-900/70 to-slate-800/80 p-5 shadow-[0_24px_55px_-35px_rgba(45,212,191,0.55)] backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">
                <Sparkles size={14} />
                Analytics and Engagement
              </p>
              <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Your Learning Momentum</h1>
              <p className="max-w-xl text-sm text-slate-300 sm:text-base">
                Live performance telemetry from DigitalOcean Droplet, tuned for mobile students and low-bandwidth sessions.
              </p>
              <p className="text-sm text-slate-300">
                Role: <span className="font-semibold text-white">{currentRole}</span>
              </p>
            </div>

            {/* Owner & Admin Controls: Strictly hidden when in Student view */}
            {isAdminOrOwner() && (
              <Link
                to="/admin"
                className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 to-orange-500/20 px-4 py-2 text-sm font-bold text-amber-200 shadow-lg shadow-amber-500/10 transition hover:brightness-125"
              >
                <Crown size={16} className="text-amber-400" />
                <span>{isOwnerUser() ? 'Owner Control Panel' : 'Admin Panel'}</span>
              </Link>
            )}

            {/* Co-Founder Portal: Strictly hidden when in Student view */}
            {isExecutiveTier() && (
              <Link
                to="/cofounder"
                className="ghost-button"
                style={{ display: 'inline-flex', textDecoration: 'none', border: '1px solid rgba(251,191,36,0.35)', color: '#fbbf24' }}
              >
                <Briefcase size={16} />
                <span>Co-Founder Portal</span>
              </Link>
            )}

            <Link
              to="/classroom"
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/70 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:border-cyan-300/70 hover:text-cyan-100"
            >
              <PlayCircle size={16} />
              <span>Watch</span>
            </Link>

            <Link
              to="/upload-practical"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <Upload size={16} />
              <span>Upload Practical</span>
            </Link>
            <Link
              to="/progress"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <TrendingUp size={16} />
              <span>My Progress</span>
            </Link>
            <Link
              to="/portfolio/me"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <Award size={16} />
              <span>My Portfolio</span>
            </Link>
            <Link
              to="/dashboard/classroom"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <PlayCircle size={16} />
              <span>Classroom</span>
            </Link>
            <Link
              to="/practical-workflow"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}
            >
              <Sparkles size={16} />
              <span>Practical Studio</span>
            </Link>
            <Link
              to="/resource-hub"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <Library size={16} />
              <span>Resource Hub</span>
            </Link>
            <Link
              to="/sandbox"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none', border: '1px solid rgba(168,85,247,0.3)', color: '#c084fc' }}
            >
              <Cpu size={16} />
              <span>Workshop Sandbox</span>
            </Link>
            <Link
              to="/showcase"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none', border: '1px solid rgba(251,191,36,0.3)', color: '#fbbf24' }}
            >
              <Camera size={16} />
              <span>Showcase Gallery</span>
            </Link>
            <Link
              to="/recruiter"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none', border: '1px solid rgba(34,211,238,0.3)', color: '#22d3ee' }}
            >
              <Building2 size={16} />
              <span>Recruiter Portal</span>
            </Link>

            <button className="ghost-button" type="button" onClick={onLogout}>
              <LogOut size={18} />
              <span>Log out</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <GamificationHUD />
            <SystemStatus />
          </div>
        </header>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardMetric
            label="Course Completion"
            value={loading ? '...' : formatPercent(completionPercent)}
            helper="Percent of tracked chapter events completed"
            icon={<ChartColumnIncreasing size={18} />}
          />
          <DashboardMetric
            label="Quizzes Passed"
            value={loading ? '...' : String(overview?.total_quizzes_passed ?? 0)}
            helper="Count of quiz attempts scored at or above pass mark"
            icon={<ClipboardCheck size={18} />}
          />
          <DashboardMetric
            label="Handbook Downloads"
            value={loading ? '...' : String(overview?.handbook_download_tally ?? 0)}
            helper="Learning resource downloads across all active weeks"
            icon={<BookOpenCheck size={18} />}
          />
        </div>

        <article className="rounded-3xl border border-white/10 bg-slate-900/55 p-5 backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-300">Milestone Progress</p>
            <p className="text-sm font-semibold text-cyan-200">{formatPercent(completionPercent)}</p>
          </div>
          <progress
            className="h-4 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-slate-800 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-gradient-to-r [&::-webkit-progress-value]:from-cyan-400 [&::-webkit-progress-value]:via-emerald-400 [&::-webkit-progress-value]:to-amber-300 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-cyan-400"
            max={100}
            value={completionPercent}
          />
          <p className="mt-3 text-sm text-slate-300">
            Track chapter watch-time, quiz outcomes, and handbook usage as you move through each week.
          </p>
          {error && <p className="mt-2 text-sm font-medium text-rose-300">{error}</p>}
        </article>

        <nav className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/classroom"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-cyan-300/35 bg-cyan-400/10 px-4 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/20"
          >
            <Rocket size={16} />
            Continue Learning
          </Link>
          <Link
            to="/progress"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-emerald-300/35 bg-emerald-400/10 px-4 py-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-400/20"
          >
            <Activity size={16} />
            Detailed Progress
          </Link>
          <Link
            to="/upload-practical"
            className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-amber-300/35 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-100 transition hover:bg-amber-400/20"
          >
            Upload Practical
          </Link>
          <Link
            to="/resource-hub"
            className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-violet-300/35 bg-violet-400/10 px-4 py-3 text-sm font-semibold text-violet-100 transition hover:bg-violet-400/20"
          >
            Resource Hub
          </Link>
        </nav>
      </div>

      <RoleSwitcherBar />
    </section>
  )
}
