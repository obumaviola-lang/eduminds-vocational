/**
 * StudentProgress.tsx
 *
 * Visual Analytics Dashboard — displays a student's AI score history using
 * pure SVG (no extra library), keeping the page fast on Bayelsa low-bandwidth
 * connections.
 *
 * Two visualisations:
 *  1. Radar Chart  — latest score per skill (Barbing, Catering, Tailoring, …)
 *  2. Line Graph   — score progression over time, colour-coded per skill
 */

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, Loader2, TrendingUp } from 'lucide-react'
import { API_ORIGIN as BACKEND_URL } from '../api/config'

interface DataPoint {
  skill: string
  score: number
  graded_at: string
  source: string
}

const SKILL_COLOURS: Record<string, string> = {
  Barbing: '#6366f1',
  Catering: '#f28925',
  Tailoring: '#10b981',
  Hairdressing: '#ec4899',
  'Hairdressing & Braiding': '#ec4899',
  Solar: '#eab308',
  'Solar Power Installation': '#eab308',
  'Solar Installation & Maintenance': '#eab308',
  Welding: '#f43f5e',
  Marine: '#06b6d4',
  Aquaculture: '#14b8a6',
  'Practical Project': '#8b5cf6',
}

function colourFor(skill: string): string {
  for (const [key, val] of Object.entries(SKILL_COLOURS)) {
    if (skill.toLowerCase().includes(key.toLowerCase())) {
      return val
    }
  }
  return SKILL_COLOURS[skill] ?? '#22d3ee'
}

// ── Radar Chart ──────────────────────────────────────────────────────────────

function RadarChart({ latestScores }: { latestScores: Record<string, number> }) {
  const skills   = Object.keys(latestScores)
  const n        = skills.length
  const cx       = 120
  const cy       = 120
  const R        = 90
  const levels   = 5

  if (n === 0) return null

  const angleStep = (2 * Math.PI) / n

  function polarToCart(angle: number, r: number) {
    return {
      x: cx + r * Math.sin(angle),
      y: cy - r * Math.cos(angle),
    }
  }

  // Draw concentric grid polygons
  const gridPolygons = Array.from({ length: levels }, (_, i) => {
    const r = (R / levels) * (i + 1)
    const pts = Array.from({ length: n }, (__, k) => {
      const { x, y } = polarToCart(k * angleStep, r)
      return `${x},${y}`
    }).join(' ')
    return pts
  })

  // Draw spokes
  const spokes = Array.from({ length: n }, (_, k) => {
    const { x, y } = polarToCart(k * angleStep, R)
    return { x1: cx, y1: cy, x2: x, y2: y }
  })

  // Data polygon
  const dataPoints = skills.map((skill, k) => {
    const score = latestScores[skill] ?? 0
    const r     = (score / 10) * R
    return polarToCart(k * angleStep, r)
  })
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ') + ' Z'

  // Labels
  const labels = skills.map((skill, k) => {
    const { x, y } = polarToCart(k * angleStep, R + 18)
    return { skill, x, y }
  })

  return (
    <svg
      viewBox="0 0 240 240"
      width="100%"
      style={{ maxWidth: '240px', height: 'auto', display: 'block', margin: '0 auto' }}
      role="img"
      aria-label="Radar chart of latest AI scores"
    >
      {/* Grid */}
      {gridPolygons.map((pts, i) => (
        <polygon key={i} points={pts} fill="none" stroke="rgba(244,239,228,0.1)" strokeWidth="1" />
      ))}
      {/* Spokes */}
      {spokes.map((s, i) => (
        <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="rgba(244,239,228,0.1)" strokeWidth="1" />
      ))}
      {/* Data area */}
      <path d={dataPath} fill="rgba(34,211,238,0.15)" stroke="#22d3ee" strokeWidth="2" />
      {/* Data points */}
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={4} fill={colourFor(skills[i])} />
      ))}
      {/* Labels */}
      {labels.map(({ skill, x, y }, i) => (
        <text
          key={i}
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="9"
          fill={colourFor(skill)}
          fontWeight="700"
        >
          {skill}
        </text>
      ))}
      {/* Score axis labels (0-10) */}
      {[2, 4, 6, 8, 10].map((v) => {
        const { x, y } = polarToCart(0, (v / 10) * R)
        return (
          <text key={v} x={x + 4} y={y} fontSize="7" fill="rgba(244,239,228,0.35)" dominantBaseline="middle">
            {v}
          </text>
        )
      })}
    </svg>
  )
}

