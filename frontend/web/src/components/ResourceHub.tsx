/**
 * ResourceHub.tsx
 *
 * A page listing downloadable resources (PDF handbooks, tool lists,
 * technical diagrams) for each vocational track.
 * Maintains the dark, professional EduMinds theme.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, Download, BookOpen, Loader2, FileText, Hammer } from 'lucide-react'

const BACKEND_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

// Static resource catalogue — one entry per vocational track
const RESOURCE_CATALOGUE = [
  {
    track: 'Marine Engine Repair',
    category: 'Technical',
    skillKeyword: 'marine',
    icon: '⚙️',
    color: '#22d3ee',
    borderColor: 'rgba(34,211,238,0.2)',
    bgColor: 'rgba(34,211,238,0.05)',
    resources: [
      { label: 'Outboard Engine Maintenance Manual', type: 'PDF' },
      { label: 'Fuel System Diagnostics Chart', type: 'Diagram' },
      { label: 'Marine Mechanic Tool List', type: 'Tool List' },
      { label: 'NIMASA Competency Standards', type: 'Reference' },
    ],
  },
  {
    track: 'Sustainable Aquaculture',
    category: 'Agriculture',
    skillKeyword: 'aquaculture',
    icon: '🐟',
    color: '#86efac',
    borderColor: 'rgba(134,239,172,0.2)',
    bgColor: 'rgba(134,239,172,0.05)',
    resources: [
      { label: 'Catfish Production Handbook', type: 'PDF' },
      { label: 'Water Quality Testing Chart', type: 'Diagram' },
      { label: 'Aquaculture Starter Tool List', type: 'Tool List' },
      { label: 'FIIRO Aquaculture Standards', type: 'Reference' },
    ],
  },
  {
    track: 'Welding & Industrial Fabrication',
    category: 'Technical',
    skillKeyword: 'welding',
    icon: '🔥',
    color: '#f97316',
    borderColor: 'rgba(249,115,22,0.2)',
    bgColor: 'rgba(249,115,22,0.05)',
    resources: [
      { label: 'AWS D1.1 Structural Welding Guide', type: 'PDF' },
      { label: 'Welding Symbol Reference Chart', type: 'Diagram' },
      { label: 'Welder PPE & Equipment List', type: 'Tool List' },
      { label: 'COREN Welder Certification Guide', type: 'Reference' },
    ],
  },
  {
    track: 'Plumbing & Irrigation',
    category: 'Technical',
    skillKeyword: 'plumbing',
    icon: '🔧',
    color: '#818cf8',
    borderColor: 'rgba(129,140,248,0.2)',
    bgColor: 'rgba(129,140,248,0.05)',
    resources: [
      { label: 'Domestic Plumbing Installation Guide', type: 'PDF' },
      { label: 'Pipe Fittings Reference Chart', type: 'Diagram' },
      { label: "Plumber's Essential Tool List", type: 'Tool List' },
      { label: 'NiMechE Trade Test Standards', type: 'Reference' },
    ],
  },
  {
    track: 'Carpentry & Furniture',
    category: 'Vocational',
    skillKeyword: 'carpentry',
    icon: '🪵',
    color: '#fbbf24',
    borderColor: 'rgba(251,191,36,0.2)',
    bgColor: 'rgba(251,191,36,0.05)',
    resources: [
      { label: 'Furniture Construction Handbook', type: 'PDF' },
      { label: 'Joinery Techniques Diagrams', type: 'Diagram' },
      { label: "Carpenter's Tool & Materials List", type: 'Tool List' },
      { label: 'NABTEB Carpentry Standards', type: 'Reference' },
    ],
  },
]

function typeIcon(type: string) {
  switch (type) {
    case 'PDF': return <FileText size={13} />
    case 'Diagram': return <BookOpen size={13} />
    case 'Tool List': return <Hammer size={13} />
    default: return <FileText size={13} />
  }
}

type DownloadState = { [key: string]: 'idle' | 'loading' | 'done' | 'error' }

export default function ResourceHub() {
  const [downloadStates, setDownloadStates] = useState<DownloadState>({})
  const [trackFilter, setTrackFilter] = useState<string>('all')

  async function handleDownloadHandbook(skillKeyword: string, trackName: string) {
    const key = `handbook-${skillKeyword}`
    setDownloadStates((s) => ({ ...s, [key]: 'loading' }))

    try {
      const token = localStorage.getItem('access_token')
      const skillsRes = await axios.get<{ id: number; title: string }[]>(
        `${BACKEND_URL}/api/v1/skills`,
        { timeout: 10000, headers: token ? { Authorization: `Bearer ${token}` } : {} },
      )
      const match = skillsRes.data?.find((s) =>
        s.title.toLowerCase().includes(skillKeyword),
      )

      if (!match) throw new Error('Track not found')

      const pdfRes = await axios.get(`${BACKEND_URL}/api/v1/handbook/${match.id}/pdf`, {
        responseType: 'blob',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 30000,
      })

      const url = window.URL.createObjectURL(new Blob([pdfRes.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `${trackName.replace(/\s+/g, '_')}_Handbook.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      setDownloadStates((s) => ({ ...s, [key]: 'done' }))
    } catch (err) {
      // Log download failures for debugging while still surfacing the error state to the user
      console.error('[ResourceHub] PDF download failed:', err)
      setDownloadStates((s) => ({ ...s, [key]: 'error' }))
    }
  }

  const categories = ['all', ...Array.from(new Set(RESOURCE_CATALOGUE.map((r) => r.category)))]
  const filtered = trackFilter === 'all'
    ? RESOURCE_CATALOGUE
    : RESOURCE_CATALOGUE.filter((r) => r.category === trackFilter)

  return (
    <section className="login-shell">
      <div
        style={{
          width: 'min(880px, 100%)',
          border: '1px solid rgba(244,239,228,0.12)',
          borderRadius: '32px',
          background: 'rgba(8,17,24,0.72)',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 30px 80px rgba(0,0,0,0.28)',
          padding: '48px',
          display: 'flex',
          flexDirection: 'column',
          gap: '32px',
        }}
      >
        {/* Header */}
        <div>
          <p className="eyebrow">EduMinds Resource Hub</p>
          <h1
            style={{
              margin: '8px 0 10px',
              fontSize: 'clamp(1.5rem, 4vw, 2rem)',
              fontWeight: 800,
              lineHeight: 1.2,
              color: '#f4efe4',
            }}
          >
            Offline{' '}
            <span
              style={{
                background: 'linear-gradient(90deg, #f28925, #22d3ee)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Handbooks & Resources
            </span>
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(244,239,228,0.55)' }}>
            Download PDFs, technical diagrams, and tool lists for offline study.
            Optimised for low-bandwidth connections in Bayelsa.
          </p>
        </div>

        {/* Category filter */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setTrackFilter(cat)}
              style={{
                padding: '5px 14px',
                borderRadius: '20px',
                border: `1px solid ${trackFilter === cat ? 'rgba(34,211,238,0.5)' : 'rgba(244,239,228,0.15)'}`,
                background: trackFilter === cat ? 'rgba(34,211,238,0.12)' : 'rgba(244,239,228,0.04)',
                color: trackFilter === cat ? '#22d3ee' : 'rgba(244,239,228,0.6)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Resource cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {filtered.map((track) => {
            const handBookKey = `handbook-${track.skillKeyword}`
            const dlState = downloadStates[handBookKey] ?? 'idle'

            return (
              <div
                key={track.track}
                style={{
                  border: `1px solid ${track.borderColor}`,
                  borderRadius: '20px',
                  background: track.bgColor,
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.6rem' }} aria-hidden="true">{track.icon}</span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, color: '#f4efe4', fontSize: '0.95rem' }}>{track.track}</p>
                    <span
                      style={{
                        display: 'inline-block',
                        marginTop: '3px',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        background: `${track.borderColor}`,
                        color: track.color,
                        border: `1px solid ${track.borderColor}`,
                      }}
                    >
                      {track.category}
                    </span>
                  </div>
                </div>

                {/* Resource list */}
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {track.resources.map((res) => (
                    <li
                      key={res.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '6px 10px',
                        borderRadius: '8px',
                        background: 'rgba(244,239,228,0.03)',
                        border: '1px solid rgba(244,239,228,0.07)',
                      }}
                    >
                      <span style={{ color: track.color, flexShrink: 0 }}>{typeIcon(res.type)}</span>
                      <span style={{ flex: 1, fontSize: '0.82rem', color: 'rgba(244,239,228,0.75)' }}>{res.label}</span>
                      <span style={{ fontSize: '0.68rem', color: 'rgba(244,239,228,0.35)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{res.type}</span>
                    </li>
                  ))}
                </ul>

                {/* Download 12-week handbook button */}
                <button
                  onClick={() => handleDownloadHandbook(track.skillKeyword, track.track)}
                  disabled={dlState === 'loading'}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    padding: '9px 14px',
                    borderRadius: '12px',
                    border: `1px solid ${track.borderColor}`,
                    background: dlState === 'done'
                      ? 'rgba(134,239,172,0.08)'
                      : dlState === 'error'
                        ? 'rgba(252,165,165,0.08)'
                        : `${track.bgColor}`,
                    color: dlState === 'done' ? '#86efac' : dlState === 'error' ? '#fca5a5' : track.color,
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: dlState === 'loading' ? 'wait' : 'pointer',
                    width: '100%',
                  }}
                  aria-label={`Download ${track.track} 12-week handbook PDF`}
                >
                  {dlState === 'loading' ? (
                    <><Loader2 size={14} className="spin" /> Generating PDF…</>
                  ) : dlState === 'done' ? (
                    <><Download size={14} /> Downloaded ✓</>
                  ) : dlState === 'error' ? (
                    <><Download size={14} /> Retry Download</>
                  ) : (
                    <><Download size={14} /> Download 12-Week Handbook PDF</>
                  )}
                </button>
              </div>
            )
          })}
        </div>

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
