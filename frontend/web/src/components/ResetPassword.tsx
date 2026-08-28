import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, ShieldAlert, ShieldCheck } from 'lucide-react'
import { API_ORIGIN as BACKEND_URL } from '../api/config'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [token, setToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const urlToken = searchParams.get('token')
    if (urlToken) {
      setToken(urlToken.trim())
    }
  }, [searchParams])

  // Password validation checks
  const hasMinLength = newPassword.length >= 6
  const hasUpper = /[A-Z]/.test(newPassword)
  const hasNumber = /[0-9]/.test(newPassword)
  const passwordsMatch = newPassword && newPassword === confirmPassword

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const cleanToken = token.trim()
    const cleanPassword = newPassword.trim()
    const cleanConfirm = confirmPassword.trim()

    if (!cleanToken) {
      setError('Please provide the password reset token from your email.')
      return
    }

    if (!cleanPassword) {
      setError('Please choose a new password.')
      return
    }

    if (cleanPassword.length < 6) {
      setError('New password must be at least 6 characters in length.')
      return
    }

    if (cleanPassword !== cleanConfirm) {
      setError('Passwords do not match. Please re-enter your new password.')
      return
    }

    setIsSubmitting(true)
    setStatusMessage('Securing and updating your password…')

    try {
      const endpoints = [
        `${BACKEND_URL}/api/v1/auth/reset-password`,
        `${BACKEND_URL}/api/v1/reset-password`,
        `${BACKEND_URL}/reset-password`,
      ]

      let successResponse: { message?: string } | null = null
      let lastError: unknown = null

      for (const endpoint of endpoints) {
        try {
          const res = await axios.post(
            endpoint,
            { token: cleanToken, new_password: cleanPassword },
            { timeout: 15000, headers: { 'Content-Type': 'application/json' } }
          )
          successResponse = res.data
          break
        } catch (err) {
          lastError = err
          if (axios.isAxiosError(err) && (err.response?.status === 400 || err.response?.status === 404)) {
            break
          }
        }
      }

      if (!successResponse && lastError) {
        throw lastError
      }

      setSuccess(true)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
            'Password reset token is invalid, expired, or has already been used. Please request a new link.'
        )
      } else {
        setError('An unexpected error occurred while resetting your password. Please try again.')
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
          <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Password Reset
          </span>
        </div>

        <div className="login-header">
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(5, 150, 105, 0.15))',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 12px',
              color: '#34d399',
            }}
          >
            <Lock size={24} />
          </div>
          <h1>Set New Password</h1>
          <p>Create a secure new password for your EduMinds vocational learning account.</p>
        </div>

        {success ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '12px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '16px',
                borderRadius: '16px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#6ee7b7',
                fontSize: '0.9rem',
                lineHeight: 1.5,
              }}
            >
              <CheckCircle2 size={24} style={{ color: '#34d399', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ display: 'block', color: '#a7f3d0', marginBottom: '4px', fontSize: '0.98rem' }}>
                  Password Reset Successfully!
                </strong>
                <span>Your account credentials have been securely updated. You can now sign in with your new password.</span>
              </div>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={() => navigate('/login')}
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
              <span>Sign In with New Password</span>
              <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {/* Token field (always editable or pre-filled from URL) */}
            <label>
              <span>Reset Token</span>
              <div style={{ position: 'relative' }}>
                <input
                  name="token"
                  type="text"
                  placeholder="Paste your 1-hour reset token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                  style={{ paddingLeft: '38px', fontFamily: 'monospace', fontSize: '0.8rem' }}
                />
                <KeyRound
                  size={15}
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

            {/* New Password */}
            <label>
              <span>New Password</span>
              <div style={{ position: 'relative' }}>
                <input
                  autoCapitalize="none"
                  autoComplete="new-password"
                  name="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Choose a strong new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  style={{ paddingRight: '38px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'rgba(244,239,228,0.5)',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {/* Confirm Password */}
            <label>
              <span>Confirm New Password</span>
              <div style={{ position: 'relative' }}>
                <input
                  autoCapitalize="none"
                  autoComplete="new-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  style={{ paddingRight: '38px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'rgba(244,239,228,0.5)',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {/* Password strength tips */}
            {newPassword && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px',
                  padding: '8px 12px',
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  fontSize: '0.75rem',
                }}
              >
                <span style={{ color: hasMinLength ? '#34d399' : 'rgba(244,239,228,0.4)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {hasMinLength ? <CheckCircle2 size={12} /> : '○'} Min 6 chars
                </span>
                <span style={{ color: hasUpper ? '#34d399' : 'rgba(244,239,228,0.4)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {hasUpper ? <CheckCircle2 size={12} /> : '○'} Uppercase letter
                </span>
                <span style={{ color: hasNumber ? '#34d399' : 'rgba(244,239,228,0.4)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {hasNumber ? <CheckCircle2 size={12} /> : '○'} Number
                </span>
                {confirmPassword && (
                  <span style={{ color: passwordsMatch ? '#34d399' : '#f43f5e', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {passwordsMatch ? <CheckCircle2 size={12} /> : '✕'} Passwords match
                  </span>
                )}
              </div>
            )}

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
                marginTop: '4px',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                {isSubmitting ? 'Updating Password…' : 'Save & Update Password'}
              </span>
              <ShieldCheck size={17} />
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
              Need a new reset token?{' '}
              <Link to="/forgot-password" style={{ color: '#f28925', textDecoration: 'none', fontWeight: 500 }}>
                Request another link
              </Link>
            </p>
          </form>
        )}
      </div>
    </section>
  )
}
