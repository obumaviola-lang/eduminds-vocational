import { LogOut, Shield } from 'lucide-react'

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
            <h1>Frontend handshake complete.</h1>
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
      </div>
    </section>
  )
}
