import { useState, useEffect } from 'react'

import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'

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
import PracticalSubmissionPortal from './components/PracticalSubmissionPortal'
import StepByStepPracticalWorkflow from './components/StepByStepPracticalWorkflow'

// Note: VideoPlayer is an named export (to avoid default-export conflicts)

import axios from 'axios'
import Classroom from './components/Classroom'
import { clearStoredToken, decodeRoleFromToken, getStoredToken, storeAuthSession } from './lib/auth'
import { API_ORIGIN as BACKEND_URL } from './api/config'

import AdminDashboard from './components/AdminDashboard'
import BarbingWeek1VideoManager from './components/BarbingWeek1VideoManager'
import UnifiedCourseVideoStudio from './components/UnifiedCourseVideoStudio'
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
        <Route path="/admin/video-studio" element={<UnifiedCourseVideoPage />} />
        <Route path="/admin/courses/:courseSlug/weeks/:weekNumber" element={<UnifiedCourseVideoPage />} />
        <Route path="/admin/courses/:courseSlug" element={<UnifiedCourseVideoPage />} />
        <Route path="/admin/barbing/week1" element={<BarbingWeek1VideoPage />} />
        <Route path="/admin/courses/barbing/week1" element={<BarbingWeek1VideoPage />} />

        {/* Protected dashboard sub-pages */}
        <Route
          path="/dashboard/classroom"
          element={<Classroom />}
        />
        <Route path="/dashboard/resources" element={<DashboardResourcesPage />} />


        {/* Other routes (kept as-is, they already perform their own guards) */}
        <Route path="/upload-practical" element={<UploadPractical />} />
        <Route path="/submit-practical" element={<PracticalSubmissionPortal />} />
        <Route path="/practical-submission" element={<PracticalSubmissionPortal />} />
        <Route path="/practical-workflow" element={<StepByStepPracticalWorkflow />} />
        <Route path="/practical-workflow/:trackKey" element={<StepByStepPracticalWorkflow />} />
        <Route path="/step-practical" element={<StepByStepPracticalWorkflow />} />

        <Route path="/catering" element={<CateringSubmission />} />
        <Route path="/barbing" element={<BarberAnalysis />} />
        <Route path="/tailoring" element={<TailorStitch />} />
        <Route path="/solar" element={<SolarCalculator />} />
        <Route path="/progress" element={<StudentProgress />} />
        <Route path="/portfolio/me" element={<ProfessionalPortfolio />} />
        <Route path="/portfolio/:userId" element={<ProfessionalPortfolio />} />
        <Route path="/resource-hub" element={<ResourceHub />} />
        <Route path="/classroom/:skillId" element={<Classroom />} />
        <Route path="/classroom/:skillId/week/:week" element={<Classroom />} />
        <Route path="/classroom" element={<Classroom />} />
        <Route path="/curriculum" element={<Classroom />} />
        <Route path="/curriculum/:skillId" element={<Classroom />} />
        <Route path="/curriculum/:skillId/week/:week" element={<Classroom />} />
        <Route path="/trade/:skillId" element={<Classroom />} />
        <Route path="/trade/:skillId/week/:week" element={<Classroom />} />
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



function DashboardResourcesPage() {
  const [tokenChecked] = useState(() => Boolean(getStoredToken()))
  if (!tokenChecked) {
    return <Navigate to="/login" replace />
  }
  return <ResourceHub />
}

function BarbingWeek1VideoPage() {
  const token = getStoredToken()
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-4">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
        >
          &larr; Return to Admin Control Panel
        </Link>
        <BarbingWeek1VideoManager />
      </div>
    </div>
  )
}

function UnifiedCourseVideoPage() {
  const token = getStoredToken()
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-4">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
        >
          &larr; Return to Admin Control Panel
        </Link>
        <UnifiedCourseVideoStudio />
      </div>
    </div>
  )
}

export default App



