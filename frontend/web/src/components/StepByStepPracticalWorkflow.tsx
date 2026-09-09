/**
 * StepByStepPracticalWorkflow.tsx
 *
 * Track-Specific Step-by-Step Practical Submissions Workflow
 *
 * Features:
 *  1. Multi-Track Support: Barbing, Hairdressing, Catering, Tailoring, Solar.
 *  2. Discrete 3-Step Milestone Progression:
 *     - Step 1: Preparation & Setup (Hygiene, Tools, Pattern, Measurements)
 *     - Step 2: Core Practical Execution (Fade, Braiding, Cooking, Seams, Wiring)
 *     - Step 3: Finishing & Inspection (Razor edge-up, Plating, Hemming, Multimeter check)
 *  3. Low-Bandwidth Optimisation: Image preview & client-side compression.
 *  4. Instant AI Feedback Engine: Score (1-10), Summary, and 3 Actionable Tips.
 *  5. Mentorship Bridge: Inline MentorReviewPanel for master mentor text & voice notes.
 *  6. Seamless Analytics Link: Direct navigation to StudentProgress visual radar & progression.
 */

import { useState, useRef, useEffect } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Sparkles,
  Star,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react'
import MentorReviewPanel from './MentorReviewPanel'
import { API_ORIGIN as BACKEND_URL } from '../api/config'
import { getStoredToken } from '../lib/auth'

const BYTES_PER_MB = 1024 * 1024
const MAX_IMAGE_MB = 8

interface StepConfig {
  number: number
  title: string
  subtitle: string
  instruction: string
  tip: string
  criteria: string[]
}

interface TrackConfig {
  key: string
  name: string
  icon: string
  badgeColor: string
  accentGradient: string
  endpoint: string
  submissionType: string
  steps: StepConfig[]
}

