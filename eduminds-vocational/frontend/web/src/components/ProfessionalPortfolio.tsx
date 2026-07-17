/**
 * ProfessionalPortfolio.tsx
 *
 * One-Click Portfolio — public-facing page that aggregates a student's best
 * AI-graded practicals and lets them download a PDF mastery certificate.
 *
 * Routes:
 *   /portfolio/me         (authenticated — current user's own portfolio)
 *   /portfolio/:userId    (public — any student's portfolio by ID)
 */

import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, Award, Download, Loader2, Star } from 'lucide-react'
import { getStoredToken } from '../lib/auth'
import { API_ORIGIN as BACKEND_URL } from '../api/config'

interface PortfolioEntry {
  skill_id: number
  skill_name: string
  top_score: number
  graded_at: string | null
}

interface Portfolio {
  user_id: number
  username: string
  entries: PortfolioEntry[]
  mastery_level: string
}

const MASTERY_COLOUR: Record<string, string> = {
  Master:     '#f28925',
  Proficient: '#22d3ee',
  Developing: '#6366f1',
  Beginner:   '#94a3b8',
}

const SKILL_ACCENT: Record<string, string> = {
  Barbing:   '#6366f1',
  Catering:  '#f28925',
  Tailoring: '#10b981',
}

function accentFor(skill: string): string {
  return SKILL_ACCENT[skill] ?? '#22d3ee'
}

function ScoreBar({ score }: { score: number }) {
  const pct = Math.round((score / 10) * 100)
  const colour = score >= 8 ? '#86efac' : score >= 5 ? '#fbbf24' : '#fca5a5'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <div
        style={{
          flex: 1,
          height: '6px',
          borderRadius: '3px',
          background: 'rgba(244,239,228,0.1)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: colour,
            borderRadius: '3px',
            transition: 'width 0.6s ease',
          }}
        />
      </div>
      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: colour, minWidth: '36px', textAlign: 'right' }}>
        {score.toFixed(1)}/10
      </span>
    </div>
  )
}

