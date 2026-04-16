import { LogOut, Shield } from 'lucide-react'
import RoadmapDashboard from './RoadmapDashboard'

type DashboardProps = {
  role: string
  onLogout: () => void
}

export default function Dashboard({ role, onLogout }: DashboardProps) {
  return (
    <section className="dashboard-shell">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <div>
            <p className="eyebrow">Session Established</p>
          </div>
          <button className="ghost-button" type="button" onClick={onLogout}>
            <LogOut size={18} />
            <span>Log out</span>
          </button>
        </div>

        <div className="status-tile">
          <div className="status-icon">
            <Shield size={20} />
          </div>
          <div>
            <p className="status-label">Signed-in role</p>
            <p className="status-value">{role}</p>
          </div>
        </div>

        <RoadmapDashboard />
      </div>
    </section>
  )
}
