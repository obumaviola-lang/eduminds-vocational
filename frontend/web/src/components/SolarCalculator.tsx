/**
 * SolarCalculator.tsx
 *
 * Bayelsa Solar Calculator — lets a student enter their daily energy load and
 * autonomy days, then calculates the solar panel capacity and battery bank
 * required using Bayelsa-specific peak sun hour data (3.6–5.5 h/day, Niger Delta).
 *
 * Optimised for low-bandwidth users in Bayelsa — no heavy libraries, pure
 * form-based interaction, lightweight API response.
 */

import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, BatteryCharging, Loader2, Sun, Zap } from 'lucide-react'

const BACKEND_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

interface SolarResult {
  id: number
  daily_kwh: number
  autonomy_days: number
  panel_watts: number
  panel_count: number
  battery_kwh: number
  battery_count: number
  peak_sun_hours: number
  ai_summary: string
  created_at: string
}

const APPLIANCE_PRESETS = [
  { label: 'Small home (lights + fan + phone)', kwh: 1.5 },
  { label: 'Medium home (+ TV + fridge)', kwh: 4.0 },
  { label: 'Workshop / barbershop', kwh: 6.0 },
  { label: 'Tailor shop (2 machines + iron)', kwh: 3.5 },
  { label: 'Custom', kwh: 0 },
]

