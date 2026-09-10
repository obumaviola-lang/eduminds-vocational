import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  Activity,
  Award,
  BookOpenCheck,
  Building2,
  Camera,
  ChartColumnIncreasing,
  ClipboardCheck,
  Cpu,
  Crown,
  Library,
  LogOut,
  PlayCircle,
  Rocket,
  Sparkles,
  TrendingUp,
  Briefcase,
  Search,
  Filter,
  ArrowRight,
  ChevronRight,
  Layers,
  Clock,
} from 'lucide-react'
import { API_ORIGIN, BASE_URL } from '../api/config'
import { decodeRoleFromToken, isAdminOrOwner, isExecutiveTier, isOwnerUser } from '../lib/auth'
import { DEFAULT_VOCATIONAL_TRACKS, getTrackDirectoryMeta } from '../data/vocationalCurricula'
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

  const [tradeSearch, setTradeSearch] = useState('')
  const [tradeCategory, setTradeCategory] = useState('All')
  const navigate = useNavigate()

  const CATEGORIES = [
    'All',
    'Technical',
    'Agriculture',
    'Creative',
    'Personal Services',
    'Hospitality',
    'Energy',
    'Bayelsa Focus',
  ] as const

  const filteredTrades = useMemo(() => {
    return DEFAULT_VOCATIONAL_TRACKS.filter((t) => {
      const q = tradeSearch.toLowerCase().trim()
      const meta = getTrackDirectoryMeta(t.title)
      const matchesSearch =
        q === '' ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        meta.description.toLowerCase().includes(q)

      let matchesCategory = false
      if (tradeCategory === 'All') matchesCategory = true
      else if (tradeCategory === 'Bayelsa Focus') matchesCategory = t.bayelsa_focus
      else if (tradeCategory === 'Personal Services') matchesCategory = t.category.includes('Personal') || t.title.includes('Barbing')
      else if (tradeCategory === 'Energy') matchesCategory = t.category.includes('Energy') || t.title.includes('Solar')
      else matchesCategory = t.category.toLowerCase().includes(tradeCategory.toLowerCase())

      return matchesSearch && matchesCategory
    })
  }, [tradeSearch, tradeCategory])

  return (
    <section className="relative min-h-screen overflow-x-hidden bg-slate-950 p-3 pb-12 pt-4 text-slate-100 sm:p-6 lg:p-8">
      <div className="pointer-events-none absolute -left-20 top-0 h-60 w-60 rounded-full bg-cyan-400/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute right-0 top-20 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-52 w-52 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-6">
        <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/85 via-slate-900/70 to-slate-800/80 p-4 sm:p-5 shadow-[0_24px_55px_-35px_rgba(45,212,191,0.55)] backdrop-blur">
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
              to="/submit-practical"
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-emerald-400/40 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 px-4 py-2 text-sm font-bold text-emerald-200 shadow-lg shadow-emerald-500/10 transition hover:brightness-125"
            >
              <Camera size={16} className="text-emerald-400" />
              <span>Submit Practical Project</span>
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

        {/* Analytics Metric Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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

        {/* Milestone Progress */}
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

        {/* ── SPECIALIZED VOCATIONAL TRADES & MODULAR CURRICULA ── */}
        <section className="rounded-3xl border border-white/10 bg-slate-900/40 p-6 backdrop-blur">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-emerald-400" />
                <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                  Vocational Trades &amp; Weekly Modular Curricula
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-300">
                Click any trade below to explore its full 8-week curriculum breakdown, step-by-step SOPs, video players, and schematics.
              </p>
            </div>

            <Link
              to="/classroom"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-300 transition hover:bg-emerald-400/20"
            >
              <span>Explore All Tracks</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Search & Category Filter */}
          <div className="mb-6 flex flex-col gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search trades (e.g., Barbing, Solar, Plumbing, Marine Engine...)"
                value={tradeSearch}
                onChange={(e) => setTradeSearch(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/70 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-400 outline-none transition focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <Filter size={14} className="text-slate-400 flex-shrink-0" />
              {CATEGORIES.map((cat) => {
                const isActive = tradeCategory === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTradeCategory(cat)}
                    className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      isActive
                        ? 'border border-cyan-400 bg-cyan-400/20 text-cyan-200 shadow-sm shadow-cyan-500/20'
                        : 'border border-white/5 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Trade Cards Grid */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredTrades.map((t) => {
              const meta = getTrackDirectoryMeta(t.title)
              const IconComp = meta.icon

              return (
                <article
                  key={t.id}
                  className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/80 to-slate-950/90 p-5 shadow-lg transition-all duration-200 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-2xl"
                  style={{ borderColor: meta.borderColor }}
                >
                  <div>
                    {/* Top Badges */}
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 shadow-md"
                        style={{ background: 'rgba(8, 17, 26, 0.8)', color: meta.accentColor }}
                      >
                        <IconComp size={24} />
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[0.68rem] font-extrabold uppercase tracking-wider"
                          style={{
                            background: `${meta.accentColor}22`,
                            color: meta.accentColor,
                            border: `1px solid ${meta.accentColor}44`,
                          }}
                        >
                          {t.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[0.68rem] font-bold text-cyan-300">
                          <Clock size={11} />
                          8-Week Track
                        </span>
                      </div>
                    </div>

                    {/* Title & Description */}
                    <h3 className="text-lg font-black tracking-tight text-white group-hover:text-cyan-300">
                      {t.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-300 line-clamp-2 leading-relaxed">
                      {meta.description}
                    </p>

                    {/* Highlights */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {meta.highlights.slice(0, 2).map((h, hIdx) => (
                        <span
                          key={hIdx}
                          className="rounded-lg bg-white/5 px-2 py-0.5 text-[0.68rem] text-slate-300 border border-white/5"
                        >
                          ✓ {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Weekly Quick Jumper & Main CTA */}
                  <div className="mt-5 border-t border-white/10 pt-4">
                    {/* Week Jumper Pills */}
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[0.68rem] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                        Jump to Week:
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((wk) => (
                          <button
                            key={wk}
                            type="button"
                            onClick={() => navigate(`/classroom/${t.id}?week=${wk}`)}
                            title={`Jump to ${t.title} Week ${wk}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-slate-800/60 text-[0.72rem] font-bold text-slate-300 transition hover:border-cyan-400 hover:bg-cyan-400/20 hover:text-cyan-200 active:scale-95"
                          >
                            {wk}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/classroom/${t.id}`)}
                        className="flex-1 min-w-[130px] min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-400/10 py-2 px-3 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/25"
                      >
                        <Layers size={13} />
                        <span>Curriculum View</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate(`/classroom/${t.id}?week=1`)}
                        className="flex-1 min-w-[130px] min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 py-2 px-3 text-xs font-extrabold text-slate-950 shadow-md transition hover:brightness-110"
                      >
                        <PlayCircle size={13} />
                        <span>Start Week 1</span>
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* Quick Nav Links */}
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
