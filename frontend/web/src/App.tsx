// Force production deploy for public landing layout
import { useState } from 'react'

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import './App.css'
import Dashboard from './components/Dashboard'
import Login from './components/Login'
import PublicLanding from './components/PublicLanding'



import Signup from './components/Signup'
import UploadPractical from './components/UploadPractical'
import CateringSubmission from './components/CateringSubmission'
import BarberAnalysis from './components/BarberAnalysis'
import TailorStitch from './components/TailorStitch'
import SolarCalculator from './components/SolarCalculator'
import StudentProgress from './components/StudentProgress'
import ProfessionalPortfolio from './components/ProfessionalPortfolio'
import ResourceHub from './components/ResourceHub'

// Note: VideoPlayer is an named export (to avoid default-export conflicts)

import Classroom from './components/Classroom'
import { clearStoredToken, decodeRoleFromToken, getStoredToken } from './lib/auth'

import VideoPlayer from './components/VideoPlayer'



function DashboardShell() {
  const token = getStoredToken()
  const [role] = useState(() => {
    const t = getStoredToken()
    return t ? decodeRoleFromToken(t) : 'Unknown'
  })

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
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<PublicLanding />} />
        <Route path="/login" element={<Login onLoginSuccess={() => window.location.replace('/dashboard')} />} />
        <Route path="/signup" element={<Signup />} />

        {/* Private dashboard route */}
        <Route path="/dashboard" element={<DashboardShell />} />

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



