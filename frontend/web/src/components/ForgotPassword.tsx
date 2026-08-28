import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, ArrowRight, KeyRound, Loader2, Mail, CheckCircle2, ShieldAlert } from 'lucide-react'
import { API_ORIGIN as BACKEND_URL } from '../api/config'

export default function ForgotPassword() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [successToken, setSuccessToken] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccessToken(null)
    setSuccessMessage('')

    const cleanEmail = email.toLowerCase().trim()
    if (!cleanEmail) {
      setError('Please enter your registered email address.')
      return
    }

    setIsSubmitting(true)
    setStatusMessage('Generating secure reset link…')

    try {
      // Primary and layered fallback endpoints
      let responseData: { message?: string; reset_token?: string } | null = null

      const endpoints = [
        `${BACKEND_URL}/api/v1/auth/forgot-password`,
        `${BACKEND_URL}/api/v1/forgot-password`,
        `${BACKEND_URL}/forgot-password`,
      ]

      let lastError: unknown = null
      for (const endpoint of endpoints) {
        try {
          const res = await axios.post(
            endpoint,
            { email: cleanEmail },
            { timeout: 15000, headers: { 'Content-Type': 'application/json' } }
          )
          responseData = res.data
          break
        } catch (err) {
          lastError = err
          if (axios.isAxiosError(err) && err.response?.status === 404) {
            // User not found
            break
          }
        }
      }

      if (!responseData && lastError) {
        throw lastError
      }

      const msg = responseData?.message || 'Password reset link has been dispatched to your email address.'
      const token = responseData?.reset_token || null

      setSuccessMessage(msg)
      setSuccessToken(token)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 404) {
          setError('No account found with this email address. Please verify your email or create a new account.')
        } else {
          setError(
            err.response?.data?.detail ||
              'Unable to send password reset email at this time. Please try again or check your network connection.'
          )
        }
      } else {
        setError('An unexpected error occurred. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
      setStatusMessage('')
    }
  }

  return (
    <section className="login-wrapper">
      <div className="login-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <Link
            to="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: 'rgba(244,239,228,0.7)',
              fontSize: '0.85rem',
              textDecoration: 'none',
              transition: 'color 150ms',
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Sign In</span>
          </Link>
          <span style={{ fontSize: '0.75rem', color: '#f59e0b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Account Security
          </span>
        </div>

        <div className="login-header">
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.15))',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 12px',
              color: '#fbbf24',
            }}
          >
            <KeyRound size={24} />
          </div>
          <h1>Forgot Password</h1>
          <p>Enter your registered EduMinds email address to receive a secure, 1-hour password reset link.</p>
        </div>

        {successMessage ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '12px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '14px 16px',
                borderRadius: '16px',
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                color: '#6ee7b7',
                fontSize: '0.88rem',
                lineHeight: 1.5,
              }}
            >
              <CheckCircle2 size={20} style={{ color: '#34d399', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ display: 'block', color: '#a7f3d0', marginBottom: '4px' }}>
                  Reset Link Dispatched!
                </strong>
                <span>{successMessage}</span>
              </div>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={() => {
                if (successToken) {
                  navigate(`/reset-password?token=${encodeURIComponent(successToken)}`)
                } else {
                  navigate('/reset-password')
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '14px 18px',
                borderRadius: '16px',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              <span>Continue to Set New Password</span>
              <ArrowRight size={17} />
            </button>

            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'rgba(244,239,228,0.5)', margin: 0 }}>
              Did not receive the email? Check your spam folder or{' '}
              <button
                type="button"
                onClick={() => setSuccessMessage('')}
                style={{ background: 'none', border: 'none', color: '#f28925', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
              >
                try again
              </button>
              .
            </p>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <label>
              <span>Registered Email Address</span>
              <div style={{ position: 'relative' }}>
                <input
                  autoCapitalize="none"
                  autoComplete="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  spellCheck="false"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{ paddingLeft: '38px' }}
                />
                <Mail
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'rgba(244,239,228,0.4)',
                  }}
                />
              </div>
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

            {error ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'rgba(244, 63, 94, 0.15)',
                  border: '1px solid rgba(244, 63, 94, 0.35)',
                  color: '#fda4af',
                  fontSize: '0.82rem',
                }}
              >
                <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{error}</span>
              </div>
            ) : null}

            <button
              className="primary-button"
              type="submit"
              disabled={isSubmitting}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '14px 18px',
                borderRadius: '16px',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                marginTop: '6px',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                {isSubmitting ? 'Sending Reset Instructions…' : 'Send Password Reset Link'}
              </span>
              <ArrowRight size={17} />
            </button>

            <p
              style={{
                margin: 0,
                fontSize: '0.82rem',
                color: 'rgba(244,239,228,0.5)',
                textAlign: 'center',
                marginTop: '8px',
              }}
            >
              Remember your password?{' '}
              <Link to="/login" style={{ color: '#f28925', textDecoration: 'none', fontWeight: 500 }}>
                Sign in here
              </Link>
            </p>
          </form>
        )}
      </div>
    </section>
  )
}
