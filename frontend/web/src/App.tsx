import { useState, useEffect } from 'react'

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import './App.css'
import Dashboard from './components/Dashboard'
import Login from './components/Login'
import PublicLanding from './components/PublicLanding'



import Signup from './components/Signup'
import ForgotPassword from './components/ForgotPassword'
import ResetPassword from './components/ResetPassword'
import UploadPractical from './components/UploadPractical'
import CateringSubmission from './components/CateringSubmission'
import BarberAnalysis from './components/BarberAnalysis'
import TailorStitch from './components/TailorStitch'
import SolarCalculator from './components/SolarCalculator'
import StudentProgress from './components/StudentProgress'
import ProfessionalPortfolio from './components/ProfessionalPortfolio'
import ResourceHub from './components/ResourceHub'

// Note: VideoPlayer is an named export (to avoid default-export conflicts)

import axios from 'axios'
import Classroom from './components/Classroom'
import { clearStoredToken, decodeRoleFromToken, getStoredToken, storeAuthSession } from './lib/auth'
import { API_ORIGIN as BACKEND_URL } from './api/config'

import VideoPlayer from './components/VideoPlayer'
import AdminDashboard from './components/AdminDashboard'
import RecruiterPortal from './components/RecruiterPortal'
import WorkshopSandbox from './components/WorkshopSandbox'
import ShowcaseGallery from './components/ShowcaseGallery'
import CoFounderPortal from './components/CoFounderPortal'
import RoleSwitcherBar from './components/RoleSwitcherBar'