export default function ProfessionalPortfolio() {
  const navigate = useNavigate()
  const token = localStorage.getItem('access_token')

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true, state: { message: 'Please sign up or log in to access personalized AI grading and progress tracking.' } })
    }
  }, [token, navigate])
  const { userId } = useParams<{ userId: string }>()
  const isMe = userId === 'me'

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState('')
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  useEffect(() => {
    const token = getStoredToken()
    const profileUrl = isMe
      ? `${BACKEND_URL}/api/v1/portfolio/me`
      : `${BACKEND_URL}/api/v1/portfolio/${userId}`

    axios
      .get<Portfolio>(profileUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 15_000,
      })
      .then((res) => setPortfolio(res.data))
      .catch(() => setError('Could not load portfolio. Please check your connection.'))
      .finally(() => setLoading(false))
  }, [userId, isMe])

  async function handleDownloadCertificate() {
    const token = getStoredToken()
    if (!token) {
      setDownloadError('Please log in to download your certificate.')
      return
    }

    setDownloading(true)
    setDownloadError('')

    try {
      const res = await axios.get(`${BACKEND_URL}/api/v1/portfolio/me/certificate`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
        timeout: 30_000,
      })

      const blob = new Blob([res.data as BlobPart], { type: 'application/pdf' })
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `eduminds_certificate_${portfolio?.username ?? 'me'}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      setDownloadError('Certificate download failed. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  const masteryColour = portfolio ? (MASTERY_COLOUR[portfolio.mastery_level] ?? '#94a3b8') : '#94a3b8'

  return (
    <section className="login-shell">
      <div
        style={{
          width: 'min(680px, 100%)',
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
        {/* Header */}
        <div>
          <p className="eyebrow">EduMinds · Professional Portfolio</p>
          <h1
            style={{
              margin: '8px 0 10px',
              fontSize: 'clamp(1.5rem, 4vw, 2rem)',
              fontWeight: 800,
              lineHeight: 1.2,
              color: '#f4efe4',
            }}
          >
            Mastery{' '}
            <span
              style={{
                background: 'linear-gradient(90deg, #f28925, #22d3ee)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Portfolio
            </span>
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(244,239,228,0.55)' }}>
            A verified record of your highest AI-graded practicals.
          </p>
        </div>

        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'rgba(244,239,228,0.55)' }}>
            <Loader2 size={18} className="spin" />
            <span>Loading portfolio…</span>
          </div>
        )}

        {error && (
          <p style={{ margin: 0, fontSize: '0.875rem', color: '#fca5a5' }}>{error}</p>
        )}

        {portfolio && (
          <>
            {/* Student info + mastery badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '20px',
                borderRadius: '20px',
                border: `1px solid ${masteryColour}33`,
                background: `${masteryColour}0d`,
              }}
            >
              <Award size={36} style={{ color: masteryColour, flexShrink: 0 }} />
              <div>
                <p style={{ margin: '0 0 4px', fontSize: '1.1rem', fontWeight: 800, color: '#f4efe4' }}>
                  {portfolio.username}
                </p>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '2px 10px',
                    borderRadius: '8px',
                    background: `${masteryColour}22`,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: masteryColour,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  {portfolio.mastery_level}
                </span>
              </div>
            </div>

            {/* Skill cards */}
            {portfolio.entries.length === 0 ? (
              <div
                style={{
                  padding: '32px',
                  borderRadius: '20px',
                  border: '1px solid rgba(244,239,228,0.1)',
                  background: 'rgba(244,239,228,0.03)',
                  textAlign: 'center',
                }}
              >
                <Star size={40} style={{ color: 'rgba(244,239,228,0.2)', margin: '0 auto 12px' }} />
                <p style={{ margin: 0, color: 'rgba(244,239,228,0.5)', fontSize: '0.9rem' }}>
                  No graded practicals yet. Complete a skill assessment to populate your portfolio.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: 'rgba(244,239,228,0.45)',
                  }}
                >
                  Top Skills ({portfolio.entries.length})
                </p>
                {portfolio.entries.map((entry) => (
                  <div
                    key={entry.skill_id}
                    style={{
                      padding: '16px 20px',
                      borderRadius: '16px',
                      border: `1px solid ${accentFor(entry.skill_name)}33`,
                      background: `${accentFor(entry.skill_name)}09`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <p style={{ margin: 0, fontWeight: 700, color: '#f4efe4', fontSize: '0.95rem' }}>
                        {entry.skill_name}
                      </p>
                      {entry.graded_at && (
                        <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.35)' }}>
                          {new Date(entry.graded_at).toLocaleDateString('en-GB', {
                            day: 'numeric', month: 'short', year: 'numeric',
                          })}
                        </span>
                      )}
                    </div>
                    <ScoreBar score={entry.top_score} />
                  </div>
                ))}
              </div>
            )}

            {/* Download certificate — only shown for /me */}
            {isMe && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {downloadError && (
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#fca5a5' }}>{downloadError}</p>
                )}
                <button
                  type="button"
                  onClick={() => { void handleDownloadCertificate() }}
                  className="primary-button"
                  disabled={downloading || portfolio.entries.length === 0}
                  style={{ alignSelf: 'flex-start' }}
                >
                  {downloading ? (
                    <>
                      <Loader2 size={16} className="spin" />
                      <span>Generating PDF…</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      <span>Download PDF Certificate</span>
                    </>
                  )}
                </button>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'rgba(244,239,228,0.35)' }}>
                  Your certificate includes an AI-verified mastery score and a QR code for credential verification.
                </p>
              </div>
            )}
          </>
        )}

        <Link
          to="/dashboard"
          className="ghost-button"
          style={{ display: 'inline-flex', textDecoration: 'none', width: 'fit-content' }}
        >
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    </section>
  )
}
