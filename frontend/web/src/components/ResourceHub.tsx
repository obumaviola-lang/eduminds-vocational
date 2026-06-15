import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, Download, Loader2, FileText, ExternalLink, Image as ImageIcon, X } from 'lucide-react'
import { API_ORIGIN as BACKEND_URL } from '../api/config'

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
  /** Numeric skill ID from the API — present when loaded dynamically. */
  skillId?: number
  icon: string
  color: string
  borderColor: string
  bgColor: string
  resources: ResourceAsset[]
}

interface ApiSkill {
  id: number
  title: string
  category: string
  bayelsa_focus: boolean
}

// ── Category visual styles ────────────────────────────────────────────────────
const CATEGORY_STYLE: Record<string, { color: string; icon: string; borderColor: string; bgColor: string }> = {
  Technical:   { color: '#22d3ee', icon: '⚙️', borderColor: 'rgba(34,211,238,0.2)',   bgColor: 'rgba(34,211,238,0.05)' },
  Agriculture: { color: '#86efac', icon: '🌿', borderColor: 'rgba(134,239,172,0.2)', bgColor: 'rgba(134,239,172,0.05)' },
  Creative:    { color: '#f9a8d4', icon: '🎨', borderColor: 'rgba(249,168,212,0.2)', bgColor: 'rgba(249,168,212,0.05)' },
  Business:    { color: '#fde68a', icon: '💼', borderColor: 'rgba(253,230,138,0.2)', bgColor: 'rgba(253,230,138,0.05)' },
  Health:      { color: '#a78bfa', icon: '🩺', borderColor: 'rgba(167,139,250,0.2)', bgColor: 'rgba(167,139,250,0.05)' },
  default:     { color: '#f28925', icon: '📚', borderColor: 'rgba(242,137,37,0.2)',  bgColor: 'rgba(242,137,37,0.05)' },
}

// ── Per-track expert links (keyword → links) ──────────────────────────────────
const TRACK_EXPERT_LINKS: [keyword: string, links: ResourceAsset[]][] = [
  ['marine',     [{ label: 'NIMASA Marine Safety Resources', type: 'Expert Link', url: 'https://nimasa.gov.ng/' },
                  { label: 'NCDMB Local Content Opportunities', type: 'Expert Link', url: 'https://ncdmb.gov.ng/' }]],
  ['aquaculture',[{ label: 'Federal Ministry of Agriculture Portal', type: 'Expert Link', url: 'https://fmard.gov.ng/' },
                  { label: 'BOA Support for Agri Ventures', type: 'Expert Link', url: 'https://www.boanig.com/' }]],
  ['welding',    [{ label: 'COREN Certification Resources', type: 'Expert Link', url: 'https://coren.gov.ng/' },
                  { label: 'SON Standards Portal', type: 'Expert Link', url: 'https://son.gov.ng/' }]],
  ['plumbing',   [{ label: 'COREN Certification Resources', type: 'Expert Link', url: 'https://coren.gov.ng/' }]],
  ['fashion',    [{ label: 'SON Standards Portal', type: 'Expert Link', url: 'https://son.gov.ng/' }]],
  ['barbing',    [{ label: 'SON Standards Portal', type: 'Expert Link', url: 'https://son.gov.ng/' }]],
  ['catering',   [{ label: 'NAFDAC Food Safety Portal', type: 'Expert Link', url: 'https://www.nafdac.gov.ng/' }]],
  ['solar',      [{ label: 'NERC Regulatory Resources', type: 'Expert Link', url: 'https://nerc.gov.ng/' }]],
]

function expertLinksForTrack(title: string): ResourceAsset[] {
  const lower = title.toLowerCase()
  for (const [keyword, links] of TRACK_EXPERT_LINKS) {
    if (lower.includes(keyword)) return links
  }
  return []
}

