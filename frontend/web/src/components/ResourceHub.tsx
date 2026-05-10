import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, Download, Loader2, FileText, ExternalLink, Image as ImageIcon, X } from 'lucide-react'

const BACKEND_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

type ResourceType = 'PDF' | 'Diagram' | 'Expert Link'
type FilterType = 'all' | ResourceType

interface ResourceAsset {
  label: string
  type: ResourceType
  url?: string
}

interface TrackResource {
  track: string
  category: string
  skillKeyword: string
  icon: string
  color: string
  borderColor: string
  bgColor: string
  resources: ResourceAsset[]
}

const RESOURCE_CATALOGUE: TrackResource[] = [
  {
    track: 'Marine Engine Repair',
    category: 'Technical',
    skillKeyword: 'marine',
    icon: '⚙️',
    color: '#22d3ee',
    borderColor: 'rgba(34,211,238,0.2)',
    bgColor: 'rgba(34,211,238,0.05)',
    resources: [
      { label: 'Practical Marine Handbook (Generated PDF)', type: 'PDF' },
      { label: 'Saltwater Corrosion Mitigation Diagram', type: 'Diagram' },
      { label: 'Outboard Fuel Flow Schematic', type: 'Diagram' },
      { label: 'NIMASA Marine Safety Resources', type: 'Expert Link', url: 'https://nimasa.gov.ng/' },
      { label: 'NCDMB Local Content Opportunities', type: 'Expert Link', url: 'https://ncdmb.gov.ng/' },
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
      { label: 'Practical Aquaculture Handbook (Generated PDF)', type: 'PDF' },
      { label: 'Flood-Resilient Pond Design Diagram', type: 'Diagram' },
      { label: 'Water Quality Decision Flowchart', type: 'Diagram' },
      { label: 'Federal Ministry of Agriculture Portal', type: 'Expert Link', url: 'https://fmard.gov.ng/' },
      { label: 'BOA Support for Agri Ventures', type: 'Expert Link', url: 'https://www.boanig.com/' },
    ],
  },
  {
    track: 'Welding & Pipeline Fabrication',
    category: 'Technical',
    skillKeyword: 'welding',
    icon: '🔥',
    color: '#f97316',
    borderColor: 'rgba(249,115,22,0.2)',
    bgColor: 'rgba(249,115,22,0.05)',
    resources: [
      { label: 'Practical Welding Handbook (Generated PDF)', type: 'PDF' },
      { label: 'Pipeline Joint Sequence Diagram', type: 'Diagram' },
      { label: 'WPS + PQR Documentation Diagram', type: 'Diagram' },
      { label: 'COREN Certification Resources', type: 'Expert Link', url: 'https://coren.gov.ng/' },
      { label: 'SON Standards Portal', type: 'Expert Link', url: 'https://son.gov.ng/' },
    ],
  },
]

function typeIcon(type: ResourceType) {
  switch (type) {
    case 'PDF': return <FileText size={13} />
    case 'Diagram': return <ImageIcon size={13} />
    case 'Expert Link': return <ExternalLink size={13} />
    default: return <FileText size={13} />
  }
}

