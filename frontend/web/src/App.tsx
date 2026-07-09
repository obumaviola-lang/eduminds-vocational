// Force production deploy for public landing layout
import { useEffect, useState } from 'react'

import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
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
import Classroom from './components/Classroom'
import { clearStoredToken, decodeRoleFromToken, getStoredToken } from './lib/auth'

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

export default App


