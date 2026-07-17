import { useMemo, useState } from 'react'
import { ArrowLeft, Download, ExternalLink, FileText, Globe, Loader2, Search, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'

export type TrackKey = 'barbing' | 'catering' | 'hairdressing' | 'welding'
export type AssetType = 'pdf' | 'diagram' | 'expert'

type ResourceAsset = {
  id: string
  label: string
  type: AssetType
  description: string
  url?: string // for expert/external
}

type TrackResource = {
  key: TrackKey
  title: string
  subtitle: string
  keyword: string
  color: string
  borderColor: string
  bgColor: string
  resources: ResourceAsset[]
}

type DownloadState = Record<string, 'idle' | 'loading' | 'done' | 'error'>

const FRONTEND_ASSET_BASE = '/assets'

const TRACKS: TrackResource[] = [
  {
    key: 'barbing',
    title: 'Barbing',
    subtitle: 'Precision cutting, fades, sanitation routines, and client consultation flow',
    keyword: 'barbing',
    color: '#22d3ee',
    assets: [
      {
        id: 'barbing-handbook',
        type: 'pdf',
        label: '12-Week Barbing Handbook (Offline PDF)',
        description: 'Structured weekly practicals with checklists for safe blade handling.',
      },
      {
        id: 'barbing-diagram-guard',
        type: 'diagram',
        label: 'Guard/Attachment Map Diagram',
        description: 'Quick reference for common clipper guards and outcomes.',
      },
      {
        id: 'barbing-diagram-face-shape',
        type: 'diagram',
        label: 'Face-Shape to Style Routing Diagram',
        description: 'Match client face shape to recommended haircut families.',
      },
      {
        id: 'barbing-link',
        type: 'expert',
        label: 'Masterclass Reference: Barbering Foundations',
        description: 'External reference to expand technique and sanitation knowledge.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'catering',
    title: 'Catering',
    subtitle: 'Menu planning, food safety, plating standards, and service timing workflows',
    keyword: 'catering',
    color: '#86efac',
    assets: [
      {
        id: 'catering-handbook',
        type: 'pdf',
        label: '12-Week Catering Handbook (Offline PDF)',
        description: 'Weekly production plans, safety checklists, and service execution guides.',
      },
      {
        id: 'catering-diagram-food-safety',
        type: 'diagram',
        label: 'Food Safety Flowchart Diagram',
        description: 'Safe-prep → storage → service flow for reliable execution.',
      },
      {
        id: 'catering-diagram-timing',
        type: 'diagram',
        label: 'Service Timing & Heat Control Diagram',
        description: 'Reduce delays with a practical timeline for burners, holding, and plating.',
      },
      {
        id: 'catering-link',
        type: 'expert',
        label: 'Masterclass Reference: Catering Operations',
        description: 'External reference to strengthen operational discipline.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'hairdressing',
    title: 'Hairdressing',
    subtitle: 'Consultation, styling fundamentals, tool safety, and routine consistency',
    keyword: 'hairdressing',
    color: '#f97316',
    assets: [
      {
        id: 'hairdressing-handbook',
        type: 'pdf',
        label: '12-Week Hairdressing Handbook (Offline PDF)',
        description: 'Weekly practicals and client-ready style workflows.',
      },
      {
        id: 'hairdressing-diagram-consult',
        type: 'diagram',
        label: 'Consultation Checklist Diagram',
        description: 'Ask → assess → plan → confirm client steps.',
      },
      {
        id: 'hairdressing-diagram-care',
        type: 'diagram',
        label: 'Hair Care Routine Diagram',
        description: 'Aftercare routine for wash, condition, and styling consistency.',
      },
      {
        id: 'hairdressing-link',
        type: 'expert',
        label: 'Masterclass Reference: Hair Styling Techniques',
        description: 'External reference to grow technique and confidence.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'welding',
    title: 'Welding',
    subtitle: 'Structural welding fundamentals, joint preparation, and inspection quality checks',
    keyword: 'welding',
    color: '#22d3ee',
    assets: [
      {
        id: 'welding-handbook',
        type: 'pdf',
        label: '12-Week Welding Handbook (Offline PDF)',
        description: 'SMAW/MIG/TIG fundamentals, preparation steps, and inspection routines.',
      },
      {
        id: 'welding-diagram-joint',
        type: 'diagram',
        label: 'Joint Preparation Sequence Diagram',
        description: 'Fit-up and preparation sequence for consistent weld quality.',
      },
      {
        id: 'welding-diagram-safety',
        type: 'diagram',
        label: 'Welding Safety Checklist Diagram',
        description: 'PPE and workspace safety routine for reliable execution.',
      },
      {
        id: 'welding-link',
        type: 'expert',
        label: 'Masterclass Reference: Weld Quality Control',
        description: 'External reference to understand inspection approaches.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
]

function typePill(type: AssetType) {
  if (type === 'pdf') return 'PDF'
  if (type === 'diagram') return 'Diagram'
  return 'Masterclass Link'
}

function buildDiagramSvg(trackTitle: string, assetLabel: string, color: string) {
  const safeTrack = trackTitle.replace(/</g, '<').replace(/>/g, '>')
  const safeLabel = assetLabel.replace(/</g, '<').replace(/>/g, '>')
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="608" viewBox="0 0 1080 608">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${color}" stop-opacity="0.35"/>
        <stop offset="1" stop-color="#22d3ee" stop-opacity="0.10"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="608" rx="28" fill="#08111b"/>
    <rect x="30" y="30" width="1020" height="548" rx="22" fill="url(#g)" stroke="${color}" stroke-opacity="0.45"/>
    <text x="64" y="108" fill="#f4efe4" font-size="40" font-family="Arial" font-weight="800">EduMinds Diagram</text>
    <text x="64" y="152" fill="#f4efe4" font-size="24" font-family="Arial" opacity="0.9">${safeTrack}</text>
    <text x="64" y="196" fill="#f4efe4" font-size="22" font-family="Arial" opacity="0.9">${safeLabel}</text>

    <g opacity="0.92">
      <rect x="64" y="260" width="952" height="74" rx="16" fill="#0f1f2a" stroke="#f4efe4" stroke-opacity="0.12"/>
      <text x="92" y="308" fill="#f4efe4" font-size="22" font-family="Arial">Step 1</text>
      <circle cx="1000" cy="297" r="10" fill="${color}"/>

      <rect x="64" y="360" width="952" height="74" rx="16" fill="#0f1f2a" stroke="#f4efe4" stroke-opacity="0.12"/>
      <text x="92" y="408" fill="#f4efe4" font-size="22" font-family="Arial">Step 2</text>
      <circle cx="1000" cy="397" r="10" fill="${color}"/>

      <rect x="64" y="460" width="952" height="74" rx="16" fill="#0f1f2a" stroke="#f4efe4" stroke-opacity="0.12"/>
      <text x="92" y="508" fill="#f4efe4" font-size="22" font-family="Arial">Step 3</text>
      <circle cx="1000" cy="497" r="10" fill="${color}"/>
    </g>

    <text x="64" y="560" fill="#f4efe4" font-size="18" font-family="Arial" opacity="0.7">Offline-friendly diagram preview (generated).</text>
  </svg>
  `.trim()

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
  const [track, setTrack] = useState<TrackKey | 'all'>('all')
  const [assetType, setAssetType] = useState<AssetType | 'all'>('all')
  const [query, setQuery] = useState('')
  const [downloadStates, setDownloadStates] = useState<DownloadState>({})
  const [diagramPreview, setDiagramPreview] = useState<{ title: string; src: string } | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const tracks = track === 'all' ? TRACKS : TRACKS.filter((t) => t.key === track)

    return tracks
      .map((t) => {
        const assets = t.assets.filter((a) => {
          const matchesType = assetType === 'all' ? true : a.type === assetType
          if (!matchesType) return false
          if (!q) return true
          const haystack = `${t.title} ${t.subtitle} ${a.label} ${a.description}`.toLowerCase()
          return haystack.includes(q)
        })
        return { ...t, assets }
      })
      .filter((t) => t.assets.length > 0)
  }, [assetType, query, track])

  async function downloadPdf(trackKey: TrackKey) {
    const stateKey = `pdf-${trackKey}`
    setDownloadStates((prev) => ({ ...prev, [stateKey]: 'loading' }))

    try {
      // Offline-friendly: attempt to download a local static PDF (optional).
      // If it does not exist in your static folder, the download will error and show UI accordingly.
      const fileName = `${trackKey}_12week_handbook.pdf`
      const url = `${FRONTEND_ASSET_BASE}/${fileName}`
      const res = await fetch(url)
      if (!res.ok) throw new Error('PDF not found')
      const blob = await res.blob()
      const blobUrl = URL.createObjectURL(blob)

      const a = document.createElement('a')
      a.href = blobUrl
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(blobUrl)

      setDownloadStates((prev) => ({ ...prev, [stateKey]: 'done' }))
    } catch (e) {
      console.error(e)
      setDownloadStates((prev) => ({ ...prev, [stateKey]: 'error' }))
    }
  }

  function onOpenAsset(t: TrackResource, a: ResourceAsset) {
    if (a.type === 'diagram') {
      setDiagramPreview({
        title: `${t.title} - ${a.label}`,
        src: buildDiagramSvg(t.title, a.label, t.color),
      })
      return
    }

    if (a.type === 'pdf') {
      void downloadPdf(t.key)
      return
    }

    if (a.type === 'expert' && a.url) {
      try {
        const host = new URL(a.url).hostname
        // allow any host in dev; keep strict in production if desired
        if (!host) return
        window.open(a.url, '_blank', 'noopener,noreferrer')
      } catch {
        return
      }
    }
  }

  const trackKeys: Array<TrackKey | 'all'> = ['all', 'barbing', 'catering', 'hairdressing', 'welding']
  const assetKinds: Array<AssetType | 'all'> = ['all', 'pdf', 'diagram', 'expert']

  return (
    <section className="login-shell">
      <div className="flex w-full max-w-[1100px] flex-col gap-6 rounded-3xl border border-[rgba(244,239,228,0.12)] bg-[rgba(8,17,24,0.72)] p-4 shadow-[0_30px_80px_rgba(0,0,0,0.28)] backdrop-blur-[16px] sm:p-7 lg:p-10">
        <header>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="eyebrow">EduMinds Resource Hub</p>
              <h1 className="my-2 text-[clamp(1.55rem,4vw,2.1rem)] font-extrabold leading-tight text-[#f4efe4]">
                Search, download, and study by track
              </h1>
              <p className="m-0 text-sm text-[rgba(244,239,228,0.6)]">
                Filter by category and access offline study handbooks, diagrams, and masterclass references.
              </p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-7">
            <label className="mb-1 block text-[0.8rem] font-semibold text-[rgba(244,239,228,0.75)]" htmlFor="resource-search">
              Search resources
            </label>
            <div className="flex items-center gap-2 rounded-full border px-3 py-2" style={{ borderColor: 'rgba(244,239,228,0.14)', background: 'rgba(244,239,228,0.03)' }}>
              <Search size={16} className="shrink-0" style={{ color: 'rgba(244,239,228,0.55)' }} />
              <input
                id="resource-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type to filter titles, descriptions..."
                className="w-full bg-transparent text-[0.88rem] text-[#f4efe4] placeholder:text-[rgba(244,239,228,0.4)] outline-none"
              />
              {query.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="shrink-0 rounded-full border px-3 py-1 text-[0.78rem] font-semibold"
                  style={{ borderColor: 'rgba(244,239,228,0.18)', color: '#f4efe4', background: 'rgba(244,239,228,0.05)' }}
                  aria-label="Clear search"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-5">
            <div className="mb-1 flex items-center gap-2">
              <SlidersHorizontal size={18} style={{ color: 'rgba(34,211,238,0.9)' }} />
              <span className="text-[0.8rem] font-semibold text-[rgba(244,239,228,0.75)]">Filters</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {trackKeys.map((k) => {
                const active = track === k
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTrack(k)}
                    className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                    style={{
                      borderColor: active ? 'rgba(34,211,238,0.55)' : 'rgba(244,239,228,0.18)',
                      background: active ? 'rgba(34,211,238,0.12)' : 'rgba(244,239,228,0.04)',
                      color: active ? '#22d3ee' : 'rgba(244,239,228,0.68)',
                    }}
                    aria-pressed={active}
                  >
                    {k === 'all' ? 'All Tracks' : k}
                  </button>
                )
              })}
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              {assetKinds.map((k) => {
                const active = assetType === k
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setAssetType(k)}
                    className="rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase transition-colors"
                    style={{
                      borderColor: active ? 'rgba(242,137,37,0.55)' : 'rgba(244,239,228,0.18)',
                      background: active ? 'rgba(242,137,37,0.12)' : 'rgba(244,239,228,0.04)',
                      color: active ? '#f28925' : 'rgba(244,239,228,0.68)',
                    }}
                    aria-pressed={active}
                  >
                    {k === 'all' ? 'All Types' : k}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[rgba(244,239,228,0.12)] bg-[rgba(0,0,0,0.18)] p-6 text-[rgba(244,239,228,0.7)]">
            No resources match your filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((t) => (
              <div key={t.key} className="flex flex-col gap-3 rounded-[20px] border p-[18px]" style={{ borderColor: `${t.color}44`, background: `${t.color}10` }}>
                <div>
                  <p className="m-0 text-[0.98rem] font-bold text-[#f4efe4]">{t.title}</p>
                  <p className="mt-1 text-[0.78rem] text-[rgba(244,239,228,0.65)]">{t.subtitle}</p>
                </div>

                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {t.assets.map((a) => {
                    const stateKey = `pdf-${t.key}`
                    const downloadState = downloadStates[stateKey] ?? 'idle'
                    const icon = a.type === 'pdf' ? <FileText size={14} /> : a.type === 'diagram' ? <Download size={14} /> : <Globe size={14} />

                    return (
                      <li key={a.id}>
                        <button
                          type="button"
                          onClick={() => onOpenAsset(t, a)}
                          className="flex w-full min-h-[44px] items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors hover:bg-[rgba(244,239,228,0.06)]"
                          style={{ background: 'rgba(244,239,228,0.03)', borderColor: 'rgba(244,239,228,0.08)', color: 'rgba(244,239,228,0.85)' }}
                        >
                          <span style={{ color: t.color, marginTop: 2 }}>{icon}</span>
                          <span className="flex-1">
                            <span className="block text-[0.82rem] font-semibold">{a.label}</span>
                            <span className="block text-[0.72rem] text-[rgba(244,239,228,0.58)]">{a.description}</span>

                            {a.type === 'pdf' && (
                              <span
                                className="mt-1 inline-flex items-center gap-1 text-[0.72rem]"
                                style={{
                                  color:
                                    downloadState === 'done'
                                      ? '#86efac'
                                      : downloadState === 'error'
                                        ? '#fca5a5'
                                        : downloadState === 'loading'
                                          ? '#f4efe4'
                                          : t.color,
                                }}
                              >
                                {downloadState === 'loading' ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                                {downloadState === 'loading'
                                  ? 'Preparing PDF...'
                                  : downloadState === 'done'
                                    ? 'Downloaded'
                                    : downloadState === 'error'
                                      ? 'Not found (add PDF to /assets)'
                                      : 'Download PDF'}
                              </span>
                            )}

                            {a.type === 'diagram' && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[0.72rem]" style={{ color: t.color }}>
                                <Download size={12} /> Preview
                              </span>
                            )}

                            {a.type === 'expert' && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[0.72rem]" style={{ color: t.color }}>
                                <ExternalLink size={12} /> Open reference
                              </span>
                            )}
                          </span>

                          <span className="rounded-full border px-2 py-0.5 text-[0.63rem] uppercase" style={{ borderColor: `${t.color}66`, color: t.color }}>
                            {typePill(a.type)}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}

        <Link to="/dashboard" className="no-underline">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border px-4 py-2 text-[0.85rem] font-semibold" style={{ borderColor: 'rgba(34,211,238,0.35)', background: 'rgba(34,211,238,0.10)', color: '#22d3ee' }}>
            <ArrowLeft size={16} /> Back to Dashboard
          </span>
        </Link>
      </div>

      {diagramPreview && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[rgba(0,0,0,0.72)] p-4" onClick={() => setDiagramPreview(null)}>
          <div
            className="w-full max-w-[980px] rounded-2xl border border-[rgba(34,211,238,0.35)] bg-[rgba(8,17,24,0.95)] p-3"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="mb-2 mt-0 text-[0.86rem] font-semibold text-[#22d3ee]">{diagramPreview.title}</p>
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

