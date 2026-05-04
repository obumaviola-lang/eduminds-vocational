import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, Wrench, Upload, TrendingUp, Award, MessageSquare } from 'lucide-react'
import axios from 'axios'
import RoadmapDashboard from './RoadmapDashboard'

type DashboardProps = {
  role: string
  onLogout: () => void
}

type ApiStatus = 'checking' | 'online' | 'offline'

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'https://eduminds-backend-b3emb3dsd5defebz.azurewebsites.net'

// ── Admin: Mentor Interactions Panel ────────────────────────────────────────

interface MentorReview {
  id: number
  submission_id: number
  submission_type: string
  reviewer_id: number
  comment: string
  voice_note_url: string | null
  created_at: string
}

function AdminMentorPanel() {
  const [reviews, setReviews] = useState<MentorReview[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token) { setLoading(false); return }

    axios
      .get<MentorReview[]>(`${BACKEND_URL}/api/v1/mentor-reviews/admin/all`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 10_000,
      })
      .then((res) => setReviews(res.data ?? []))
      .catch(() => { /* silently skip */ })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div
      style={{
        padding: '20px',
        borderRadius: '20px',
        border: '1px solid rgba(99,102,241,0.2)',
        background: 'rgba(99,102,241,0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <MessageSquare size={16} style={{ color: '#6366f1' }} />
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
          Mentor-Student Interactions
        </p>
      </div>

      {loading && <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(244,239,228,0.4)' }}>Loading…</p>}
      {!loading && reviews.length === 0 && (
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(244,239,228,0.35)' }}>
          No mentor reviews submitted yet.
        </p>
      )}
      {reviews.map((review) => (
        <div
          key={review.id}
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            border: '1px solid rgba(244,239,228,0.08)',
            background: 'rgba(244,239,228,0.03)',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', marginBottom: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#818cf8', textTransform: 'uppercase' }}>
              {review.submission_type}
            </span>
            <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.3)' }}>
              {review.submission_type} #{review.submission_id} · Reviewer #{review.reviewer_id}
            </span>
            <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.3)', marginLeft: 'auto' }}>
              {new Date(review.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#f4efe4', lineHeight: 1.5 }}>{review.comment}</p>
        </div>
      ))}
    </div>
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
        const res = await fetch(`${BACKEND_URL}/health`, { method: 'GET' })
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
    const interval = setInterval(() => { void ping() }, 30_000)
    document.addEventListener('visibilitychange', ping)
    return () => {
      cancelled = true
      clearInterval(interval)
      document.removeEventListener('visibilitychange', ping)
    }
  }, [])

  const dotClass =
    apiStatus === 'online'
      ? 'system-status-dot system-status-dot--online'
      : apiStatus === 'offline'
        ? 'system-status-dot system-status-dot--offline'
        : 'system-status-dot system-status-dot--checking'

  const label =
    apiStatus === 'online' ? 'API Online' : apiStatus === 'offline' ? 'API Unreachable' : 'Checking…'

  return (
    <footer className="system-status-bar">
      <span className={dotClass} aria-hidden="true" />
      <span className="system-status-label">{label}</span>
    </footer>
  )
}

export default function Dashboard({ role, onLogout }: DashboardProps) {
  const isAdmin = role.toLowerCase() === 'admin'

  return (
    <section className="dashboard-shell">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <div>
            <p className="eyebrow">Session Established</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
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
            <button className="ghost-button" type="button" onClick={onLogout}>
              <LogOut size={18} />
              <span>Log out</span>
            </button>
          </div>
        </div>

        <div className="status-tile">
          <div className="status-icon">
            <Wrench size={20} />
          </div>
          <div>
            <p className="status-label">Signed-in role</p>
            <p className="status-value">{role}</p>
          </div>
        </div>

        <RoadmapDashboard role={role} />

        {isAdmin && <AdminMentorPanel />}

        <SystemStatus />
      </div>
    </section>
  )
}
