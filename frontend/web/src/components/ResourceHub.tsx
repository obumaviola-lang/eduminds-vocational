import { useMemo, useState } from 'react'
import { ArrowLeft, BookOpen, Download, ExternalLink, FileText, Globe, Loader2, Map, PlayCircle, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { API_ORIGIN } from '../api/config'

export type TrackKey =
  | 'marine-engine'
  | 'aquaculture'
  | 'welding'
  | 'plumbing'
  | 'fashion'
  | 'solar'
  | 'modern-grooming'
  | 'catering'
  | 'general'

export type AssetType = 'pdf' | 'schematic' | 'field' | 'video'

/** Offline-capable Markdown study guide rendered in an embedded module reader. */
export type ReadingModuleData = {
  id: string
  title: string
  markdown: string
}

const GROOMING_WEEK7_READING: ReadingModuleData = {
  id: 'grooming-week7-reading',
  title: 'Precision Framing, Edge-Ups & Fading Mechanics',
  markdown: `
## Precision Framing, Edge-Ups & Fading Mechanics

Week 7 of the Modern Grooming & Professional Barber Arts track turns raw fade work into a signature service. This offline study guide pairs with the tutorial video **TFOutBiXvFI** and the four technique markers below.

### 1. Area Prep & Holding Agent Application

- Sanitise the workspace and confirm clipper blades are clean and oiled.
- Apply a light holding/styling agent so the hair stays firm for crisp lines.
- Section the head and confirm the desired fade height before cutting.

### 2. Center U-Outline Trimmer Technique

- Use the trimmer to carve a clean **U** around the crown and nape.
- Keep the guide line steady; work from the centre outward for symmetry.
- Re-check both sides for even thickness before moving on.

### 3. Vertical Bar & Eyeball Alignment

- Connect the sideburns and temple corners with straight, balanced vertical bars.
- Align the bars with the client's eyebrows and ear landmarks.
- Avoid pulling skin — trim with relaxed, steady pressure.

### 4. Crisp Razor Finish & Final Look

- Use a straight razor (or clean safety razor) for a razor-sharp finish on edges.
- Apply toner, balm, and a light styling product for a polished finish.
- Do a final mirror check with the client and offer follow-up care tips.

### Bayelsa Industry Insight

Signature fades and sharp line-ups differentiate top barbers and justify premium pricing in Yenagoa. The centre U-outline and balanced vertical bars are exactly the techniques local clients evaluate on their first visit — practising them builds repeat patronage and referrals.

### Pre-Cut Checklist

- Clipper guards and blades sanitised and oiled
- Holding agent applied and hair sectioned
- Fade height confirmed with client
- Trimmer guide lines mapped (centre U, vertical bars)
- Aftercare products ready (toner, balm, styling cream)
`,
}

type ResourceAsset = {
  id: string
  label: string
  type: AssetType
  description: string
  url?: string // for external references
  content?: string[] // field-guide / reference steps shown in the in-app lightweight modal
}

type TrackResource = {
  key: TrackKey
  title: string
  subtitle: string
  color: string
  borderColor: string
  bgColor: string
  assets: ResourceAsset[]
}

type DownloadState = 'idle' | 'loading' | 'done' | 'error'

const TRACKS: TrackResource[] = [
  {
    key: 'marine-engine',
    title: 'Marine Engine Repair',
    subtitle: 'Outboard & inboard diagnostics, fuel systems, impeller rebuilds, and preventive maintenance',
    color: '#22d3ee',
    borderColor: '#22d3ee',
    bgColor: '#22d3ee',
    assets: [
      {
        id: 'marine-handbook',
        type: 'pdf',
        label: 'Marine Engine Practical Handbook (Offline PDF)',
        description: 'Comprehensive 8-week study guide with weekly objectives, activities, and checklists.',
      },
      {
        id: 'marine-schematic',
        type: 'schematic',
        label: 'Outboard Fuel System & Powerhead Schematic',
        description: 'Quick-reference diagram of fuel flow, carburetor jets, and lower unit components.',
      },
      {
        id: 'marine-field',
        type: 'field',
        label: 'Field Reference Card: Pre-Start Marine Inspection',
        description: 'Pocket checklist for battery terminals, fuel lines, oil levels, and cooling tell-tale streams.',
        content: [
          'Battery: confirm charge and secure terminals; disconnect negative before work.',
          'Fuel: check tank level, water separator filter, shut-off valve, and lines free of leaks.',
          'Oil: verify 2-stroke TC-W3 oil-fuel mix (50:1) or crankcase dipstick level.',
          'Cooling: confirm water intake screen is clear and tell-tale stream flows strongly.',
          'Belts & linkages: inspect throttle cable play and drive belt tension.',
          'Emergency: verify kill-switch lanyard clip functions immediately before departure.',
        ],
      },
      {
        id: 'marine-link',
        type: 'field',
        label: 'Masterclass Reference: Outboard Diagnostics',
        description: 'External reference video for marine powerhead overhaul and troubleshooting.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'aquaculture',
    title: 'Sustainable Aquaculture',
    subtitle: 'Earthen and tarpaulin farming, water chemistry, high-FCR nutrition, and eco-kiln smoking',
    color: '#86efac',
    borderColor: '#86efac',
    bgColor: '#86efac',
    assets: [
      {
        id: 'aqua-handbook',
        type: 'pdf',
        label: 'Sustainable Aquaculture Practical Handbook (Offline PDF)',
        description: 'Comprehensive 8-week study guide with weekly objectives, activities, and checklists.',
      },
      {
        id: 'aqua-schematic',
        type: 'schematic',
        label: 'Pond Layout, Aeration & Drainage Blueprint',
        description: 'Layout diagram for pond slope, inlet monk drain, and aeration venturi systems.',
      },
      {
        id: 'aqua-field',
        type: 'field',
        label: 'Field Reference Card: Water Quality Monitoring',
        description: 'Daily operational thresholds for DO, pH, ammonia, temperature, and feeding ratios.',
        content: [
          'Temperature: keep between 26–30 °C for optimal Clarias catfish metabolism.',
          'pH: test twice daily at 6 AM and 4 PM; maintain within 6.5–8.0.',
          'Dissolved Oxygen (DO): keep above 5.0 mg/L using aeration manifolds.',
          'Ammonia (NH3): keep below 0.02 mg/L; perform partial bottom drain water exchange.',
          'Feeding: feed 3–5% body weight twice daily based on response feeding to avoid waste.',
        ],
      },
      {
        id: 'aqua-link',
        type: 'field',
        label: 'Masterclass Reference: Fish Farm Operations',
        description: 'External reference for hatchery breeding, fingerling grading, and feed formulation.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'welding',
    title: 'Welding & Fabrication',
    subtitle: 'SMAW/MMAW fundamentals, electrode moisture control, joint preparation, and hot work safety',
    color: '#f97316',
    borderColor: '#f97316',
    bgColor: '#f97316',
    assets: [
      {
        id: 'welding-handbook',
        type: 'pdf',
        label: 'Welding & Fabrication Practical Handbook (Offline PDF)',
        description: 'Comprehensive 8-week study guide with weekly objectives, activities, and checklists.',
      },
      {
        id: 'welding-schematic',
        type: 'schematic',
        label: 'Weld Joint Beveling & Pass Progression Schematic',
        description: '30° V-groove preparation, root land, keyhole root pass, and multi-pass weave sequence.',
      },
      {
        id: 'welding-field',
        type: 'field',
        label: 'Field Reference Card: Hot Work Safety & Setup',
        description: 'Essential PPE, inverter calibration, polarity selection, and defect checks.',
        content: [
          'PPE: auto-darkening shade 10–12 helmet, fire-resistant leather gauntlets, spats, earplugs.',
          'Work Area: clear flammables in 10m radius; secure ground clamp directly to clean bare metal.',
          'Electrode Care: store E7018 low-hydrogen rods in portable holding oven at 120 °C.',
          'Settings: set DCEP polarity and calibrate amperage (~30-40A per mm electrode diameter).',
          'Inspection: chip slag thoroughly and inspect for undercut, porosity, or cold lap.',
        ],
      },
      {
        id: 'welding-link',
        type: 'field',
        label: 'Masterclass Reference: Industrial Weld Quality',
        description: 'External reference for ASME/AWS standard pipe welding and NDT inspection.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'plumbing',
    title: 'Plumbing & Irrigation Systems',
    subtitle: 'PPR heat fusion, drainage gradients, hydrostatic pressure tests, and booster pumps',
    color: '#38bdf8',
    borderColor: '#38bdf8',
    bgColor: '#38bdf8',
    assets: [
      {
        id: 'plumbing-handbook',
        type: 'pdf',
        label: 'Plumbing & Irrigation Practical Handbook (Offline PDF)',
        description: 'Comprehensive 8-week study guide covering PPR fusion, pressure testing, and booster pumps.',
      },
      {
        id: 'plumbing-schematic',
        type: 'schematic',
        label: 'Building Water Distribution & Drainage Loop Schematic',
        description: 'Schematic layout for cold/hot water distribution, P-traps, vents, and 1:40 drainage fall.',
      },
      {
        id: 'plumbing-field',
        type: 'field',
        label: 'Field Reference Card: PPR Heat Fusion & Pressure Test',
        description: 'Step-by-step instructions for 260°C fusion welding and 10 Bar hydrostatic testing.',
        content: [
          'Fusion Machine: heat polyfusion tool to 260 °C (green indicator on).',
          'Pipe Prep: square-cut pipe with ratchet shears; mark insertion depth with pencil.',
          'Heating: insert pipe and fitting into dies simultaneously without twisting; count dwell time.',
          'Joining: push joint firmly together within 4 seconds; hold steady for cooling duration.',
          'Pressure Test: fill line, bleed all air, pressurize to 10 Bar, and monitor gauge for 60 min.',
        ],
      },
      {
        id: 'plumbing-link',
        type: 'field',
        label: 'Masterclass Reference: Modern Plumbing & Pumps',
        description: 'External reference for automatic booster pump calibration and drip irrigation.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'fashion',
    title: 'Fashion Design & Garment Production',
    subtitle: 'Industrial lockstitch machines, pattern drafting, bespoke seams, and African wax print matching',
    color: '#c084fc',
    borderColor: '#c084fc',
    bgColor: '#c084fc',
    assets: [
      {
        id: 'fashion-handbook',
        type: 'pdf',
        label: 'Fashion Design & Garment Production Handbook (Offline PDF)',
        description: 'Comprehensive 8-week study guide covering sloper drafting, seam engineering, and tailoring.',
      },
      {
        id: 'fashion-schematic',
        type: 'schematic',
        label: 'Master Bodice & Trouser Pattern Block Schematic',
        description: 'Drafting proportions, grainlines, dart manipulation, and French curve layout guides.',
      },
      {
        id: 'fashion-field',
        type: 'field',
        label: 'Field Reference Card: Atelier Quality Checklist',
        description: 'Machine tension balancing, fabric cutting accuracy, and bespoke press-as-you-sew SOP.',
        content: [
          'Machine Check: test bobbin drop suspension (2cm drop under gentle jerk); check needle sharpness.',
          'Grainline: align pattern grainline arrow parallel to fabric selvedge before pinning.',
          'Motif Match: verify prominent African wax prints match symmetrically across center seams.',
          'Pressing: press every seam open or flat with tailor\'s ham immediately after stitching.',
          'Quality Audit: trim loose thread ends, check invisible zipper smoothness, and inspect hem level.',
        ],
      },
      {
        id: 'fashion-link',
        type: 'field',
        label: 'Masterclass Reference: Bespoke Tailoring & Slopers',
        description: 'External reference for professional pattern cutting and couture finishing.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'solar',
    title: 'Solar Energy & Inverter Systems',
    subtitle: 'PV array sizing, MPPT charge controllers, lithium battery banks, and hybrid inverter wiring',
    color: '#fbbf24',
    borderColor: '#fbbf24',
    bgColor: '#fbbf24',
    assets: [
      {
        id: 'solar-handbook',
        type: 'pdf',
        label: 'Solar Energy & Inverter Systems Handbook (Offline PDF)',
        description: 'Comprehensive 8-week study guide covering load sizing, MPPT setup, and battery banks.',
      },
      {
        id: 'solar-schematic',
        type: 'schematic',
        label: 'Hybrid Solar PV & Battery System Single-Line Diagram',
        description: 'Complete wiring schematic showing PV strings, DC combiner, MPPT, battery bank, and AC ATS.',
      },
      {
        id: 'solar-field',
        type: 'field',
        label: 'Field Reference Card: Solar Commissioning & Safety',
        description: 'Connection sequences, torque standards, surge arrestor placement, and earthing audits.',
        content: [
          'Sequence: always connect Battery bank FIRST, PV array SECOND, and AC loads LAST.',
          'Safety PPE: wear 1000V rated insulated gloves and use CAT III/IV multimeters.',
          'Torque: tighten battery terminal bolts to 9–11 Nm with torque wrench; apply terminal grease.',
          'Earthing: drive copper earth rod into moist soil; verify ground resistance is under 5 Ohms.',
          'Surge Protection: install Type 2 DC surge arrestor before MPPT and AC surge arrestor on main board.',
        ],
      },
      {
        id: 'solar-link',
        type: 'field',
        label: 'Masterclass Reference: Solar Inverter Installation',
        description: 'External reference for pure sine wave inverter commissioning and battery bank balancing.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'modern-grooming',
    title: 'Professional Barbing & Modern Grooming',
    subtitle: 'Hospital-grade sanitation, clipper fading mechanics, razor line-ups, and barbershop enterprise',
    color: '#06d6a0',
    borderColor: '#06d6a0',
    bgColor: '#06d6a0',
    assets: [
      {
        id: 'grooming-handbook',
        type: 'pdf',
        label: 'Modern Grooming Practical Handbook (Offline PDF)',
        description: 'Complete 8-week masterclass study guide with weekly objectives, activities, and checklists.',
      },
      {
        id: 'grooming-schematic',
        type: 'schematic',
        label: 'Fade Transition & Clipper Guard Guide Schematic',
        description: 'Guard numbers, open/closed lever positions, and 30° straight razor angle reference.',
      },
      {
        id: 'grooming-field',
        type: 'field',
        label: 'Field Reference Card: Station Prep & Sanitation',
        description: 'Hospital-grade sanitation protocol, clipper oiling, and razor-sharp edging rules.',
        content: [
          'Disinfection: submerge non-porous tools in 1:16 Barbicide for 10 minutes between clients.',
          'Clippers: spray 5-in-1 coolant with motor running; oil blades with 3 drops along teeth.',
          'Skin Inspection: check scalp for abrasions or moles; consult client on preferred fade height.',
          'Fading: establish parallel guidelines; blend upward with C-scoop motion and lever adjustments.',
          'Razor Finish: use single-use disposable blade at 30° on taut skin; apply soothing aftershave balm.',
        ],
      },
      {
        id: 'grooming-link',
        type: 'field',
        label: 'Week 7 Tutorial: Precision Framing, Edge-Ups & Fading Mechanics',
        description: 'Watch the step-by-step masterclass tutorial video for Week 7.',
        url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
      },
      {
        id: 'grooming-week7-reading',
        type: 'field',
        label: 'Week 7 Reading Module (Offline)',
        description: 'Precision Framing, Edge-Ups & Fading Mechanics — embedded study guide.',
      },
    ],
  },
  {
    key: 'catering',
    title: 'Catering & Culinary Arts',
    subtitle: 'HACCP food safety, precision knife mechanics, authentic Nigerian regional cuisine, and banquet catering',
    color: '#f59e0b',
    borderColor: '#f59e0b',
    bgColor: '#f59e0b',
    assets: [
      {
        id: 'catering-handbook',
        type: 'pdf',
        label: 'Catering & Culinary Arts Practical Handbook (Offline PDF)',
        description: 'Comprehensive 8-week study guide with weekly culinary recipes, knife skills, and HACCP logs.',
      },
      {
        id: 'catering-schematic',
        type: 'schematic',
        label: 'Commercial Kitchen HACCP Flow & Prep Station Blueprint',
        description: 'Color-coded station layout, food temperature danger zones, and banquet plating line setup.',
      },
      {
        id: 'catering-field',
        type: 'field',
        label: 'Field Reference Card: Kitchen Hygiene & Food Safety',
        description: 'Temperature thresholds, sanitizer concentrations, claw grip knife technique, and holding SOP.',
        content: [
          'Danger Zone: keep perishable food strictly out of the 5°C to 63°C temperature danger zone.',
          'Refrigeration: maintain cold storage below 4°C; store raw meats on lowest shelf below cooked food.',
          'Knife Safety: use pinch grip on blade and curl guide fingers into protective claw at all times.',
          'Sanitization: clean all food-contact surfaces with 100 ppm food-safe chlorine sanitizer.',
          'Buffet Holding: keep hot banquet dishes in water-pan chafing dishes above 63°C throughout service.',
        ],
      },
      {
        id: 'catering-link',
        type: 'field',
        label: 'Masterclass Reference: Commercial Banquet Catering',
        description: 'External reference for large-scale Nigerian event cooking and banquet logistics.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
  {
    key: 'general',
    title: 'General Vocational & Business Essentials',
    subtitle: 'Foundational vocational skills, jobsite safety, quality control, and trade entrepreneurship',
    color: '#a78bfa',
    borderColor: '#a78bfa',
    bgColor: '#a78bfa',
    assets: [
      {
        id: 'general-handbook',
        type: 'pdf',
        label: 'General Vocational & Business Handbook (Offline PDF)',
        description: 'Foundational study guide covering workplace safety, accounting, and business registration.',
      },
      {
        id: 'general-schematic',
        type: 'schematic',
        label: 'Workplace Safety & Diagnostic Troubleshooting Flowchart',
        description: 'Hazard identification flowchart, systematic 5-step fault isolation, and quality audits.',
      },
      {
        id: 'general-field',
        type: 'field',
        label: 'Start-a-Business Field Card',
        description: 'Pocket checklist for pricing, budgeting, client records, and service warranty agreements.',
        content: [
          'Pricing: calculate direct materials, labor hours, overhead, and set minimum 30% profit margin.',
          'Ledger: record daily gross receipts, fuel expenses, and supplier purchases in business cashbook.',
          'Brand: establish professional brand identity, clean shopfront signage, and active WhatsApp booking.',
          'Client Care: follow up with every client within 7 days; request reviews and referrals.',
          'Growth: reinvest 15% of monthly net income into higher-precision tools and technician training.',
        ],
      },
      {
        id: 'general-link',
        type: 'field',
        label: 'Masterclass Reference: Trade Enterprise Growth',
        description: 'External reference for scaling vocational repair shops and commercial contract bidding.',
        url: 'https://www.youtube.com/',
      },
    ],
  },
]

function typePill(type: AssetType): string {
  if (type === 'pdf') return 'PDF Handbook'
  if (type === 'schematic') return 'SVG Schematic'
  return 'Field Guide'
}

function typeIcon(type: AssetType) {
  if (type === 'pdf') return <FileText size={14} />
  if (type === 'schematic') return <Map size={14} />
  return <Globe size={14} />
}

/** Escape a string for safe embedding inside SVG/XML text content. */
function escapeSvgText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
}

function buildSchematicSvg(trackTitle: string, assetLabel: string, color: string) {
  const safeTrack = escapeSvgText(trackTitle)
  const safeLabel = escapeSvgText(assetLabel)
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
    <text x="64" y="108" fill="#f4efe4" font-size="40" font-family="Arial" font-weight="800">EduMinds Schematic</text>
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

    <text x="64" y="560" fill="#f4efe4" font-size="18" font-family="Arial" opacity="0.7">Offline-friendly schematic preview (generated).</text>
  </svg>
  `.trim()

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export default function ResourceHub() {
  const [track, setTrack] = useState<TrackKey | 'all'>('all')
  const [assetType, setAssetType] = useState<AssetType | 'all'>('all')
  const [query, setQuery] = useState('')
const [downloadStates, setDownloadStates] = useState<Record<string, DownloadState>>({})
  const [schematicPreview, setSchematicPreview] = useState<{ title: string; src: string } | null>(null)
  const [readingModule, setReadingModule] = useState<ReadingModuleData | null>(null)
  const [videoAsset, setVideoAsset] = useState<{ title: string; url: string } | null>(null)
  const [fieldGuide, setFieldGuide] = useState<{ title: string; steps: string[] } | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const tracks = track === 'all' ? TRACKS : TRACKS.filter((t: TrackResource) => t.key === track)

    return tracks
      .map((t: TrackResource) => {
        const assets = t.assets.filter((a: ResourceAsset) => {
          const matchesType = assetType === 'all' ? true : a.type === assetType
          if (!matchesType) return false
          if (!q) return true
          const haystack = `${t.title} ${t.subtitle} ${a.label} ${a.description}`.toLowerCase()
          return haystack.includes(q)
        })
        return { ...t, assets }
      })
      .filter((t: TrackResource) => t.assets.length > 0)
  }, [assetType, query, track])

  async function downloadPdf(trackKey: TrackKey) {
    const stateKey = `pdf-${trackKey}`
    setDownloadStates((prev) => ({ ...prev, [stateKey]: 'loading' }))

    try {
      // Point directly at the backend PDF handbook endpoint.
      const url = `${API_ORIGIN}/api/v1/tracks/${trackKey}/handbook.pdf`
      const res = await fetch(url)
      if (!res.ok) throw new Error('PDF not found')
      const blob = await res.blob()
      const blobUrl = URL.createObjectURL(blob)

      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `${trackKey}_practical_handbook.pdf`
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
    if (a.type === 'schematic') {
      setSchematicPreview({
        title: `${t.title} - ${a.label}`,
        src: buildSchematicSvg(t.title, a.label, t.color),
      })
      return
    }

    if (a.type === 'pdf') {
      void downloadPdf(t.key)
      return
    }

    if (a.id === 'grooming-link' && a.url) {
      setVideoAsset({ title: a.label, url: a.url })
      return
    }

    // Field guides render in a lightweight modal. When online, prefer the
    // server-served field guide (fresh copy / editable by admins) and fall
    // back to the embedded offline content if the fetch fails or we are offline.
    if (a.type === 'field') {
      if (a.content && a.content.length > 0) {
        setFieldGuide({ title: a.label, steps: a.content })
      }
      void (async () => {
        try {
          const res = await fetch(`${API_ORIGIN}/api/v1/tracks/${t.key}/field-guide`, {
            signal: AbortSignal.timeout(6000),
          })
          if (!res.ok) throw new Error('Field guide not found online')
          const data = (await res.json()) as { title?: string; steps?: string[] }
          if (data?.steps && Array.isArray(data.steps) && data.steps.length > 0) {
            setFieldGuide({
              title: data.title || a.label,
              steps: data.steps,
            })
          }
        } catch {
          // Keep the embedded offline content already set above.
        }
      })()
      return
    }

    if (a.url) {
      try {
        const host = new URL(a.url).hostname
        if (!host) return
        window.open(a.url, '_blank', 'noopener,noreferrer')
      } catch {
        return
      }
    }
  }

const trackKeys: Array<TrackKey | 'all'> = [
    'all',
    'marine-engine',
    'aquaculture',
    'welding',
    'plumbing',
    'fashion',
    'solar',
    'modern-grooming',
    'catering',
    'general',
  ]
  const assetKinds: Array<AssetType | 'all'> = ['all', 'pdf', 'schematic', 'field']

  return (
    <section className="login-shell">
      <div className="flex w-full max-w-[1100px] flex-col gap-6 rounded-3xl border border-[rgba(244,239,228,0.12)] bg-[rgba(8,17,24,0.72)] p-3 sm:p-6 lg:p-10 shadow-[0_30px_80px_rgba(0,0,0,0.28)] backdrop-blur-[16px]">
        <header>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="eyebrow">EduMinds Resource Hub</p>
              <h1 className="my-2 text-[clamp(1.55rem,4vw,2.1rem)] font-extrabold leading-tight text-[#f4efe4]">
                Search, download, and study by track
              </h1>
              <p className="m-0 text-sm text-[rgba(244,239,228,0.6)]">
                Filter by category and access offline study handbooks, schematics, and field guides.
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
              {trackKeys.map((k: TrackKey | 'all') => {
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
                    {k === 'all' ? 'All Tracks' : k.replace('-', ' ')}
                  </button>
                )
              })}
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              {assetKinds.map((k: AssetType | 'all') => {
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
            {filtered.map((t: TrackResource) => (
              <div key={t.key} className="flex flex-col gap-3 rounded-[20px] border p-[18px]" style={{ borderColor: `${t.color}44`, background: `${t.color}10` }}>
                <div>
                  <p className="m-0 text-[0.98rem] font-bold text-[#f4efe4]">{t.title}</p>
                  <p className="mt-1 text-[0.78rem] text-[rgba(244,239,228,0.65)]">{t.subtitle}</p>
                </div>

                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {t.assets.map((a: ResourceAsset) => {
                    const stateKey = `pdf-${t.key}`
                    const downloadState = downloadStates[stateKey] ?? 'idle'

                    return (
                      <li key={a.id}>
                        <button
                          type="button"
                          onClick={() => onOpenAsset(t, a)}
                          className="flex w-full min-h-[44px] items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors hover:bg-[rgba(244,239,228,0.06)]"
                          style={{ background: 'rgba(244,239,228,0.03)', borderColor: 'rgba(244,239,228,0.08)', color: 'rgba(244,239,228,0.85)' }}
                        >
                          <span style={{ color: t.color, marginTop: 2 }}>{typeIcon(a.type)}</span>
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
                                      ? 'Download failed'
                                      : 'Download PDF'}
                              </span>
                            )}

                            {a.type === 'schematic' && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[0.72rem]" style={{ color: t.color }}>
                                <Download size={12} /> Preview
                              </span>
                            )}

{a.type === 'field' && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[0.72rem]" style={{ color: t.color }}>
                                <ExternalLink size={12} /> {a.url?.includes('youtube') ? 'Watch tutorial' : 'Open reference'}
                              </span>
                            )}

{a.id === 'grooming-week7-reading' && (
                              <span
                                className="mt-1 inline-flex items-center gap-1 text-[0.72rem]"
                                style={{ color: t.color }}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setReadingModule((cur) =>
                                    cur?.id === GROOMING_WEEK7_READING.id
                                      ? null
                                      : GROOMING_WEEK7_READING
                                  )
                                }}
                              >
                                <BookOpen size={12} /> {readingModule?.id === GROOMING_WEEK7_READING.id ? 'Close reader' : 'Open reading module'}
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

{schematicPreview && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[rgba(0,0,0,0.72)] p-4" onClick={() => setSchematicPreview(null)}>
          <div
            className="w-full max-w-[980px] rounded-2xl border border-[rgba(34,211,238,0.35)] bg-[rgba(8,17,24,0.95)] p-3"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="mb-2 mt-0 text-[0.86rem] font-semibold text-[#22d3ee]">{schematicPreview.title}</p>
            <img
              src={schematicPreview.src}
              alt={schematicPreview.title}
              className="w-full max-w-full h-auto rounded-[10px] border border-[rgba(244,239,228,0.1)]"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      )}

{fieldGuide && (
        <div
          className="fixed inset-0 z-[205] flex items-center justify-center bg-[rgba(0,0,0,0.75)] p-4"
          onClick={() => setFieldGuide(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-[720px] flex-col overflow-hidden rounded-2xl border border-[rgba(244,239,228,0.15)] bg-[rgba(8,17,24,0.97)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={fieldGuide.title}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[rgba(244,239,228,0.1)] px-4 py-3">
              <span className="inline-flex items-center gap-2 text-[0.86rem] font-bold text-[#f4efe4]">
                <Globe size={16} style={{ color: '#22d3ee' }} />
                {fieldGuide.title}
              </span>
              <button
                type="button"
                onClick={() => setFieldGuide(null)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-[rgba(244,239,228,0.6)] hover:text-[#f4efe4]"
                aria-label="Close field guide"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-4" style={{ WebkitOverflowScrolling: 'touch' }}>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {fieldGuide.steps.map((step, i) => (
                  <li key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.72rem] font-bold"
                      style={{ background: 'rgba(34,211,238,0.16)', color: '#22d3ee' }}
                    >
                      {i + 1}
                    </span>
                    <span style={{ fontSize: '0.875rem', color: 'rgba(244,239,228,0.82)', lineHeight: 1.5 }}>
                      {step}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {videoAsset && (
        <div
          className="fixed inset-0 z-[215] flex items-center justify-center bg-[rgba(0,0,0,0.8)] p-4"
          onClick={() => setVideoAsset(null)}
        >
          <div
            className="w-full max-w-[820px] overflow-hidden rounded-2xl border border-[rgba(244,239,228,0.15)] bg-[rgba(8,17,24,0.97)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={videoAsset.title}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[rgba(244,239,228,0.1)] px-4 py-3">
              <span className="inline-flex items-center gap-2 text-[0.86rem] font-bold text-[#f4efe4]">
                <PlayCircle size={16} style={{ color: '#f472b6' }} />
                {videoAsset.title}
              </span>
              <button
                type="button"
                onClick={() => setVideoAsset(null)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-[rgba(244,239,228,0.6)] hover:text-[#f4efe4]"
                aria-label="Close video"
              >
                <X size={18} />
              </button>
            </div>
            <div className="aspect-video w-full">
              <iframe
                src={videoAsset.url}
                title={videoAsset.title}
                className="h-full w-full max-w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {readingModule && (
        <div
          className="fixed inset-0 z-[210] flex items-center justify-center bg-[rgba(0,0,0,0.75)] p-4"
          onClick={() => setReadingModule(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border border-[rgba(244,239,228,0.15)] bg-[rgba(8,17,24,0.97)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={readingModule.title}
          >
            <div
              className="flex items-center justify-between gap-3 border-b border-[rgba(244,239,228,0.1)] px-4 py-3"
            >
              <span className="inline-flex items-center gap-2 text-[0.86rem] font-bold text-[#f4efe4]">
                <BookOpen size={16} style={{ color: '#f472b6' }} />
                {readingModule.title}
              </span>
              <button
                type="button"
                onClick={() => setReadingModule(null)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-[rgba(244,239,228,0.6)] hover:text-[#f4efe4]"
                aria-label="Close reading module"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-4" style={{ WebkitOverflowScrolling: 'touch' }}>
              {readingModule.markdown.split('\n').map((line, i) => {
                const trimmed = line.trim()
                if (trimmed.startsWith('## ')) {
                  return (
                    <h2 key={i} style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f4efe4', margin: '12px 0 6px' }}>
                      {trimmed.slice(3)}
                    </h2>
                  )
                }
                if (trimmed.startsWith('### ')) {
                  return (
                    <h3 key={i} style={{ fontSize: '0.92rem', fontWeight: 600, color: '#f472b6', margin: '10px 0 4px' }}>
                      {trimmed.slice(4)}
                    </h3>
                  )
                }
                if (trimmed.startsWith('- ')) {
                  return (
                    <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', margin: '3px 0' }}>
                      <span style={{ color: '#f472b6', flexShrink: 0 }}>•</span>
                      <span style={{ fontSize: '0.86rem', color: 'rgba(244,239,228,0.82)', lineHeight: 1.5 }}>
                        {trimmed.slice(2)}
                      </span>
                    </div>
                  )
                }
                if (trimmed === '') {
                  return <div key={i} style={{ height: 8 }} />
                }
                return (
                  <p key={i} style={{ fontSize: '0.875rem', color: 'rgba(244,239,228,0.78)', lineHeight: 1.6, margin: '4px 0' }}>
                    {trimmed}
                  </p>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
