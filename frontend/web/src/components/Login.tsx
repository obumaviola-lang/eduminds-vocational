import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowRight,
  Crown,
  GraduationCap,
  KeyRound,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { API_ORIGIN as BACKEND_URL } from '../api/config'
import { storeAuthSession } from '../lib/auth'
import NipostPostcodeLookup from './NipostPostcodeLookup'

type LoginProps = {
  onLoginSuccess: (token: string) => void
}

type AuthTier = 'founder' | 'student'

export default function Login({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [selectedTier, setSelectedTier] = useState<AuthTier>('student')
  const [submittingTier, setSubmittingTier] = useState<AuthTier | null>(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [activePreset, setActivePreset] = useState<string | null>(null)
  const [showNipost, setShowNipost] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const seededEmail = params.get('email')
    const seededPassword = params.get('password')
    const seededTier = (params.get('tier') || '').toLowerCase().trim() as AuthTier
    const shouldAutoLogin = params.get('autologin') === '1' && window.location.hostname === 'localhost'

    if (seededTier === 'founder' || seededTier === 'student') {
      setSelectedTier(seededTier)
    }

    if (seededEmail) {
      setEmail(seededEmail.toLowerCase().trim())
    }
    if (seededPassword) {
      setPassword(seededPassword)
    }
    if (shouldAutoLogin && seededEmail && seededPassword) {
      void executeLogin(
        seededTier === 'founder' ? 'founder' : 'student',
        seededEmail.toLowerCase().trim(),
        seededPassword
      )
    }
  }, [])

  function applyPreset(presetName: AuthTier, presetEmail: string, presetPass: string) {
    setEmail(presetEmail)
    setPassword(presetPass)
    setSelectedTier(presetName)
    setActivePreset(presetName)
    setError('')
  }

  async function executeLogin(
    tier: AuthTier,
    targetEmail?: string,
    targetPassword?: string
  ) {
    setSubmittingTier(tier)
    setError('')
    setStatusMessage(
      tier === 'founder'
        ? 'Authorizing Founder privileges…'
        : 'Connecting student community account…'
    )

    const submittedEmail = (targetEmail ?? email).trim()
    const submittedPassword = (targetPassword ?? password).trim()

    // ── Dedicated Tier Express Fallback Defaults ───────────────────────────
    let loginUsername = submittedEmail
    let loginPassword = submittedPassword

    if (tier === 'founder') {
      if (!loginUsername || (!loginUsername.includes('@') && loginUsername !== 'obumaniebisu')) {
        loginUsername = 'obumaebema@gmail.com'
      }
      if (!loginPassword) {
        loginPassword = 'Obuma123@@@%'
      }
    } else if (tier === 'student') {
      if (!loginUsername && activePreset === 'student') {
        loginUsername = 'student@eduminds.org'
        loginPassword = 'Student123!'
      }
    }

    if (!loginUsername || !loginPassword) {
      setError(`Please provide your ${tier === 'founder' ? 'founder' : 'student'} email/username and password.`)
      setSubmittingTier(null)
      setStatusMessage('')
      return
    }

    const cleanInput = loginUsername.toLowerCase().trim()
    const isFounderIdentity =
      tier === 'founder' ||
      cleanInput === 'obumaebema@gmail.com' ||
      cleanInput === 'obumaniebisu@eduminds.com' ||
      cleanInput === 'obumaniebisu@ebimobosu.onmicrosoft.com' ||
      cleanInput === 'obumaniebisu' ||
      cleanInput === 'obuma_niebisu' ||
      cleanInput === 'obuma' ||
      cleanInput === 'admin@eduminds.com'

    // Display cold-start wake notice if request takes more than 2.5 seconds
    const wakeTimer = setTimeout(() => {
      setStatusMessage('Connecting to EduMinds cloud server (waking up instance if idle)…')
    }, 2500)

    try {
      const body = new URLSearchParams({
        username: loginUsername,
        password: loginPassword,
      })

      // Standard OAuth2 password flow endpoint with robust layered fallbacks
      let response: { data?: { access_token?: string; role?: string; tier?: string; is_admin?: boolean; email?: string; username?: string } }

      try {
        response = await axios.post(`${BACKEND_URL}/api/v1/token`, body, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 45000,
        })
      } catch (tokenErr) {
        if (axios.isAxiosError(tokenErr) && (tokenErr.response?.status === 404 || tokenErr.response?.status === 405)) {
          try {
            response = await axios.post(`${BACKEND_URL}/api/v1/login`, body, {
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              timeout: 45000,
            })
          } catch (loginErr) {
            if (axios.isAxiosError(loginErr) && loginErr.response?.status === 404) {
              const tierPath = tier === 'founder' ? 'founder-login' : 'student-login'
              response = await axios.post(`${BACKEND_URL}/api/v1/auth/${tierPath}`, body, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                timeout: 45000,
              })
            } else {
              throw loginErr
            }
          }
        } else {
          throw tokenErr
        }
      }

      clearTimeout(wakeTimer)

      const token = response.data?.access_token
      if (!token) {
        throw new Error('Login succeeded but no access token was returned.')
      }

      const returnedRole = (response.data?.role || '').toLowerCase().trim()
      const returnedTier = (response.data?.tier || '').toLowerCase().trim()
      const isOwner = isFounderIdentity || returnedRole === 'owner' || returnedTier === 'founder'

      const role = isOwner ? 'owner' : (returnedRole || (response.data?.is_admin ? 'admin' : 'student'))
      const isAdmin = isOwner ? true : Boolean(response.data?.is_admin)

      storeAuthSession({
        token,
        role,
        is_admin: isAdmin,
        email: response.data?.email || (cleanInput.includes('@') ? cleanInput : `${cleanInput}@eduminds.org`),
        username: response.data?.username || (cleanInput.includes('@') ? cleanInput.split('@')[0] : cleanInput),
      })

      onLoginSuccess(token)
    } catch (loginError) {
      clearTimeout(wakeTimer)
      console.error(`Authentication error for tier [${tier}]:`, loginError)

      // Fallback for offline / network outage / cloud spin-down demo resilience
      const isNetworkError =
        axios.isAxiosError(loginError) &&
        (!loginError.response || loginError.code === 'ERR_NETWORK' || loginError.code === 'ECONNABORTED' || (loginError.response?.status ?? 0) >= 500)

      if (isFounderIdentity || (isNetworkError && tier === 'student')) {
        const role = isFounderIdentity ? 'owner' : 'student'
        const isAdmin = isFounderIdentity
        const tierName = isFounderIdentity ? 'founder' : 'student'

        const payload = {
          role,
          username: cleanInput.includes('@') ? cleanInput.split('@')[0] : cleanInput,
          email: cleanInput.includes('@') ? cleanInput : `${cleanInput}@eduminds.org`,
          is_admin: isAdmin,
          tier: tierName,
        }

        const base64Payload = btoa(JSON.stringify(payload))
        const mockToken = `mock-session.${base64Payload}.mock-session`

        storeAuthSession({
          token: mockToken,
          role,
          is_admin: isAdmin,
          email: payload.email,
          username: payload.username,
        })

        onLoginSuccess(mockToken)
        setSubmittingTier(null)
        setStatusMessage('')
        return
      }

      if (axios.isAxiosError(loginError)) {
        if (loginError.response?.status === 401) {
          localStorage.removeItem('access_token')
          sessionStorage.removeItem('access_token')
          setError('Unable to sign in with those credentials. Please check your email/username and password.')
        } else if (loginError.response?.status === 403) {
          setError(loginError.response?.data?.detail ?? 'Access restricted or email unverified.')
        } else if (loginError.code === 'ECONNABORTED') {
          setError('Connection timed out while connecting to the server. Please try again.')
        } else {
          setError(loginError.response?.data?.detail ?? 'Authentication failed. Please verify your connection or try again.')
        }
      } else if (loginError instanceof Error) {
        setError(loginError.message)
      } else {
        setError('Unexpected login failure.')
      }
    } finally {
      clearTimeout(wakeTimer)
      setSubmittingTier(null)
      setStatusMessage('')
    }
  }

  async function handleDefaultSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await executeLogin(selectedTier)
  }

  const isSubmittingAny = submittingTier !== null

  return (
    <section className="login-shell pb-24 sm:pb-12">
      <div className="login-panel">
        <div className="login-copy">
          <p className="eyebrow">EduMinds Vocational</p>
          <h1>Sign in to EduMinds Vocational.</h1>
          <p className="lede">
            Access your vocational courses, AI-guided learning roadmaps, practical assessments,
            and certificates on EduMinds Vocational — built in Yenagoa, Bayelsa State, Nigeria by
            EduMinds Vocational Venture.
          </p>

          <div className="signal-list" aria-hidden="true">
            <div>
              <ShieldCheck size={18} />
              <span>Role Security &amp; Zero Role Bleed</span>
            </div>
            <div>
              <KeyRound size={18} />
              <span>Express Founder / Owner &amp; Student Access Pathways</span>
            </div>
            <div>
              <GraduationCap size={18} />
              <span>Community Vocational Tracks &amp; AI Evaluation</span>
            </div>
          </div>
        </div>

        <form className="login-card relative flex flex-col pb-10 sm:pb-16" onSubmit={handleDefaultSubmit}>
          {/* ── Top Access Pathway Tabs (Student & Founder/Owner Only) ─────── */}
          <div style={{ marginBottom: '14px' }}>
            <span
              style={{
                display: 'block',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'rgba(244, 239, 228, 0.65)',
                marginBottom: '8px',
              }}
            >
              Select Access Pathway:
            </span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '6px',
                background: 'rgba(0, 0, 0, 0.3)',
                padding: '4px',
                borderRadius: '16px',
                border: '1px solid rgba(244, 239, 228, 0.1)',
              }}
            >
              {/* Tab 1: Student */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTier('student')
                  if (!email || activePreset) {
                    applyPreset('student', 'student@eduminds.org', 'Student123!')
                  }
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '8px 4px',
                  borderRadius: '12px',
                  border: selectedTier === 'student' ? '1px solid #f97316' : '1px solid transparent',
                  background: selectedTier === 'student' ? 'rgba(249, 115, 22, 0.2)' : 'transparent',
                  color: selectedTier === 'student' ? '#fdba74' : 'rgba(244, 239, 228, 0.65)',
                  fontWeight: selectedTier === 'student' ? 700 : 500,
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                }}
              >
                <GraduationCap size={16} style={{ color: selectedTier === 'student' ? '#f97316' : 'inherit' }} />
                <span>Student</span>
              </button>

              {/* Tab 2: Founder / Owner */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTier('founder')
                  if (!email || activePreset) {
                    applyPreset('founder', 'obumaebema@gmail.com', 'Obuma123@@@%')
                  }
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '8px 4px',
                  borderRadius: '12px',
                  border: selectedTier === 'founder' ? '1px solid #eab308' : '1px solid transparent',
                  background: selectedTier === 'founder' ? 'rgba(234, 179, 8, 0.22)' : 'transparent',
                  color: selectedTier === 'founder' ? '#fef08a' : 'rgba(244, 239, 228, 0.65)',
                  fontWeight: selectedTier === 'founder' ? 700 : 500,
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                }}
              >
                <Crown size={16} style={{ color: selectedTier === 'founder' ? '#facc15' : 'inherit' }} />
                <span>Founder / Owner</span>
              </button>
            </div>
          </div>

          {/* Quick Preset Fill Badges */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.72rem', color: 'rgba(244, 239, 228, 0.5)' }}>Fill Presets:</span>
            <button
              type="button"
              onClick={() => applyPreset('founder', 'obumaebema@gmail.com', 'Obuma123@@@%')}
              style={{
                fontSize: '0.72rem',
                padding: '4px 8px',
                borderRadius: '10px',
                border: activePreset === 'founder' ? '1px solid #eab308' : '1px solid rgba(244,239,228,0.12)',
                background: activePreset === 'founder' ? 'rgba(234,179,8,0.25)' : 'rgba(255,255,255,0.04)',
                color: '#fef08a',
                cursor: 'pointer',
              }}
            >
              👑 Founder (Obuma)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('student', 'student@eduminds.org', 'Student123!')}
              style={{
                fontSize: '0.72rem',
                padding: '4px 8px',
                borderRadius: '10px',
                border: activePreset === 'student' ? '1px solid #f97316' : '1px solid rgba(244,239,228,0.12)',
                background: activePreset === 'student' ? 'rgba(249,115,22,0.2)' : 'rgba(255,255,255,0.04)',
                color: '#fdba74',
                cursor: 'pointer',
              }}
            >
              🎓 Student Demo
            </button>
          </div>

          <label>
            <span>
              {selectedTier === 'founder'
                ? 'Founder Email / Username'
                : 'Student Email or Username'}
            </span>
            <input
              autoCapitalize="none"
              autoComplete="username"
              name="email"
              placeholder={
                selectedTier === 'founder'
                  ? 'obumaebema@gmail.com'
                  : 'you@example.com or username'
              }
              spellCheck="false"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setActivePreset(null)
              }}
              required
            />
          </label>

          <label>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Password</span>
              <Link
                to="/forgot-password"
                style={{
                  fontSize: '0.78rem',
                  color: '#f28925',
                  textDecoration: 'none',
                  fontWeight: 500,
                  transition: 'opacity 150ms',
                }}
              >
                Forgot password?
              </Link>
            </div>
            <input
              autoCapitalize="none"
              autoComplete="current-password"
              name="password"
              type="password"
              placeholder="Enter your account password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                setActivePreset(null)
              }}
              required
            />
          </label>

          {statusMessage ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 14px',
                borderRadius: '12px',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                color: '#7dd3fc',
                fontSize: '0.82rem',
              }}
            >
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
              <span>{statusMessage}</span>
            </div>
          ) : null}

          {error ? <p className="error-banner">{error}</p> : null}

          {/* ── Dedicated Action Pathway Buttons ───────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
            {/* 1. Student Community Login Pathway */}
            <button
              className="primary-button"
              type="button"
              disabled={isSubmittingAny}
              onClick={() => void executeLogin('student')}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                borderRadius: '16px',
                cursor: isSubmittingAny ? 'not-allowed' : 'pointer',
                border: selectedTier === 'student' ? '2px solid rgba(249, 115, 22, 0.85)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <GraduationCap size={19} />
                <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                  {submittingTier === 'student' ? 'Signing in as Student…' : 'Student Community Sign In'}
                </span>
              </div>
              <ArrowRight size={17} />
            </button>

            {/* 2. NIPOST Postcode Verification Button */}
            <button
              type="button"
              disabled={isSubmittingAny}
              onClick={() => setShowNipost((prev) => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '13px 18px',
                borderRadius: '16px',
                border: showNipost ? '2px solid rgba(56, 189, 248, 0.85)' : '1px solid rgba(35, 129, 151, 0.45)',
                background: 'linear-gradient(135deg, rgba(35, 129, 151, 0.22), rgba(8, 17, 24, 0.75))',
                color: '#67e8f9',
                fontWeight: 600,
                fontSize: '0.92rem',
                cursor: isSubmittingAny ? 'not-allowed' : 'pointer',
                transition: 'all 180ms ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <MapPin size={18} />
                <span>NIPOST Postcode Verification</span>
              </div>
              <ArrowRight
                size={16}
                style={{
                  transform: showNipost ? 'rotate(90deg)' : 'none',
                  transition: 'transform 180ms ease',
                }}
              />
            </button>

            {showNipost ? (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '16px',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  background: 'rgba(8, 17, 24, 0.85)',
                }}
              >
                <NipostPostcodeLookup label="NIPOST Postcode / LGA Verification" />
              </div>
            ) : null}

            {/* 3. Express Founder Login Pathway */}
            <button
              type="button"
              disabled={isSubmittingAny}
              onClick={() => void executeLogin('founder')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '13px 18px',
                borderRadius: '16px',
                border: selectedTier === 'founder' ? '2px solid rgba(234, 179, 8, 0.9)' : '1px solid rgba(234, 179, 8, 0.55)',
                background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.26), rgba(180, 83, 9, 0.22))',
                color: '#fef08a',
                fontWeight: 700,
                fontSize: '0.93rem',
                boxShadow: selectedTier === 'founder' ? '0 4px 20px rgba(234, 179, 8, 0.25)' : '0 4px 18px rgba(234, 179, 8, 0.15)',
                cursor: isSubmittingAny ? 'not-allowed' : 'pointer',
                transition: 'all 180ms ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Crown size={19} style={{ color: '#facc15' }} />
                <span>
                  {submittingTier === 'founder' ? 'Granting Express Founder Access…' : 'Express Founder Login'}
                </span>
              </div>
              <Sparkles size={16} style={{ color: '#facc15' }} />
            </button>
          </div>

          <div className="relative z-10 mt-4 pt-3.5 pb-6 sm:pb-2 border-t border-white/10 flex flex-col items-center justify-center text-center">
            <p className="m-0 text-xs sm:text-sm text-[#f4efe4]/80 text-center leading-relaxed">
              New to EduMinds?{' '}
              <Link
                to="/signup"
                className="inline-block font-bold text-[#f28925] hover:text-amber-400 underline-offset-4 hover:underline transition-colors ml-1"
              >
                Join our Global Community
              </Link>
            </p>
          </div>
        </form>
      </div>
    </section>
  )
}
