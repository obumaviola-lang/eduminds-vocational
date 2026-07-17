import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, Download, ExternalLink, FileText, Globe, Loader2 } from 'lucide-react'

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

type TrackKey = 'marine' | 'aquaculture' | 'welding'
type AssetType = 'pdf' | 'diagram' | 'expert'

interface ResourceAsset {
  id: string
  label: string
  type: AssetType
  description: string
  url?: string
}

interface TrackResource {
  key: TrackKey
  title: string
  subtitle: string
  keyword: string
  color: string
  assets: ResourceAsset[]
}

const VERIFIED_HOSTS = new Set([
  'nimasa.gov.ng',
  'ncdmb.gov.ng',
  'fmard.gov.ng',
  'fisheries.gov.ng',
  'coren.gov.ng',
  'son.gov.ng',
])

const RESOURCE_LIBRARY: TrackResource[] = [
  {
    key: 'marine',
    title: 'Marine Engine Repair',
    subtitle: 'Bayelsa river transport systems and coastal mechanics',
    keyword: 'marine',
    color: '#22d3ee',
    assets: [
      {
        id: 'marine-handbook',
        type: 'pdf',
        label: '12-Week Marine Engine Handbook',
        description: 'Complete PDF handbook generated from the Bayelsa-localized matrix.',
      },
      {
        id: 'marine-diagram-fuel',
        type: 'diagram',
        label: 'Fuel Flow & Lubrication Diagram',
        description: 'Quick-reference maintenance sequence for outboard diagnostics.',
      },
      {
        id: 'marine-diagram-cooling',
        type: 'diagram',
        label: 'Cooling and Corrosion Control Diagram',
        description: 'Visual checklist for brackish-water corrosion prevention.',
      },
      {
        id: 'marine-link-nimasa',
        type: 'expert',
        label: 'NIMASA Maritime Safety Resources',
        description: 'National maritime safety procedures and standards.',
        url: 'https://nimasa.gov.ng/',
      },
      {
        id: 'marine-link-ncdmb',
        type: 'expert',
        label: 'NCDMB Local Content Portal',
        description: 'Industry updates and local-content opportunities.',
        url: 'https://ncdmb.gov.ng/',
      },
    ],
  },
  {
    key: 'aquaculture',
    title: 'Sustainable Aquaculture',
    subtitle: 'Flood-resilient fish farming, post-harvest, and value chain readiness',
    keyword: 'aquaculture',
    color: '#86efac',
    assets: [
      {
        id: 'aquaculture-handbook',
        type: 'pdf',
        label: '12-Week Aquaculture Handbook',
        description: 'Localized fish-farming handbook including flood-season continuity planning.',
      },
      {
        id: 'aquaculture-diagram-pond',
        type: 'diagram',
        label: 'Flood-Resilient Pond Layout Diagram',
        description: 'Raised embankment and overflow design reference.',
      },
      {
        id: 'aquaculture-diagram-water',
        type: 'diagram',
        label: 'Water Quality Decision Flowchart',
        description: 'Action map for pH, dissolved oxygen, and ammonia control.',
      },
      {
        id: 'aquaculture-link-fmard',
        type: 'expert',
        label: 'Federal Ministry of Agriculture',
        description: 'Agriculture policy and support information.',
        url: 'https://fmard.gov.ng/',
      },
      {
        id: 'aquaculture-link-fisheries',
        type: 'expert',
        label: 'Federal Department of Fisheries',
        description: 'Aquaculture guidance and fisheries programmes.',
        url: 'https://fisheries.gov.ng/',
      },
    ],
  },
  {
    key: 'welding',
    title: 'Welding',
    subtitle: 'Structural welding, pipeline fabrication, and inspection quality control',
    keyword: 'welding',
    color: '#f97316',
    assets: [
      {
        id: 'welding-handbook',
        type: 'pdf',
        label: '12-Week Welding Handbook',
        description: 'Course guide spanning SMAW, MIG, TIG, and pipeline fabrication.',
      },
      {
        id: 'welding-diagram-joint',
        type: 'diagram',
        label: 'Joint Preparation Sequence Diagram',
        description: 'Practical weld-joint preparation and fit-up references.',
      },
      {
        id: 'welding-diagram-pipeline',
        type: 'diagram',
        label: 'Pipeline Root-Hot-Fill-Cap Flow',
        description: 'Process sequence for high-quality pipeline joints.',
      },
      {
        id: 'welding-link-coren',
        type: 'expert',
        label: 'COREN Certification Resources',
        description: 'Professional engineering and certification pathways.',
        url: 'https://coren.gov.ng/',
      },
      {
        id: 'welding-link-son',
        type: 'expert',
        label: 'SON Standards Catalogue',
        description: 'Nigerian standards relevant to fabrication quality checks.',
        url: 'https://son.gov.ng/',
      },
    ],
  },
]