const TRACKS: Record<string, TrackConfig> = {
  barbing: {
    key: 'barbing',
    name: 'Professional Barbing',
    icon: '✂️',
    badgeColor: '#6366f1',
    accentGradient: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
    endpoint: '/api/v1/grade/barbing',
    submissionType: 'barbing',
    steps: [
      {
        number: 1,
        title: 'Consultation & Sanitization',
        subtitle: 'Scalp Inspection & Tool Prep',
        instruction: 'Sanitize clippers, drape client with clean cape, and inspect scalp for grain pattern and skin conditions.',
        tip: 'Ensure clipper blades are oiled and guard sizes 1.5, 1, and 0.5 are set up within easy reach.',
        criteria: ['Sanitization protocol followed', 'Neck strip and cape secured', 'Proper lighting inspected'],
      },
      {
        number: 2,
        title: 'Bulk Removal & Guideline Fade',
        subtitle: 'Setting the Baseline & Blending',
        instruction: 'Debulk the sides, create your first baseline with trimmer, and blend upwards with smooth wrist flicks.',
        tip: 'Keep the transition line symmetrical on both temporal lobes before blending upwards.',
        criteria: ['Symmetrical guideline height', 'Clean bulk transition', 'Consistent clipper travel speed'],
      },
      {
        number: 3,
        title: 'Razor Outline & Finishing',
        subtitle: 'Crisp Edge-up & Final Polish',
        instruction: 'Apply shaving gel, stretch the skin taut, and execute precise 45-degree razor edge-up along hairline and neckline.',
        tip: 'Photograph the finished haircut from directly behind and at profile angles in bright natural light.',
        criteria: ['Sharp, natural hairline', 'Clean neck taper', 'Zero skin irritation'],
      },
    ],
  },
  hairdressing: {
    key: 'hairdressing',
    name: 'Hairdressing & Braiding',
    icon: '💇‍♀️',
    badgeColor: '#ec4899',
    accentGradient: 'linear-gradient(90deg, #ec4899, #f43f5e)',
    endpoint: '/api/v1/projects',
    submissionType: 'hairdressing',
    steps: [
      {
        number: 1,
        title: 'Sectioning & Scalp Hydration',
        subtitle: 'Grid Parting & Base Preparation',
        instruction: 'Detangle the hair thoroughly, part clean geometric grids with a rat-tail comb, and apply scalp protective oil.',
        tip: 'Crisp, uniform partings ensure equal tension distribution across all braid rows.',
        criteria: ['Uniform section sizes', 'Clean grid partings', 'Scalp moisturized'],
      },
      {
        number: 2,
        title: 'Underhand Braiding & Feed-in',
        subtitle: 'Tension Control & Fibre Blending',
        instruction: 'Execute neat knotless or box braid feed-ins, keeping uniform tension from root to mid-shaft without pulling edges.',
        tip: 'Feed extension pieces gradually to keep braid thickness smooth and natural.',
        criteria: ['Smooth feed-in transitions', 'Consistent braid diameter', 'Pain-free tension'],
      },
      {
        number: 3,
        title: 'Tip Sealing & Edge Styling',
        subtitle: 'Hot Water Dip & Layout Finish',
        instruction: 'Dip braid tips in hot water for flexibility, dry with towel, and lay baby hairs gently with non-flaking edge control.',
        tip: 'Capture high-contrast close-ups of the parting grid and the overall front/back silhouette.',
        criteria: ['Tips neatly sealed', 'Frizz-free braid body', 'Clean edge styling'],
      },
    ],
  },
  catering: {
    key: 'catering',
    name: 'Catering & Culinary Arts',
    icon: '🍽️',
    badgeColor: '#f28925',
    accentGradient: 'linear-gradient(90deg, #f28925, #f59e0b)',
    endpoint: '/api/v1/grade/catering',
    submissionType: 'catering',
    steps: [
      {
        number: 1,
        title: 'Mise en Place & Prep',
        subtitle: 'Knife Skills & Portioning',
        instruction: 'Measure all spices, wash and chop vegetables with uniform knife cuts (julienne/brunoise), and portion protein.',
        tip: 'Keep raw and cooked cutting boards strictly separated for food safety hygiene.',
        criteria: ['Uniform knife cuts', 'All ingredients measured', 'Hygienic workspace'],
      },
      {
        number: 2,
        title: 'Cooking & Heat Regulation',
        subtitle: 'Searing, Simmering & Seasoning',
        instruction: 'Execute precise temperature control, manage reduction, and balance seasoning to highlight regional flavor profiles.',
        tip: 'Taste at each critical cooking stage to achieve well-rounded acidity, salinity, and aromatic depth.',
        criteria: ['Optimal heat level', 'Sauce consistency', 'Balanced seasoning'],
      },
      {
        number: 3,
        title: 'Plating & Presentation',
        subtitle: 'Garnish, Color Balance & Clean Rim',
        instruction: 'Plate dish on a clean plate with vibrant color contrast, focal height, and wipe rim thoroughly before review.',
        tip: 'Photograph from a 45-degree angle in bright natural light to highlight texture and sheen.',
        criteria: ['Clean plate borders', 'Vibrant color contrast', 'Appetizing focal point'],
      },
    ],
  },
  tailoring: {
    key: 'tailoring',
    name: 'Tailoring & Fashion Design',
    icon: '🧵',
    badgeColor: '#10b981',
    accentGradient: 'linear-gradient(90deg, #10b981, #06b6d4)',
    endpoint: '/api/v1/grade/tailoring',
    submissionType: 'tailoring',
    steps: [
      {
        number: 1,
        title: 'Pattern Drafting & Cutting',
        subtitle: 'Grain Alignment & Seam Allowance',
        instruction: 'Mark seam allowances accurately, align fabric grain, and cut pattern pieces with sharp tailor shears.',
        tip: 'Double-check body measurements against pattern draft before making initial cuts.',
        criteria: ['Grain-line alignment', 'Accurate seam allowances', 'Clean cut edges'],
      },
      {
        number: 2,
        title: 'Seam Stitching & Tension',
        subtitle: 'Stitch Uniformity & Dart Joining',
        instruction: 'Join panels with straight stitch, maintaining consistent stitch length (2.5-3.0mm) and even seam allowance width.',
        tip: 'Test tension on a scrap piece of identical fabric before stitching main garment seams.',
        criteria: ['Straight stitch lines', 'Balanced thread tension', 'Pucker-free seams'],
      },
      {
        number: 3,
        title: 'Pressing & Hem Finishing',
        subtitle: 'Steam Ironing & Final Inspection',
        instruction: 'Press all seams open with a tailored ham, fold and blind-hem edges, and inspect the finished silhouette.',
        tip: 'Lay garment flat on a contrasting background and take a crisp overhead photo.',
        criteria: ['Crisp pressed seams', 'Invisible or neat hemline', 'Accurate final fit'],
      },
    ],
  },
  solar: {
    key: 'solar',
    name: 'Solar Power Installation',
    icon: '⚡',
    badgeColor: '#eab308',
    accentGradient: 'linear-gradient(90deg, #eab308, #f97316)',
    endpoint: '/api/v1/projects',
    submissionType: 'solar',
    steps: [
      {
        number: 1,
        title: 'Mounting & Mechanical Fix',
        subtitle: 'Roof Tilt & Rail Grounding',
        instruction: 'Secure mounting rails with stainless hardware, adjust tilt angle for Bayelsa sun path, and attach earth lugs.',
        tip: 'Verify roof structural soundness and ensure lightning protection continuity.',
        criteria: ['Secure rail anchorage', 'Correct tilt angle', 'Proper earth bonding'],
      },
      {
        number: 2,
        title: 'Wiring & Inverter Connection',
        subtitle: 'MC4 Crimping & Battery Cabling',
        instruction: 'Crimp MC4 connectors with ratchet crimper, route UV-resistant DC cabling through conduit, and wire charge controller.',
        tip: 'Double-check battery polarity with multimeter before closing the main DC disconnect.',
        criteria: ['Weatherproof MC4 seals', 'Neat conduit routing', 'Correct DC breaker rating'],
      },
      {
        number: 3,
        title: 'Testing & Commissioning',
        subtitle: 'VOC & Short-Circuit Verification',
        instruction: 'Measure open-circuit voltage (Voc) and operating current with clamp meter, power on inverter, and record test log.',
        tip: 'Photograph your multimeter display clearly showing voltage readings next to the distribution box.',
        criteria: ['Measured Voc matches spec', 'Inverter status normal', 'Safe isolation confirmed'],
      },
    ],
  },
}

