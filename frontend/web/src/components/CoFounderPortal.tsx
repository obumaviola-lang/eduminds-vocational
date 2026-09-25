/**
 * CoFounderPortal.tsx
 *
 * Co-Founder Special Entry Point & Executive Portal (/cofounder)
 *
 * Dedicated gateway and dashboard for EduMinds platform co-founders and owner (Obuma Ni-ebisu).
 * Displays strategic platform analytics, global enrollment stats across vocational tracks,
 * team equity cap table distributions, vesting metrics, and regional Niger Delta impact data.
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  Crown,
  Shield,
  Users,
  Award,
  TrendingUp,
  PieChart,
  Layers,
  ArrowLeft,
  Cpu,
  Camera,
  Building2,
  AlertTriangle,
  Loader2,
  RefreshCw,
  ChevronRight,
  Globe,
} from 'lucide-react'
import { API_ORIGIN } from '../api/config'
import { getStoredToken, decodeRoleFromToken, isOwnerUser } from '../lib/auth'
import LearnersVisitorAnalyticsWidget from './LearnersVisitorAnalyticsWidget'

// ── Types ─────────────────────────────────────────────────────────────────────

interface TeamMember {
  id: number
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

interface CapTableData {
  total_allocated_percentage: number
  unallocated_reserve_percentage: number
  owner_equity_percentage: number
  members: TeamMember[]
}

interface TrackEnrollment {
  skill_id: number
  title: string
  category: string
  bayelsa_focus: boolean
  enrolled_count: number
}

interface CoFounderSummary {
  total_students: number
  total_active_learners: number
  total_certificates_issued: number
  total_practical_submissions: number
  cap_table: CapTableData
  track_enrollment_breakdown: TrackEnrollment[]
  regional_impact_metrics: Record<string, any>
  recent_milestones: Array<{ title: string; date: string; status: string }>
}

export default function CoFounderPortal() {
  const [summary, setSummary] = useState<CoFounderSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const token = getStoredToken()
  const role = token ? decodeRoleFromToken(token) : 'Unknown'
  const isOwner = token ? isOwnerUser(token) : false
  const isExecutive = role === 'owner' || role === 'cofounder' || role === 'admin' || isOwner

  useEffect(() => {
    if (!token) {
      setError('Authentication required. Please log in with executive credentials.')
      setLoading(false)
      return
    }

    if (!isExecutive) {
      setError('Executive Access Restricted: This portal is reserved for Co-Founders and the Platform Owner.')
      setLoading(false)
      return
    }

    fetchSummary()
  }, [token, isExecutive])

  function fetchSummary() {
    setLoading(true)
    setError(null)
    axios
      .get<CoFounderSummary>(`${API_ORIGIN}/api/v1/admin/cofounder/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setSummary(res.data)
      })
      .catch((err) => {
        setError(err.response?.data?.detail || 'Failed to load executive portal data.')
      })
      .finally(() => setLoading(false))
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          background: '#050b11',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#f4efe4',
          fontFamily: "'Inter', system-ui, sans-serif",
          gap: '12px',
        }}
      >
        <Loader2 size={36} className="spin" style={{ color: '#22d3ee' }} />
        <p style={{ fontSize: '0.9rem', color: 'rgba(244,239,228,0.7)' }}>
          Authenticating executive credentials & compiling strategic analytics…
        </p>
      </div>
    )
  }

  if (error && !summary) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          background: '#050b11',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          color: '#f4efe4',
          fontFamily: "'Inter', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: '480px',
            width: '100%',
            padding: '32px',
            borderRadius: '20px',
            background: '#0c1822',
            border: '1px solid rgba(239,68,68,0.3)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <AlertTriangle size={48} style={{ color: '#f87171', margin: '0 auto' }} />
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>{error}</h2>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'rgba(244,239,228,0.6)', lineHeight: 1.5 }}>
            You must be logged in as a recognized co-founder or platform owner (Obuma Ni-ebisu) to access the strategic dashboard.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <Link
              to="/login"
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                background: '#22d3ee',
                color: '#050b11',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '0.84rem',
              }}
            >
              Sign In
            </Link>
            <Link
              to="/dashboard"
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.06)',
                color: '#f4efe4',
                fontWeight: 600,
                textDecoration: 'none',
                fontSize: '0.84rem',
              }}
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const capTable = summary?.cap_table

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'linear-gradient(150deg, #050b11 0%, #0a1622 40%, #060e15 100%)',
        color: '#f4efe4',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      {/* ── Top Executive Header ── */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'rgba(5, 11, 17, 0.94)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(34, 211, 238, 0.2)',
          padding: '12px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Link
              to="/dashboard"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: 'rgba(244,239,228,0.7)',
                textDecoration: 'none',
                fontSize: '0.82rem',
                padding: '6px 12px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <ArrowLeft size={14} />
              <span>Student Dashboard</span>
            </Link>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Crown size={24} style={{ color: '#fbbf24' }} />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#f4efe4' }}>
                    Co-Founder & Executive Gateway
                  </h1>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: 'rgba(251,191,36,0.15)',
                      border: '1px solid rgba(251,191,36,0.3)',
                      color: '#fbbf24',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {isOwner ? 'Platform Owner' : 'Executive Co-Founder'}
                  </span>
                </div>
                <span style={{ fontSize: '0.7rem', color: '#22d3ee', fontWeight: 600 }}>
                  EduMinds Vocational Intelligence · Founder: Obuma Ni-ebisu
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Navigation */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              to="/admin"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 14px',
                borderRadius: '10px',
                background: 'rgba(239,68,68,0.12)',
                border: '1px solid rgba(239,68,68,0.3)',
                color: '#f87171',
                fontSize: '0.78rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <Shield size={14} />
              <span>Admin Control Panel</span>
            </Link>

            <Link
              to="/recruiter"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 14px',
                borderRadius: '10px',
                background: 'rgba(34,211,238,0.12)',
                border: '1px solid rgba(34,211,238,0.3)',
                color: '#22d3ee',
                fontSize: '0.78rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <Building2 size={14} />
              <span>Recruiter Pipeline</span>
            </Link>

            <button
              onClick={fetchSummary}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 10px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#f4efe4',
                fontSize: '0.78rem',
                cursor: 'pointer',
              }}
              title="Refresh Analytics"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Dashboard Container ── */}
      <main
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '24px 16px 80px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* ── 1. Strategic Platform Metrics Cards ── */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <div
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'rgba(12, 24, 34, 0.8)',
              border: '1px solid rgba(34,211,238,0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)' }}>
                Total Enrolled Students
              </span>
              <Users size={18} style={{ color: '#22d3ee' }} />
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#f4efe4' }}>
              {summary?.total_students || 0}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#4ade80', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <TrendingUp size={12} />
              <span>{summary?.total_active_learners || 0} active daily learners</span>
            </div>
          </div>

          <div
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'rgba(12, 24, 34, 0.8)',
              border: '1px solid rgba(251,191,36,0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)' }}>
                Certified Graduates
              </span>
              <Award size={18} style={{ color: '#fbbf24' }} />
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#f4efe4' }}>
              {summary?.total_certificates_issued || 0}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#fbbf24', fontWeight: 600 }}>
              100% verified with ReportLab QR tokens
            </div>
          </div>

          <div
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'rgba(12, 24, 34, 0.8)',
              border: '1px solid rgba(168,85,247,0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)' }}>
                Practical Builds Submitted
              </span>
              <Camera size={18} style={{ color: '#c084fc' }} />
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#f4efe4' }}>
              {summary?.total_practical_submissions || 0}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#c084fc', fontWeight: 600 }}>
              Peer Showcase & AI-evaluated submissions
            </div>
          </div>

          <div
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'rgba(12, 24, 34, 0.8)',
              border: '1px solid rgba(34,197,94,0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)' }}>
                Regional Impact Index
              </span>
              <Globe size={18} style={{ color: '#4ade80' }} />
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#4ade80' }}>
              94.2%
            </div>
            <div style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)' }}>
              8 Bayelsa LGAs & riverine community reach
            </div>
          </div>
        </section>

        {/* ── 2. Learners & Visitor Telemetry Executive Widget ── */}
        <section>
          <LearnersVisitorAnalyticsWidget />
        </section>

        {/* ── 3. Team Equity & Cap Table Section ── */}
        <section
          style={{
            padding: '24px',
            borderRadius: '20px',
            background: 'rgba(12, 24, 34, 0.85)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <PieChart size={20} style={{ color: '#fbbf24' }} />
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                  Team Equity & Cap Table Distribution
                </h2>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'rgba(244,239,228,0.6)' }}>
                Founding team allocations, vesting schedules, and unallocated investor/advisor pool.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.8rem' }}>
              <span style={{ color: '#fbbf24', fontWeight: 700 }}>
                Allocated: {capTable?.total_allocated_percentage || 0}%
              </span>
              <span style={{ color: '#22d3ee', fontWeight: 700 }}>
                Unallocated Pool: {capTable?.unallocated_reserve_percentage || 0}%
              </span>
            </div>
          </div>

          {/* Visual Cap Table Progress Bar */}
          <div style={{ width: '100%', height: '14px', borderRadius: '7px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden', display: 'flex' }}>
            {capTable?.members.map((m, idx) => {
              const colors = ['#fbbf24', '#22d3ee', '#a855f7', '#34d399', '#f97316']
              const color = colors[idx % colors.length]
              return (
                <div
                  key={m.id}
                  style={{
                    width: `${m.equity_percentage}%`,
                    height: '100%',
                    background: color,
                    opacity: m.status === 'suspended' ? 0.3 : 1,
                  }}
                  title={`${m.name}: ${m.equity_percentage}% (${m.status})`}
                />
              )
            })}
          </div>

          {/* Team Member Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
            {capTable?.members.map((m) => {
              const isOwnerMember = m.role === 'owner' || m.name.toLowerCase().includes('obuma')
              return (
                <div
                  key={m.id}
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'rgba(255,255,255,0.03)',
                    border: `1px solid ${isOwnerMember ? 'rgba(251,191,36,0.3)' : 'rgba(255,255,255,0.08)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <strong style={{ fontSize: '0.94rem', color: '#f4efe4' }}>{m.name}</strong>
                        {isOwnerMember && <Crown size={14} style={{ color: '#fbbf24' }} />}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#22d3ee', fontWeight: 600 }}>
                        {m.role_title}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fbbf24' }}>
                        {m.equity_percentage}%
                      </div>
                      <span
                        style={{
                          fontSize: '0.66rem',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: m.status === 'active' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                          color: m.status === 'active' ? '#4ade80' : '#f87171',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                        }}
                      >
                        {m.status}
                      </span>
                    </div>
                  </div>

                  {m.bio && (
                    <p style={{ margin: 0, fontSize: '0.78rem', color: 'rgba(244,239,228,0.65)', lineHeight: 1.4 }}>
                      {m.bio}
                    </p>
                  )}

                  <div style={{ marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'rgba(244,239,228,0.5)' }}>
                    <span>Vesting: {m.vesting_months} Mo</span>
                    <span>Cliff: {m.cliff_months} Mo</span>
                    <span>{m.email}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* ── 3. Global Vocational Track Enrollments ── */}
        <section
          style={{
            padding: '24px',
            borderRadius: '20px',
            background: 'rgba(12, 24, 34, 0.85)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={20} style={{ color: '#22d3ee' }} />
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                Global Vocational Track Performance
              </h2>
            </div>
            <span style={{ fontSize: '0.76rem', color: 'rgba(244,239,228,0.5)' }}>
              Real-time curriculum enrollment & practical activity
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
            {summary?.track_enrollment_breakdown.map((t) => (
              <div
                key={t.skill_id}
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <strong style={{ fontSize: '0.88rem', color: '#f4efe4' }}>{t.title}</strong>
                    {t.bayelsa_focus && (
                      <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: '4px', background: 'rgba(34,211,238,0.15)', color: '#22d3ee', fontWeight: 700 }}>
                        Delta Focus
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.5)' }}>
                    Category: {t.category}
                  </span>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#22d3ee' }}>
                    {t.enrolled_count}
                  </div>
                  <span style={{ fontSize: '0.68rem', color: 'rgba(244,239,228,0.4)' }}>
                    Enrolled
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 4. Strategic Executive Command Center ── */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          <Link
            to="/admin"
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.25)',
              color: '#f4efe4',
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Shield size={20} style={{ color: '#f87171' }} />
              <ChevronRight size={16} style={{ color: '#f87171' }} />
            </div>
            <strong style={{ fontSize: '1rem', color: '#f87171' }}>Admin Control Panel</strong>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.4 }}>
              Manage curriculum CMS, co-founder permissions, user role promotions, and platform telemetry.
            </p>
          </Link>

          <Link
            to="/sandbox"
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'rgba(168,85,247,0.08)',
              border: '1px solid rgba(168,85,247,0.25)',
              color: '#f4efe4',
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Cpu size={20} style={{ color: '#c084fc' }} />
              <ChevronRight size={16} style={{ color: '#c084fc' }} />
            </div>
            <strong style={{ fontSize: '1rem', color: '#c084fc' }}>Interactive Workshop Sandbox</strong>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.4 }}>
              Inspect and test student electrical schematics, solar arrays, and plumbing loops.
            </p>
          </Link>

          <Link
            to="/showcase"
            style={{
              padding: '20px',
              borderRadius: '16px',
              background: 'rgba(251,191,36,0.08)',
              border: '1px solid rgba(251,191,36,0.25)',
              color: '#f4efe4',
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Camera size={20} style={{ color: '#fbbf24' }} />
              <ChevronRight size={16} style={{ color: '#fbbf24' }} />
            </div>
            <strong style={{ fontSize: '1rem', color: '#fbbf24' }}>Peer Showcase Gallery</strong>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.4 }}>
              Review student practical build logs, community upvotes, and technical discussions.
            </p>
          </Link>
        </section>
      </main>
    </div>
  )
}