// ── Line Graph ───────────────────────────────────────────────────────────────

function LineGraph({ data }: { data: DataPoint[] }) {
  const W    = 360
  const H    = 200
  const padL = 32
  const padB = 32
  const padT = 16
  const padR = 16

  if (data.length < 2) return null

  const innerW = W - padL - padR
  const innerH = H - padT - padB

  const times = data.map((d) => new Date(d.graded_at).getTime())
  const tMin  = Math.min(...times)
  const tMax  = Math.max(...times)
  const tRange = tMax - tMin || 1

  function toX(t: number) {
    return padL + ((t - tMin) / tRange) * innerW
  }
  function toY(score: number) {
    return padT + innerH - (score / 10) * innerH
  }

  // Group by skill
  const skills = [...new Set(data.map((d) => d.skill))]
  const lines = skills.map((skill) => {
    const pts = data
      .filter((d) => d.skill === skill)
      .sort((a, b) => new Date(a.graded_at).getTime() - new Date(b.graded_at).getTime())
    const d = pts.map((p, i) => {
      const x = toX(new Date(p.graded_at).getTime())
      const y = toY(p.score)
      return `${i === 0 ? 'M' : 'L'}${x},${y}`
    }).join(' ')
    return { skill, d, pts }
  })

  // Y-axis ticks
  const yTicks = [0, 2, 4, 6, 8, 10]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }} role="img" aria-label="Line graph of score progression">
      {/* Grid lines */}
      {yTicks.map((v) => (
        <line
          key={v}
          x1={padL}
          y1={toY(v)}
          x2={W - padR}
          y2={toY(v)}
          stroke="rgba(244,239,228,0.07)"
          strokeWidth="1"
        />
      ))}
      {/* Y-axis labels */}
      {yTicks.map((v) => (
        <text key={v} x={padL - 4} y={toY(v)} textAnchor="end" dominantBaseline="middle" fontSize="8" fill="rgba(244,239,228,0.35)">
          {v}
        </text>
      ))}
      {/* Lines */}
      {lines.map(({ skill, d, pts }) => (
        <g key={skill}>
          <path d={d} fill="none" stroke={colourFor(skill)} strokeWidth="2" strokeLinejoin="round" />
          {pts.map((p, i) => (
            <circle
              key={i}
              cx={toX(new Date(p.graded_at).getTime())}
              cy={toY(p.score)}
              r={3}
              fill={colourFor(skill)}
            />
          ))}
        </g>
      ))}
      {/* Legend */}
      {lines.map(({ skill }, i) => (
        <g key={skill} transform={`translate(${padL + i * 80}, ${H - 10})`}>
          <circle cx="5" cy="0" r="4" fill={colourFor(skill)} />
          <text x="12" y="0" dominantBaseline="middle" fontSize="8" fill={colourFor(skill)} fontWeight="600">
            {skill}
          </text>
        </g>
      ))}
    </svg>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function StudentProgress() {
  const navigate = useNavigate()
  const token = localStorage.getItem('access_token')

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true, state: { message: 'Please sign up or log in to access personalized AI grading and progress tracking.' } })
    }
  }, [token, navigate])
  const [data, setData]   = useState<DataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    axios
      .get<{ data: DataPoint[] }>(`${BACKEND_URL}/api/v1/analytics/progress`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 15_000,
      })
      .then((res) => setData(res.data.data ?? []))
      .catch(() => setError('Could not load progress data. Please check your connection.'))
      .finally(() => setLoading(false))
  }, [])

  // Latest score per skill for radar chart
  const latestScores: Record<string, number> = {}
  for (const d of data) {
    latestScores[d.skill] = d.score
  }

  const hasData = data.length > 0

  return (
    <section className="login-shell">
      <div
        style={{
          width: 'min(720px, 100%)',
          border: '1px solid rgba(244, 239, 228, 0.12)',
          borderRadius: '32px',
          background: 'rgba(8, 17, 24, 0.72)',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.28)',
          padding: 'clamp(24px, 5vw, 48px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '32px',
        }}
      >
        {/* Header */}
        <div>
          <p className="eyebrow">EduMinds · Analytics</p>
          <h1
            style={{
              margin: '8px 0 10px',
              fontSize: 'clamp(1.5rem, 4vw, 2rem)',
              fontWeight: 800,
              lineHeight: 1.2,
              color: '#f4efe4',
            }}
          >
            Your{' '}
            <span
              style={{
                background: 'linear-gradient(90deg, #22d3ee, #6366f1)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Progress
            </span>{' '}
            Dashboard
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(244,239,228,0.55)' }}>
            Track your AI scores across every skill — from first practical to mastery.
          </p>
        </div>

        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'rgba(244,239,228,0.55)' }}>
            <Loader2 size={18} className="spin" />
            <span>Loading your progress…</span>
          </div>
        )}

        {error && (
          <p style={{ margin: 0, fontSize: '0.875rem', color: '#fca5a5' }}>{error}</p>
        )}

        {!loading && !error && !hasData && (
          <div
            style={{
              padding: '32px',
              borderRadius: '20px',
              border: '1px solid rgba(244,239,228,0.1)',
              background: 'rgba(244,239,228,0.03)',
              textAlign: 'center',
            }}
          >
            <TrendingUp size={40} style={{ color: 'rgba(244,239,228,0.2)', margin: '0 auto 12px' }} />
            <p style={{ margin: 0, color: 'rgba(244,239,228,0.5)', fontSize: '0.9rem' }}>
              No graded submissions yet. Submit a practical to start tracking your growth.
            </p>
          </div>
        )}

        {!loading && hasData && (
          <>
            {/* Radar Chart */}
            <div>
              <p
                style={{
                  margin: '0 0 16px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244,239,228,0.45)',
                }}
              >
                Current Skill Levels (Latest Scores)
              </p>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <RadarChart latestScores={latestScores} />
              </div>
            </div>

            {/* Score summary tiles */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              {Object.entries(latestScores).map(([skill, score]) => (
                <div
                  key={skill}
                  style={{
                    flex: '1 1 120px',
                    padding: '16px',
                    borderRadius: '16px',
                    border: `1px solid ${colourFor(skill)}33`,
                    background: `${colourFor(skill)}11`,
                    textAlign: 'center',
                  }}
                >
                  <p
                    style={{
                      margin: '0 0 4px',
                      fontSize: '1.8rem',
                      fontWeight: 900,
                      color: colourFor(skill),
                      lineHeight: 1,
                    }}
                  >
                    {score.toFixed(1)}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'rgba(244,239,228,0.55)' }}>
                    {skill}
                  </p>
                </div>
              ))}
            </div>

            {/* Line Graph */}
            {data.length >= 2 && (
              <div>
                <p
                  style={{
                    margin: '0 0 16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: 'rgba(244,239,228,0.45)',
                  }}
                >
                  Score Progression Over Time
                </p>
                <div
                  style={{
                    padding: '20px',
                    borderRadius: '20px',
                    border: '1px solid rgba(244,239,228,0.1)',
                    background: 'rgba(244,239,228,0.03)',
                  }}
                >
                  <LineGraph data={data} />
                </div>
              </div>
            )}
          </>
        )}

        {/* Quick Actions */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', borderTop: '1px solid rgba(244, 239, 228, 0.08)', paddingTop: '20px' }}>
          <Link
            to="/practical-workflow"
            className="primary-button"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <TrendingUp size={16} />
            <span>Launch Step-by-Step Practical</span>
          </Link>

          <Link
            to="/dashboard"
            className="ghost-button"
            style={{ display: 'inline-flex', textDecoration: 'none', width: 'fit-content' }}
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