function apiSkillToTrackResource(skill: ApiSkill): TrackResource {
  const style = CATEGORY_STYLE[skill.category] ?? CATEGORY_STYLE.default
  const keyword = skill.title.toLowerCase().split(/\s+/)[0]
  const expertLinks = expertLinksForTrack(skill.title)
  return {
    track: skill.title,
    category: skill.category ?? 'Vocational',
    skillKeyword: keyword,
    skillId: skill.id,
    icon: style.icon,
    color: style.color,
    borderColor: style.borderColor,
    bgColor: style.bgColor,
    resources: [
      { label: `${skill.title} Practical Handbook (Generated PDF)`, type: 'PDF' },
      { label: `${skill.title} Step-by-Step Process Diagram`, type: 'Diagram' },
      { label: `${skill.title} Skills Decision Flowchart`, type: 'Diagram' },
      ...expertLinks,
    ],
  }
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

  // Dynamic tracks fetched from API; falls back to RESOURCE_CATALOGUE on error
  const [apiTracks, setApiTracks] = useState<TrackResource[]>([])
  const [tracksLoading, setTracksLoading] = useState(true)
  const [tracksError, setTracksError] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    axios
      .get<ApiSkill[]>(`${BACKEND_URL}/api/v1/skills`, {
        timeout: 12000,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      .then((res) => {
        const skills = (res.data ?? []).filter((s) => s.id && s.title)
        if (skills.length > 0) {
          setApiTracks(skills.map(apiSkillToTrackResource))
        } else {
          setTracksError(true)
        }
      })
      .catch(() => setTracksError(true))
      .finally(() => setTracksLoading(false))
  }, [])

  function saveBlob(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  /**
   * Download the practical handbook PDF.
   * Accepts either a numeric skill ID (from the API) or a keyword string (static fallback).
   */
  async function handleDownloadHandbook(skillIdOrKeyword: number | string, trackName: string) {
    const key = `handbook-${skillIdOrKeyword}`
    setDownloadStates((s) => ({ ...s, [key]: 'loading' }))

    try {
      const token = localStorage.getItem('access_token')
      let skillId: number

      if (typeof skillIdOrKeyword === 'number') {
        skillId = skillIdOrKeyword
      } else {
        // Keyword-based lookup for static fallback tracks
        const skillsRes = await axios.get<{ id: number; title: string }[]>(
          `${BACKEND_URL}/api/v1/skills`,
          { timeout: 10000, headers: token ? { Authorization: `Bearer ${token}` } : {} },
        )
        const match = skillsRes.data?.find((s) =>
          s.title.toLowerCase().includes(skillIdOrKeyword),
        )
        if (!match) throw new Error('Track not found')
        skillId = match.id
      }

      const pdfRes = await axios.get(`${BACKEND_URL}/api/v1/handbook/${skillId}/pdf`, {
        responseType: 'blob',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 30000,
      })

      saveBlob(new Blob([pdfRes.data], { type: 'application/pdf' }), `${trackName.replace(/\s+/g, '_')}_Practical_Handbook.pdf`)

      setDownloadStates((s) => ({ ...s, [key]: 'done' }))
    } catch (err) {
      console.error('[ResourceHub] PDF download failed:', err)
      setDownloadStates((s) => ({ ...s, [key]: 'error' }))
    }
  }

  async function handleDownloadAsset(track: TrackResource, asset: ResourceAsset) {
    const key = `${track.skillKeyword}-${asset.type}-${asset.label}`
    setDownloadStates((s) => ({ ...s, [key]: 'loading' }))
    try {
      if (asset.type === 'Diagram') {
        const svgUri = diagramDataUri(track.track, asset.label)
        const res = await fetch(svgUri)
        const blob = await res.blob()
        saveBlob(blob, `${track.track.replace(/\s+/g, '_')}_${asset.label.replace(/\s+/g, '_')}.svg`)
      } else if (asset.type === 'Expert Link' && asset.url) {
        const parsed = new URL(asset.url)
        if (!TRUSTED_RESOURCE_HOSTS.has(parsed.hostname)) {
          throw new Error('Untrusted host')
        }
        const shortcut = `[InternetShortcut]\r\nURL=${asset.url}\r\n`
        saveBlob(new Blob([shortcut], { type: 'text/plain;charset=utf-8' }), `${track.track.replace(/\s+/g, '_')}_${asset.label.replace(/\s+/g, '_')}.url`)
      }
      setDownloadStates((s) => ({ ...s, [key]: 'done' }))
    } catch (err) {
      console.error('[ResourceHub] Asset download failed:', err)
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

  // Active catalogue: use live API data when available, otherwise static fallback
  const activeCatalogue = apiTracks.length > 0 ? apiTracks : RESOURCE_CATALOGUE

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(activeCatalogue.map((r) => r.category)))],
    [activeCatalogue],
  )
  const typeFilters: FilterType[] = ['all', 'PDF', 'Diagram', 'Expert Link']

  const filteredTracks = useMemo(() => {
    const byCategory = trackFilter === 'all'
      ? activeCatalogue
      : activeCatalogue.filter((r) => r.category === trackFilter)
    return byCategory.map((track) => ({
      ...track,
      resources: resourceFilter === 'all'
        ? track.resources
        : track.resources.filter((res) => res.type === resourceFilter),
    })).filter((track) => track.resources.length > 0 || resourceFilter === 'all')
  }, [trackFilter, resourceFilter, activeCatalogue])

  return (
    <section className="login-shell">
      <div className="flex w-full max-w-[980px] flex-col gap-5 rounded-3xl border border-[rgba(244,239,228,0.12)] bg-[rgba(8,17,24,0.72)] p-4 shadow-[0_30px_80px_rgba(0,0,0,0.28)] backdrop-blur-[16px] sm:gap-6 sm:p-7 lg:p-10">
        <div>
          <p className="eyebrow">EduMinds Resource Hub</p>
          <h1 className="my-2 text-[clamp(1.5rem,4vw,2rem)] font-extrabold leading-tight text-[#f4efe4]">
            Central Gallery for{' '}
            <span style={{ background: 'linear-gradient(90deg, #f28925, #22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Handbooks, Diagrams & Expert Links
            </span>
          </h1>
          <p className="m-0 text-sm text-[rgba(244,239,228,0.55)]">
            Access generated practical PDFs, open technical diagrams, and jump to trusted vocational references.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setTrackFilter(cat)}
                className="cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors"
                style={{
                  border: `1px solid ${trackFilter === cat ? 'rgba(34,211,238,0.5)' : 'rgba(244,239,228,0.15)'}`,
                  background: trackFilter === cat ? 'rgba(34,211,238,0.12)' : 'rgba(244,239,228,0.04)',
                  color: trackFilter === cat ? '#22d3ee' : 'rgba(244,239,228,0.6)',
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {typeFilters.map((type) => (
              <button
                key={type}
                onClick={() => setResourceFilter(type)}
                className="cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  border: `1px solid ${resourceFilter === type ? 'rgba(242,137,37,0.5)' : 'rgba(244,239,228,0.15)'}`,
                  background: resourceFilter === type ? 'rgba(242,137,37,0.12)' : 'rgba(244,239,228,0.04)',
                  color: resourceFilter === type ? '#f28925' : 'rgba(244,239,228,0.6)',
                }}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {tracksLoading && (
          <div className="flex items-center gap-2 text-sm text-[rgba(244,239,228,0.5)]">
            <Loader2 size={14} className="spin" />
            <span>Loading tracks from API…</span>
          </div>
        )}
        {!tracksLoading && tracksError && apiTracks.length === 0 && (
          <p className="text-xs text-[rgba(252,165,165,0.7)]">Could not reach API — showing cached tracks.</p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTracks.map((track) => {
            const handbookKey = `handbook-${track.skillId ?? track.skillKeyword}`
            const dlState = downloadStates[handbookKey] ?? 'idle'

            return (
              <div
                key={track.track}
                className="flex flex-col gap-3 rounded-[20px] p-[18px]"
                style={{
                  border: `1px solid ${track.borderColor}`,
                  background: track.bgColor,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span style={{ fontSize: '1.5rem' }} aria-hidden="true">{track.icon}</span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, color: '#f4efe4', fontSize: '0.95rem' }}>{track.track}</p>
                    <span style={{ display: 'inline-block', marginTop: '3px', padding: '2px 8px', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 600, background: `${track.borderColor}`, color: track.color, border: `1px solid ${track.borderColor}` }}>
                      {track.category}
                    </span>
                  </div>
                </div>

                <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                  {track.resources.map((asset) => (
                    <li key={asset.label}>
                      <div className="flex items-center gap-2 rounded-lg border px-2.5 py-[7px]" style={{ background: 'rgba(244,239,228,0.03)', border: '1px solid rgba(244,239,228,0.07)' }}>
                        <button
                          onClick={() => openAsset(track, asset)}
                          className="flex min-w-0 flex-1 items-center gap-2 border-none bg-transparent p-0 text-left"
                          style={{ color: 'rgba(244,239,228,0.82)', cursor: asset.type === 'PDF' ? 'default' : 'pointer' }}
                          aria-label={asset.type === 'PDF' ? `${asset.label} is downloaded via the main button below` : asset.label}
                        >
                          <span style={{ color: track.color, flexShrink: 0 }}>{typeIcon(asset.type)}</span>
                          <span style={{ flex: 1, fontSize: '0.8rem' }}>{asset.label}</span>
                          <span style={{ fontSize: '0.66rem', color: 'rgba(244,239,228,0.35)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            {asset.type}
                          </span>
                        </button>
                        {asset.type !== 'PDF' && (
                          <button
                            onClick={() => handleDownloadAsset(track, asset)}
                            className="flex shrink-0 items-center gap-1 rounded-md border border-[rgba(244,239,228,0.2)] bg-[rgba(244,239,228,0.06)] px-2 py-1 text-[0.66rem] font-semibold text-[rgba(244,239,228,0.78)]"
                            aria-label={`Download offline copy for ${asset.label}`}
                          >
                            <Download size={12} />
                            Save
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleDownloadHandbook(track.skillId ?? track.skillKeyword, track.track)}
                  disabled={dlState === 'loading'}
                  className="flex w-full items-center justify-center gap-[7px] rounded-xl border px-3.5 py-[9px] text-[0.82rem] font-semibold"
                  style={{
                    border: `1px solid ${track.borderColor}`,
                    background: dlState === 'done'
                      ? 'rgba(134,239,172,0.08)'
                      : dlState === 'error'
                        ? 'rgba(252,165,165,0.08)'
                        : `${track.bgColor}`,
                    color: dlState === 'done' ? '#86efac' : dlState === 'error' ? '#fca5a5' : track.color,
                    cursor: dlState === 'loading' ? 'wait' : 'pointer',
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

        <Link to="/dashboard" className="ghost-button inline-flex w-fit no-underline">
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {diagramPreview && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-[rgba(0,0,0,0.72)] p-4 sm:p-5"
          onClick={() => setDiagramPreview(null)}
        >
          <div
            className="w-full max-w-[780px] rounded-2xl border border-[rgba(34,211,238,0.35)] bg-[rgba(8,17,24,0.95)] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#22d3ee', fontWeight: 700 }}>{diagramPreview.title}</p>
              <button
                onClick={() => setDiagramPreview(null)}
                style={{ background: 'none', border: 'none', color: 'rgba(244,239,228,0.6)', cursor: 'pointer' }}
                aria-label="Close diagram preview"
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={diagramPreview.src}
              alt={diagramPreview.title}
              className="w-full rounded-[10px] border border-[rgba(244,239,228,0.1)]"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      )}
    </section>
  )
}