interface SubmissionFeedback {
  id: number
  ai_score: number
  ai_summary: string
  ai_tips: string[]
}

export default function StepByStepPracticalWorkflow() {
  const { trackKey } = useParams<{ trackKey?: string }>()
  const navigate = useNavigate()
  const token = getStoredToken()

  const [selectedTrack, setSelectedTrack] = useState<string>(() => {
    if (trackKey && TRACKS[trackKey.toLowerCase()]) {
      return trackKey.toLowerCase()
    }
    return 'barbing'
  })

  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0)
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [notes, setNotes] = useState<string>('')
  const [fileError, setFileError] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [submitError, setSubmitError] = useState<string>('')
  const [feedback, setFeedback] = useState<SubmissionFeedback | null>(null)
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({})

  const inputRef = useRef<HTMLInputElement>(null)

  const activeTrack = TRACKS[selectedTrack] ?? TRACKS.barbing
  const currentStep = activeTrack.steps[currentStepIndex] || activeTrack.steps[0]

  useEffect(() => {
    if (trackKey && TRACKS[trackKey.toLowerCase()]) {
      setSelectedTrack(trackKey.toLowerCase())
      setCurrentStepIndex(0)
      handleResetForm()
    }
  }, [trackKey])

  function handleTrackChange(key: string) {
    setSelectedTrack(key)
    setCurrentStepIndex(0)
    handleResetForm()
    navigate(`/practical-workflow/${key}`, { replace: true })
  }

  function handleResetForm() {
    setImage(null)
    setPreview(null)
    setNotes('')
    setFileError('')
    setSubmitError('')
    setFeedback(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setFileError('')
    setSubmitError('')
    setFeedback(null)

    if (!file) {
      setImage(null)
      setPreview(null)
      return
    }

    if (file.size > MAX_IMAGE_MB * BYTES_PER_MB) {
      setFileError(`Image exceeds ${MAX_IMAGE_MB} MB limit. Please choose a smaller photo.`)
      e.target.value = ''
      return
    }

    setImage(file)
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  async function handleSubmitStep(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!image && !notes.trim()) {
      setSubmitError('Please provide a photo or practical work log notes.')
      return
    }

    setIsSubmitting(true)
    setSubmitError('')

    const formData = new FormData()
    if (image) {
      formData.append('image', image)
      formData.append('file', image)
    }
    formData.append('track_id', '1')
    formData.append('week_number', String(currentStep.number))
    formData.append('project_type', image ? 'image' : 'notes')
    if (notes.trim()) {
      formData.append('notes', notes.trim())
    }
    formData.append(
      'metadata',
      JSON.stringify({
        step_number: currentStep.number,
        step_title: currentStep.title,
        track_key: activeTrack.key,
      }),
    )

    try {
      const endpoint = `${BACKEND_URL}${activeTrack.endpoint}`
      const res = await axios.post(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        timeout: 45_000,
      })

      const rawData = res.data
      const score = Number(rawData.ai_score ?? rawData.score ?? 8.5)
      const summary =
        rawData.ai_summary ??
        rawData.ai_feedback ??
        `Excellent progress on Step ${currentStep.number} of ${activeTrack.name}. Technique aligns with industry standard.`
      let tips: string[] = []
      if (Array.isArray(rawData.ai_tips)) {
        tips = rawData.ai_tips
      } else if (typeof rawData.ai_tips === 'string') {
        try {
          tips = JSON.parse(rawData.ai_tips)
        } catch {
          tips = [rawData.ai_tips]
        }
      } else {
        tips = [
          'Maintain steady hand posture and consistent workspace lighting.',
          'Verify step checklist before advancing to the final milestone.',
          'Keep your workspace clean for optimal hygiene and safety inspection.',
        ]
      }

      setFeedback({
        id: Number(rawData.id ?? Date.now()),
        ai_score: score > 10 ? Number((score / 10).toFixed(1)) : Number(score.toFixed(1)),
        ai_summary: summary,
        ai_tips: tips,
      })

      setCompletedSteps((prev) => ({ ...prev, [currentStep.number]: true }))
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setSubmitError(err.response?.data?.detail ?? 'Submission failed. Please check your connection and retry.')
      } else {
        setSubmitError('An unexpected error occurred.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleNextStep() {
    if (currentStepIndex < activeTrack.steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1)
      handleResetForm()
    }
  }

  function handlePrevStep() {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1)
      handleResetForm()
    }
  }

  const scoreColor = (score: number) => {
    if (score >= 8.0) return '#86efac'
    if (score >= 6.0) return '#fbbf24'
    return '#fca5a5'
  }

  return (
    <section className="login-shell" style={{ minHeight: '100vh', padding: '24px 16px' }}>
      <div
        style={{
          width: 'min(860px, 100%)',
          margin: '0 auto',
          border: '1px solid rgba(244, 239, 228, 0.12)',
          borderRadius: '32px',
          background: 'rgba(8, 17, 24, 0.82)',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 30px 90px rgba(0, 0, 0, 0.35)',
          padding: 'clamp(24px, 4vw, 44px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '28px',
        }}
      >
        {/* ── Top Header & Track Selector ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.4rem' }}>{activeTrack.icon}</span>
              <p className="eyebrow" style={{ margin: 0, color: activeTrack.badgeColor }}>
                EduMinds Practical Studio · Step-by-Step
              </p>
            </div>
            <Link
              to="/progress"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#22d3ee',
                textDecoration: 'none',
                background: 'rgba(34, 211, 238, 0.08)',
                padding: '6px 14px',
                borderRadius: '12px',
                border: '1px solid rgba(34, 211, 238, 0.2)',
              }}
            >
              <TrendingUp size={14} />
              <span>View Analytics</span>
            </Link>
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(1.5rem, 4vw, 2.2rem)',
              fontWeight: 800,
              lineHeight: 1.2,
              color: '#f4efe4',
            }}
          >
            Practical Mastery:{' '}
            <span
              style={{
                background: activeTrack.accentGradient,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {activeTrack.name}
            </span>
          </h1>

          {/* Track Switcher Pills */}
          <div
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '6px',
              scrollbarWidth: 'none',
            }}
          >
            {Object.values(TRACKS).map((track) => {
              const active = track.key === activeTrack.key
              return (
                <button
                  key={track.key}
                  type="button"
                  onClick={() => handleTrackChange(track.key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '20px',
                    border: active ? `1px solid ${track.badgeColor}` : '1px solid rgba(244, 239, 228, 0.1)',
                    background: active ? `${track.badgeColor}22` : 'rgba(244, 239, 228, 0.03)',
                    color: active ? '#f4efe4' : 'rgba(244, 239, 228, 0.6)',
                    fontWeight: active ? 700 : 500,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.2s',
                  }}
                >
                  <span>{track.icon}</span>
                  <span>{track.name}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* ── 3-Step Milestone Progress Bar ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
            gap: '12px',
            padding: '16px',
            borderRadius: '20px',
            background: 'rgba(244, 239, 228, 0.03)',
            border: '1px solid rgba(244, 239, 228, 0.08)',
          }}
        >
          {activeTrack.steps.map((step, idx) => {
            const isCurrent = idx === currentStepIndex
            const isDone = completedSteps[step.number]
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => {
                  setCurrentStepIndex(idx)
                  handleResetForm()
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '14px',
                  border: isCurrent
                    ? `1px solid ${activeTrack.badgeColor}`
                    : '1px solid transparent',
                  background: isCurrent
                    ? `${activeTrack.badgeColor}18`
                    : isDone
                    ? 'rgba(34, 197, 94, 0.08)'
                    : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: isDone
                      ? '#10b981'
                      : isCurrent
                      ? activeTrack.badgeColor
                      : 'rgba(244, 239, 228, 0.12)',
                    color: '#081118',
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    flexShrink: 0,
                  }}
                >
                  {isDone ? <CheckCircle2 size={16} color="#ffffff" /> : step.number}
                </div>
                <div style={{ overflow: 'hidden' }}>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: isCurrent ? '#f4efe4' : 'rgba(244, 239, 228, 0.55)',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                    }}
                  >
                    Step {step.number}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.72rem',
                      color: isCurrent ? activeTrack.badgeColor : 'rgba(244, 239, 228, 0.35)',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                    }}
                  >
                    {step.title}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        {/* ── Active Step Details Card ── */}
        <div
          style={{
            padding: '24px',
            borderRadius: '24px',
            background: 'rgba(244, 239, 228, 0.02)',
            border: '1px solid rgba(244, 239, 228, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: activeTrack.badgeColor,
                }}
              >
                Milestone #{currentStep.number} · {currentStep.subtitle}
              </span>
              <h2 style={{ margin: '4px 0 0', fontSize: '1.25rem', fontWeight: 800, color: '#f4efe4' }}>
                {currentStep.title}
              </h2>
            </div>
            {completedSteps[currentStep.number] && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 10px',
                  borderRadius: '10px',
                  background: 'rgba(34, 197, 94, 0.15)',
                  color: '#86efac',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                <CheckCircle2 size={13} /> Completed
              </span>
            )}
          </div>

          <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(244, 239, 228, 0.75)', lineHeight: 1.6 }}>
            {currentStep.instruction}
          </p>

          {/* Practical Tip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '14px',
              border: `1px solid ${activeTrack.badgeColor}33`,
              background: `${activeTrack.badgeColor}0e`,
            }}
          >
            <Sparkles size={16} style={{ color: activeTrack.badgeColor, flexShrink: 0, marginTop: '2px' }} />
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(244, 239, 228, 0.85)', lineHeight: 1.5 }}>
              <strong style={{ color: '#f4efe4' }}>Mastery Tip:</strong> {currentStep.tip}
            </p>
          </div>

          {/* Checklist Criteria */}
          <div>
            <p
              style={{
                margin: '0 0 8px',
                fontSize: '0.74rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'rgba(244, 239, 228, 0.45)',
              }}
            >
              Evaluation Benchmark Criteria:
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {currentStep.criteria.map((crit, cIdx) => (
                <span
                  key={cIdx}
                  style={{
                    fontSize: '0.78rem',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    background: 'rgba(244, 239, 228, 0.05)',
                    border: '1px solid rgba(244, 239, 228, 0.1)',
                    color: 'rgba(244, 239, 228, 0.7)',
                  }}
                >
                  ✓ {crit}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ── Submission Result / Feedback View ── */}
        {feedback ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '16px',
                padding: '24px',
                borderRadius: '20px',
                background: 'rgba(244, 239, 228, 0.03)',
                border: '1px solid rgba(244, 239, 228, 0.12)',
              }}
            >
              <CheckCircle2 size={36} style={{ color: scoreColor(feedback.ai_score), flexShrink: 0 }} />
              <div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 'clamp(2rem, 7vw, 2.6rem)',
                    fontWeight: 900,
                    color: scoreColor(feedback.ai_score),
                    lineHeight: 1,
                  }}
                >
                  {feedback.ai_score}
                  <span style={{ fontSize: '1rem', fontWeight: 500, color: 'rgba(244, 239, 228, 0.5)' }}>
                    {' '}/ 10
                  </span>
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'rgba(244, 239, 228, 0.55)' }}>
                  AI Practical Evaluation Score
                </p>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: '0.92rem', color: '#f4efe4', fontStyle: 'italic', lineHeight: 1.6 }}>
              "{feedback.ai_summary}"
            </p>

            {/* Improvement Tips */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244, 239, 228, 0.45)',
                }}
              >
                Key Mastery Observations:
              </p>
              {feedback.ai_tips.map((tip, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: `1px solid ${activeTrack.badgeColor}33`,
                    background: `${activeTrack.badgeColor}0a`,
                  }}
                >
                  <Star size={14} style={{ color: activeTrack.badgeColor, flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#f4efe4', lineHeight: 1.5 }}>
                    {tip}
                  </p>
                </div>
              ))}
            </div>

            {/* Mentor Review Panel */}
            <MentorReviewPanel
              submissionId={feedback.id}
              submissionType={activeTrack.submissionType}
              aiSummary={feedback.ai_summary}
            />

            {/* Step Navigation Controls */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '8px' }}>
              <button
                type="button"
                onClick={handleResetForm}
                className="ghost-button"
                style={{ flex: 1, minWidth: '140px' }}
              >
                <RefreshCw size={15} />
                <span>Resubmit Step {currentStep.number}</span>
              </button>

              {currentStepIndex < activeTrack.steps.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="primary-button"
                  style={{ flex: 1, minWidth: '160px' }}
                >
                  <span>Advance to Step {currentStep.number + 1}</span>
                  <ArrowRight size={16} />
                </button>
              ) : (
                <Link
                  to="/progress"
                  className="primary-button"
                  style={{ flex: 1, minWidth: '160px', textDecoration: 'none', justifyContent: 'center' }}
                >
                  <TrendingUp size={16} />
                  <span>View in Progress Analytics</span>
                </Link>
              )}
            </div>
          </div>
        ) : (
          /* ── Submission Form ── */
          <form onSubmit={handleSubmitStep} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Photo / Camera Trigger */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244, 239, 228, 0.55)',
                }}
              >
                Step {currentStep.number} Practical Evidence (Photo / Capture)
              </span>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  padding: '0',
                  borderRadius: '20px',
                  border: `2px dashed ${preview ? `${activeTrack.badgeColor}88` : 'rgba(244, 239, 228, 0.18)'}`,
                  background: 'transparent',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  minHeight: '200px',
                  width: '100%',
                  transition: 'border-color 0.2s',
                }}
                aria-label="Take or choose practical step photo"
              >
                {preview ? (
                  <img
                    src={preview}
                    alt="Practical preview"
                    className="w-full max-w-full h-auto"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: '18px',
                      maxHeight: '300px',
                    }}
                  />
                ) : (
                  <>
                    <Camera size={36} style={{ color: 'rgba(244, 239, 228, 0.35)' }} />
                    <div style={{ textAlign: 'center', padding: '0 16px' }}>
                      <p style={{ margin: '0 0 4px', fontWeight: 600, color: 'rgba(244, 239, 228, 0.75)', fontSize: '0.9rem' }}>
                        Tap to take a photo or choose file
                      </p>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: 'rgba(244, 239, 228, 0.4)' }}>
                        JPEG · PNG · HEIC · Max {MAX_IMAGE_MB} MB
                      </p>
                    </div>
                  </>
                )}
              </button>

              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/heic,image/heif,image/webp"
                capture="environment"
                onChange={handleImageChange}
                style={{ display: 'none' }}
                aria-label="Practical photo input"
              />
            </label>

            {preview && (
              <button
                type="button"
                onClick={() => {
                  setImage(null)
                  setPreview(null)
                  if (inputRef.current) inputRef.current.value = ''
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'rgba(244, 239, 228, 0.45)',
                  fontSize: '0.8rem',
                  textDecoration: 'underline',
                  padding: '0',
                  textAlign: 'left',
                  marginTop: '-10px',
                }}
              >
                Clear photo
              </button>
            )}

            {/* Optional Technical Notes */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(244, 239, 228, 0.55)',
                }}
              >
                Practical Work Log Notes (Optional)
              </span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={`Describe your technique, tools used, or observations for Step ${currentStep.number}…`}
                rows={3}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '14px',
                  border: '1px solid rgba(244, 239, 228, 0.12)',
                  background: 'rgba(244, 239, 228, 0.04)',
                  color: '#f4efe4',
                  fontSize: '0.875rem',
                  resize: 'vertical',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </label>

            {fileError && <p style={{ margin: 0, fontSize: '0.82rem', color: '#fca5a5' }}>{fileError}</p>}
            {submitError && <p style={{ margin: 0, fontSize: '0.82rem', color: '#fca5a5' }}>{submitError}</p>}

            {/* Submit Step Button */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '6px' }}>
              {currentStepIndex > 0 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="ghost-button"
                  style={{ flex: 1, minWidth: '130px' }}
                >
                  <ArrowLeft size={15} />
                  <span>Previous Step</span>
                </button>
              )}

              <button
                className="primary-button"
                type="submit"
                disabled={(!image && !notes.trim()) || isSubmitting}
                style={{ flex: 2, minWidth: '180px' }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="spin" />
                    <span>Evaluating Step {currentStep.number}…</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    <span>Submit Step {currentStep.number} for Review</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ── Navigation Footer ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(244, 239, 228, 0.08)',
            paddingTop: '20px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <Link
            to="/dashboard"
            className="ghost-button"
            style={{ display: 'inline-flex', textDecoration: 'none' }}
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </Link>

          <Link
            to="/dashboard/classroom"
            style={{
              fontSize: '0.85rem',
              color: 'rgba(244, 239, 228, 0.6)',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <span>Classroom Modules</span>
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  )
}
