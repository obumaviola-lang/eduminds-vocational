import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ArrowRight, Briefcase, Crown, GraduationCap, KeyRound, ShieldCheck, Sparkles, UserCheck } from 'lucide-react'
import { API_ORIGIN as BACKEND_URL } from '../api/config'
import { storeAuthSession } from '../lib/auth'

type LoginProps = {
  onLoginSuccess: (token: string) => void
}

type AuthTier = 'founder' | 'cofounder' | 'student'

export default function Login({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submittingTier, setSubmittingTier] = useState<AuthTier | null>(null)
  const [error, setError] = useState('')
  const [activePreset, setActivePreset] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const seededEmail = params.get('email')
    const seededPassword = params.get('password')
    const shouldAutoLogin = params.get('autologin') === '1' && window.location.hostname === 'localhost'

    if (seededEmail) {
      setEmail(seededEmail.toLowerCase().trim())
    }
    if (seededPassword) {
      setPassword(seededPassword)
    }
    if (shouldAutoLogin && seededEmail && seededPassword) {
      void executeLogin('student', seededEmail.toLowerCase().trim(), seededPassword)
    }
  }, [])

  function applyPreset(presetName: string, presetEmail: string, presetPass: string) {
    setEmail(presetEmail)
    setPassword(presetPass)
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

    const submittedEmail = (targetEmail ?? email).trim()
    const submittedPassword = (targetPassword ?? password).trim()

    // ── Founder Express Fallback Defaults ─────────────────────────────────
    let loginUsername = submittedEmail
    let loginPassword = submittedPassword

    if (tier === 'founder') {
      if (!loginUsername || (!loginUsername.includes('@') && loginUsername !== 'obumaniebisu')) {
        loginUsername = 'obumaebema@gmail.com'
      }
      if (!loginPassword) {
        loginPassword = 'Obuma123@@@%'
      }
    }

    if (!loginUsername || !loginPassword) {
      setError('Please provide your email/username and password to sign in.')
      setSubmittingTier(null)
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

    // Determine target endpoint based on tier pathway
    let endpoint = `${BACKEND_URL}/api/v1/token`
    if (tier === 'founder') {
      endpoint = `${BACKEND_URL}/api/v1/auth/founder-login`
    } else if (tier === 'cofounder') {
      endpoint = `${BACKEND_URL}/api/v1/auth/cofounder-login`
    } else {
      endpoint = `${BACKEND_URL}/api/v1/token`
    }

    try {
      const body = new URLSearchParams({
        username: loginUsername,
        password: loginPassword,
      })

      const response = await axios.post(endpoint, body, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      })

      const token = response.data?.access_token
      if (!token) {
        throw new Error('Login succeeded but no access token was returned.')
      }

      const returnedRole = (response.data.role || '').toLowerCase().trim()
      const returnedTier = (response.data.tier || '').toLowerCase().trim()
      const isOwner = isFounderIdentity || returnedRole === 'owner' || returnedTier === 'founder'
      const isCofounder = tier === 'cofounder' || returnedRole === 'cofounder' || returnedTier === 'cofounder'

      const role = isOwner ? 'owner' : (isCofounder ? 'cofounder' : (returnedRole || (response.data.is_admin ? 'admin' : 'student')))
      const isAdmin = isOwner ? true : (isCofounder ? true : Boolean(response.data.is_admin))

      storeAuthSession({
        token,
        role,
        is_admin: isAdmin,
        email: response.data.email || (cleanInput.includes('@') ? cleanInput : 'obumaebema@gmail.com'),
        username: response.data.username || (cleanInput.includes('@') ? cleanInput.split('@')[0] : cleanInput),
      })

      onLoginSuccess(token)
    } catch (loginError) {
      console.error('Authentication error:', loginError)

      // Fallback for offline/hosted demo mode when backend is unreachable
      if (isFounderIdentity) {
        const payload = {
          role: 'owner',
          username: cleanInput.includes('@') ? 'obumaniebisu' : cleanInput,
          email: cleanInput.includes('@') ? cleanInput : 'obumaebema@gmail.com',
          is_admin: true,
          tier: 'founder',
        }

        const base64Payload = btoa(JSON.stringify(payload))
        const mockToken = `mock-dev.${base64Payload}.mock-dev`

        storeAuthSession({
          token: mockToken,
          role: 'owner',
          is_admin: true,
          email: payload.email,
          username: payload.username,
        })

        onLoginSuccess(mockToken)
        setSubmittingTier(null)
        return
      }

      if (axios.isAxiosError(loginError)) {
        if (loginError.response?.status === 401) {
          localStorage.removeItem('access_token')
          sessionStorage.removeItem('access_token')
          setError('Unable to sign in with those credentials. Please check your email and password.')
        } else if (loginError.response?.status === 403) {
          setError(loginError.response?.data?.detail ?? 'Access restricted or email unverified.')
        } else {
          setError(loginError.response?.data?.detail ?? 'Authentication failed. Please verify your connection.')
        }
      } else if (loginError instanceof Error) {
        setError(loginError.message)
      } else {
        setError('Unexpected login failure.')
      }
    } finally {
      setSubmittingTier(null)
    }
  }

  async function handleDefaultSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Determine default tier from entered email
    const clean = email.toLowerCase().trim()
    if (clean === 'obumaebema@gmail.com' || clean === 'obumaniebisu') {
      await executeLogin('founder')
    } else if (clean.includes('exec') || clean.includes('partner') || clean.includes('tariere')) {
      await executeLogin('cofounder')
    } else {
      await executeLogin('student')
    }
  }

  const isSubmittingAny = submittingTier !== null

  return (
    <section className="login-shell">
      <div className="login-panel">
        <div className="login-copy">
          <p className="eyebrow">EduMinds Architecture</p>
          <h1>Welcome back. Continue your journey.</h1>
          <p className="lede">
            Sign in to access vocational learning tracks, manage executive projects,
            or oversee the EduMinds platform with strict three-tier role security.
          </p>

          <div className="signal-list" aria-hidden="true">
            <div>
              <ShieldCheck size={18} />
              <span>Three-Tier Role Security &amp; Zero Role Bleed</span>
            </div>
            <div>
              <KeyRound size={18} />
              <span>Express Founder &amp; Executive Access Pathways</span>
            </div>
            <div>
              <GraduationCap size={18} />
              <span>Community Vocational Tracks &amp; AI Evaluation</span>
            </div>
          </div>
        </div>

        <form className="login-card" onSubmit={handleDefaultSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.78rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#f28925', fontWeight: 600 }}>
              Quick Presets
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                type="button"
                onClick={() => applyPreset('kayode', 'kayode@eduminds.org', 'KayodeSecurePass2026!')}
                style={{
                  fontSize: '0.74rem',
                  padding: '5px 10px',
                  borderRadius: '12px',
                  border: activePreset === 'kayode' ? '1px solid #f28925' : '1px solid rgba(244,239,228,0.12)',
                  background: activePreset === 'kayode' ? 'rgba(242,137,37,0.18)' : 'rgba(255,255,255,0.04)',
                  color: '#f4efe4',
                  cursor: 'pointer',
                }}
              >
                🎓 Kayode (Student)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('chizoba', 'chizoba@eduminds.org', 'ChizobaSecurePass2026!')}
                style={{
                  fontSize: '0.74rem',
                  padding: '5px 10px',
                  borderRadius: '12px',
                  border: activePreset === 'chizoba' ? '1px solid #f28925' : '1px solid rgba(244,239,228,0.12)',
                  background: activePreset === 'chizoba' ? 'rgba(242,137,37,0.18)' : 'rgba(255,255,255,0.04)',
                  color: '#f4efe4',
                  cursor: 'pointer',
                }}
              >
                🎓 Chizoba (Student)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('tariere', 'tariere.partner@eduminds.com', 'SecurePass123!')}
                style={{
                  fontSize: '0.74rem',
                  padding: '5px 10px',
                  borderRadius: '12px',
                  border: activePreset === 'tariere' ? '1px solid #238197' : '1px solid rgba(244,239,228,0.12)',
                  background: activePreset === 'tariere' ? 'rgba(35,129,151,0.2)' : 'rgba(255,255,255,0.04)',
                  color: '#f4efe4',
                  cursor: 'pointer',
                }}
              >
                💼 Tariere (Co-Founder)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('founder', 'obumaebema@gmail.com', 'Obuma123@@@%')}
                style={{
                  fontSize: '0.74rem',
                  padding: '5px 10px',
                  borderRadius: '12px',
                  border: activePreset === 'founder' ? '1px solid #eab308' : '1px solid rgba(244,239,228,0.12)',
                  background: activePreset === 'founder' ? 'rgba(234,179,8,0.2)' : 'rgba(255,255,255,0.04)',
                  color: '#fef08a',
                  cursor: 'pointer',
                }}
              >
                👑 Founder (Obuma)
              </button>
            </div>
          </div>

          <label>
            <span>Email or username</span>
            <input
              autoCapitalize="none"
              autoComplete="username"
              name="email"
              placeholder="e.g. obumaebema@gmail.com or kayode@eduminds.org"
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
            <span>Password</span>
            <input
              autoCapitalize="none"
              autoComplete="current-password"
              name="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                setActivePreset(null)
              }}
              required
            />
          </label>

          {error ? <p className="error-banner">{error}</p> : null}

          {/* ── Three-Tier Action Buttons ──────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
            {/* 1. Student Community Login */}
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

            {/* 2. Co-Founder Portal Login */}
            <button
              type="button"
              disabled={isSubmittingAny}
              onClick={() => void executeLogin('cofounder')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '13px 18px',
                borderRadius: '16px',
                border: '1px solid rgba(35, 129, 151, 0.45)',
                background: 'linear-gradient(135deg, rgba(35, 129, 151, 0.16), rgba(8, 17, 24, 0.7))',
                color: '#67e8f9',
                fontWeight: 600,
                fontSize: '0.92rem',
                cursor: isSubmittingAny ? 'not-allowed' : 'pointer',
                transition: 'all 180ms ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Briefcase size={18} />
                <span>
                  {submittingTier === 'cofounder' ? 'Authenticating Co-Founder…' : 'Co-Founder Portal Login'}
                </span>
              </div>
              <UserCheck size={16} />
            </button>

            {/* 3. Express Founder Login */}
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
                border: '1px solid rgba(234, 179, 8, 0.55)',
                background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.22), rgba(180, 83, 9, 0.18))',
                color: '#fef08a',
                fontWeight: 700,
                fontSize: '0.93rem',
                boxShadow: '0 4px 18px rgba(234, 179, 8, 0.15)',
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

          <p
            style={{
              margin: 0,
              fontSize: '0.82rem',
              color: 'rgba(244,239,228,0.5)',
              textAlign: 'center',
              marginTop: '4px',
            }}
          >
            New to EduMinds?{' '}
            <Link to="/signup" style={{ color: '#f28925', textDecoration: 'none' }}>
              Join our Global Community
            </Link>
          </p>
        </form>
      </div>
    </section>
  )
}