type DownloadState = Record<string, 'idle' | 'loading' | 'done' | 'error'>

function typePill(type: AssetType): string {
  if (type === 'pdf') return 'PDF'
  if (type === 'diagram') return 'Diagram'
  return 'Verified Link'
}

function buildDiagramDataUri(track: string, label: string): string {
  const safeTrack = track.replace(/"/g, '')
  const safeLabel = label.replace(/"/g, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><rect width="960" height="540" fill="#091017"/><rect x="24" y="24" width="912" height="492" rx="20" fill="#0f1f2a" stroke="#22d3ee" stroke-width="2"/><text x="56" y="86" fill="#22d3ee" font-size="34" font-family="Arial">EduMinds Verified Diagram</text><text x="56" y="130" fill="#f4efe4" font-size="24" font-family="Arial">${safeTrack}</text><text x="56" y="170" fill="#cbd5e1" font-size="20" font-family="Arial">${safeLabel}</text><rect x="56" y="220" width="240" height="90" rx="12" fill="#173348"/><rect x="350" y="220" width="240" height="90" rx="12" fill="#173348"/><rect x="644" y="220" width="240" height="90" rx="12" fill="#173348"/><line x1="296" y1="265" x2="350" y2="265" stroke="#22d3ee" stroke-width="4"/><line x1="590" y1="265" x2="644" y2="265" stroke="#22d3ee" stroke-width="4"/><text x="132" y="274" fill="#d9f0e8" font-size="24" font-family="Arial">Step 1</text><text x="426" y="274" fill="#d9f0e8" font-size="24" font-family="Arial">Step 2</text><text x="720" y="274" fill="#d9f0e8" font-size="24" font-family="Arial">Step 3</text><text x="56" y="470" fill="#f28925" font-size="18" font-family="Arial">Designed for low-bandwidth viewing and offline screenshots.</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export default function ResourceHub() {
  const [trackFilter, setTrackFilter] = useState<TrackKey | 'all'>('all')
  const [assetFilter, setAssetFilter] = useState<AssetType | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [downloadStates, setDownloadStates] = useState<DownloadState>({})
  const [preview, setPreview] = useState<{ title: string; src: string } | null>(null)


  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const byTrack = trackFilter === 'all' ? RESOURCE_LIBRARY : RESOURCE_LIBRARY.filter((track) => track.key === trackFilter)

    return byTrack
      .map((track) => {
        const typeFilteredAssets = assetFilter === 'all' ? track.assets : track.assets.filter((asset) => asset.type === assetFilter)
        const searchedAssets = q
          ? typeFilteredAssets.filter((asset) => {
              const haystack = `${asset.label} ${asset.description} ${track.title} ${track.subtitle}`.toLowerCase()
              return haystack.includes(q)
            })
          : typeFilteredAssets

        return {
          ...track,
          assets: searchedAssets,
        }
      })
      .filter((track) => track.assets.length > 0)
  }, [assetFilter, searchQuery, trackFilter])


  async function downloadTrackHandbook(track: TrackResource) {
    const stateKey = `pdf-${track.key}`
    setDownloadStates((prev) => ({ ...prev, [stateKey]: 'loading' }))

    try {
      const token = localStorage.getItem('access_token')
      const skills = await axios.get<{ id: number; title: string }[]>(`${BACKEND_URL}/api/v1/skills`, {
        timeout: 10000,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })

      const matchedSkill = skills.data.find((skill) => skill.title.toLowerCase().includes(track.keyword))
      if (!matchedSkill) {
        throw new Error('Track not found')
      }

      const response = await axios.get(`${BACKEND_URL}/api/v1/handbook/${matchedSkill.id}/pdf`, {
        responseType: 'blob',
        timeout: 30000,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })

      const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
      const anchor = document.createElement('a')
      anchor.href = blobUrl
      anchor.download = `${track.title.replace(/\s+/g, '_')}_12Week_Handbook.pdf`
      document.body.appendChild(anchor)
      anchor.click()
      document.body.removeChild(anchor)
      window.URL.revokeObjectURL(blobUrl)

      setDownloadStates((prev) => ({ ...prev, [stateKey]: 'done' }))
    } catch (error) {
      console.error('[ResourceHub] Download failed:', error)
      setDownloadStates((prev) => ({ ...prev, [stateKey]: 'error' }))
    }
  }

  function openAsset(track: TrackResource, asset: ResourceAsset) {
    if (asset.type === 'pdf') {
      void downloadTrackHandbook(track)
      return
    }

    if (asset.type === 'diagram') {
      setPreview({ title: `${track.title} - ${asset.label}`, src: buildDiagramDataUri(track.title, asset.label) })
      return
    }

    if (asset.url) {
      try {
        const host = new URL(asset.url).hostname
        if (!VERIFIED_HOSTS.has(host)) return
        window.open(asset.url, '_blank', 'noopener,noreferrer')
      } catch {
        return
      }
    }
  }

  return (
    <section className="login-shell">
      <div className="flex w-full max-w-[1050px] flex-col gap-6 rounded-3xl border border-[rgba(244,239,228,0.12)] bg-[rgba(8,17,24,0.72)] p-4 shadow-[0_30px_80px_rgba(0,0,0,0.28)] backdrop-blur-[16px] sm:p-7 lg:p-10">
        <div>
          <p className="eyebrow">EduMinds Content Studio</p>
          <h1 className="my-2 text-[clamp(1.5rem,4vw,2rem)] font-extrabold leading-tight text-[#f4efe4]">
            Resource Hub for Marine, Aquaculture, and Welding
          </h1>
          <p className="m-0 text-sm text-[rgba(244,239,228,0.6)]">
            Filter by track and open verified resources built for Bayelsa-focused vocational execution.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-2">
            <label className="text-[0.8rem] font-semibold text-[rgba(244,239,228,0.75)]" htmlFor="resource-search">
              Search resources
            </label>
            <div className="flex w-full items-center gap-2 rounded-full border px-3 py-2" style={{ borderColor: 'rgba(244,239,228,0.14)', background: 'rgba(244,239,228,0.03)' }}>
              <input
                id="resource-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type to filter titles..."
                className="w-full bg-transparent text-[0.85rem] text-[#f4efe4] placeholder:text-[rgba(244,239,228,0.4)] outline-none"
              />
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="shrink-0 rounded-full px-3 py-1 text-[0.78rem] font-semibold"
                  style={{ border: '1px solid rgba(244,239,228,0.18)', color: '#f4efe4', background: 'rgba(244,239,228,0.05)' }}
                  aria-label="Clear search"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['all', 'marine', 'aquaculture', 'welding'] as const).map((key) => (
              <button

                key={key}
                type="button"
                onClick={() => setTrackFilter(key)}
                className="cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-all"
                style={{
                  borderColor: trackFilter === key ? 'rgba(34,211,238,0.55)' : 'rgba(244,239,228,0.18)',
                  background: trackFilter === key ? 'rgba(34,211,238,0.12)' : 'rgba(244,239,228,0.04)',
                  color: trackFilter === key ? '#22d3ee' : 'rgba(244,239,228,0.68)',
                }}
              >
                {key === 'all' ? 'All Tracks' : key}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {(['all', 'pdf', 'diagram', 'expert'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setAssetFilter(kind)}
                className="cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase transition-all"
                style={{
                  borderColor: assetFilter === kind ? 'rgba(242,137,37,0.55)' : 'rgba(244,239,228,0.18)',
                  background: assetFilter === kind ? 'rgba(242,137,37,0.12)' : 'rgba(244,239,228,0.04)',
                  color: assetFilter === kind ? '#f28925' : 'rgba(244,239,228,0.68)',
                }}
              >
                {kind}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTracks.map((track) => (
            <div
              key={track.key}
              className="flex flex-col gap-3 rounded-[20px] border p-[18px]"
              style={{ borderColor: `${track.color}44`, background: `${track.color}10` }}
            >
              <div>
                <p className="m-0 text-[0.98rem] font-bold text-[#f4efe4]">{track.title}</p>
                <p className="mt-1 text-[0.78rem] text-[rgba(244,239,228,0.65)]">{track.subtitle}</p>
              </div>

              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {track.assets.map((asset) => {
                  const key = `${track.key}-${asset.id}`
                  const downloadState = downloadStates[`pdf-${track.key}`] ?? 'idle'
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        onClick={() => openAsset(track, asset)}
                        className="flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors hover:bg-[rgba(244,239,228,0.06)]"
                        style={{
                          background: 'rgba(244,239,228,0.03)',
                          borderColor: 'rgba(244,239,228,0.08)',
                          color: 'rgba(244,239,228,0.85)',
                        }}
                      >
                        <span style={{ color: track.color, marginTop: 1 }}>
                          {asset.type === 'pdf' ? <FileText size={14} /> : asset.type === 'diagram' ? <Download size={14} /> : <Globe size={14} />}
                        </span>
                        <span className="flex-1">
                          <span className="block text-[0.82rem] font-semibold">{asset.label}</span>
                          <span className="block text-[0.72rem] text-[rgba(244,239,228,0.58)]">{asset.description}</span>
                          {asset.type === 'pdf' && (
                            <span className="mt-1 inline-flex items-center gap-1 text-[0.72rem]" style={{ color: downloadState === 'done' ? '#86efac' : downloadState === 'error' ? '#fca5a5' : track.color }}>
                              {downloadState === 'loading' ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                              {downloadState === 'loading' ? 'Generating PDF...' : downloadState === 'done' ? 'Downloaded' : downloadState === 'error' ? 'Retry download' : 'Download PDF'}
                            </span>
                          )}
                        </span>
                        <span className="rounded-full border px-2 py-0.5 text-[0.63rem] uppercase" style={{ borderColor: `${track.color}66`, color: track.color }}>
                          {typePill(asset.type)}
                        </span>
                        {asset.type === 'expert' && <ExternalLink size={13} style={{ color: track.color, flexShrink: 0, marginTop: 1 }} />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <Link to="/dashboard" className="ghost-button inline-flex w-fit no-underline">
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {preview && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[rgba(0,0,0,0.72)] p-4" onClick={() => setPreview(null)}>
          <div className="w-full max-w-[920px] rounded-2xl border border-[rgba(34,211,238,0.35)] bg-[rgba(8,17,24,0.95)] p-3" onClick={(event) => event.stopPropagation()}>
            <p className="mb-2 mt-0 text-[0.86rem] font-semibold text-[#22d3ee]">{preview.title}</p>
            <img src={preview.src} alt={preview.title} className="w-full rounded-[10px] border border-[rgba(244,239,228,0.1)]" loading="lazy" decoding="async" />
          </div>
        </div>
      )}
    </section>
  )
}