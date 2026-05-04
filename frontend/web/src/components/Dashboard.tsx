import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, Wrench, Upload } from 'lucide-react'
import RoadmapDashboard from './RoadmapDashboard'

type DashboardProps = {
  role: string
  onLogout: () => void
}

type ApiStatus = 'checking' | 'online' | 'offline'

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'https://eduminds-backend-b3emb3dsd5defebz.azurewebsites.net'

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
  return (
    <section className="dashboard-shell">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <div>
            <p className="eyebrow">Session Established</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link
              to="/upload-practical"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <Upload size={16} />
              <span>Upload Practical</span>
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

        <SystemStatus />
      </div>
    </section>
  )
}
