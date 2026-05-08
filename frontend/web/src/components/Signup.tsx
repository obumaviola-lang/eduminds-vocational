import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, ArrowRight, UserPlus } from 'lucide-react'

const BACKEND_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

export default function Signup() {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)

    try {
      await axios.post(`${BACKEND_URL}/api/v1/register`, { username, email, password })

      // Auto-login after successful registration
      const loginBody = new URLSearchParams({ username: email, password })
      const loginResponse = await axios.post(`${BACKEND_URL}/api/v1/login`, loginBody, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      const token = loginResponse.data?.access_token
      if (token) {
        localStorage.setItem('access_token', token)
      }

      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 1500)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail ?? 'Unable to create account. Check your connection or try a different email.')
      } else if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('An unexpected error occurred.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="login-shell">
      <div className="login-panel">
        {/* Left copy panel */}
        <div className="login-copy">
          <p className="eyebrow">EduMinds Platform</p>
          <h1>Start your vocational journey.</h1>
          <p className="lede">
            Join learners worldwide building real skills through
            expert-led video courses, hands-on practice, and instant AI feedback.
          </p>

          {/* Feature highlights */}
          <div className="signal-list" aria-hidden="true" style={{ marginTop: '32px' }}>
            <div>
              <span style={{ fontSize: '1.2rem' }}>📺</span>
              <span>Watch expert-led vocational videos</span>
            </div>
            <div>
              <span style={{ fontSize: '1.2rem' }}>📸</span>
              <span>Record your practical sessions</span>
            </div>
            <div>
              <span style={{ fontSize: '1.2rem' }}>🤖</span>
              <span>Receive instant AI feedback &amp; grades</span>
            </div>
          </div>

          <Link
            to="/"
            className="ghost-button"
            style={{ display: 'inline-flex', marginTop: '32px', textDecoration: 'none' }}
          >
            <ArrowLeft size={16} />
            <span>Back to sign in</span>
          </Link>
        </div>

        {/* Right form panel */}
        <form className="login-card" onSubmit={handleSubmit}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <UserPlus size={20} style={{ color: '#f28925' }} />
            <span style={{ fontWeight: 700, fontSize: '1.1rem', color: '#f4efe4' }}>
              Create your account
            </span>
          </div>

          <label>
            <span>Username</span>
            <input
              autoComplete="username"
              name="username"
              placeholder="e.g. global_builder"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>

          <label>
            <span>Email address</span>
            <input
              autoComplete="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            <span>Password</span>
            <input
              autoComplete="new-password"
              name="password"
              type="password"
              placeholder="Choose a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </label>

          <label>
            <span>Confirm password</span>
            <input
              autoComplete="new-password"
              name="confirmPassword"
              type="password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </label>

          {error ? <p className="error-banner">{error}</p> : null}

          {success ? (
            <p
              style={{
                margin: 0,
                padding: '12px 14px',
                borderRadius: '14px',
                background: 'rgba(34, 197, 94, 0.16)',
                color: '#86efac',
              }}
            >
              Account created! Taking you to your dashboard…
            </p>
          ) : null}

          <button className="primary-button" type="submit" disabled={isSubmitting || success}>
            <span>{isSubmitting ? 'Creating account…' : 'Create account'}</span>
            <ArrowRight size={18} />
          </button>

          <p
            style={{
              margin: 0,
              fontSize: '0.82rem',
              color: 'rgba(244,239,228,0.5)',
              textAlign: 'center',
            }}
          >
            Already have an account?{' '}
            <Link to="/" style={{ color: '#f28925', textDecoration: 'none' }}>
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </section>
  )
}