export default function SolarCalculator() {
  const [dailyKwh, setDailyKwh] = useState('')
  const [autonomyDays, setAutonomyDays] = useState('1')
  const [preset, setPreset] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [result, setResult] = useState<SolarResult | null>(null)

  function handlePresetChange(e: ChangeEvent<HTMLSelectElement>) {
    const val = e.target.value
    setPreset(val)
    const found = APPLIANCE_PRESETS.find((p) => p.label === val)
    if (found && found.kwh > 0) {
      setDailyKwh(String(found.kwh))
    } else if (val === 'Custom') {
      setDailyKwh('')
    }
    setFieldError('')
    setSubmitError('')
    setResult(null)
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFieldError('')
    setSubmitError('')

    const kwh = parseFloat(dailyKwh)
    const days = parseFloat(autonomyDays)

    if (!dailyKwh || isNaN(kwh) || kwh <= 0) {
      setFieldError('Please enter a valid daily energy consumption greater than 0 kWh.')
      return
    }
    if (!autonomyDays || isNaN(days) || days <= 0) {
      setFieldError('Please enter a valid autonomy (number of cloudy days) greater than 0.')
      return
    }

    setIsSubmitting(true)

    try {
      const token = localStorage.getItem('access_token')
      const res = await axios.post<SolarResult>(
        `${BACKEND_URL}/api/v1/solar/calculate`,
        { daily_kwh: kwh, autonomy_days: days },
        {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          timeout: 15_000,
        },
      )
      setResult(res.data)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setSubmitError(
          err.response?.data?.detail ??
            'Calculation failed. Please check your connection and try again.',
        )
      } else if (err instanceof Error) {
        setSubmitError(err.message)
      } else {
        setSubmitError('An unexpected error occurred.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleReset() {
    setDailyKwh('')
    setAutonomyDays('1')
    setPreset('')
    setResult(null)
    setFieldError('')
    setSubmitError('')
  }

  const accentColour = '#f59e0b'   // amber — solar theme

  return (
    <section className="login-shell">
      <div
        style={{
          width: 'min(560px, 100%)',
          border: '1px solid rgba(244, 239, 228, 0.12)',
          borderRadius: '32px',
          background: 'rgba(8, 17, 24, 0.72)',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.28)',
          padding: 'clamp(24px, 5vw, 48px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '28px',
        }}
      >
        {/* ── Header ── */}
        <div>
          <p className="eyebrow">EduMinds · Solar Track</p>
          <h1
            style={{
              margin: '8px 0 10px',
              fontSize: 'clamp(1.4rem, 5vw, 2rem)',
              fontWeight: 800,
              lineHeight: 1.2,
              color: '#f4efe4',
            }}
          >
            Bayelsa{' '}
            <span
              style={{
                background: 'linear-gradient(90deg, #f59e0b, #ef4444)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Solar
            </span>{' '}
            Calculator ☀️
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(244,239,228,0.55)' }}>
            Enter your daily energy needs and get instant panel and battery sizing
            based on real Bayelsa peak sun hour data (Niger Delta, 4°N).
          </p>
        </div>

        {/* ── Results view ── */}
        {result ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Key metrics */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
              }}
            >
              {/* Panels */}
              <div
                style={{
                  padding: '20px',
                  borderRadius: '18px',
                  background: 'rgba(244,239,228,0.04)',
                  border: '1px solid rgba(245,158,11,0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <Sun size={22} style={{ color: accentColour }} />
                <p style={{ margin: 0, fontSize: 'clamp(1.6rem, 6vw, 2.2rem)', fontWeight: 900, color: accentColour, lineHeight: 1 }}>
                  {result.panel_count}
                </p>
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'rgba(244,239,228,0.55)' }}>
                  × 400 Wp Panel{result.panel_count !== 1 ? 's' : ''}
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'rgba(244,239,228,0.35)' }}>
                  {result.panel_watts} Wp total
                </p>
              </div>

              {/* Batteries */}
              <div
                style={{
                  padding: '20px',
                  borderRadius: '18px',
                  background: 'rgba(244,239,228,0.04)',
                  border: '1px solid rgba(99,102,241,0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <BatteryCharging size={22} style={{ color: '#6366f1' }} />
                <p style={{ margin: 0, fontSize: 'clamp(1.6rem, 6vw, 2.2rem)', fontWeight: 900, color: '#6366f1', lineHeight: 1 }}>
                  {result.battery_count}
                </p>
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'rgba(244,239,228,0.55)' }}>
                  × 2.4 kWh Battery Unit{result.battery_count !== 1 ? 's' : ''}
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'rgba(244,239,228,0.35)' }}>
                  {result.battery_kwh} kWh usable
                </p>
              </div>
            </div>

            {/* Sun hours badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                borderRadius: '14px',
                background: 'rgba(245,158,11,0.07)',
                border: '1px solid rgba(245,158,11,0.2)',
              }}
            >
              <Zap size={16} style={{ color: accentColour, flexShrink: 0 }} />
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(244,239,228,0.7)' }}>
                <strong style={{ color: '#f4efe4' }}>Peak sun hours used:</strong>{' '}
                {result.peak_sun_hours} h/day (Bayelsa this month)
              </p>
            </div>

            {/* AI Summary */}
            <p
              style={{
                margin: 0,
                fontSize: '0.875rem',
                color: '#f4efe4',
                lineHeight: 1.65,
                padding: '16px',
                borderRadius: '14px',
                background: 'rgba(244,239,228,0.04)',
                border: '1px solid rgba(244,239,228,0.1)',
              }}
            >
              {result.ai_summary}
            </p>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleReset}
                className="primary-button"
                style={{ flex: 1, minWidth: '140px' }}
              >
                <Sun size={16} />
                <span>New Calculation</span>
              </button>
              <Link
                to="/dashboard"
                className="ghost-button"
                style={{ flex: 1, minWidth: '140px', textDecoration: 'none', display: 'inline-flex' }}
              >
                <ArrowLeft size={16} />
                <span>Dashboard</span>
              </Link>
            </div>
          </div>
        ) : (
          /* ── Input form ── */
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Appliance preset */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244,239,228,0.55)',
                }}
              >
                Quick Preset (optional)
              </span>
              <select
                value={preset}
                onChange={handlePresetChange}
                style={{
                  background: 'rgba(244,239,228,0.06)',
                  border: '1px solid rgba(244,239,228,0.18)',
                  borderRadius: '12px',
                  color: '#f4efe4',
                  fontSize: '0.9rem',
                  padding: '12px 14px',
                  outline: 'none',
                  minHeight: '48px',
                }}
              >
                <option value="" disabled>Select a preset…</option>
                {APPLIANCE_PRESETS.map((p) => (
                  <option key={p.label} value={p.label}>{p.label}</option>
                ))}
              </select>
            </label>

            {/* Daily kWh */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244,239,228,0.55)',
                }}
              >
                Daily Energy Consumption (kWh)
              </span>
              <input
                type="number"
                min="0.1"
                step="0.1"
                placeholder="e.g. 3.5"
                value={dailyKwh}
                onChange={(e) => {
                  setDailyKwh(e.target.value)
                  setFieldError('')
                  setResult(null)
                }}
                style={{
                  background: 'rgba(244,239,228,0.06)',
                  border: '1px solid rgba(244,239,228,0.18)',
                  borderRadius: '12px',
                  color: '#f4efe4',
                  fontSize: '0.9rem',
                  padding: '12px 14px',
                  outline: 'none',
                  minHeight: '48px',
                }}
                required
              />
            </label>

            {/* Autonomy days */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244,239,228,0.55)',
                }}
              >
                Autonomy (cloudy days battery must cover)
              </span>
              <input
                type="number"
                min="0.5"
                max="7"
                step="0.5"
                placeholder="e.g. 1"
                value={autonomyDays}
                onChange={(e) => {
                  setAutonomyDays(e.target.value)
                  setFieldError('')
                  setResult(null)
                }}
                style={{
                  background: 'rgba(244,239,228,0.06)',
                  border: '1px solid rgba(244,239,228,0.18)',
                  borderRadius: '12px',
                  color: '#f4efe4',
                  fontSize: '0.9rem',
                  padding: '12px 14px',
                  outline: 'none',
                  minHeight: '48px',
                }}
                required
              />
            </label>

            {fieldError && (
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#fca5a5' }}>{fieldError}</p>
            )}
            {submitError && (
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#fca5a5' }}>{submitError}</p>
            )}

            {/* Bayelsa context note */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid rgba(245,158,11,0.25)',
                background: 'rgba(245,158,11,0.07)',
              }}
            >
              <span style={{ fontSize: '1.1rem', lineHeight: 1, flexShrink: 0 }}>☀️</span>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.55 }}>
                <strong style={{ color: '#f4efe4' }}>Bayelsa Data:</strong> This calculator uses
                monthly average peak sun hours for Yenagoa (3.6–5.5 h/day) sourced from NASA
                POWER data for the Niger Delta. Results are sized for a 48 V system with 80 %
                system efficiency.
              </p>
            </div>

            <button
              className="primary-button"
              type="submit"
              disabled={!dailyKwh || isSubmitting}
              style={{ marginTop: '4px' }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="spin" />
                  <span>Calculating…</span>
                </>
              ) : (
                <>
                  <Sun size={18} />
                  <span>Calculate Solar Requirements</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Back link always visible */}
        {!result && (
          <Link
            to="/dashboard"
            className="ghost-button"
            style={{ display: 'inline-flex', textDecoration: 'none', width: 'fit-content' }}
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </Link>
        )}
      </div>
    </section>
  )
}