function DashboardShell() {
  const token = getStoredToken()
  const [role, setRole] = useState(() => {
    const t = getStoredToken()
    return t ? decodeRoleFromToken(t) : 'Student'
  })

  useEffect(() => {
    // Non-blocking visitor analytics telemetry
    try {
      axios
        .post(
          `${BACKEND_URL}/api/v1/admin/visitors/track`,
          {
            path: window.location.pathname,
            referrer: document.referrer || undefined,
            user_agent: navigator.userAgent,
          },
          { timeout: 5000 }
        )
        .catch(() => {})
    } catch {
      // Ignore background telemetry errors
    }
  }, [])

  useEffect(() => {
    function handleOverride() {
      const t = getStoredToken()
      if (t) {
        setRole(decodeRoleFromToken(t))
      }
    }

    window.addEventListener('eduminds:role-override-changed', handleOverride)
    window.addEventListener('storage', handleOverride)

    return () => {
      window.removeEventListener('eduminds:role-override-changed', handleOverride)
      window.removeEventListener('storage', handleOverride)
    }
  }, [])

  useEffect(() => {
    const t = getStoredToken()
    if (!t) return

    // Immediately resolve and set the role from token or local session
    const resolvedRole = decodeRoleFromToken(t)
    setRole(resolvedRole)

    // Synchronize directly with backend profile to reflect latest DB role & permissions
    axios
      .get(`${BACKEND_URL}/api/v1/users/me`, {
        headers: { Authorization: `Bearer ${t}` },
        timeout: 8000,
      })
      .then((res) => {
        if (res.data) {
          const userRole = res.data.role || (res.data.is_admin ? 'owner' : 'student')
          storeAuthSession({
            token: t,
            role: userRole,
            is_admin: res.data.is_admin,
            email: res.data.email,
            username: res.data.username,
          })
          setRole(decodeRoleFromToken(t))
        }
      })
      .catch((err) => {
        console.warn('Profile synchronization deferred:', err?.message || err)
      })
  }, [])

  function handleLogout() {
    clearStoredToken()
    window.location.replace('/')
  }

  if (!token) {
    return <Navigate to="/login" replace />
  }

  return (
    <main className="app-shell">
      <Dashboard role={role} onLogout={handleLogout} />
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <RoleSwitcherBar />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<PublicLanding />} />
        <Route path="/login" element={<Login onLoginSuccess={() => window.location.replace('/dashboard')} />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Private dashboard route */}
        <Route path="/dashboard" element={<DashboardShell />} />

        {/* Owner & Admin Control Panel routes */}
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/dashboard/admin" element={<AdminDashboard />} />

        {/* Protected dashboard sub-pages */}
        <Route
          path="/dashboard/classroom"
          element={
            <DashboardClassroomPage />
          }
        />
        <Route path="/dashboard/resources" element={<DashboardResourcesPage />} />


        {/* Other routes (kept as-is, they already perform their own guards) */}
        <Route path="/upload-practical" element={<UploadPractical />} />

        <Route path="/catering" element={<CateringSubmission />} />
        <Route path="/barbing" element={<BarberAnalysis />} />
        <Route path="/tailoring" element={<TailorStitch />} />
        <Route path="/solar" element={<SolarCalculator />} />
        <Route path="/progress" element={<StudentProgress />} />
        <Route path="/portfolio/me" element={<ProfessionalPortfolio />} />
        <Route path="/portfolio/:userId" element={<ProfessionalPortfolio />} />
        <Route path="/resource-hub" element={<ResourceHub />} />
        <Route path="/classroom/:skillId" element={<Classroom />} />
        <Route path="/classroom" element={<Classroom />} />
        <Route path="/recruiter" element={<RecruiterPortal />} />
        <Route path="/recruiters" element={<RecruiterPortal />} />
        <Route path="/talents" element={<RecruiterPortal />} />
        <Route path="/sandbox" element={<WorkshopSandbox />} />
        <Route path="/workshop-sandbox" element={<WorkshopSandbox />} />
        <Route path="/showcase" element={<ShowcaseGallery />} />
        <Route path="/showcase-gallery" element={<ShowcaseGallery />} />
        <Route path="/cofounder" element={<CoFounderPortal />} />
        <Route path="/co-founder" element={<CoFounderPortal />} />

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

function DashboardClassroomPage() {
  const [tokenChecked] = useState(() => Boolean(getStoredToken()))
  if (!tokenChecked) {
    return <Navigate to="/login" replace />
  }

  return (
    <div style={{ width: '100%' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 16 }}>
        <h1 className="dashboard-title">Classroom Video Test</h1>
        <VideoPlayer
          title="Welding · Week 1"
          src="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
          poster=""
          chapters={[
            {
              id: 1,
              title: 'Safety & PPE Setup',
              start_time: 0,
              week_number: 1,
              video_url: null,
              technical_segment: 'Safety',
              checklist_items: [
                { id: 1, text: 'Wear gloves and eye protection', order_index: 1 },
                { id: 2, text: 'Ventilation is active', order_index: 2 },
              ],
            },
            {
              id: 2,
              title: 'Joint Preparation',
              start_time: 18,
              week_number: 1,
              video_url: null,
              technical_segment: 'Joint Prep',
              checklist_items: [
                { id: 3, text: 'Check alignment', order_index: 1 },
                { id: 4, text: 'Clean surfaces', order_index: 2 },
              ],
            },
          ]}
          overlays={[
            {
              id: 'quiz-1',
              timestamp: 10,
              type: 'quiz',
              title: 'Quick Check',
              message: 'Before welding starts, what should you verify first?',
              options: ['Goggles & gloves', 'Start the torch immediately', 'Skip the check'],
              correctOption: 0,
            },
            {
              id: 'tip-1',
              timestamp: 24,
              type: 'tip',
              title: 'Tip',
              message: 'Pause here: confirm joint surfaces are free from oil/scale.'
            },
          ]}
        />
      </div>
    </div>
  )
}

function DashboardResourcesPage() {
  const [tokenChecked] = useState(() => Boolean(getStoredToken()))
  if (!tokenChecked) {
    return <Navigate to="/login" replace />
  }
  return <ResourceHub />
}

export default App