function diagramDataUri(track: string, label: string): string {
  const safeTrack = track.replace(/"/g, '')
  const safeLabel = label.replace(/"/g, '')
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="680" height="360" viewBox="0 0 680 360">
    <rect x="1" y="1" width="678" height="358" rx="18" fill="#0b1620" stroke="#22d3ee" stroke-width="2"/>
    <text x="24" y="44" fill="#22d3ee" font-size="28" font-family="Arial">EduMinds Technical Diagram</text>
    <text x="24" y="80" fill="#f4efe4" font-size="19" font-family="Arial">${safeTrack}</text>
    <text x="24" y="112" fill="#94a3b8" font-size="16" font-family="Arial">${safeLabel}</text>
    <rect x="24" y="142" width="190" height="60" rx="10" fill="#13293a" stroke="#22d3ee"/>
    <rect x="258" y="142" width="190" height="60" rx="10" fill="#13293a" stroke="#22d3ee"/>
    <rect x="492" y="142" width="160" height="60" rx="10" fill="#13293a" stroke="#22d3ee"/>
    <line x1="214" y1="172" x2="258" y2="172" stroke="#22d3ee" stroke-width="3"/>
    <line x1="448" y1="172" x2="492" y2="172" stroke="#22d3ee" stroke-width="3"/>
    <text x="45" y="177" fill="#d9f0e8" font-size="16" font-family="Arial">Step 1</text>
    <text x="280" y="177" fill="#d9f0e8" font-size="16" font-family="Arial">Step 2</text>
    <text x="535" y="177" fill="#d9f0e8" font-size="16" font-family="Arial">Step 3</text>
    <text x="24" y="325" fill="#f28925" font-size="14" font-family="Arial">Designed for low-bandwidth mobile access in Bayelsa</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

type DownloadState = { [key: string]: 'idle' | 'loading' | 'done' | 'error' }
const TRUSTED_RESOURCE_HOSTS = new Set([
  'nimasa.gov.ng',
  'ncdmb.gov.ng',
  'fmard.gov.ng',
  'www.boanig.com',
  'coren.gov.ng',
  'son.gov.ng',
])

export default function ResourceHub() {
  const [downloadStates, setDownloadStates] = useState<DownloadState>({})
  const [trackFilter, setTrackFilter] = useState<string>('all')
  const [resourceFilter, setResourceFilter] = useState<FilterType>('all')
  const [diagramPreview, setDiagramPreview] = useState<{ title: string; src: string } | null>(null)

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
      a.download = `${trackName.replace(/\s+/g, '_')}_Practical_Handbook.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      setDownloadStates((s) => ({ ...s, [key]: 'done' }))
    } catch (err) {
      console.error('[ResourceHub] PDF download failed:', err)
      setDownloadStates((s) => ({ ...s, [key]: 'error' }))
    }
  }

  function openAsset(track: TrackResource, asset: ResourceAsset) {
    if (asset.type === 'Diagram') {
      setDiagramPreview({
        title: `${track.track} — ${asset.label}`,
        src: diagramDataUri(track.track, asset.label),
      })
      return
    }
    if (asset.url) {
      try {
        const parsed = new URL(asset.url)
        if (!TRUSTED_RESOURCE_HOSTS.has(parsed.hostname)) return
        window.open(asset.url, '_blank', 'noopener,noreferrer')
      } catch {
        return
      }
    }
  }

  const categories = ['all', ...Array.from(new Set(RESOURCE_CATALOGUE.map((r) => r.category)))]
  const typeFilters: FilterType[] = ['all', 'PDF', 'Diagram', 'Expert Link']

  const filteredTracks = useMemo(() => {
    const byCategory = trackFilter === 'all'
      ? RESOURCE_CATALOGUE
      : RESOURCE_CATALOGUE.filter((r) => r.category === trackFilter)
    return byCategory.map((track) => ({
      ...track,
      resources: resourceFilter === 'all'
        ? track.resources
        : track.resources.filter((res) => res.type === resourceFilter),
    })).filter((track) => track.resources.length > 0 || resourceFilter === 'all')
  }, [trackFilter, resourceFilter])

  return (
    <section className="login-shell">
      <div
        style={{
          width: 'min(980px, 100%)',
          border: '1px solid rgba(244,239,228,0.12)',
          borderRadius: '32px',
          background: 'rgba(8,17,24,0.72)',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 30px 80px rgba(0,0,0,0.28)',
          padding: '40px',
          display: 'flex',
          flexDirection: 'column',
          gap: '26px',
        }}
      >
        <div>
          <p className="eyebrow">EduMinds Resource Hub</p>
          <h1 style={{ margin: '8px 0 10px', fontSize: 'clamp(1.5rem, 4vw, 2rem)', fontWeight: 800, lineHeight: 1.2, color: '#f4efe4' }}>
            Central Gallery for{' '}
            <span style={{ background: 'linear-gradient(90deg, #f28925, #22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Handbooks, Diagrams & Expert Links
            </span>
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(244,239,228,0.55)' }}>
            Access generated practical PDFs, open technical diagrams, and jump to trusted vocational references.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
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

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {typeFilters.map((type) => (
              <button
                key={type}
                onClick={() => setResourceFilter(type)}
                style={{
                  padding: '5px 14px',
                  borderRadius: '20px',
                  border: `1px solid ${resourceFilter === type ? 'rgba(242,137,37,0.5)' : 'rgba(244,239,228,0.15)'}`,
                  background: resourceFilter === type ? 'rgba(242,137,37,0.12)' : 'rgba(244,239,228,0.04)',
                  color: resourceFilter === type ? '#f28925' : 'rgba(244,239,228,0.6)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '18px' }}>
          {filteredTracks.map((track) => {
            const handBookKey = `handbook-${track.skillKeyword}`
            const dlState = downloadStates[handBookKey] ?? 'idle'

            return (
              <div
                key={track.track}
                style={{
                  border: `1px solid ${track.borderColor}`,
                  borderRadius: '20px',
                  background: track.bgColor,
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.5rem' }} aria-hidden="true">{track.icon}</span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, color: '#f4efe4', fontSize: '0.95rem' }}>{track.track}</p>
                    <span style={{ display: 'inline-block', marginTop: '3px', padding: '2px 8px', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 600, background: `${track.borderColor}`, color: track.color, border: `1px solid ${track.borderColor}` }}>
                      {track.category}
                    </span>
                  </div>
                </div>

                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {track.resources.map((asset) => (
                    <li key={asset.label}>
                      <button
                        onClick={() => openAsset(track, asset)}
                        disabled={asset.type === 'PDF'}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          width: '100%',
                          padding: '7px 10px',
                          borderRadius: '8px',
                          background: 'rgba(244,239,228,0.03)',
                          border: '1px solid rgba(244,239,228,0.07)',
                          color: 'rgba(244,239,228,0.82)',
                          cursor: asset.type === 'PDF' ? 'default' : 'pointer',
                          opacity: asset.type === 'PDF' ? 0.72 : 1,
                          textAlign: 'left',
                        }}
                        aria-disabled={asset.type === 'PDF'}
                        aria-label={asset.type === 'PDF' ? `${asset.label} is downloaded via the main button below` : asset.label}
                      >
                        <span style={{ color: track.color, flexShrink: 0 }}>{typeIcon(asset.type)}</span>
                        <span style={{ flex: 1, fontSize: '0.8rem' }}>{asset.label}</span>
                        <span style={{ fontSize: '0.66rem', color: 'rgba(244,239,228,0.35)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          {asset.type}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>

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
                  aria-label={`Download ${track.track} practical handbook PDF`}
                >
                  {dlState === 'loading' ? (
                    <><Loader2 size={14} className="spin" /> Generating PDF…</>
                  ) : dlState === 'done' ? (
                    <><Download size={14} /> Downloaded ✓</>
                  ) : dlState === 'error' ? (
                    <><Download size={14} /> Retry Download</>
                  ) : (
                    <><Download size={14} /> Download Practical Handbook PDF</>
                  )}
                </button>
              </div>
            )
          })}
        </div>

        <Link to="/dashboard" className="ghost-button" style={{ display: 'inline-flex', textDecoration: 'none', width: 'fit-content' }}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {diagramPreview && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
            padding: '20px',
          }}
          onClick={() => setDiagramPreview(null)}
        >
          <div
            style={{
              width: 'min(780px, 100%)',
              borderRadius: '16px',
              border: '1px solid rgba(34,211,238,0.35)',
              background: 'rgba(8,17,24,0.95)',
              padding: '12px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#22d3ee', fontWeight: 700 }}>{diagramPreview.title}</p>
              <button
                onClick={() => setDiagramPreview(null)}
                style={{ background: 'none', border: 'none', color: 'rgba(244,239,228,0.6)', cursor: 'pointer' }}
                aria-label="Close diagram preview"
              >
                <X size={16} />
              </button>
            </div>
            <img src={diagramPreview.src} alt={diagramPreview.title} style={{ width: '100%', borderRadius: '10px', border: '1px solid rgba(244,239,228,0.1)' }} />
          </div>
        </div>
      )}
    </section>
  )
}
