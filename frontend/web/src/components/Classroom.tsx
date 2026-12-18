/**
 * Classroom.tsx
 *
 * Fully Unified Vocational Platform Classroom & Interactive 4-Step Sequential Curriculum Flow
 *
 * Core Capabilities:
 *  1. Collapsible 8-Week Timeline Sidebar: Allows students to jump instantly
 *     between weeks (e.g., Barbing Weeks 1-8) without returning to the main dashboard.
 *  2. Four-Step Sequential Module Flow:
 *     - Step 1: Learning Content (Readings, notes, SOPs, and technical schematics)
 *     - Step 2: Sequential YouTube Video(s) (Embedded via YouTube iframe; strict sequential progression where Part 1 must be completed to unlock Part 2, etc.)
 *     - Step 3: Summary Questions / Quiz (Locked until all video parts for the active week are completed; interactive 75% pass engine)
 *     - Step 4: Module Badge (Instantly awarded and displayed upon passing summary questions, with full module completion state—no certificate generated at module level, just the badge reward)
 *  3. Visual Progression: Clear visual indicators, lock states (🔒), completion checkmarks (✓), and smooth step-by-step transitions.
 *  4. Unified Integration for Student & Founder Views: Role-based tools, founder quick unlock/preview, and inline video studio.
 *  5. Persistent Offline Fallback & Low-Bandwidth PDF Handbooks.
 */

import { useEffect, useState, useMemo, type ReactElement } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowLeft,
  BookOpen,
  Download,
  Loader2,
  PlayCircle,
  Lightbulb,
  Sparkles,
  FileText,
  CheckCircle2,
  ShieldAlert,
  Send,
  Check,
  Award,
  Wifi,
  WifiOff,
  AlertTriangle,
  ExternalLink,
  X,
  Grid,
  ArrowRight,
  CheckCheck,
  Video,
  PanelLeftClose,
  PanelLeftOpen,
  Image as ImageIcon,
  Layers,
  Crown,
  Lock,
  RotateCcw,
  Star,
} from 'lucide-react'
import VideoPlayer from './VideoPlayer'
import type { ChapterData, ChecklistItemData } from './VideoPlayer'
import AdminVideoUploader from './AdminVideoUploader'
import {
  getStoredToken,
  getUserTier,
  isExecutiveTier,
  isAdminOrOwner,
} from '../lib/auth'
import { MIN_VIDEO_WATCH_PERCENT } from '../config/progressConfig'
import {
  fetchMyCredentials,
  fetchTrackProgressState,
  loadLocalTrackProgress,
  persistSectionCompletion,
  saveLocalTrackProgress,
  type TrackProgressState,
} from '../services/curriculumProgressApi'
import {
  MilestoneBadgeCard,
  FinalCompletionCertificateCard,
  type CredentialVisualData,
} from './CredentialVisuals'
import {
  StickyProgressTracker,
  SectionStatusBadge,
  SectionCountdownButton,
  type SectionStatus,
  type TrackedSectionItem,
} from './StickyProgressTracker'
import { API_ORIGIN, normalizeSkillOption } from '../api/config'
import {
  queueProgressUpdate,
  flushProgressQueue,
  cacheTrackChapters,
  getCachedTrackChapters,
  cacheTrackRoadmap,
  getCachedTrackRoadmap,
  type ProgressTrackKey,
} from '../services/offlineSync'
import {
  DEFAULT_VOCATIONAL_TRACKS,
  BARBING_FULL_CHAPTERS,
  getStructuredTrackSyllabus,
  resolveCanonicalTrackSlug,
  type VocationalSkill,
  type RoadmapData,
  type CurriculumData,
  type FieldGuideData,
} from '../data/vocationalCurricula'
import { getStudyModule } from '../data/studyModules'
import { StudyContentReader } from './StudyContentReader'
import { LocalizedLessonToggle, type LessonLanguageMode } from './LocalizedLessonToggle'
import { translateLessonModule } from '../services/translationApi'
import TrackDirectory from './TrackDirectory'
import TradeCurriculumOverview from './TradeCurriculumOverview'
import { getWeeklyQuiz, type WeeklyQuizData } from '../data/quizzes/trackQuizzes'
import PracticalAssessmentCard from './PracticalAssessmentCard'
import { normalizePracticalCourseSlug } from '../data/practicalTasks'

// ── Interfaces ────────────────────────────────────────────────────────────────

interface AITutorState {
  question: string
  loading: boolean
  answer: string | null
  practicalTips: string[]
  safetyWarning: string | null
  diagnosticSteps?: string[]
  toolsRequired?: string[]
  rootCause?: string | null
  error: string | null
  mode: 'general' | 'troubleshoot'
}

interface CertificateInfo {
  cert_id: string
  student_name: string
  course_name: string
  issue_date: string
  score?: number
  verification_url?: string
  download_url?: string
}

export type CurriculumStep = 1 | 2 | 3 | 4
type ViewMode = 'curriculum' | 'lesson' | 'lesson-content'

export interface VideoPart {
  id: string
  partNumber: number
  title: string
  videoUrl: string
  duration?: string
  description?: string
  checklistItems?: ChecklistItemData[]
}

// ── Markdown Parser ───────────────────────────────────────────────────────────

/**
 * Strips any legacy Naira pricing figures (e.g. ₦3,500–₦7,000) and pricing headings
 * from database-cached reading material or notes before rendering in the Classroom reader.
 */
function sanitizeLessonMarkdown(raw?: string | null): string {
  if (!raw) return ''
  return raw
    .replace(
      /In Yenagoa\s*\([^)]*\),?\s*salons displaying visible hospital-grade sanitation command\s*₦[\d,]+(?:\s*[–-]\s*₦?[\d,]+)?\s*per executive haircut\.?/gi,
      'Consistent 10-minute Barbicide immersion, 0.2mm blade clearance calibration, and dry corrosion-free tool storage protect client scalp health and preserve clipper motor longevity in humid coastal workshops.'
    )
    .replace(/BAYELSA\s+REGIONAL\s+ENTERPRISE\s*&\s*PRICING\s+NOTE\s*:/gi, 'TECHNICAL CRAFTSMANSHIP & HYGIENE NOTE:')
    .replace(/\[Bayelsa\s+Market\s*&\s*Pricing\s+Note\]/gi, '[Technical Craftsmanship & Hygiene Note]')
    .replace(/[^.!?\n]*₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?[^.!?\n]*[.!?]?/gi, '')
    .replace(/₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?/g, '')
    .trim()
}

/**
 * Strips raw Markdown tokens (##, ###, - **, **, >) for plain-text previews and descriptions.
 */
function sanitizePlainPreviewText(raw?: string | null): string {
  const cleaned = sanitizeLessonMarkdown(raw)
  if (!cleaned) return ''
  return cleaned
    .split('\n')
    .map((line) =>
      line
        .trim()
        .replace(/^#{1,6}\s*/, '')
        .replace(/^>\s*/, '')
        .replace(/^\s*[-*]\s+\*\*([^*]+)\*\*/, '• $1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
    )
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Strips leading "Week N:" prefixes (including repeated "Week 1: Week 1:") and
 * trailing "— Video 2 — Video 2" suffixes from a module title so headings can
 * cleanly render "Week {wk}: {getWeekTitle(wk)}" without duplication.
 */
function cleanBaseModuleTitle(rawTitle: string, wk?: number, isBarbingTrack?: boolean): string {
  let cleaned = (rawTitle || '')
    .replace(/^(?:Week\s+\d+\s*[:\-–—•]\s*)+/i, '')
    .replace(/(\s*[—–-]\s*(?:Video|Part)\s*\d+)+$/i, '')
    .trim()

  if (isBarbingTrack && wk === 1) {
    if (
      !cleaned ||
      cleaned.toLowerCase().includes('barbicide') ||
      cleaned.toLowerCase().includes('hospital-grade clipper sanitation') ||
      cleaned.toLowerCase().includes('sanitation, sterilization')
    ) {
      return 'Hospital-Grade Clipper Sanitation, Zero-Gap Calibration & Bald Fade Foundations'
    }
  }
  return cleaned || (wk ? `Module ${wk}` : 'Practical Module')
}

/**
 * Collapses repeated "— Video 2 — Video 2" suffixes on an individual video part title
 * and ensures leading "Week N: Week N:" is deduplicated so Week 1 cleanly reads
 * "Week 1: Hospital-Grade Clipper Sanitation, Zero-Gap Calibration & Bald Fade Foundations".
 */
function cleanVideoPartDisplayTitle(rawTitle: string, wk: number, _partNum: number, _totalParts: number, isBarbingTrack?: boolean): string {
  const baseTopic = cleanBaseModuleTitle(rawTitle, wk, isBarbingTrack)
  return `Week ${wk}: ${baseTopic}`
}

function renderMarkdown(md: string): ReactElement[] {
  const sanitized = sanitizeLessonMarkdown(md)
  const lines = sanitized.split('\n')
  const elements: ReactElement[] = []
  let key = 0
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.startsWith('## ')) {
      elements.push(
        <h2
          key={key++}
          style={{
            fontSize: '1.2rem',
            fontWeight: 800,
            color: '#f8fafc',
            marginTop: '22px',
            marginBottom: '10px',
            borderLeft: '4px solid #22d3ee',
            paddingLeft: '12px',
            letterSpacing: '-0.01em',
          }}
        >
          {line.slice(3)}
        </h2>
      )
      i++
      continue
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h3
          key={key++}
          style={{
            fontSize: '1rem',
            fontWeight: 700,
            color: '#38bdf8',
            marginTop: '16px',
            marginBottom: '8px',
          }}
        >
          {line.slice(4)}
        </h3>
      )
      i++
      continue
    }

    if (line.startsWith('> ')) {
      elements.push(
        <div
          key={key++}
          style={{
            margin: '14px 0',
            padding: '14px 18px',
            borderRadius: '12px',
            background: 'rgba(6, 214, 160, 0.09)',
            borderLeft: '4px solid #06d6a0',
            borderTop: '1px solid rgba(6, 214, 160, 0.2)',
            borderRight: '1px solid rgba(6, 214, 160, 0.1)',
            borderBottom: '1px solid rgba(6, 214, 160, 0.1)',
            color: '#e2e8f0',
            fontSize: '0.9rem',
            lineHeight: 1.6,
          }}
        >
          {formatInline(line.slice(2))}
        </div>
      )
      i++
      continue
    }

    if (/^\|[-| ]+\|$/.test(line.trim())) {
      i++
      continue
    }

    if (line.trim().startsWith('|')) {
      const cells = line
        .split('|')
        .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
        .map((c) => c.trim())
      const isHeader = lines[i + 1]?.trim().match(/^\|[-| ]+\|$/)
      elements.push(
        <div
          key={key++}
          style={{
            display: 'flex',
            gap: '0',
            borderBottom: '1px solid rgba(244,239,228,0.1)',
            background: isHeader ? 'rgba(34,211,238,0.08)' : 'transparent',
          }}
        >
          {cells.map((cell, ci) => (
            <div
              key={ci}
              style={{
                flex: ci === 0 ? '0 0 35%' : 1,
                padding: '8px 12px',
                fontSize: '0.84rem',
                color: isHeader ? '#22d3ee' : 'rgba(244,239,228,0.85)',
                fontWeight: isHeader ? 700 : 400,
              }}
            >
              {formatInline(cell)}
            </div>
          ))}
        </div>
      )
      i++
      continue
    }

    if (line.trimStart().startsWith('- ') || line.trimStart().startsWith('* ')) {
      elements.push(
        <div
          key={key++}
          style={{
            display: 'flex',
            gap: '10px',
            alignItems: 'flex-start',
            marginBottom: '8px',
          }}
        >
          <span style={{ color: '#22d3ee', fontWeight: 800, minWidth: '14px', marginTop: '1px' }}>•</span>
          <span style={{ fontSize: '0.92rem', color: 'rgba(244,239,228,0.88)', lineHeight: 1.6 }}>
            {formatInline(line.trimStart().slice(2))}
          </span>
        </div>
      )
      i++
      continue
    }

    if (!line.trim()) {
      i++
      continue
    }

    elements.push(
      <p
        key={key++}
        style={{
          fontSize: '0.92rem',
          color: 'rgba(244,239,228,0.86)',
          lineHeight: 1.7,
          margin: '0 0 12px',
        }}
      >
        {formatInline(line)}
      </p>
    )
    i++
  }

  return elements
}

function formatInline(text: string): ReactElement {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} style={{ color: '#fff', fontWeight: 700 }}>{part.slice(2, -2)}</strong>
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={i}
              style={{
                background: 'rgba(34,211,238,0.14)',
                borderRadius: '4px',
                padding: '2px 6px',
                fontSize: '0.84em',
                fontFamily: 'monospace',
                color: '#38bdf8',
              }}
            >
              {part.slice(1, -1)}
            </code>
          )
        }
        return <span key={i}>{part}</span>
      })}
    </>
  )
}

// ── Fallback Video Registry for All Tracks & Weeks ───────────────────────────

export const TRACK_VIDEO_REGISTRY: Record<string, Record<number, { title: string; url: string; parts?: { title: string; url: string }[] }>> = {
  'barbing': {
    1: { title: 'Sanitation, Sterilization & Tool Safety', url: 'https://youtu.be/Cn0gMCt5814' },
    2: { title: 'Head Anatomy, Hair Types & Client Consultation', url: 'https://www.youtube.com/watch?v=kYJyb8c4J8Q' },
    3: { title: 'Clipper Handling, Guards & Basic Tapering', url: 'https://www.youtube.com/watch?v=J7e9wE2k9fE' },
    4: { title: 'The Fade Technique (Low, Mid, High)', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    5: { title: 'Scissor-Over-Comb & Top Texturizing', url: 'https://www.youtube.com/watch?v=3JZ_D3ELwOQ' },
    6: { title: 'Line-Ups, Edging & Razor Shaving', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    7: { title: 'Advanced Styling, Textures & Finishing', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
    8: { title: 'Barbershop Hygiene Operations, Client Consultation & Workshop Standards', url: 'https://www.youtube.com/watch?v=L_LUpnjgPso' },
  },
  'modern-grooming': {
    1: { title: 'Sanitation, Sterilization & Tool Safety', url: 'https://youtu.be/Cn0gMCt5814' },
    2: { title: 'Head Anatomy, Hair Types & Client Consultation', url: 'https://www.youtube.com/watch?v=kYJyb8c4J8Q' },
    3: { title: 'Clipper Handling, Guards & Basic Tapering', url: 'https://www.youtube.com/watch?v=J7e9wE2k9fE' },
    4: { title: 'The Fade Technique (Low, Mid, High)', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    5: { title: 'Scissor-Over-Comb & Top Texturizing', url: 'https://www.youtube.com/watch?v=3JZ_D3ELwOQ' },
    6: { title: 'Line-Ups, Edging & Razor Shaving', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    7: { title: 'Advanced Styling, Textures & Finishing', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
    8: { title: 'Barbershop Hygiene Operations, Client Consultation & Workshop Standards', url: 'https://www.youtube.com/watch?v=L_LUpnjgPso' },
  },
  'tailoring': {
    1: { title: 'Sewing Machine Anatomy & Stitch Mechanics', url: 'https://www.youtube.com/watch?v=1La4QzGeaaQ' },
    2: { title: 'Body Anthropometry & Flat Pattern Drafting', url: 'https://www.youtube.com/watch?v=oHg5SJYRHA0' },
    3: { title: 'Precision Fabric Layout, Grainlines & Cutting', url: 'https://www.youtube.com/watch?v=2vjPBrBU-TM' },
    4: { title: 'Seam Construction & Edge Finishes', url: 'https://www.youtube.com/watch?v=CevxZvSJLk8' },
    5: { title: 'Dart Manipulation, Pleating & Gathers', url: 'https://www.youtube.com/watch?v=YQHsXMglC9A' },
    6: { title: 'Zipper Insertion & Waistband Tailoring', url: 'https://www.youtube.com/watch?v=uelHwf8o7_U' },
    7: { title: 'Sleeve Drafting & Armhole Insertion', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    8: { title: 'Collars, Lapels & Neckline Facing', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
  },
  'solar': {
    1: { title: 'Photovoltaic Fundamentals & Solar Safety', url: 'https://www.youtube.com/watch?v=0uB1m52sZmw' },
    2: { title: 'Load Profiling & System Sizing Calculations', url: 'https://www.youtube.com/watch?v=kYJyb8c4J8Q' },
    3: { title: 'Battery Chemistry, DoD & Storage Wiring', url: 'https://www.youtube.com/watch?v=J7e9wE2k9fE' },
    4: { title: 'Charge Controllers: PWM vs MPPT Optimization', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    5: { title: 'Hybrid & Off-Grid Inverter Configurations', url: 'https://www.youtube.com/watch?v=3JZ_D3ELwOQ' },
    6: { title: 'Rooftop & Ground Racking Mechanical Mounting', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    7: { title: 'DC/AC Cabling, Breakers & Surge Protection', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
    8: { title: 'System Commissioning, Quoting & Maintenance', url: 'https://www.youtube.com/watch?v=L_LUpnjgPso' },
  },
  'marine-engine': {
    1: { title: 'Two-Stroke Powerhead Systems & Diagnostics', url: 'https://www.youtube.com/watch?v=1La4QzGeaaQ' },
    2: { title: 'Marine Fuel Delivery & Carburetor Overhaul', url: 'https://www.youtube.com/watch?v=oHg5SJYRHA0' },
    3: { title: 'Recoil & Starter Mechanism Calibration', url: 'https://www.youtube.com/watch?v=2vjPBrBU-TM' },
    4: { title: 'Reed Valve Assemblies & Manifold Sealing', url: 'https://www.youtube.com/watch?v=CevxZvSJLk8' },
    5: { title: 'Midsection & Exhaust Housing Corrosion Control', url: 'https://www.youtube.com/watch?v=YQHsXMglC9A' },
    6: { title: 'Electrical Stators, CDI & Ignition Coils', url: 'https://www.youtube.com/watch?v=uelHwf8o7_U' },
    7: { title: 'Cooling Water Impellers & Thermostats', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    8: { title: 'Lower Unit Gearbox & Propeller Overhaul', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
  },
  'aquaculture': {
    1: { title: 'Earthen Pond Layout & Dike Construction', url: 'https://www.youtube.com/watch?v=0uB1m52sZmw' },
    2: { title: 'Tarpaulin & Plastic Tank High-Density Setup', url: 'https://www.youtube.com/watch?v=kYJyb8c4J8Q' },
    3: { title: 'Water Inflow Filtration & Sedimentation Basins', url: 'https://www.youtube.com/watch?v=J7e9wE2k9fE' },
    4: { title: 'Biological Filtration & Aeration Hydraulics', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    5: { title: 'Catfish Broodstock Conditioning & Selection', url: 'https://www.youtube.com/watch?v=3JZ_D3ELwOQ' },
    6: { title: 'Artificial Spawning, Stripping & Incubation', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    7: { title: 'Larval Nursery Care & Live Artemia Feeding', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
    8: { title: 'Grow-Out Feed Formulation & Harvest Logistics', url: 'https://www.youtube.com/watch?v=L_LUpnjgPso' },
  },
  'welding': {
    1: { title: 'Welding Workshop Safety & PPE Protocols', url: 'https://www.youtube.com/watch?v=1La4QzGeaaQ' },
    2: { title: 'SMAW Shielded Metal Arc Machine Setup', url: 'https://www.youtube.com/watch?v=oHg5SJYRHA0' },
    3: { title: 'Electrode Selection: E6010, E6013 & E7018', url: 'https://www.youtube.com/watch?v=2vjPBrBU-TM' },
    4: { title: 'Arc Striking, Stringer Beads & Puddle Control', url: 'https://www.youtube.com/watch?v=CevxZvSJLk8' },
    5: { title: 'Joint Configurations: Butt, Lap, Tee & Corner', url: 'https://www.youtube.com/watch?v=YQHsXMglC9A' },
    6: { title: 'Multi-Pass Fillet Welds in 1F & 2F Positions', url: 'https://www.youtube.com/watch?v=uelHwf8o7_U' },
    7: { title: 'Oxy-Acetylene Cutting Torch Operation', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    8: { title: 'Weld Defect Inspection & Non-Destructive Testing', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
  },
  'plumbing': {
    1: { title: 'Plumbing Safety, PPE & Pipe Classification', url: 'https://www.youtube.com/watch?v=0uB1m52sZmw' },
    2: { title: 'PPR Pipe Fusion & Hydraulic Soldering', url: 'https://www.youtube.com/watch?v=kYJyb8c4J8Q' },
    3: { title: 'PVC Drain-Waste-Vent (DWV) System Geometry', url: 'https://www.youtube.com/watch?v=J7e9wE2k9fE' },
    4: { title: 'Galvanized Iron & Threading Dies Operation', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    5: { title: 'Domestic Water Supply Distribution Networks', url: 'https://www.youtube.com/watch?v=3JZ_D3ELwOQ' },
    6: { title: 'Sanitary Fixture Installation (WCs, Basins)', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    7: { title: 'Submersible Pump Installation & Pressure Tanks', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
    8: { title: 'Pressure Testing, Leak Detection & Maintenance', url: 'https://www.youtube.com/watch?v=L_LUpnjgPso' },
  },
  'catering': {
    1: { title: 'Commercial Kitchen Hygiene & HACCP Standards', url: 'https://www.youtube.com/watch?v=1La4QzGeaaQ' },
    2: { title: 'Knife Skills: Julienne, Brunoise & Batonnet', url: 'https://www.youtube.com/watch?v=oHg5SJYRHA0' },
    3: { title: 'Stock & Sauce Architecture: The 5 Mother Sauces', url: 'https://www.youtube.com/watch?v=2vjPBrBU-TM' },
    4: { title: 'Culinary Cooking Methods: Moist vs Dry Heat', url: 'https://www.youtube.com/watch?v=CevxZvSJLk8' },
    5: { title: 'Poultry, Meat & Seafood Butchery Techniques', url: 'https://www.youtube.com/watch?v=YQHsXMglC9A' },
    6: { title: 'Baking Fundamentals: Yeast Doughs & Pastries', url: 'https://www.youtube.com/watch?v=uelHwf8o7_U' },
    7: { title: 'Nigerian Regional Soups & Jollof Masterclass', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    8: { title: 'Banquet Plating, Food Costing & Catering Events', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
  },
  'hairdressing': {
    1: { title: 'Scalp Trichology, Hair Texture & Hygiene Standards', url: 'https://www.youtube.com/watch?v=0uB1m52sZmw' },
    2: { title: 'Sectioning, Parting Geometry & Knotless Braids', url: 'https://www.youtube.com/watch?v=kYJyb8c4J8Q' },
    3: { title: 'Cornrows, Stitch Braids & Feed-In Techniques', url: 'https://www.youtube.com/watch?v=J7e9wE2k9fE' },
    4: { title: 'Loc Maintenance: Palm Rolling & Interlocking', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    5: { title: 'Wig Ventilation, Lace Customization & Bleaching', url: 'https://www.youtube.com/watch?v=3JZ_D3ELwOQ' },
    6: { title: 'Sew-In Weaves & Closure Installation', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
    7: { title: 'Chemical Texture Services: Relaxers & Texturizers', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
    8: { title: 'Salon Hygiene Operations, Tool Sterilization & Client Care', url: 'https://www.youtube.com/watch?v=L_LUpnjgPso' },
  },
}

// ── Main Classroom Component ──────────────────────────────────────────────────

export default function Classroom() {
  const navigate = useNavigate()
  const { skillId, week: routeWeek } = useParams<{ skillId?: string; week?: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const weekParam = routeWeek || searchParams.get('week')

  const [skills, setSkills] = useState<VocationalSkill[]>([])
  const [skillsLoading, setSkillsLoading] = useState(true)

  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(() => {
    if (!skillId) return null
    const num = Number(skillId)
    if (!isNaN(num) && num > 0) return num
    const s = skillId.toLowerCase()
    if (s.includes('barb') || s.includes('groom')) return 7
    if (s.includes('marine') || s.includes('engine') || s.includes('outboard')) return 1
    if (s.includes('aqua') || s.includes('fish')) return 2
    if (s.includes('weld') || s.includes('fabricat')) return 3
    if (s.includes('plumb') || s.includes('pipe') || s.includes('irrigat')) return 4
    if (s.includes('fashion') || s.includes('tailor') || s.includes('garment') || s.includes('sew')) return 5
    if (s.includes('hair') || s.includes('cosmetol') || s.includes('beauty')) return 6
    if (s.includes('cater') || s.includes('culinary') || s.includes('cook')) return 8
    if (s.includes('solar') || s.includes('inverter') || s.includes('renew')) return 9
    return null
  })

  // Sync skillId from URL params if route changes
  useEffect(() => {
    if (skillId) {
      const num = Number(skillId)
      if (!isNaN(num) && num > 0) {
        setSelectedSkillId(num)
      } else {
        const s = skillId.toLowerCase()
        if (s.includes('barb') || s.includes('groom')) setSelectedSkillId(7)
        else if (s.includes('marine') || s.includes('engine') || s.includes('outboard')) setSelectedSkillId(1)
        else if (s.includes('aqua') || s.includes('fish')) setSelectedSkillId(2)
        else if (s.includes('weld') || s.includes('fabricat')) setSelectedSkillId(3)
        else if (s.includes('plumb') || s.includes('pipe') || s.includes('irrigat')) setSelectedSkillId(4)
        else if (s.includes('fashion') || s.includes('tailor') || s.includes('garment') || s.includes('sew')) setSelectedSkillId(5)
        else if (s.includes('hair') || s.includes('cosmetol') || s.includes('beauty')) setSelectedSkillId(6)
        else if (s.includes('cater') || s.includes('culinary') || s.includes('cook')) setSelectedSkillId(8)
        else if (s.includes('solar') || s.includes('inverter') || s.includes('renew')) setSelectedSkillId(9)
      }
    }
  }, [skillId])

  const [chapters, setChapters] = useState<ChapterData[]>([])
  const [chaptersLoading, setChaptersLoading] = useState(false)
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null)
  const [curriculum, setCurriculum] = useState<CurriculumData | null>(null)
  const [, setFieldGuide] = useState<FieldGuideData | null>(null)

  const viewParam = searchParams.get('view')
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (viewParam === 'curriculum') return 'curriculum'
    if (viewParam === 'lesson' || viewParam === 'lesson-content' || weekParam) return 'lesson-content'
    return 'curriculum'
  })

  const [selectedWeek, setSelectedWeek] = useState<number>(
    weekParam ? Number(weekParam) : 1
  )

  // ── 4-Step Module Flow State ────────────────────────────────────────────────
  const [activeStep, setActiveStep] = useState<CurriculumStep>(1)
  const [activeVideoPartIndex, setActiveVideoPartIndex] = useState<number>(0)
  const [completedVideoParts, setCompletedVideoParts] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('eduminds_completed_video_parts') || '{}')
    } catch {
      return {}
    }
  })
  const [step1CompletedMap, setStep1CompletedMap] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('eduminds_step1_completed_map') || '{}')
    } catch {
      return {}
    }
  })
  const [quizScoreMap, setQuizScoreMap] = useState<Record<string, { passed: boolean; score: number }>>(() => {
    try {
      return JSON.parse(localStorage.getItem('eduminds_quiz_score_map') || '{}')
    } catch {
      return {}
    }
  })
  const [founderBypass, setFounderBypass] = useState<boolean>(false)

  // Persistent Sequential Progress & Locking State (Hydrated from FastAPI PostgreSQL)
  const [trackProgressState, setTrackProgressState] = useState<TrackProgressState | null>(null)
  const [completedSectionsByWeek, setCompletedSectionsByWeek] = useState<Record<string, string[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem('eduminds_completed_sections_by_week') || '{}')
    } catch {
      return {}
    }
  })
  const [videoWatchPercentMap, setVideoWatchPercentMap] = useState<Record<string, number>>({})
  const [unlockToast, setUnlockToast] = useState<{ weekNumber: number; message: string } | null>(null)
  const [lockWarningToast, setLockWarningToast] = useState<string | null>(null)

  // Quiz Engine State for Step 3
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({})
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false)
  const [quizCurrentIndex, setQuizCurrentIndex] = useState<number>(0)
  const [quizFeedbackScore, setQuizFeedbackScore] = useState<number | null>(null)
  const [quizFeedbackPassed, setQuizFeedbackPassed] = useState<boolean>(false)

  // Switch to lesson-content view if weekParam is provided in URL
  useEffect(() => {
    if (weekParam) {
      const num = Number(weekParam)
      if (!isNaN(num) && num > 0) {
        setSelectedWeek(num)
        setViewMode('lesson-content')
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
          setSidebarOpen(false)
        }
      }
    } else if (viewParam === 'lesson' || viewParam === 'lesson-content') {
      setViewMode('lesson-content')
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setSidebarOpen(false)
      }
    }
  }, [weekParam, viewParam])

  // Reset quiz local form state when switching week or track
  useEffect(() => {
    setQuizAnswers({})
    setQuizSubmitted(false)
    setQuizCurrentIndex(0)
    setQuizFeedbackScore(null)
    setQuizFeedbackPassed(false)
    setActiveVideoPartIndex(0)
    setAutoPlayNextPart(false)
  }, [selectedWeek, selectedSkillId])

  const [autoPlayNextPart, setAutoPlayNextPart] = useState<boolean>(false)

  const [isMobile, setIsMobile] = useState<boolean>(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false)
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => typeof window !== 'undefined' ? window.innerWidth >= 768 : true)
  const [readingExpanded, setReadingExpanded] = useState<boolean>(true)
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  // Localized Nigerian Pidgin translation state for fallback reading materials
  const [classroomLangMode, setClassroomLangMode] = useState<LessonLanguageMode>(() => {
    try {
      return (localStorage.getItem('eduminds_lesson_language') as LessonLanguageMode) || 'en'
    } catch {
      return 'en'
    }
  })
  const [fallbackPidginReading, setFallbackPidginReading] = useState<string | null>(null)
  const [fallbackTranslating, setFallbackTranslating] = useState<boolean>(false)

  // Track window resize for responsive layout
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const [pdfLoading, setPdfLoading] = useState(false)
  const [pdfError, setPdfError] = useState<string | null>(null)

  const [isAdminView, setIsAdminView] = useState<boolean>(() => {
    const tier = getUserTier()
    return tier === 'founder' || isExecutiveTier() || isAdminOrOwner()
  })
  const [showAdminUploader, setShowAdminUploader] = useState<boolean>(false)

  // Listen to role switch changes (Founder View / Student View) & auth changes
  useEffect(() => {
    function handleRoleChange() {
      const tier = getUserTier()
      setIsAdminView(tier === 'founder' || isExecutiveTier() || isAdminOrOwner())
    }
    window.addEventListener('eduminds:role-override-changed', handleRoleChange)
    window.addEventListener('eduminds:auth-changed', handleRoleChange)
    window.addEventListener('storage', handleRoleChange)
    return () => {
      window.removeEventListener('eduminds:role-override-changed', handleRoleChange)
      window.removeEventListener('eduminds:auth-changed', handleRoleChange)
      window.removeEventListener('storage', handleRoleChange)
    }
  }, [])

  // Effective Founder Preview Mode: unrestricted in Founder/Admin View; strictly locked in Student View
  const isFounderPreview = isAdminView || founderBypass

  const [celebrationCert, setCelebrationCert] = useState<CertificateInfo | null>(null)
  const [showCelebrationModal, setShowCelebrationModal] = useState(false)
  const [earnedCredentials, setEarnedCredentials] = useState<CredentialVisualData[]>([])
  const [activeCredentialModal, setActiveCredentialModal] = useState<CredentialVisualData | null>(null)

  useEffect(() => {
    let active = true
    void fetchMyCredentials().then((summary) => {
      if (active && summary?.credentials) {
        setEarnedCredentials(summary.credentials)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const [aiTutor, setAiTutor] = useState<AITutorState>({
    question: '',
    loading: false,
    answer: null,
    practicalTips: [],
    safetyWarning: null,
    diagnosticSteps: [],
    toolsRequired: [],
    rootCause: null,
    error: null,
    mode: 'general',
  })

  // Track online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      void flushProgressQueue()
    }
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Load skills list with robust fallback and merging
  useEffect(() => {
    const token = getStoredToken()
    axios
      .get<VocationalSkill[]>(`${API_ORIGIN}/api/v1/skills`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 10000,
      })
      .then((res) => {
        const serverList = (res.data ?? []).map(normalizeSkillOption).filter((s) => s.title)
        if (serverList.length > 0) {
          const merged = [...serverList]
          for (const def of DEFAULT_VOCATIONAL_TRACKS) {
            const exists = merged.some(
              (m) =>
                m.id === def.id ||
                resolveCanonicalTrackSlug(m.title) === resolveCanonicalTrackSlug(def.title)
            )
            if (!exists) {
              merged.push(def)
            }
          }
          setSkills(merged)
        } else {
          setSkills(DEFAULT_VOCATIONAL_TRACKS)
        }
      })
      .catch(() => {
        setSkills(DEFAULT_VOCATIONAL_TRACKS)
      })
      .finally(() => setSkillsLoading(false))
  }, [])

  // Load chapters, curriculum, roadmap & field-guide when track changes
  useEffect(() => {
    if (!selectedSkillId) return
    setChaptersLoading(true)
    const token = getStoredToken()

    const matchedSkill =
      skills.find((s) => s.id === selectedSkillId) ||
      DEFAULT_VOCATIONAL_TRACKS.find((s) => s.id === selectedSkillId)
    const slug = resolveCanonicalTrackSlug(matchedSkill?.title)
    const isBarbing = slug === 'modern-grooming'

    const structuredFallback = isBarbing
      ? {
          slug: 'modern-grooming',
          title: matchedSkill?.title || 'Professional Barbing & Modern Grooming',
          category: 'Personal Services',
          chapters: BARBING_FULL_CHAPTERS,
          roadmap: {
            skill_id: selectedSkillId,
            skill_title: matchedSkill?.title || 'Professional Barbing & Modern Grooming',
            category: 'Personal Services',
            total_weeks: 8,
            weeks: BARBING_FULL_CHAPTERS.map((ch) => ({
              week: ch.week_number || 1,
              title: ch.title,
              objectives: [
                'Master clinical tool sterilization and infection prevention protocols',
                'Calibrate zero-gap blades and execute symmetrical guideline fades',
                'Master 30° straight razor safety edging and 4-zone workshop hygiene standards',
              ],
              activities: ch.checklist_items?.map((c: ChecklistItemData) => c.text) || [],
              resource: `Week ${ch.week_number} Masterclass Handbook`,
              bayelsa_insight: 'Consistent 10-minute Barbicide disinfection, precision fade blending, and clean razor hygiene ensure safe, world-class grooming craftsmanship.',
            })),
            bayelsa_insights: ['Consistent 10-minute Barbicide disinfection, precision fade blending, and clean razor hygiene ensure safe, world-class grooming craftsmanship.'],
          },
          curriculum: {
            skill_id: selectedSkillId,
            skill_title: matchedSkill?.title || 'Professional Barbing & Modern Grooming',
            category: 'Personal Services',
            bayelsa_focus: true,
            total_weeks: 8,
            weeks: BARBING_FULL_CHAPTERS.map((ch) => ({
              week: ch.week_number || 1,
              title: ch.title,
              objectives: [
                'Master clinical tool sterilization and infection prevention protocols',
                'Calibrate zero-gap blades and execute symmetrical guideline fades',
                'Master 30° straight razor safety edging and 4-zone workshop hygiene standards',
              ],
              activities: ch.checklist_items?.map((c: ChecklistItemData) => c.text) || [],
              resource: `Week ${ch.week_number} Masterclass Handbook`,
            })),
            bayelsa_section: {
              headline: 'Modern Grooming in Bayelsa State',
              description: 'Professional barber arts and salon enterprise training in the Niger Delta.',
              workshops: [{ name: 'Yenagoa Grooming Studio', type: 'Practical Workshop', location: 'Yenagoa, Bayelsa' }],
              tip: 'Disinfect tools between every client to build lasting reputation and repeat business.',
            },
          },
          fieldGuide: {
            track_slug: 'modern-grooming',
            title: 'Modern Grooming & Barber Field Reference Card',
            description: 'Essential checklist for tool sanitation, scalp consultation, fading guidelines, and razor edging.',
            steps: [
              'Consultation: confirm desired cut style, fade height, and hair texture with client.',
              'Sanitation: spray clippers with 5-in-1 disinfectant; immerse combs and shears in Barbicide for 10 minutes.',
              'Prep: inspect scalp for skin tags or moles; apply light holding spray or hair tonic.',
              'Fading Execution: establish bottom bald guide; blend upward using C-scoop motion and lever positions.',
              'Razor Edging: use a single-use disposable blade at 30° angle on tautly stretched skin.',
              'Finish: apply soothing alcohol-free antiseptic aftershave and client mirror review.',
            ],
            available: true,
          },
        }
      : getStructuredTrackSyllabus(slug, selectedSkillId, matchedSkill?.title || 'Vocational Track')

    setChapters(structuredFallback.chapters)
    setRoadmap(structuredFallback.roadmap)
    setCurriculum(structuredFallback.curriculum)
    setFieldGuide(structuredFallback.fieldGuide)

    axios
      .get<ChapterData[]>(`${API_ORIGIN}/api/v1/chapters/${selectedSkillId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 8000,
      })
      .then((res) => {
        const data = res.data ?? []
        if (data.length > 0) {
          setChapters(data)
          void cacheTrackChapters(selectedSkillId, data)
        }
      })
      .catch(async () => {
        const cached = await getCachedTrackChapters<ChapterData>(selectedSkillId)
        if (cached && cached.length > 0) setChapters(cached)
      })
      .finally(() => setChaptersLoading(false))

    axios
      .get<CurriculumData>(`${API_ORIGIN}/api/v1/curriculum/${selectedSkillId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 8000,
      })
      .then((res) => {
        if (res.data && res.data.weeks && res.data.weeks.length > 0) {
          setCurriculum(res.data)
        }
      })
      .catch(() => {})

    axios
      .get<RoadmapData>(`${API_ORIGIN}/api/v1/roadmap/${selectedSkillId}`, {
        timeout: 8000,
      })
      .then((res) => {
        if (res.data && res.data.weeks && res.data.weeks.length > 0) {
          setRoadmap(res.data)
          void cacheTrackRoadmap(selectedSkillId, res.data)
        }
      })
      .catch(async () => {
        const cached = await getCachedTrackRoadmap<RoadmapData>(selectedSkillId)
        if (cached) setRoadmap(cached)
      })

    axios
      .get<FieldGuideData>(`${API_ORIGIN}/api/v1/tracks/${slug}/field-guide`, {
        timeout: 8000,
      })
      .then((res) => {
        if (res.data && res.data.steps && res.data.steps.length > 0) {
          setFieldGuide(res.data)
        }
      })
      .catch(() => {})

    if (token) {
      axios
        .get(`${API_ORIGIN}/api/v1/certificates/track/${selectedSkillId}`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 8000,
        })
        .then((res) => {
          if (res.data?.completed && res.data?.certificate) {
            setCelebrationCert(res.data.certificate)
          }
        })
        .catch(() => {})
    }
  }, [selectedSkillId, skills])

  // Sync URL week param & view mode
  useEffect(() => {
    setSearchParams((prev) => {
      prev.set('week', String(selectedWeek))
      if (viewMode === 'lesson-content' || viewMode === 'lesson') {
        prev.set('view', 'lesson-content')
      } else if (viewMode === 'curriculum') {
        prev.set('view', 'curriculum')
      }
      return prev
    }, { replace: true })
  }, [selectedWeek, viewMode, setSearchParams])

  const selectedSkill = useMemo(
    () =>
      skills.find((s) => s.id === selectedSkillId) ||
      DEFAULT_VOCATIONAL_TRACKS.find((s) => s.id === selectedSkillId) ||
      null,
    [skills, selectedSkillId]
  )

  const trackSlug = useMemo(
    () => resolveCanonicalTrackSlug(selectedSkill?.title),
    [selectedSkill]
  )

  const practicalCourseSlug = useMemo(
    () => normalizePracticalCourseSlug(selectedSkill?.title || trackSlug),
    [selectedSkill, trackSlug]
  )

  const uploaderCourseSlug = useMemo(() => {
    const t = (selectedSkill?.title || '').toLowerCase()
    if (t.includes('barb') || t.includes('groom')) return 'barbing'
    if (t.includes('cater') || t.includes('culinary') || t.includes('cook')) return 'catering'
    if (t.includes('hair') || t.includes('cosmetol') || t.includes('beauty')) return 'hairdressing'
    if (t.includes('tailor') || t.includes('fashion') || t.includes('garment') || t.includes('sew')) return 'tailoring'
    if (t.includes('solar') || t.includes('inverter') || t.includes('renew')) return 'solar'
    if (t.includes('marine') || t.includes('engine') || t.includes('outboard')) return 'marine-engine'
    if (t.includes('aqua') || t.includes('fish')) return 'aquaculture'
    if (t.includes('weld') || t.includes('fabricat')) return 'welding'
    if (t.includes('plumb') || t.includes('pipe') || t.includes('irrigat')) return 'plumbing'
    return trackSlug || 'barbing'
  }, [selectedSkill, trackSlug])

  // Progress computations
  const totalChaptersCount = chapters.length
  const completedChaptersCount = chapters.filter((c) => c.is_completed).length
  const trackProgressPercent =
    totalChaptersCount > 0
      ? Math.round((completedChaptersCount / totalChaptersCount) * 100)
      : 0

  const weekChapters = useMemo(() => {
    return chapters
      .filter((ch) => Number(ch.week_number) === Number(selectedWeek))
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0) || a.id - b.id)
  }, [chapters, selectedWeek])

  // Structured fallback chapter strictly for the selected week (for SOP/Reading/Checklist when DB has no row for selectedWeek yet)
  const fallbackWeekChapter = useMemo(() => {
    const slug = resolveCanonicalTrackSlug(selectedSkill?.title)
    if (slug === 'modern-grooming') {
      return BARBING_FULL_CHAPTERS.find((ch) => Number(ch.week_number) === Number(selectedWeek)) || null
    }
    const structured = getStructuredTrackSyllabus(
      slug,
      selectedSkillId || 1,
      selectedSkill?.title || 'Vocational Track'
    )
    return structured.chapters.find((ch) => Number(ch.week_number) === Number(selectedWeek)) || null
  }, [selectedSkill, selectedSkillId, selectedWeek])

  // Strict Week Isolation: NEVER fall back to chapters[0] (Week 1) when viewing Week 2–8
  const activeChapter = useMemo(() => {
    if (weekChapters.length > 0) return weekChapters[0]
    return fallbackWeekChapter
  }, [weekChapters, fallbackWeekChapter])

  const roadmapWeek = useMemo(
    () => roadmap?.weeks.find((w) => w.week === selectedWeek) ?? null,
    [roadmap, selectedWeek]
  )

  const curriculumWeek = useMemo(
    () => curriculum?.weeks.find((w) => w.week === selectedWeek) ?? null,
    [curriculum, selectedWeek]
  )

  const availableWeeks = useMemo(() => {
    const fromChapters = chapters
      .filter((ch) => ch.week_number != null)
      .map((ch) => ch.week_number as number)
    const fromRoadmap = roadmap?.weeks?.map((w) => w.week) || []
    const fromCurriculum = curriculum?.weeks?.map((w) => w.week) || []
    const combined = Array.from(new Set([...fromChapters, ...fromRoadmap, ...fromCurriculum])).sort((a, b) => a - b)
    if (combined.length > 0) return combined
    return [1, 2, 3, 4, 5, 6, 7, 8]
  }, [chapters, roadmap, curriculum])

  const readingMaterial: string | null = useMemo(() => {
    const raw = (activeChapter as (ChapterData & { reading_material?: string }) | null)?.reading_material ?? null
    return raw ? sanitizeLessonMarkdown(raw) : null
  }, [activeChapter])

  const activeStudyModule = useMemo(() => {
    return getStudyModule(trackSlug || selectedSkillId || '', selectedWeek)
  }, [trackSlug, selectedSkillId, selectedWeek])

  const handleClassroomLangChange = async (mode: LessonLanguageMode) => {
    setClassroomLangMode(mode)
    try {
      localStorage.setItem('eduminds_lesson_language', mode)
    } catch {
      // localStorage may be disabled
    }

    if (mode !== 'en' && readingMaterial) {
      setFallbackTranslating(true)
      try {
        const targetDialect = mode === 'dual' ? 'pcm' : mode
        const res = await translateLessonModule({
          title: `Week ${selectedWeek} Technical Guide`,
          reading_material: readingMaterial,
          trackSlug,
          weekNumber: selectedWeek,
        }, targetDialect)
        const translatedContent = res.localized?.reading_material || res.pidgin?.reading_material
        if (translatedContent) {
          setFallbackPidginReading(translatedContent)
        }
      } catch (err) {
        console.warn('Fallback reading translation error:', err)
      } finally {
        setFallbackTranslating(false)
      }
    } else {
      setFallbackPidginReading(null)
    }
  }

  // Clear fallback translation cache on week or track change
  useEffect(() => {
    setFallbackPidginReading(null)
  }, [selectedWeek, trackSlug])

  const sopText: string | null =
    (activeChapter as (ChapterData & { sop?: string }) | null)?.sop ?? null

  const diagramUrl: string | null = useMemo(() => {
    if ((activeChapter as (ChapterData & { diagram_url?: string }) | null)?.diagram_url) {
      return (activeChapter as (ChapterData & { diagram_url?: string })).diagram_url!
    }
    const t = (selectedSkill?.title || '').toLowerCase()
    if (t.includes('barb') || t.includes('groom')) {
      const barbingNames = [
        'sanitation',
        'head_anatomy',
        'clipper_tapering',
        'fade_technique',
        'scissor_texturizing',
        'lineup_razor',
        'advanced_styling',
        'shop_management',
      ]
      const name = barbingNames[selectedWeek - 1] || 'sanitation'
      return `/diagrams/barbing/week_${selectedWeek}_${name}.svg`
    }
    return null
  }, [activeChapter, selectedSkill, selectedWeek])

  // ── Smooth Scroll Section Navigation Helper ──────────────────────────────────
  const scrollToSection = (sectionId: string, stepNumber?: CurriculumStep) => {
    if (stepNumber) setActiveStep(stepNumber)
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // ── Weekly Quiz and Badge Definition (Strictly Isolated by selectedWeek) ──
  const currentWeeklyQuiz: WeeklyQuizData = useMemo(() => {
    // 1. Only inspect chapters that belong strictly to selectedWeek
    const weekChapterWithQuiz = weekChapters.find(
      (ch) => Boolean((ch as any)?.quiz_questions) || Boolean((ch as any)?.quiz_json)
    )
    const customQuiz = (weekChapterWithQuiz as any)?.quiz_questions || (weekChapterWithQuiz as any)?.quiz_json
    let parsedCustomQuestions: any[] | null = null
    if (customQuiz) {
      if (typeof customQuiz === 'string') {
        try {
          const parsed = JSON.parse(customQuiz)
          if (Array.isArray(parsed)) parsedCustomQuestions = parsed
          else if (parsed && Array.isArray(parsed.questions)) parsedCustomQuestions = parsed.questions
        } catch {
          // ignore parse error
        }
      } else if (Array.isArray(customQuiz)) {
        parsedCustomQuestions = customQuiz
      } else if (customQuiz && Array.isArray(customQuiz.questions)) {
        parsedCustomQuestions = customQuiz.questions
      }
    }

    if (parsedCustomQuestions && parsedCustomQuestions.length > 0) {
      const fallbackQuiz = getWeeklyQuiz(trackSlug, selectedWeek)
      const normalizedCustom = [...parsedCustomQuestions]
      if (normalizedCustom.length < 5 && fallbackQuiz?.questions?.length) {
        for (let i = normalizedCustom.length; i < 5; i++) {
          const fbQ = fallbackQuiz.questions[i] || fallbackQuiz.questions[0]
          if (fbQ) normalizedCustom.push(fbQ)
        }
      }
      const cleanQuizBaseTitle = weekChapterWithQuiz?.title
        ? `Week ${selectedWeek}: ${cleanBaseModuleTitle(weekChapterWithQuiz.title, selectedWeek, trackSlug === 'modern-grooming')}`
        : `Week ${selectedWeek} Technical Certification Assessment`
      return {
        trackSlug,
        weekNumber: selectedWeek,
        title: weekChapterWithQuiz?.title
          ? `${cleanQuizBaseTitle} — Technical Assessment`
          : `Week ${selectedWeek} Technical Certification Assessment`,
        subtitle: `Demonstrate mastery of Week ${selectedWeek} standard procedures, safety rules, and techniques.`,
        passPercentage: 75,
        xpReward: 150,
        badgeId: `badge-${trackSlug}-w${selectedWeek}`,
        badgeTitle: `Week ${selectedWeek} Certified Specialist`,
        badgeIcon: '🏅',
        badgeDescription: `Demonstrated technical excellence, tool safety, and procedure compliance for Week ${selectedWeek}.`,
        questions: normalizedCustom.slice(0, 5).map((q: any, idx: number) => ({
          id: q.id || `custom-w${selectedWeek}-${idx}`,
          question: q.question || `Question ${idx + 1}`,
          options: Array.isArray(q.options) && q.options.length > 0 ? q.options : ['Standard procedure compliance', 'Unverified shortcut', 'Safety bypass', 'Uncalibrated tool usage'],
          correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
          explanation: q.explanation || 'Refer to the technical reading material and SOP guidelines.',
        })),
      }
    }

    const q = getWeeklyQuiz(trackSlug, selectedWeek)
    if (q) return q
    return {
      trackSlug,
      weekNumber: selectedWeek,
      title: `Week ${selectedWeek} Technical Certification Assessment`,
      subtitle: `Demonstrate mastery of Week ${selectedWeek} standard procedures, safety rules, and techniques.`,
      passPercentage: 75,
      xpReward: 150,
      badgeId: `badge-${trackSlug}-w${selectedWeek}`,
      badgeTitle: `Week ${selectedWeek} Certified Specialist`,
      badgeIcon: '🏅',
      badgeDescription: `Demonstrated technical excellence, tool safety, and procedure compliance for Week ${selectedWeek}.`,
      questions: [
        {
          id: `gen-${selectedWeek}-1`,
          question: `What is the primary standard requirement for Week ${selectedWeek} workshop procedures?`,
          options: [
            'Ensuring strict safety, tool disinfection, and standardized technical execution',
            'Skipping inspections to increase speed',
            'Disregarding calibrated measurement tolerances',
            'Using unverified uninsulated equipment',
          ],
          correctIndex: 0,
          explanation: 'Standard Operating Procedures enforce consistent excellence, safety, and trade quality.',
        },
        {
          id: `gen-${selectedWeek}-2`,
          question: 'Why is equipment inspection and maintenance mandatory before beginning practical operations?',
          options: [
            'To prevent mechanical failure, electrical hazards, and physical injury',
            'To make tools look polished only',
            'It is optional and not strictly required',
            'To delay the client appointment',
          ],
          correctIndex: 0,
          explanation: 'Routine pre-checks prevent equipment damage and protect the operator and client.',
        },
        {
          id: `gen-${selectedWeek}-3`,
          question: 'In coastal Bayelsa environments, what factor must technicians account for regarding tool longevity?',
          options: [
            'High ambient humidity requiring regular anti-corrosion maintenance and dry storage',
            'Sub-zero winter blizzards',
            'Zero sunlight exposure',
            'Arid desert dust',
          ],
          correctIndex: 0,
          explanation: 'Tropical humidity accelerates oxidation (corrosion/rust) if tools are stored damp.',
        },
        {
          id: `gen-${selectedWeek}-4`,
          question: 'Why must all practical checklist verification criteria be completed before signing off a workshop task?',
          options: [
            'To confirm calibrated tolerances, safety compliance, and defect-free workmanship',
            'To skip quality inspection',
            'Checklists are purely optional',
            'To avoid cleaning the workstation',
          ],
          correctIndex: 0,
          explanation: 'Completing every checklist item verifies that safety and technical tolerances meet professional trade standards.',
        },
        {
          id: `gen-${selectedWeek}-5`,
          question: 'What is the required pass mark on EduMinds technical certification assessments?',
          options: ['75% or higher', '25%', '50%', '10%'],
          correctIndex: 0,
          explanation: 'A minimum passing score of 75% ensures verified competency before progressing.',
        },
      ],
    }
  }, [weekChapters, trackSlug, selectedWeek])

  // ── Sequential Video Parts for Active Week (Strict Week Isolation: No Week 1 Fallback) ──
  const videoParts: VideoPart[] = useMemo(() => {
    const isPlaceholderVideoUrl = (url?: string | null): boolean => {
      if (!url) return true
      const trimmed = url.trim()
      if (!trimmed) return true
      // Exclude demo/sample fallback URLs that were never explicitly uploaded for this week
      if (
        trimmed === '/uploads/sample_video.mp4' ||
        trimmed.includes('commondatastorage.googleapis.com/gtv-videos-bucket/sample/') ||
        trimmed.includes('TFOutBiXvFI')
      ) {
        return true
      }
      return false
    }

    // Filter weekChapters strictly to those for selectedWeek that have a real uploaded/linked video URL
    const validWeekVideoChapters = weekChapters.filter((ch) => {
      const candidateUrl = ch.video_url || ch.stream_url || ch.embed_url || ch.youtube_url || ''
      return !isPlaceholderVideoUrl(candidateUrl)
    })

    const isBarbing = trackSlug === 'modern-grooming'

    if (validWeekVideoChapters.length >= 1) {
      return validWeekVideoChapters.map((ch, idx) => ({
        id: `ch-${ch.id}`,
        partNumber: idx + 1,
        title: cleanVideoPartDisplayTitle(
          ch.title || `Week ${selectedWeek} — Video ${idx + 1}`,
          selectedWeek,
          idx + 1,
          validWeekVideoChapters.length,
          isBarbing
        ),
        videoUrl: (ch.video_url || ch.stream_url || ch.embed_url || ch.youtube_url || '').trim(),
        duration: ch.duration_seconds ? `${Math.round(ch.duration_seconds / 60)} min` : '15 min',
        description: sanitizePlainPreviewText(ch.description || ch.reading_material || `Week ${selectedWeek} practical demonstration`),
        checklistItems: ch.checklist_items,
      }))
    }

    // Strict Week Isolation: When selectedWeek has 0 uploaded videos, return empty array (NEVER fall back to Week 1)
    return []
  }, [weekChapters, selectedWeek, trackSlug])

  const activeVideoPart = useMemo(() => {
    return videoParts[activeVideoPartIndex] || videoParts[0] || null
  }, [videoParts, activeVideoPartIndex])

  // ── Persistent Backend Progress Hydration & Sequential Lock Computations ──
  useEffect(() => {
    if (!trackSlug) return
    let active = true

    const applyServerState = (state: TrackProgressState) => {
      if (!active) return
      setTrackProgressState(state)

      // Merge completed section IDs per week into local state for instant cross-device sync
      setCompletedSectionsByWeek((prev) => {
        const next = { ...prev }
        Object.values(state.weeks || {}).forEach((wkState) => {
          const wkKey = `${trackSlug}_w${wkState.week_number}`
          const merged = Array.from(
            new Set([...(next[wkKey] || []), ...(wkState.completed_section_ids || [])])
          )
          next[wkKey] = merged
        })
        try {
          localStorage.setItem('eduminds_completed_sections_by_week', JSON.stringify(next))
        } catch {
          // ignore
        }
        return next
      })

      // Hydrate video parts & quiz scores from backend state
      setCompletedVideoParts((prev) => {
        const next = { ...prev }
        Object.values(state.weeks || {}).forEach((wkState) => {
          for (const sid of wkState.completed_section_ids || []) {
            if (sid.startsWith('video-p')) {
              const partNum = sid.replace('video-p', '')
              next[`${trackSlug}_w${wkState.week_number}_p${partNum}`] = true
            }
          }
        })
        try {
          localStorage.setItem('eduminds_completed_video_parts', JSON.stringify(next))
        } catch {
          // ignore
        }
        return next
      })

      setQuizScoreMap((prev) => {
        const next = { ...prev }
        Object.values(state.weeks || {}).forEach((wkState) => {
          if (wkState.quiz_passed || wkState.quiz_score != null) {
            const wkKey = `${trackSlug}_w${wkState.week_number}`
            next[wkKey] = {
              passed: Boolean(wkState.quiz_passed || next[wkKey]?.passed),
              score: Math.max(Number(wkState.quiz_score || 0), Number(next[wkKey]?.score || 0)),
            }
          }
        })
        try {
          localStorage.setItem('eduminds_quiz_score_map', JSON.stringify(next))
        } catch {
          // ignore
        }
        return next
      })
    }

    const cached = loadLocalTrackProgress(trackSlug)
    if (cached) applyServerState(cached)

    void fetchTrackProgressState(trackSlug, availableWeeks.length || 8).then((fresh) => {
      if (fresh) applyServerState(fresh)
    })

    return () => {
      active = false
    }
  }, [trackSlug, availableWeeks.length, isAdminView])

  // Compute completed weeks & strict sequential highest unlocked week
  const completedWeeksList = useMemo<number[]>(() => {
    const done = new Set<number>()
    for (const wk of trackProgressState?.completed_weeks || []) {
      done.add(Number(wk))
    }
    for (const ch of chapters) {
      if (ch.is_completed && ch.week_number) {
        done.add(Number(ch.week_number))
      }
    }
    for (const wk of availableWeeks) {
      const wkKey = `${trackSlug}_w${wk}`
      if (quizScoreMap[wkKey]?.passed) {
        done.add(wk)
      }
    }
    return Array.from(done).sort((a, b) => a - b)
  }, [trackProgressState, chapters, availableWeeks, trackSlug, quizScoreMap])

  const highestUnlockedWeek = useMemo<number>(() => {
    if (isFounderPreview) {
      return availableWeeks.length > 0 ? Math.max(...availableWeeks) : 8
    }
    let highest = 1
    for (const wk of availableWeeks) {
      if (wk === 1) {
        highest = Math.max(highest, 1)
      } else if (completedWeeksList.includes(wk - 1)) {
        highest = Math.max(highest, wk)
      } else {
        break
      }
    }
    return highest
  }, [isFounderPreview, availableWeeks, completedWeeksList])

  const isWeekUnlocked = (wk: number): boolean => {
    if (isFounderPreview) return true
    if (wk <= 1) return true
    return wk <= highestUnlockedWeek
  }

  // Guard direct URL access (?week=N) in Student View so students cannot skip locked weeks
  useEffect(() => {
    if (!isFounderPreview && selectedWeek > highestUnlockedWeek) {
      setLockWarningToast(
        `Week ${selectedWeek} is locked. Complete 100% of Week ${selectedWeek - 1} (all sections, video, and quiz) to unlock it.`
      )
      setSelectedWeek(highestUnlockedWeek)
    }
  }, [isFounderPreview, selectedWeek, highestUnlockedWeek])

  // Auto-dismiss lock warning toast
  useEffect(() => {
    if (!lockWarningToast) return
    const t = window.setTimeout(() => setLockWarningToast(null), 5500)
    return () => window.clearTimeout(t)
  }, [lockWarningToast])

  // ── Step & Section Completion Computations (Single Source of Truth) ──────────
  const weekProgressKey = `${trackSlug}_w${selectedWeek}`

  // Reading section IDs for the active week (e.g. Barbing Week 1 has reading-1..reading-5)
  const readingSectionDefs = useMemo(() => {
    if (activeStudyModule?.readings && activeStudyModule.readings.length > 0) {
      return activeStudyModule.readings.map((r) => ({
        id: `reading-${r.readingNumber}`,
        label: `Module ${r.readingNumber}: ${r.title}`,
        shortLabel: `Mod ${r.readingNumber}`,
        domId: `section-reading-${r.readingNumber}`,
        type: 'reading' as const,
      }))
    }
    return [
      {
        id: 'reading-1',
        label: `Week ${selectedWeek} Study Guide & SOPs`,
        shortLabel: 'Reading',
        domId: 'section-reading',
        type: 'reading' as const,
      },
    ]
  }, [activeStudyModule, selectedWeek])

  const activeWeekCompletedSectionIds = useMemo<string[]>(() => {
    const set = new Set<string>(completedSectionsByWeek[weekProgressKey] || [])
    const serverWk = trackProgressState?.weeks?.[String(selectedWeek)]
    if (serverWk?.completed_section_ids) {
      for (const id of serverWk.completed_section_ids) set.add(id)
    }
    if (step1CompletedMap[weekProgressKey]) {
      for (const r of readingSectionDefs) set.add(r.id)
    }
    videoParts.forEach((part) => {
      if (completedVideoParts[`${trackSlug}_w${selectedWeek}_p${part.partNumber}`]) {
        set.add(`video-p${part.partNumber}`)
      }
    })
    if (quizScoreMap[weekProgressKey]?.passed) {
      set.add('quiz')
    }
    return Array.from(set)
  }, [
    completedSectionsByWeek,
    weekProgressKey,
    trackProgressState,
    selectedWeek,
    step1CompletedMap,
    readingSectionDefs,
    videoParts,
    completedVideoParts,
    trackSlug,
    quizScoreMap,
  ])

  const completedSectionSet = useMemo(
    () => new Set<string>(activeWeekCompletedSectionIds),
    [activeWeekCompletedSectionIds]
  )

  const areAllReadingSectionsComplete = useMemo(
    () => readingSectionDefs.every((r) => completedSectionSet.has(r.id)),
    [readingSectionDefs, completedSectionSet]
  )

  const isStep1Complete = areAllReadingSectionsComplete

  // Sequential video completion check
  const isVideoPartCompleted = (partIndex: number): boolean => {
    const part = videoParts[partIndex]
    if (!part) return false
    const key = `${trackSlug}_w${selectedWeek}_p${part.partNumber}`
    return Boolean(completedVideoParts[key] || completedSectionSet.has(`video-p${part.partNumber}`))
  }

  const isVideoSectionLocked = !isFounderPreview && !areAllReadingSectionsComplete

  const isVideoPartUnlocked = (partIndex: number): boolean => {
    if (isFounderPreview) return true
    if (isVideoSectionLocked) return false
    if (partIndex === 0) return true
    // Part N is unlocked ONLY if Part N-1 is completed
    return isVideoPartCompleted(partIndex - 1)
  }

  const areAllVideoPartsComplete = useMemo(() => {
    if (videoParts.length === 0) return true
    return videoParts.every((_, idx) => isVideoPartCompleted(idx))
  }, [videoParts, completedVideoParts, completedSectionSet, trackSlug, selectedWeek])

  const isStep2Complete = areAllReadingSectionsComplete && areAllVideoPartsComplete

  const isQuizSectionLocked = !isFounderPreview && (!areAllReadingSectionsComplete || !areAllVideoPartsComplete)

  const savedQuizResult = quizScoreMap[weekProgressKey]
  const isStep3Complete = Boolean(savedQuizResult?.passed || completedSectionSet.has('quiz'))
  const isStep4Complete = isStep3Complete // Badge is unlocked instantly when Step 3 is passed

  // Ordered sections list powering the Sticky Progress Tracker & Backend Sequential Enforcement
  const trackedWeekSections = useMemo<TrackedSectionItem[]>(() => {
    const rawItems: Array<{
      id: string
      label: string
      shortLabel: string
      domId: string
      type: 'reading' | 'video' | 'quiz' | 'module'
    }> = [
      ...readingSectionDefs,
      ...videoParts.map((part) => ({
        id: `video-p${part.partNumber}`,
        label: videoParts.length > 1 ? `Video Part ${part.partNumber}: ${part.title}` : `Video: ${part.title}`,
        shortLabel: videoParts.length > 1 ? `Video ${part.partNumber}` : 'Video',
        domId: 'section-video',
        type: 'video' as const,
      })),
      {
        id: 'quiz',
        label: `Week ${selectedWeek} Quiz Assessment`,
        shortLabel: 'Quiz',
        domId: 'section-quiz',
        type: 'quiz' as const,
      },
    ]

    let previousCompleted = true
    return rawItems.map((item) => {
      const done = completedSectionSet.has(item.id)
      const unlocked = isFounderPreview || previousCompleted
      const status: SectionStatus = done ? 'completed' : unlocked ? 'in_progress' : 'locked'
      previousCompleted = done
      return { ...item, status }
    })
  }, [readingSectionDefs, videoParts, selectedWeek, completedSectionSet, isFounderPreview])

  const orderedWeekSectionIds = useMemo(
    () => trackedWeekSections.map((s) => s.id),
    [trackedWeekSections]
  )

  const completedTrackedSectionsCount = useMemo(
    () => trackedWeekSections.filter((s) => s.status === 'completed').length,
    [trackedWeekSections]
  )

  const step1Status: SectionStatus = isStep1Complete ? 'completed' : 'in_progress'
  const step2Status: SectionStatus = isStep2Complete
    ? 'completed'
    : isVideoSectionLocked
    ? 'locked'
    : 'in_progress'
  const step3Status: SectionStatus = isStep3Complete
    ? 'completed'
    : isQuizSectionLocked
    ? 'locked'
    : 'in_progress'
  const step4Status: SectionStatus = isStep4Complete ? 'completed' : 'locked'

  // Unified handler to mark any Reading, Video, or Quiz section complete + sync to FastAPI PostgreSQL
  const handleCompleteTrackedSection = async (
    sectionId: string,
    sectionType: 'reading' | 'video' | 'quiz' | 'module',
    activeSeconds = 0,
    score?: number,
    passed?: boolean
  ) => {
    const wasWeekAlreadyDone = completedWeeksList.includes(selectedWeek)

    // Optimistic local state update so StickyProgressTracker updates immediately
    const shouldMarkDone = sectionType !== 'quiz' || Boolean(passed)
    if (shouldMarkDone) {
      setCompletedSectionsByWeek((prev) => {
        const cur = prev[weekProgressKey] || []
        if (cur.includes(sectionId)) return prev
        const next = { ...prev, [weekProgressKey]: [...cur, sectionId] }
        try {
          localStorage.setItem('eduminds_completed_sections_by_week', JSON.stringify(next))
        } catch {
          // ignore
        }
        return next
      })
    }

    // Persist to FastAPI PostgreSQL with strict sequential lock check
    const result = await persistSectionCompletion(trackSlug, {
      skill_id: selectedSkillId,
      week_number: selectedWeek,
      section_id: sectionId,
      section_type: sectionType,
      ordered_section_ids: orderedWeekSectionIds,
      active_seconds: activeSeconds,
      score,
      passed,
      total_weeks: availableWeeks.length || 8,
    })

    if (result.ok) {
      setTrackProgressState(result.state)
      saveLocalTrackProgress(trackSlug, result.state)
      if (result.state.newly_unlocked_week) {
        setUnlockToast({
          weekNumber: result.state.newly_unlocked_week,
          message: `Week ${result.state.newly_unlocked_week} Unlocked!`,
        })
      }
      if (
        result.state.newly_issued_credentials &&
        result.state.newly_issued_credentials.length > 0
      ) {
        const issuedList = result.state.newly_issued_credentials
        setEarnedCredentials((prev) => {
          const seen = new Set(prev.map((c) => c.credential_id))
          const additions = issuedList.filter((c) => !seen.has(c.credential_id))
          return [...additions, ...prev]
        })
        setActiveCredentialModal(issuedList[0])
      }
    } else if (result.error && result.error.toLowerCase().includes('locked')) {
      setLockWarningToast(result.error)
      return
    } else if (
      sectionType === 'quiz' &&
      passed &&
      !wasWeekAlreadyDone &&
      selectedWeek < (availableWeeks.length || 8)
    ) {
      setUnlockToast({
        weekNumber: selectedWeek + 1,
        message: `Week ${selectedWeek + 1} Unlocked!`,
      })
    }
  }

  function mapToTrackKey(name?: string): ProgressTrackKey {
    const n = (name || '').toLowerCase()
    if (n.includes('marine') || n.includes('engine')) return 'marine-engine'
    if (n.includes('solar') || n.includes('inverter')) return 'solar'
    if (n.includes('weld')) return 'welding'
    if (n.includes('barb') || n.includes('groom')) return 'modern-grooming'
    if (n.includes('tailor') || n.includes('fashion') || n.includes('sew')) return 'fashion'
    if (n.includes('plumb') || n.includes('pipe')) return 'plumbing'
    if (n.includes('aqua') || n.includes('fish')) return 'aquaculture'
    return 'marine-engine'
  }

  // Handle milestone / chapter complete (non-disruptive: never mutates chapters state if already completed)
  async function handleProgressMilestone(chapterId: number, completed: boolean) {
    if (!selectedSkillId) return

    const existingTarget = chapters.find((ch) => ch.id === chapterId)
    if (existingTarget && Boolean(existingTarget.is_completed) === Boolean(completed)) {
      return
    }

    setChapters((prev) => {
      let didChange = false
      const updated = prev.map((ch) => {
        if (ch.id === chapterId && Boolean(ch.is_completed) !== Boolean(completed)) {
          didChange = true
          return { ...ch, is_completed: completed }
        }
        return ch
      })
      if (!didChange) return prev
      void cacheTrackChapters(selectedSkillId, updated)
      return updated
    })

    await queueProgressUpdate({
      trackKey: mapToTrackKey(selectedSkill?.title),
      eventType: 'CHAPTER_COMPLETE',
      chapterId,
      weekNumber: selectedWeek,
      timestamp: Date.now(),
      metadata: { completed },
    })

    const token = getStoredToken()
    if (token && navigator.onLine) {
      try {
        const res = await axios.post(
          `${API_ORIGIN}/api/v1/progress/update`,
          {
            skill_id: selectedSkillId,
            chapter_id: chapterId,
            chapter_completed: completed,
          },
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000,
          }
        )
        if (res.data?.is_track_completed && res.data?.certificate_id) {
          setCelebrationCert({
            cert_id: res.data.certificate_id,
            student_name: 'Vocational Scholar',
            course_name: selectedSkill?.title ?? 'Vocational Master Track',
            issue_date: new Date().toLocaleDateString(),
            download_url: res.data.certificate_url,
          })
          setShowCelebrationModal(true)
        }
      } catch {
        // Buffered
      }
    }
  }

  // Toggle checklist item
  async function handleToggleChecklist(item: ChecklistItemData) {
    if (!selectedSkillId || !activeChapter) return

    const updatedChecklist = (activeChapter.checklist_items || []).map((ci) =>
      ci.id === item.id ? { ...ci, is_checked: !ci.is_checked } : ci
    )

    setChapters((prev) => {
      const updated = prev.map((ch) =>
        ch.id === activeChapter.id ? { ...ch, checklist_items: updatedChecklist } : ch
      )
      void cacheTrackChapters(selectedSkillId, updated)
      return updated
    })

    await queueProgressUpdate({
      trackKey: mapToTrackKey(selectedSkill?.title),
      eventType: 'CHECKLIST_ITEM',
      chapterId: activeChapter.id,
      weekNumber: selectedWeek,
      timestamp: Date.now(),
      metadata: { checklist_item_id: item.id, is_checked: !item.is_checked },
    })

    const allChecked = updatedChecklist.length > 0 && updatedChecklist.every((c) => c.is_checked)
    if (allChecked && !activeChapter.is_completed) {
      handleProgressMilestone(activeChapter.id, true)
    }
  }

  // Complete Step 1 & Advance to Step 2
  const handleCompleteStep1 = (elapsedSeconds = 0) => {
    setStep1CompletedMap((prev) => {
      const next = { ...prev, [weekProgressKey]: true }
      localStorage.setItem('eduminds_step1_completed_map', JSON.stringify(next))
      return next
    })
    void handleCompleteTrackedSection('reading-1', 'reading', elapsedSeconds)
    setActiveStep(2)
    scrollToSection('section-video', 2)
  }

  // Complete a Video Part in Step 2
  // When autoAdvance === false (manual "Mark Part Completed" button click), only mark the part completed
  // without switching activeVideoPartIndex or interrupting a currently playing video.
  const handleCompleteVideoPart = (partIndex: number, autoAdvance = false, elapsedSeconds = 0) => {
    const part = videoParts[partIndex]
    if (!part) return
    const key = `${trackSlug}_w${selectedWeek}_p${part.partNumber}`

    setCompletedVideoParts((prev) => {
      if (prev[key]) return prev
      const next = { ...prev, [key]: true }
      localStorage.setItem('eduminds_completed_video_parts', JSON.stringify(next))
      return next
    })

    void handleCompleteTrackedSection(`video-p${part.partNumber}`, 'video', elapsedSeconds)

    if (autoAdvance) {
      // Triggered by onEnded: advance to the next video in upload order and auto-play it
      if (partIndex + 1 < videoParts.length) {
        setAutoPlayNextPart(true)
        setActiveVideoPartIndex(partIndex + 1)
      } else {
        setAutoPlayNextPart(false)
        if (activeChapter) {
          void handleProgressMilestone(activeChapter.id, true)
        }
      }
    } else if (partIndex + 1 >= videoParts.length && activeChapter) {
      void handleProgressMilestone(activeChapter.id, true)
    }
  }

  // Grade and Submit Quiz in Step 3
  const handleGradeQuiz = async () => {
    const totalQ = currentWeeklyQuiz.questions.length
    const answeredCount = Object.keys(quizAnswers).length

    if (answeredCount < totalQ) {
      alert(`Please answer all ${totalQ} questions before submitting your assessment. (${answeredCount}/${totalQ} completed)`)
      return
    }

    let correctCount = 0
    currentWeeklyQuiz.questions.forEach((q, idx) => {
      if (quizAnswers[idx] === q.correctIndex) {
        correctCount++
      }
    })

    const calculatedScore = Math.round((correctCount / totalQ) * 100)
    const isPass = calculatedScore >= currentWeeklyQuiz.passPercentage

    setQuizFeedbackScore(calculatedScore)
    setQuizFeedbackPassed(isPass)
    setQuizSubmitted(true)

    // Save score map
    setQuizScoreMap((prev) => {
      const next = { ...prev, [weekProgressKey]: { passed: isPass, score: calculatedScore } }
      localStorage.setItem('eduminds_quiz_score_map', JSON.stringify(next))
      return next
    })

    // Persist quiz outcome to backend sequential progress store (auto-unlocks Week N+1 at 100%)
    await handleCompleteTrackedSection('quiz', 'quiz', 0, calculatedScore, isPass)

    if (isPass) {
      // Persist unlocked badge to global badges registry
      try {
        const storedBadges = JSON.parse(localStorage.getItem('eduminds_unlocked_badges') || '[]')
        if (!storedBadges.includes(currentWeeklyQuiz.badgeId)) {
          storedBadges.push(currentWeeklyQuiz.badgeId)
          localStorage.setItem('eduminds_unlocked_badges', JSON.stringify(storedBadges))
        }

        // Unlock next week module in progress
        const currentUnlockedMax = parseInt(localStorage.getItem(`unlocked_week_${trackSlug}`) || '1', 10)
        if (selectedWeek >= currentUnlockedMax) {
          localStorage.setItem(`unlocked_week_${trackSlug}`, String(selectedWeek + 1))
        }
      } catch {
        // Safe storage fallback
      }

      // Sync telemetry & award XP
      const token = getStoredToken()
      if (token && navigator.onLine) {
        try {
          // 1. Submit quiz score telemetry
          await axios.post(
            `${API_ORIGIN}/api/v1/progress/quiz-submit`,
            {
              student_id: 1,
              course_id: selectedSkillId || 7,
              chapter_id: selectedWeek,
              quiz_score: calculatedScore,
            },
            {
              headers: { Authorization: `Bearer ${token}` },
              timeout: 6000,
            }
          )

          // 2. Award XP
          await axios.post(
            `${API_ORIGIN}/api/v1/gamification/award-xp`,
            {
              amount: currentWeeklyQuiz.xpReward,
              reason: `Passed ${currentWeeklyQuiz.title}`,
              category: 'quiz',
            },
            {
              headers: { Authorization: `Bearer ${token}` },
              timeout: 6000,
            }
          )
        } catch {
          // Buffered
        }
      }

      // Mark chapter milestone completed
      if (activeChapter) {
        handleProgressMilestone(activeChapter.id, true)
      }
    }
  }

  // AI Assistant Request
  async function handleAskAiTutor(overrideQuestion?: string, overrideMode?: 'general' | 'troubleshoot') {
    const q = (overrideQuestion || aiTutor.question).trim()
    if (!q) return

    const mode = overrideMode || aiTutor.mode
    setAiTutor((prev) => ({ ...prev, loading: true, error: null, mode }))
    const token = getStoredToken()

    try {
      const res = await axios.post(
        `${API_ORIGIN}/api/v1/ai/tutor`,
        {
          question: q,
          chapter_id: activeChapter?.id,
          skill_id: selectedSkillId,
          topic: activeChapter?.title,
          week_number: selectedWeek,
          mode,
          trade_category: selectedSkill?.category,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: 30000,
        }
      )
      setAiTutor((prev) => ({
        ...prev,
        loading: false,
        answer: res.data.answer,
        practicalTips: res.data.practical_tips || [],
        safetyWarning: res.data.safety_warning || null,
        diagnosticSteps: res.data.diagnostic_steps || [],
        toolsRequired: res.data.tools_required || [],
        rootCause: res.data.root_cause || null,
        error: null,
      }))
    } catch {
      setAiTutor((prev) => ({
        ...prev,
        loading: false,
        error: 'AI Study Assistant is currently offline. Please check your network connection.',
      }))
    }
  }

  // Low-Bandwidth PDF Handbook Download
  async function handleDownloadPdf(fullTrack = false) {
    if (!selectedSkillId) return
    setPdfLoading(true)
    setPdfError(null)
    try {
      const token = getStoredToken()
      const urlEndpoint = fullTrack
        ? `${API_ORIGIN}/api/v1/tracks/${trackSlug}/handbook.pdf`
        : `${API_ORIGIN}/api/v1/handbook/${selectedSkillId}/pdf?week=${selectedWeek}`

      const res = await axios.get(urlEndpoint, {
        responseType: 'blob',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 30000,
      })
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = fullTrack
        ? `${selectedSkill?.title ?? 'Track'}_Practical_Handbook.pdf`
        : `${selectedSkill?.title ?? 'Lesson'}_Week${selectedWeek}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch {
      setPdfError('PDF download failed — check your connection or retry shortly.')
    } finally {
      setPdfLoading(false)
    }
  }

  function handleInlineVideoUpdated(updatedData: any) {
    if (!updatedData) return
    const targetWeek = Number(updatedData.week_number) || selectedWeek
    const targetEmbedUrl = updatedData.embed_url || updatedData.video_url
    const targetYoutubeUrl = updatedData.youtube_url || updatedData.video_url
    const targetSkillId = updatedData.skill_id || selectedSkillId

    if (targetSkillId && targetSkillId !== selectedSkillId) {
      setSelectedSkillId(targetSkillId)
    }

    setChapters((prev) => {
      const exists = prev.some((ch) => ch.week_number === targetWeek)
      let nextChapters: ChapterData[]
      if (exists) {
        nextChapters = prev.map((ch) => {
          if (ch.week_number === targetWeek) {
            return {
              ...ch,
              video_url: targetEmbedUrl,
              embed_url: targetEmbedUrl,
              youtube_url: targetYoutubeUrl,
              stream_url: targetEmbedUrl,
              title: updatedData.title || ch.title,
            }
          }
          return ch
        })
      } else {
        const newChapter: ChapterData = {
          id: updatedData.chapter_id || Date.now(),
          title: updatedData.title || `${selectedSkill?.title || 'Vocational Track'} — Week ${targetWeek}`,
          start_time: 0,
          week_number: targetWeek,
          skill_id: targetSkillId || selectedSkillId || undefined,
          video_url: targetEmbedUrl,
          embed_url: targetEmbedUrl,
          youtube_url: targetYoutubeUrl,
          stream_url: targetEmbedUrl,
          checklist_items: [],
        }
        nextChapters = [...prev, newChapter]
      }
      if (targetSkillId || selectedSkillId) {
        void cacheTrackChapters((targetSkillId || selectedSkillId)!, nextChapters)
      }
      return nextChapters
    })
  }

  function getWeekTitle(wk: number): string {
    const isBarbing = trackSlug === 'modern-grooming'
    const ch = chapters.find((c) => Number(c.week_number) === Number(wk))
    if (ch?.title) return cleanBaseModuleTitle(ch.title, wk, isBarbing)
    const rw = roadmap?.weeks.find((w) => w.week === wk)
    if (rw?.title) return cleanBaseModuleTitle(rw.title, wk, isBarbing)
    const cw = curriculum?.weeks.find((w) => w.week === wk)
    if (cw?.title) return cleanBaseModuleTitle(cw.title, wk, isBarbing)
    if (isBarbing) {
      const fb = BARBING_FULL_CHAPTERS.find((c) => Number(c.week_number) === Number(wk))
      if (fb?.title) return cleanBaseModuleTitle(fb.title, wk, true)
    }
    return `Module ${wk}`
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#060d13',
        color: '#f4efe4',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ── COURSE DIRECTORY VIEW (When no track is chosen) ── */}
      {!selectedSkillId ? (
        <TrackDirectory
          skills={skills}
          skillsLoading={skillsLoading}
          onSelectTrack={(skillId) => {
            setSelectedSkillId(skillId)
            setSelectedWeek(1)
            setViewMode('curriculum')
          }}
          selectedSkillId={selectedSkillId}
        />
      ) : viewMode === 'curriculum' && selectedSkill ? (
        /* ── IMMERSIVE 8-WEEK TRADE CURRICULUM OVERVIEW ── */
        <TradeCurriculumOverview
          skill={selectedSkill}
          completedWeeks={completedWeeksList}
          highestUnlockedWeek={highestUnlockedWeek}
          isFounderPreview={isFounderPreview}
          onSelectWeek={(wk) => {
            if (!isWeekUnlocked(wk)) {
              setLockWarningToast(
                `Week ${wk} is locked. Complete 100% of Week ${wk - 1} to unlock it.`
              )
              return
            }
            setSelectedWeek(wk)
            setViewMode('lesson-content')
            setActiveStep(1)
            if (isMobile) setSidebarOpen(false)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          onBackToDirectory={() => {
            setSelectedSkillId(null)
          }}
          onOpenPracticalWorkbench={(wk) => {
            navigate(`/practical-workflow/${trackSlug}?week=${wk}`)
          }}
        />
      ) : (
        /* ── ACTIVE UNIFIED CLASSROOM WITH 4-STEP SEQUENTIAL MODULE FLOW ── */
        <div style={{ display: 'flex', minHeight: '100vh', position: 'relative', width: '100%', maxWidth: '100vw', overflowX: 'hidden' }}>
          {/* Mobile Backdrop Overlay */}
          {isMobile && sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
                zIndex: 45,
              }}
              aria-label="Close timeline sidebar"
            />
          )}

          {/* ── 1. COLLAPSIBLE 8-WEEK TIMELINE SIDEBAR ── */}
          <aside
            style={{
              width: isMobile ? (sidebarOpen ? 'min(86vw, 300px)' : '0px') : (sidebarOpen ? '300px' : '0px'),
              minWidth: isMobile ? (sidebarOpen ? 'min(86vw, 300px)' : '0px') : (sidebarOpen ? '300px' : '0px'),
              background: 'rgba(10, 18, 26, 0.98)',
              borderRight: sidebarOpen ? '1px solid rgba(255,255,255,0.08)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transition: 'all 0.25s ease',
              overflow: 'hidden',
              position: isMobile ? 'fixed' : 'sticky',
              top: 0,
              left: 0,
              height: '100vh',
              zIndex: 50,
              boxShadow: isMobile && sidebarOpen ? '0 0 40px rgba(0, 0, 0, 0.9)' : 'none',
            }}
          >
            {sidebarOpen && (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
                {/* Sidebar Header with Circular Progress Gauge */}
                <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        onClick={() => setSelectedSkillId(null)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: '#22d3ee',
                          background: 'rgba(34,211,238,0.1)',
                          border: '1px solid rgba(34,211,238,0.25)',
                          borderRadius: '8px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '4px 7px',
                        }}
                        title="Switch to Track Directory"
                      >
                        <Grid size={13} />
                        <span>All Tracks</span>
                      </button>

                      <button
                        onClick={() => setViewMode('curriculum')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: '#38bdf8',
                          background: 'rgba(56,189,248,0.12)',
                          border: '1px solid rgba(56,189,248,0.3)',
                          borderRadius: '8px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '4px 7px',
                        }}
                        title="View 8-Week Curriculum Breakdown"
                      >
                        <Layers size={13} />
                        <span>Curriculum</span>
                      </button>
                    </div>

                    <button
                      onClick={() => setSidebarOpen(false)}
                      style={{
                        background: 'rgba(255,255,255,0.06)',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '4px',
                        color: 'rgba(244,239,228,0.6)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title="Collapse timeline sidebar"
                    >
                      <PanelLeftClose size={16} />
                    </button>
                  </div>

                  {/* Circular Progress Ring & Title */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <div style={{ position: 'relative', width: '44px', height: '44px', flexShrink: 0 }}>
                      <svg width="44" height="44" viewBox="0 0 44 44" style={{ transform: 'rotate(-90deg)' }}>
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          fill="transparent"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="3.5"
                        />
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          fill="transparent"
                          stroke={trackProgressPercent === 100 ? '#4ade80' : '#22d3ee'}
                          strokeWidth="3.5"
                          strokeDasharray="113.1"
                          strokeDashoffset={113.1 - (113.1 * trackProgressPercent) / 100}
                          strokeLinecap="round"
                          style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
                        />
                      </svg>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          color: trackProgressPercent === 100 ? '#4ade80' : '#22d3ee',
                        }}
                      >
                        {trackProgressPercent}%
                      </div>
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span
                        style={{
                          display: 'inline-block',
                          fontSize: '0.65rem',
                          fontWeight: 800,
                          color: '#06d6a0',
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          marginBottom: '2px',
                        }}
                      >
                        {selectedSkill?.category || 'Vocational Track'}
                      </span>
                      <h2
                        style={{
                          margin: 0,
                          fontSize: '0.98rem',
                          fontWeight: 800,
                          color: '#f8fafc',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={selectedSkill?.title}
                      >
                        {selectedSkill?.title}
                      </h2>
                      <div style={{ fontSize: '0.7rem', color: 'rgba(244,239,228,0.5)', marginTop: '2px' }}>
                        {completedChaptersCount} of {availableWeeks.length} Modules Completed
                      </div>
                    </div>
                  </div>
                </div>

                {/* Timeline Weeks Navigation */}
                <div style={{ padding: '12px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 8px 4px' }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: 'rgba(244,239,228,0.45)', letterSpacing: '0.08em' }}>
                      Weekly Modules ({availableWeeks.length})
                    </span>
                    <span style={{ fontSize: '0.68rem', color: '#06d6a0', fontWeight: 700 }}>
                      {completedChaptersCount}/{availableWeeks.length} Done
                    </span>
                  </div>

                  {availableWeeks.map((wk) => {
                    const isActive = wk === selectedWeek
                    const isDone = completedWeeksList.includes(wk)
                    const isLocked = !isWeekUnlocked(wk)
                    const title = getWeekTitle(wk)

                    return (
                      <button
                        key={wk}
                        type="button"
                        disabled={isLocked}
                        onClick={() => {
                          if (isLocked) {
                            setLockWarningToast(
                              `Week ${wk} is locked. Complete 100% of Week ${wk - 1} to unlock it.`
                            )
                            return
                          }
                          setSelectedWeek(wk)
                          setViewMode('lesson-content')
                          setActiveStep(1)
                          if (isMobile) setSidebarOpen(false)
                        }}
                        title={
                          isLocked
                            ? `Locked: Complete 100% of Week ${wk - 1} to unlock Week ${wk}`
                            : `Week ${wk}: ${title}`
                        }
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: `1px solid ${
                            isActive
                              ? 'rgba(251,191,36,0.55)'
                              : isDone
                              ? 'rgba(34,197,94,0.35)'
                              : isLocked
                              ? 'rgba(148,163,184,0.12)'
                              : 'transparent'
                          }`,
                          background: isActive
                            ? 'rgba(245,158,11,0.14)'
                            : isDone
                            ? 'rgba(34,197,94,0.08)'
                            : 'rgba(255,255,255,0.02)',
                          color: isLocked
                            ? '#64748b'
                            : isActive
                            ? '#fde68a'
                            : isDone
                            ? '#4ade80'
                            : 'rgba(244,239,228,0.75)',
                          textAlign: 'left',
                          cursor: isLocked ? 'not-allowed' : 'pointer',
                          opacity: isLocked ? 0.55 : 1,
                          transition: 'all 0.15s ease',
                          width: '100%',
                        }}
                      >
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '8px',
                            background: isLocked
                              ? 'rgba(148,163,184,0.16)'
                              : isDone
                              ? '#4ade80'
                              : isActive
                              ? '#fbbf24'
                              : 'rgba(255,255,255,0.08)',
                            color: isLocked ? '#94a3b8' : isActive || isDone ? '#060d13' : '#f4efe4',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            flexShrink: 0,
                            marginTop: '1px',
                          }}
                        >
                          {isDone ? <Check size={14} strokeWidth={3} /> : isLocked ? <Lock size={12} /> : wk}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                            <div style={{ fontSize: '0.78rem', fontWeight: isActive ? 800 : 600, color: isActive ? '#f8fafc' : 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              Week {wk}
                            </div>
                            {isDone ? (
                              <span style={{ fontSize: '0.64rem', color: '#4ade80', fontWeight: 800 }}>
                                Completed ✓
                              </span>
                            ) : isLocked ? (
                              <span style={{ fontSize: '0.64rem', color: '#94a3b8', fontWeight: 700 }}>
                                Locked 🔒
                              </span>
                            ) : isActive ? (
                              <span style={{ fontSize: '0.64rem', color: '#fbbf24', fontWeight: 800 }}>
                                In Progress
                              </span>
                            ) : null}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                            {title}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Persistent Offline PDF Handbook Card */}
                <div style={{ padding: '14px', borderTop: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <Download size={15} style={{ color: '#22d3ee' }} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f8fafc' }}>
                      Offline Practical PDF Handbook
                    </span>
                  </div>
                  <p style={{ margin: '0 0 10px', fontSize: '0.7rem', color: 'rgba(244,239,228,0.6)', lineHeight: 1.4 }}>
                    Lightweight offline guide for remote study in Bayelsa &amp; riverine communities.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <button
                      onClick={() => handleDownloadPdf(false)}
                      disabled={pdfLoading}
                      style={{
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1px solid rgba(34,211,238,0.3)',
                        background: 'rgba(34,211,238,0.08)',
                        color: '#22d3ee',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: pdfLoading ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      {pdfLoading ? <Loader2 size={12} className="spin" /> : <FileText size={12} />}
                      <span>Week {selectedWeek} Guide (PDF)</span>
                    </button>
                    <button
                      onClick={() => handleDownloadPdf(true)}
                      disabled={pdfLoading}
                      style={{
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.04)',
                        color: '#f4efe4',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: pdfLoading ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <BookOpen size={12} />
                      <span>Full 8-Week Handbook (PDF)</span>
                    </button>
                    {pdfError && (
                      <span style={{ fontSize: '0.68rem', color: '#f87171', marginTop: '2px', display: 'block', textAlign: 'center' }}>
                        {pdfError}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </aside>

          {/* ── 2. MAIN CLASSROOM WORKSPACE ── */}
          <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            {/* Sticky Top Header */}
            <div
              style={{
                position: 'sticky',
                top: 0,
                zIndex: 30,
                minHeight: '52px',
                background: 'rgba(6, 13, 19, 0.98)',
                backdropFilter: 'blur(16px)',
                borderBottom: '1px solid rgba(244, 239, 228, 0.08)',
                padding: '10px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {!sidebarOpen && (
                  <button
                    onClick={() => setSidebarOpen(true)}
                    style={{
                      background: 'rgba(34,211,238,0.1)',
                      border: '1px solid rgba(34,211,238,0.3)',
                      borderRadius: '8px',
                      padding: '6px 10px',
                      color: '#22d3ee',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                    title="Open 8-week timeline sidebar"
                  >
                    <PanelLeftOpen size={16} />
                    <span>Timeline (Week {selectedWeek})</span>
                  </button>
                )}

                <Link
                  to="/dashboard"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: 'rgba(244,239,228,0.6)',
                    textDecoration: 'none',
                    fontSize: '0.78rem',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>Dashboard</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setViewMode('curriculum')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: '#38bdf8',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '6px 10px',
                    borderRadius: '8px',
                    background: 'rgba(56,189,248,0.1)',
                    border: '1px solid rgba(56,189,248,0.25)',
                    cursor: 'pointer',
                  }}
                  title="View 8-Week Modular Curriculum Breakdown"
                >
                  <Layers size={14} />
                  <span>Curriculum Breakdown</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: '#06d6a0',
                      background: 'rgba(6,214,160,0.12)',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      border: '1px solid rgba(6,214,160,0.3)',
                    }}
                  >
                    Week {selectedWeek} of {availableWeeks.length}
                  </span>
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>
                    {getWeekTitle(selectedWeek)}
                  </span>
                </div>
              </div>

              {/* Top Right Controls & Founder Tools */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {isAdminView && (
                  <button
                    onClick={() => setFounderBypass((p) => !p)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 10px',
                      borderRadius: '8px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      background: founderBypass ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.1)',
                      border: `1px solid ${founderBypass ? '#fbbf24' : 'rgba(245, 158, 11, 0.3)'}`,
                      color: '#fbbf24',
                      cursor: 'pointer',
                    }}
                    title="Founder Quick Unlock Mode (Preview any step without prerequisites)"
                  >
                    <Crown size={12} />
                    <span>{founderBypass ? 'Founder Unlock: ON' : 'Founder Unlock'}</span>
                  </button>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '20px',
                    fontSize: '0.72rem',
                    background: isOnline ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                    border: `1px solid ${isOnline ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
                    color: isOnline ? '#4ade80' : '#f87171',
                  }}
                >
                  {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
                  <span>{isOnline ? 'Online' : 'Offline'}</span>
                </div>
              </div>
            </div>

            {/* ── BOLD STICKY PROGRESS TRACKER (PINNED BELOW TOP NAV BAR) ── */}
            <StickyProgressTracker
              trackTitle={selectedSkill?.title || 'Vocational Track'}
              weekNumber={selectedWeek}
              totalWeeks={availableWeeks.length}
              completedWeeksCount={completedWeeksList.length}
              completedSectionsCount={completedTrackedSectionsCount}
              totalSectionsCount={trackedWeekSections.length}
              sections={trackedWeekSections}
              isFounderPreview={isFounderPreview}
              topOffsetPx={52}
              onSelectSection={(sec) => {
                if (sec.type === 'video') {
                  const pMatch = sec.id.match(/^video-p(\d+)$/)
                  if (pMatch) setActiveVideoPartIndex(Math.max(0, Number(pMatch[1]) - 1))
                  scrollToSection('section-video', 2)
                } else if (sec.type === 'quiz') {
                  scrollToSection('section-quiz', 3)
                } else {
                  scrollToSection(sec.domId, 1)
                }
              }}
            />

            {/* ── 4-STEP MODULE FLOW OVERVIEW STRIP (WITH SEQUENTIAL LOCKS) ── */}
            <div
              style={{
                background: 'rgba(12, 22, 32, 0.72)',
                borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                padding: '10px 18px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '10px',
              }}
            >
              {/* Step 1 Jump Nav */}
              <button
                type="button"
                onClick={() => scrollToSection('section-reading', 1)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: activeStep === 1 ? '1px solid #fbbf24' : isStep1Complete ? '1px solid rgba(34,197,94,0.45)' : '1px solid rgba(255,255,255,0.08)',
                  background: activeStep === 1 ? 'rgba(245,158,11,0.14)' : isStep1Complete ? 'rgba(34,197,94,0.08)' : 'rgba(255,255,255,0.02)',
                  color: activeStep === 1 ? '#fde68a' : isStep1Complete ? '#4ade80' : 'rgba(244,239,228,0.7)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    background: isStep1Complete ? '#4ade80' : '#fbbf24',
                    color: '#060d13',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  {isStep1Complete ? <Check size={16} strokeWidth={3.5} /> : '1'}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.85, fontWeight: 700 }}>Step 1</span>
                    <SectionStatusBadge status={step1Status} compact />
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: activeStep === 1 ? '#fff' : 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                    1. Reading &amp; SOPs
                  </div>
                </div>
              </button>

              {/* Step 2 Jump Nav */}
              <button
                type="button"
                disabled={isVideoSectionLocked}
                onClick={() => {
                  if (!isVideoSectionLocked) scrollToSection('section-video', 2)
                }}
                title={isVideoSectionLocked ? 'Complete all Reading sections first to unlock Video' : 'Jump to Video Demonstration'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: isVideoSectionLocked ? '1px dashed rgba(148,163,184,0.25)' : activeStep === 2 ? '1px solid #fbbf24' : isStep2Complete ? '1px solid rgba(34,197,94,0.45)' : '1px solid rgba(255,255,255,0.08)',
                  background: isVideoSectionLocked ? 'rgba(148,163,184,0.06)' : activeStep === 2 ? 'rgba(245,158,11,0.14)' : isStep2Complete ? 'rgba(34,197,94,0.08)' : 'rgba(255,255,255,0.02)',
                  color: isVideoSectionLocked ? '#94a3b8' : activeStep === 2 ? '#fde68a' : isStep2Complete ? '#4ade80' : 'rgba(244,239,228,0.7)',
                  cursor: isVideoSectionLocked ? 'not-allowed' : 'pointer',
                  opacity: isVideoSectionLocked ? 0.6 : 1,
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    background: isStep2Complete ? '#4ade80' : isVideoSectionLocked ? 'rgba(148,163,184,0.2)' : '#fbbf24',
                    color: isVideoSectionLocked ? '#94a3b8' : '#060d13',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  {isStep2Complete ? <Check size={16} strokeWidth={3.5} /> : isVideoSectionLocked ? <Lock size={14} /> : '2'}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.85, fontWeight: 700 }}>Step 2</span>
                    <SectionStatusBadge status={step2Status} compact />
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: activeStep === 2 && !isVideoSectionLocked ? '#fff' : 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                    2. Video Demonstration
                  </div>
                </div>
              </button>

              {/* Step 3 Jump Nav */}
              <button
                type="button"
                disabled={isQuizSectionLocked}
                onClick={() => {
                  if (!isQuizSectionLocked) scrollToSection('section-quiz', 3)
                }}
                title={isQuizSectionLocked ? 'Complete Reading and Video first to unlock the Quiz' : 'Jump to Summary Assessment'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: isQuizSectionLocked ? '1px dashed rgba(148,163,184,0.25)' : activeStep === 3 ? '1px solid #fbbf24' : isStep3Complete ? '1px solid rgba(34,197,94,0.45)' : '1px solid rgba(255,255,255,0.08)',
                  background: isQuizSectionLocked ? 'rgba(148,163,184,0.06)' : activeStep === 3 ? 'rgba(245,158,11,0.14)' : isStep3Complete ? 'rgba(34,197,94,0.08)' : 'rgba(255,255,255,0.02)',
                  color: isQuizSectionLocked ? '#94a3b8' : activeStep === 3 ? '#fde68a' : isStep3Complete ? '#4ade80' : 'rgba(244,239,228,0.7)',
                  cursor: isQuizSectionLocked ? 'not-allowed' : 'pointer',
                  opacity: isQuizSectionLocked ? 0.6 : 1,
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    background: isStep3Complete ? '#4ade80' : isQuizSectionLocked ? 'rgba(148,163,184,0.2)' : '#fbbf24',
                    color: isQuizSectionLocked ? '#94a3b8' : '#060d13',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  {isStep3Complete ? <Check size={16} strokeWidth={3.5} /> : isQuizSectionLocked ? <Lock size={14} /> : '3'}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.85, fontWeight: 700 }}>Step 3</span>
                    <SectionStatusBadge status={step3Status} compact />
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: activeStep === 3 && !isQuizSectionLocked ? '#fff' : 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                    3. Summary Assessment
                  </div>
                </div>
              </button>

              {/* Step 4 Jump Nav */}
              <button
                type="button"
                disabled={!isStep4Complete && !isFounderPreview}
                onClick={() => {
                  if (isStep4Complete || isFounderPreview) scrollToSection('section-badge', 4)
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: !isStep4Complete && !isFounderPreview ? '1px dashed rgba(148,163,184,0.25)' : isStep4Complete ? '1px solid rgba(34,197,94,0.5)' : '1px solid rgba(255,255,255,0.08)',
                  background: isStep4Complete ? 'rgba(34,197,94,0.1)' : 'rgba(148,163,184,0.06)',
                  color: isStep4Complete ? '#4ade80' : '#94a3b8',
                  cursor: !isStep4Complete && !isFounderPreview ? 'not-allowed' : 'pointer',
                  opacity: !isStep4Complete && !isFounderPreview ? 0.6 : 1,
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    background: isStep4Complete ? '#4ade80' : 'rgba(148,163,184,0.2)',
                    color: isStep4Complete ? '#060d13' : '#94a3b8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  {isStep4Complete ? <Award size={16} strokeWidth={3} /> : <Lock size={14} />}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.85, fontWeight: 700 }}>Step 4</span>
                    <SectionStatusBadge status={step4Status} compact />
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: isStep4Complete ? '#fff' : 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                    4. Module Badge
                  </div>
                </div>
              </button>
            </div>

            {/* ── CONTINUOUS LINEAR SINGLE-PAGE LESSON FLOW CONTAINER ── */}
            <div style={{ padding: '24px 20px 80px', maxWidth: '1080px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>

              {/* ════════════════════════════════════════════════════════════════
                  SECTION 1: READING MATERIAL, SOPS & TECHNICAL BLUEPRINTS
                 ════════════════════════════════════════════════════════════════ */}
              <div id="section-reading" style={{ scrollMarginTop: '80px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
                {/* Step 1 Header Banner */}
                <div
                  style={{
                    padding: '16px 20px',
                    borderRadius: '16px',
                    background: 'linear-gradient(90deg, rgba(34,211,238,0.12) 0%, rgba(6,214,160,0.06) 100%)',
                    border: '1px solid rgba(34,211,238,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <BookOpen size={24} style={{ color: '#22d3ee', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#22d3ee', letterSpacing: '0.06em' }}>
                        Step 1 of 4 • Foundation Theory &amp; Schematics
                      </div>
                      <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#f8fafc' }}>
                        Week {selectedWeek}: {getWeekTitle(selectedWeek)}
                      </h3>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <SectionStatusBadge status={step1Status} />
                    <LocalizedLessonToggle
                      id="classroom-step1-banner-lang-toggle"
                      currentLanguage={classroomLangMode}
                      onLanguageChange={handleClassroomLangChange}
                      isLoading={fallbackTranslating}
                    />

                    <button
                      type="button"
                      disabled={isVideoSectionLocked}
                      onClick={() => {
                        if (!isVideoSectionLocked) scrollToSection('section-video', 2)
                      }}
                      title={isVideoSectionLocked ? 'Complete all reading modules first to unlock Video' : 'Scroll to Video Demonstration'}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 18px',
                        borderRadius: '12px',
                        background: isVideoSectionLocked ? 'rgba(148,163,184,0.12)' : 'rgba(34,211,238,0.12)',
                        border: isVideoSectionLocked ? '1px solid rgba(148,163,184,0.3)' : '1px solid rgba(34,211,238,0.4)',
                        color: isVideoSectionLocked ? '#94a3b8' : '#22d3ee',
                        fontSize: '0.85rem',
                        fontWeight: 800,
                        cursor: isVideoSectionLocked ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {isVideoSectionLocked ? <Lock size={14} /> : null}
                      <span>{isVideoSectionLocked ? 'Video Locked 🔒' : 'Jump to Video ↓'}</span>
                      {!isVideoSectionLocked && <ArrowRight size={16} />}
                    </button>
                  </div>
                </div>

                {/* Standard Operating Procedure (SOP) Callout */}
                {sopText && (
                  <div
                    style={{
                      padding: '16px 20px',
                      borderRadius: '14px',
                      background: 'linear-gradient(90deg, rgba(6,214,160,0.1) 0%, rgba(34,211,238,0.07) 100%)',
                      borderLeft: '4px solid #06d6a0',
                      borderTop: '1px solid rgba(6,214,160,0.25)',
                      borderRight: '1px solid rgba(6,214,160,0.12)',
                      borderBottom: '1px solid rgba(6,214,160,0.12)',
                      display: 'flex',
                      gap: '14px',
                      alignItems: 'flex-start',
                    }}
                  >
                    <ShieldAlert size={22} style={{ color: '#06d6a0', flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#06d6a0', letterSpacing: '0.08em', display: 'block', marginBottom: '4px' }}>
                        Standard Operating Procedure (SOP Standard)
                      </span>
                      <p style={{ margin: 0, fontSize: '0.92rem', color: '#f1f5f9', lineHeight: 1.6, fontWeight: 500 }}>
                        {sopText}
                      </p>
                    </div>
                  </div>
                )}

                {/* Core Learning Objectives */}
                {(roadmapWeek?.objectives || curriculumWeek?.objectives) && (
                  <div
                    style={{
                      padding: '20px',
                      borderRadius: '16px',
                      background: 'rgba(15, 23, 42, 0.75)',
                      border: '1px solid rgba(99,102,241,0.25)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                      <CheckCheck size={18} style={{ color: '#818cf8' }} />
                      <span style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.06em' }}>
                        Core Learning Objectives
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
                      {(roadmapWeek?.objectives || curriculumWeek?.objectives || []).map((obj, i) => (
                        <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                          <span style={{ color: '#818cf8', fontWeight: 800, fontSize: '0.88rem' }}>{i + 1}.</span>
                          <span style={{ fontSize: '0.88rem', color: 'rgba(244,239,228,0.88)', lineHeight: 1.55 }}>{obj}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Technical Schematics & Process Blueprint */}
                {diagramUrl && (
                  <div
                    style={{
                      borderRadius: '16px',
                      overflow: 'hidden',
                      background: '#090d16',
                      border: '1px solid rgba(56,189,248,0.3)',
                      boxShadow: '0 10px 36px rgba(0,0,0,0.5)',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      style={{
                        padding: '12px 18px',
                        background: 'rgba(15,23,42,0.95)',
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <ImageIcon size={18} style={{ color: '#38bdf8' }} />
                        <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#f8fafc' }}>
                          Technical Schematic &amp; Process Blueprint
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          color: '#38bdf8',
                          background: 'rgba(56,189,248,0.15)',
                          padding: '3px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        Calibrated Vector Schematic
                      </span>
                    </div>
                    <div
                      style={{
                        padding: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'radial-gradient(ellipse at center, rgba(14,28,44,0.7) 0%, rgba(5,9,14,0.95) 100%)',
                      }}
                    >
                      <img
                        src={diagramUrl}
                        alt={`Technical schematic for Week ${selectedWeek}`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '440px',
                          objectFit: 'contain',
                          borderRadius: '10px',
                          boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Modular Study Content Reader or Structured Markdown */}
                {activeStudyModule ? (
                  <StudyContentReader
                    studyModule={activeStudyModule}
                    onOpenPractical={(w) => navigate(`/submit-practical?track=${trackSlug}&week=${w}`)}
                    onJumpToVideoTimestamp={(_seconds) => {
                      if (!isVideoSectionLocked) scrollToSection('section-video', 2)
                    }}
                    renderMarkdownCustom={renderMarkdown}
                    completedSectionIds={activeWeekCompletedSectionIds}
                    isFounderPreview={isFounderPreview}
                    onCompleteReadingSection={(secId, elapsed) => {
                      void handleCompleteTrackedSection(secId, 'reading', elapsed)
                    }}
                  />
                ) : readingMaterial ? (
                  <div
                    style={{
                      padding: '26px',
                      borderRadius: '16px',
                      background: 'rgba(12, 24, 34, 0.75)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      boxShadow: '0 6px 24px rgba(0,0,0,0.3)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <BookOpen size={18} style={{ color: '#22d3ee' }} />
                        <span style={{ fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>
                          Comprehensive Technical Study Guide &amp; Instructions
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        {/* Fallback Localized Language Toggle (NKENNEAi) */}
                        <LocalizedLessonToggle
                          currentLanguage={classroomLangMode}
                          onLanguageChange={handleClassroomLangChange}
                          isLoading={fallbackTranslating}
                        />
                        <button
                          onClick={() => setReadingExpanded((p) => !p)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#38bdf8',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {readingExpanded ? 'Collapse' : 'Expand'}
                        </button>
                      </div>
                    </div>

                    {readingExpanded && (
                      <div style={{ fontSize: '0.92rem', lineHeight: 1.7 }}>
                        {classroomLangMode === 'pcm' && fallbackPidginReading ? (
                          renderMarkdown(fallbackPidginReading)
                        ) : classroomLangMode === 'dual' && fallbackPidginReading ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#38bdf8', marginBottom: '8px', textTransform: 'uppercase' }}>🇬🇧 English Original</div>
                              {renderMarkdown(readingMaterial)}
                            </div>
                            <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(6, 214, 160, 0.05)', border: '1px solid rgba(6, 214, 160, 0.2)' }}>
                              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#06d6a0', marginBottom: '8px', textTransform: 'uppercase' }}>🇳🇬 Naijá (Nigerian Pidgin)</div>
                              {renderMarkdown(fallbackPidginReading)}
                            </div>
                          </div>
                        ) : (
                          renderMarkdown(readingMaterial)
                        )}
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Bayelsa & Niger Delta Industry Insight */}
                {(roadmapWeek?.bayelsa_insight || curriculum?.bayelsa_section?.tip) && (
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      padding: '18px 20px',
                      borderRadius: '16px',
                      background: 'rgba(242,137,37,0.08)',
                      border: '1px solid rgba(242,137,37,0.3)',
                    }}
                  >
                    <Lightbulb size={22} style={{ color: '#f28925', flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#f28925', letterSpacing: '0.06em', display: 'block', marginBottom: '4px' }}>
                        Bayelsa &amp; Niger Delta Industry Insight 🇳🇬
                      </span>
                      <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(242,137,37,0.95)', lineHeight: 1.6 }}>
                        {roadmapWeek?.bayelsa_insight ?? curriculum?.bayelsa_section?.tip}
                      </p>
                    </div>
                  </div>
                )}

                {/* Practical Workshop Checklist */}
                {activeChapter?.checklist_items && activeChapter.checklist_items.length > 0 && (
                  <div
                    style={{
                      padding: '22px',
                      borderRadius: '16px',
                      background: 'rgba(12, 24, 34, 0.75)',
                      border: '1px solid rgba(34,197,94,0.25)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#4ade80' }}>
                          Hands-On Workshop Checklist
                        </span>
                        <h4 style={{ margin: '2px 0 0', fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc' }}>
                          Pre-Operation Verification Checklist
                        </h4>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: '#4ade80', fontWeight: 700, background: 'rgba(34,197,94,0.12)', padding: '3px 10px', borderRadius: '10px' }}>
                        {activeChapter.checklist_items.filter((c) => c.is_checked).length} / {activeChapter.checklist_items.length} Completed
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {activeChapter.checklist_items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => handleToggleChecklist(item)}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '12px',
                            padding: '12px 14px',
                            borderRadius: '10px',
                            border: `1px solid ${item.is_checked ? 'rgba(34,197,94,0.45)' : 'rgba(255,255,255,0.08)'}`,
                            background: item.is_checked ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.02)',
                            textAlign: 'left',
                            cursor: 'pointer',
                            width: '100%',
                          }}
                        >
                          <div
                            style={{
                              width: '20px',
                              height: '20px',
                              borderRadius: '6px',
                              border: `2px solid ${item.is_checked ? '#4ade80' : 'rgba(244,239,228,0.3)'}`,
                              background: item.is_checked ? '#4ade80' : 'transparent',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: '1px',
                            }}
                          >
                            {item.is_checked && <Check size={13} color="#060d13" strokeWidth={3.5} />}
                          </div>
                          <span
                            style={{
                              fontSize: '0.88rem',
                              color: item.is_checked ? 'rgba(244,239,228,0.95)' : 'rgba(244,239,228,0.8)',
                              textDecoration: item.is_checked ? 'line-through' : 'none',
                              lineHeight: 1.45,
                            }}
                          >
                            {item.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 1 Completion & Anti-Skip Guardrail (Fallback when week has single reading section) */}
                {(!activeStudyModule?.readings || activeStudyModule.readings.length === 0) && (
                  <div
                    style={{
                      padding: '20px',
                      borderRadius: '16px',
                      background: 'linear-gradient(135deg, rgba(34,211,238,0.08) 0%, rgba(6,214,160,0.08) 100%)',
                      border: '1px solid rgba(34,211,238,0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '14px',
                    }}
                  >
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>
                        Ready for the Video Demonstration?
                      </h4>
                      <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'rgba(244,239,228,0.7)' }}>
                        Complete the study guide above to mark Step 1 complete and unlock the Week {selectedWeek} video player.
                      </p>
                    </div>

                    <SectionCountdownButton
                      sectionKey={`${weekProgressKey}:reading-1`}
                      isCompleted={isStep1Complete}
                      isLocked={false}
                      isFounderPreview={isFounderPreview}
                      buttonLabel="Mark Section Complete & Unlock Video ↓"
                      completedLabel="Step 1 Completed ✓"
                      onComplete={(elapsed) => handleCompleteStep1(elapsed)}
                    />
                  </div>
                )}
              </div>

              {/* ════════════════════════════════════════════════════════════════
                  SECTION 2: VIDEO DEMONSTRATION (DIRECT FILE & YOUTUBE STREAM)
                 ════════════════════════════════════════════════════════════════ */}
              <div id="section-video" style={{ scrollMarginTop: '148px', display: 'flex', flexDirection: 'column', gap: '22px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '28px' }}>
                {/* Step 2 Header & Video Part Progress Bar */}
                <div
                  style={{
                    padding: '16px 20px',
                    borderRadius: '16px',
                    background: isVideoSectionLocked
                      ? 'rgba(15, 23, 42, 0.72)'
                      : 'linear-gradient(90deg, rgba(6,214,160,0.12) 0%, rgba(34,211,238,0.06) 100%)',
                    border: isVideoSectionLocked
                      ? '1px dashed rgba(148,163,184,0.35)'
                      : '1px solid rgba(6,214,160,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {isVideoSectionLocked ? (
                      <Lock size={22} style={{ color: '#94a3b8', flexShrink: 0 }} />
                    ) : (
                      <Video size={24} style={{ color: '#06d6a0', flexShrink: 0 }} />
                    )}
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: isVideoSectionLocked ? '#94a3b8' : '#06d6a0', letterSpacing: '0.06em' }}>
                        Step 2 of 4 • Practical Demonstration
                      </div>
                      <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: isVideoSectionLocked ? '#cbd5e1' : '#f8fafc' }}>
                        Week {selectedWeek} Masterclass Demonstration
                      </h3>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <SectionStatusBadge status={step2Status} />
                    {isAdminView && (
                      <button
                        type="button"
                        onClick={() => setShowAdminUploader((p) => !p)}
                        style={{
                          fontSize: '0.74rem',
                          color: '#fbbf24',
                          fontWeight: 800,
                          background: showAdminUploader ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.12)',
                          border: '1px solid rgba(245, 158, 11, 0.4)',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <Crown size={13} />
                        <span>{showAdminUploader ? 'Close Video Studio' : 'Edit / Replace Video'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isQuizSectionLocked}
                      onClick={() => {
                        if (!isQuizSectionLocked) scrollToSection('section-quiz', 3)
                      }}
                      title={isQuizSectionLocked ? 'Complete Reading and Video first to unlock the Quiz' : 'Scroll to Quiz'}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 16px',
                        borderRadius: '10px',
                        background: isQuizSectionLocked ? 'rgba(148,163,184,0.12)' : 'rgba(56,189,248,0.14)',
                        border: isQuizSectionLocked ? '1px solid rgba(148,163,184,0.3)' : '1px solid rgba(56,189,248,0.35)',
                        color: isQuizSectionLocked ? '#94a3b8' : '#38bdf8',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        cursor: isQuizSectionLocked ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isQuizSectionLocked && <Lock size={13} />}
                      <span>{isQuizSectionLocked ? 'Quiz Locked 🔒' : 'Jump to Quiz ↓'}</span>
                      {!isQuizSectionLocked && <ArrowRight size={15} />}
                    </button>
                  </div>
                </div>

                {isVideoSectionLocked ? (
                  <div
                    style={{
                      padding: '44px 24px',
                      borderRadius: '18px',
                      background: 'rgba(12, 20, 32, 0.85)',
                      border: '1px dashed rgba(148, 163, 184, 0.35)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      gap: '12px',
                    }}
                  >
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '16px',
                        background: 'rgba(148, 163, 184, 0.14)',
                        border: '1px solid rgba(148, 163, 184, 0.35)',
                        color: '#94a3b8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Lock size={24} />
                    </div>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900, color: '#e2e8f0' }}>
                      Video Demonstration Locked
                    </h4>
                    <p style={{ margin: 0, maxWidth: '480px', fontSize: '0.86rem', color: '#94a3b8', lineHeight: 1.55 }}>
                      Complete all Step 1 reading modules above (in sequential order) to unlock the Week {selectedWeek} video demonstration.
                    </p>
                    <button
                      type="button"
                      onClick={() => scrollToSection('section-reading', 1)}
                      style={{
                        marginTop: '4px',
                        padding: '10px 20px',
                        borderRadius: '11px',
                        background: 'rgba(245, 158, 11, 0.2)',
                        border: '1px solid rgba(251, 191, 36, 0.5)',
                        color: '#fde68a',
                        fontSize: '0.84rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Return to Step 1 Reading ↑
                    </button>
                  </div>
                ) : (
                <>

                {/* Sequential Video Parts Selector Tabs */}
                {videoParts.length > 1 && (
                  <div
                    style={{
                      background: 'rgba(15, 23, 42, 0.85)',
                      borderRadius: '14px',
                      padding: '12px 14px',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#06d6a0', letterSpacing: '0.06em' }}>
                        Sequential Lesson Progression (Part 1 Must Be Completed to Unlock Part 2)
                      </span>
                      <span style={{ fontSize: '0.74rem', color: isStep2Complete ? '#4ade80' : '#fbbf24', fontWeight: 700 }}>
                        {videoParts.filter((_, i) => isVideoPartCompleted(i)).length} / {videoParts.length} Parts Watched
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${videoParts.length}, 1fr)`, gap: '8px' }}>
                      {videoParts.map((part, pIdx) => {
                        const isUnlocked = isVideoPartUnlocked(pIdx)
                        const isCompleted = isVideoPartCompleted(pIdx)
                        const isCurrent = activeVideoPartIndex === pIdx
                        const isUpNext = pIdx === activeVideoPartIndex + 1

                        return (
                          <button
                            key={part.id}
                            type="button"
                            onClick={() => {
                              if (isUnlocked) {
                                setAutoPlayNextPart(true)
                                setActiveVideoPartIndex(pIdx)
                              }
                            }}
                            disabled={!isUnlocked}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '8px 12px',
                              borderRadius: '10px',
                              border: isCurrent
                                ? '1px solid #06d6a0'
                                : isUpNext
                                ? '1px solid rgba(56,189,248,0.45)'
                                : isCompleted
                                ? '1px solid rgba(34,197,94,0.4)'
                                : '1px solid rgba(255,255,255,0.08)',
                              background: isCurrent
                                ? 'rgba(6,214,160,0.18)'
                                : isUpNext
                                ? 'rgba(56,189,248,0.08)'
                                : isCompleted
                                ? 'rgba(34,197,94,0.08)'
                                : 'rgba(255,255,255,0.02)',
                              color: isCurrent
                                ? '#06d6a0'
                                : isUpNext
                                ? '#38bdf8'
                                : isCompleted
                                ? '#4ade80'
                                : !isUnlocked
                                ? 'rgba(244,239,228,0.35)'
                                : 'rgba(244,239,228,0.7)',
                              cursor: isUnlocked ? 'pointer' : 'not-allowed',
                              textAlign: 'left',
                              transition: 'all 0.15s ease',
                              opacity: isUnlocked ? 1 : 0.5,
                            }}
                          >
                            <div
                              style={{
                                width: '22px',
                                height: '22px',
                                borderRadius: '6px',
                                background: isCompleted ? '#4ade80' : isCurrent ? '#06d6a0' : isUpNext ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.08)',
                                color: isCompleted || isCurrent ? '#060d13' : isUpNext ? '#38bdf8' : '#f4efe4',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.72rem',
                                fontWeight: 900,
                                flexShrink: 0,
                              }}
                            >
                              {isCompleted ? <Check size={13} strokeWidth={3.5} /> : !isUnlocked ? <Lock size={12} /> : part.partNumber}
                            </div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                <span>Part {part.partNumber}</span>
                                {isCurrent && (
                                  <span style={{ fontSize: '0.62rem', background: '#06d6a0', color: '#042f2e', padding: '1px 5px', borderRadius: '4px', fontWeight: 900 }}>
                                    ▶ NOW PLAYING
                                  </span>
                                )}
                                {isUpNext && (
                                  <span style={{ fontSize: '0.62rem', background: 'rgba(56,189,248,0.2)', color: '#38bdf8', padding: '1px 5px', borderRadius: '4px', fontWeight: 900 }}>
                                    UP NEXT
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.68rem', opacity: 0.7, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {isCurrent
                                  ? 'Playing Now'
                                  : isUpNext
                                  ? 'Up Next (Auto-Play)'
                                  : isCompleted
                                  ? 'Completed ✓'
                                  : isUnlocked
                                  ? 'Ready to Watch'
                                  : 'Locked 🔒'}
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Active Video Player Area */}
                <div
                  style={{
                    borderRadius: '16px',
                    overflow: 'hidden',
                    background: '#000',
                    border: '1px solid rgba(6,214,160,0.35)',
                    boxShadow: '0 10px 36px rgba(0,0,0,0.6)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      padding: '12px 18px',
                      background: 'rgba(15,23,42,0.95)',
                      borderBottom: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <PlayCircle size={18} style={{ color: '#06d6a0' }} />
                      <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#f8fafc' }}>
                        {activeVideoPart
                          ? activeVideoPart.title
                          : `Week ${selectedWeek}: ${getWeekTitle(selectedWeek)}`}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#06d6a0', fontWeight: 700, background: 'rgba(6,214,160,0.15)', padding: '3px 8px', borderRadius: '6px' }}>
                      {activeVideoPart ? `Week ${selectedWeek} • Part ${activeVideoPart.partNumber} of ${videoParts.length}` : `Week ${selectedWeek} Module`}
                    </span>
                  </div>

                  <div style={{ background: '#05090e', minHeight: '380px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {chaptersLoading ? (
                      <div style={{ padding: '60px 20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'rgba(244,239,228,0.5)' }}>
                        <Loader2 size={20} className="spin" />
                        <span style={{ fontSize: '0.85rem' }}>Loading demonstration stream…</span>
                      </div>
                    ) : activeVideoPart && activeVideoPart.videoUrl ? (
                      <VideoPlayer
                        key={`vp-${activeVideoPart.id}-${activeVideoPart.videoUrl}`}
                        src={activeVideoPart.videoUrl}
                        autoPlay={autoPlayNextPart}
                        onEnded={() => handleCompleteVideoPart(activeVideoPartIndex, true)}
                        onWatchProgress={(pct) => {
                          const vKey = `${weekProgressKey}:video-p${activeVideoPart.partNumber}`
                          setVideoWatchPercentMap((prev) =>
                            (prev[vKey] || 0) >= pct ? prev : { ...prev, [vKey]: pct }
                          )
                        }}
                        chapters={weekChapters}
                        transcript={activeChapter?.transcript}
                        weekNumber={selectedWeek}
                        canUpload={isAdminView}
                        onOpenUploader={() => setShowAdminUploader(true)}
                        onProgressMilestone={handleProgressMilestone}
                        title={`${selectedSkill?.title || 'Vocational Track'} — Week ${selectedWeek} (Part ${activeVideoPart.partNumber} of ${videoParts.length})`}
                      />
                    ) : (
                      /* Clean Week-Isolated Placeholder Card when selectedWeek has 0 uploaded videos */
                      <div
                        style={{
                          padding: '54px 28px',
                          textAlign: 'center',
                          color: 'rgba(244,239,228,0.9)',
                          maxWidth: '540px',
                          margin: '0 auto',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '14px',
                        }}
                      >
                        <div
                          style={{
                            width: '64px',
                            height: '64px',
                            borderRadius: '18px',
                            background: 'rgba(6,214,160,0.12)',
                            border: '1px solid rgba(6,214,160,0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#06d6a0',
                          }}
                        >
                          <Video size={32} />
                        </div>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#38bdf8' }}>
                          {selectedSkill?.title || 'Vocational Track'} • Week {selectedWeek} of 8
                        </div>
                        <h4 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 900, color: '#f8fafc' }}>
                          Week {selectedWeek} Video Demonstration Coming Soon
                        </h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(244,239,228,0.68)', lineHeight: 1.55 }}>
                          No video has been uploaded yet for <strong>Week {selectedWeek}: {getWeekTitle(selectedWeek)}</strong>. Review the Week {selectedWeek} SOP, technical schematics, and study notes above, then proceed to the Week {selectedWeek} assessment below.
                        </p>
                        {isAdminView && (
                          <button
                            type="button"
                            onClick={() => setShowAdminUploader(true)}
                            style={{
                              marginTop: '6px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '11px 22px',
                              borderRadius: '12px',
                              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                              color: '#0f172a',
                              fontSize: '0.84rem',
                              fontWeight: 900,
                              border: 'none',
                              cursor: 'pointer',
                              boxShadow: '0 4px 16px rgba(245,158,11,0.3)',
                            }}
                          >
                            <Crown size={16} />
                            <span>Upload Week {selectedWeek} Video</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Active Part Action & Completion Bar */}
                  {activeVideoPart && (
                    <div
                      style={{
                        padding: '14px 18px',
                        background: 'rgba(15, 23, 42, 0.95)',
                        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>
                          {activeVideoPart.title}
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'rgba(244,239,228,0.6)' }}>
                          {activeVideoPart.description}
                        </p>
                      </div>

                      <SectionCountdownButton
                        sectionKey={`${weekProgressKey}:video-p${activeVideoPart.partNumber}`}
                        isCompleted={isVideoPartCompleted(activeVideoPartIndex)}
                        isLocked={!isVideoPartUnlocked(activeVideoPartIndex)}
                        isFounderPreview={isFounderPreview}
                        overrideUnlocked={
                          (videoWatchPercentMap[`${weekProgressKey}:video-p${activeVideoPart.partNumber}`] || 0) >=
                          MIN_VIDEO_WATCH_PERCENT
                        }
                        overrideReason={`Unlocked after reaching ${MIN_VIDEO_WATCH_PERCENT}% video playback`}
                        buttonLabel={`Mark Part ${activeVideoPart.partNumber} Completed`}
                        completedLabel={`Part ${activeVideoPart.partNumber} Watched & Completed ✓`}
                        onComplete={(elapsed) => handleCompleteVideoPart(activeVideoPartIndex, false, elapsed)}
                      />
                    </div>
                  )}
                </div>

                {/* 👑 Founder Inline Video Studio Card */}
                {isAdminView && showAdminUploader && (
                  <AdminVideoUploader
                    variant="inline"
                    initialCourseSlug={uploaderCourseSlug}
                    initialCourseId={selectedSkillId || selectedSkill?.id}
                    initialWeekNumber={selectedWeek}
                    currentVideoUrl={activeVideoPart?.videoUrl || ''}
                    isCollapsible={true}
                    defaultExpanded={true}
                    onClose={() => setShowAdminUploader(false)}
                    onVideoUpdated={handleInlineVideoUpdated}
                    onWeekSelect={(w) => setSelectedWeek(w)}
                    onCourseSelect={(course) => {
                      setSelectedSkillId(course.id)
                      setSelectedWeek(1)
                    }}
                  />
                )}

                {/* Step 2 Completion Callout to Step 3 */}
                <div
                  style={{
                    padding: '20px',
                    borderRadius: '16px',
                    background: isStep2Complete
                      ? 'linear-gradient(135deg, rgba(6,214,160,0.12) 0%, rgba(56,189,248,0.12) 100%)'
                      : 'rgba(15, 23, 42, 0.7)',
                    border: `1px solid ${isStep2Complete ? 'rgba(6,214,160,0.35)' : 'rgba(255,255,255,0.08)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: isStep2Complete ? 'rgba(6,214,160,0.2)' : 'rgba(255,255,255,0.08)', color: isStep2Complete ? '#06d6a0' : '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckCircle2 size={24} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>
                        {isStep2Complete ? `Week ${selectedWeek} Video Requirements Completed!` : 'Next Step: Summary Knowledge Check'}
                      </h4>
                      <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'rgba(244,239,228,0.75)' }}>
                        Take the {currentWeeklyQuiz.questions.length}-question technical assessment in Step 3 below. Score 75% or higher to earn your Module Badge.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isQuizSectionLocked}
                    onClick={() => {
                      if (!isQuizSectionLocked) scrollToSection('section-quiz', 3)
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '12px 24px',
                      borderRadius: '12px',
                      background: isQuizSectionLocked
                        ? 'rgba(148,163,184,0.15)'
                        : 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
                      color: isQuizSectionLocked ? '#94a3b8' : '#0f172a',
                      fontSize: '0.9rem',
                      fontWeight: 900,
                      border: isQuizSectionLocked ? '1px solid rgba(148,163,184,0.3)' : 'none',
                      cursor: isQuizSectionLocked ? 'not-allowed' : 'pointer',
                      boxShadow: isQuizSectionLocked ? 'none' : '0 4px 18px rgba(56,189,248,0.35)',
                    }}
                  >
                    {isQuizSectionLocked && <Lock size={15} />}
                    <span>
                      {isQuizSectionLocked
                        ? 'Complete Video to Unlock Quiz 🔒'
                        : 'Proceed to Step 3: Summary Assessment ↓'}
                    </span>
                    {!isQuizSectionLocked && <ArrowRight size={18} />}
                  </button>
                </div>
                </>
                )}
              </div>

              {/* ════════════════════════════════════════════════════════════════
                  SECTION 3: SUMMARY QUESTIONS / INTERACTIVE QUIZ ASSESSMENT
                 ════════════════════════════════════════════════════════════════ */}
              <div id="section-quiz" style={{ scrollMarginTop: '148px', display: 'flex', flexDirection: 'column', gap: '22px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '28px' }}>
                <div
                  style={{
                    borderRadius: '18px',
                    background: 'rgba(12, 24, 34, 0.85)',
                    border: isQuizSectionLocked
                      ? '1px dashed rgba(148,163,184,0.35)'
                      : '1px solid rgba(56,189,248,0.35)',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.4)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {/* Quiz Header */}
                  <div
                    style={{
                      padding: '18px 24px',
                      background: 'linear-gradient(90deg, rgba(15,23,42,0.95) 0%, rgba(12,24,34,0.95) 100%)',
                      borderBottom: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: isQuizSectionLocked ? '#94a3b8' : '#38bdf8', letterSpacing: '0.06em' }}>
                        Step 3 of 4 • Technical Knowledge Assessment (75% Pass Mark Required)
                      </div>
                      <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: isQuizSectionLocked ? '#cbd5e1' : '#f8fafc' }}>
                        {currentWeeklyQuiz.title}
                      </h3>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <SectionStatusBadge status={step3Status} />
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          color: '#fbbf24',
                          background: 'rgba(245,158,11,0.15)',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          border: '1px solid rgba(245,158,11,0.3)',
                        }}
                      >
                        +{currentWeeklyQuiz.xpReward} XP Reward
                      </span>
                    </div>
                  </div>

                  {/* Quiz Body */}
                  <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {isQuizSectionLocked ? (
                      <div
                        style={{
                          padding: '32px 20px',
                          borderRadius: '14px',
                          background: 'rgba(15, 23, 42, 0.78)',
                          border: '1px dashed rgba(148, 163, 184, 0.3)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          textAlign: 'center',
                          gap: '10px',
                        }}
                      >
                        <div
                          style={{
                            width: '50px',
                            height: '50px',
                            borderRadius: '14px',
                            background: 'rgba(148, 163, 184, 0.14)',
                            border: '1px solid rgba(148, 163, 184, 0.3)',
                            color: '#94a3b8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Lock size={22} />
                        </div>
                        <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#e2e8f0' }}>
                          Week {selectedWeek} Quiz is Locked
                        </h4>
                        <p style={{ margin: 0, maxWidth: '460px', fontSize: '0.84rem', color: '#94a3b8', lineHeight: 1.55 }}>
                          Finish all Step 1 reading sections and mark the Step 2 video demonstration complete to unlock this assessment and progress to Week {selectedWeek + 1}.
                        </p>
                      </div>
                    ) : quizSubmitted ? (
                      /* Quiz Result Summary */
                      <div
                        style={{
                          padding: '24px',
                          borderRadius: '16px',
                          background: quizFeedbackPassed
                            ? 'linear-gradient(135deg, rgba(6,214,160,0.14) 0%, rgba(34,211,238,0.08) 100%)'
                            : 'linear-gradient(135deg, rgba(239,68,68,0.14) 0%, rgba(245,158,11,0.08) 100%)',
                          border: `1px solid ${quizFeedbackPassed ? 'rgba(6,214,160,0.4)' : 'rgba(239,68,68,0.4)'}`,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          textAlign: 'center',
                          gap: '14px',
                        }}
                      >
                        <div
                          style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '16px',
                            background: quizFeedbackPassed ? 'rgba(6,214,160,0.2)' : 'rgba(239,68,68,0.2)',
                            color: quizFeedbackPassed ? '#06d6a0' : '#f87171',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {quizFeedbackPassed ? <Award size={32} /> : <AlertTriangle size={32} />}
                        </div>

                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#f8fafc' }}>
                            {quizFeedbackPassed
                              ? `🎉 Assessment Passed! Score: ${quizFeedbackScore}%`
                              : `Assessment Incomplete • Score: ${quizFeedbackScore}%`}
                          </h3>
                          <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: 'rgba(244,239,228,0.8)', maxWidth: '480px', lineHeight: 1.55 }}>
                            {quizFeedbackPassed
                              ? `Outstanding! You achieved ${quizFeedbackScore}% (Passing threshold: ${currentWeeklyQuiz.passPercentage}%). Your official Week ${selectedWeek} Module Badge is awarded below!`
                              : `You scored ${quizFeedbackScore}%. A minimum of ${currentWeeklyQuiz.passPercentage}% is required to unlock the module badge. Review the questions and try again.`}
                          </p>
                        </div>

                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
                          {quizFeedbackPassed ? (
                            <button
                              onClick={() => scrollToSection('section-badge', 4)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '12px 24px',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
                                color: '#0f172a',
                                fontSize: '0.9rem',
                                fontWeight: 900,
                                border: 'none',
                                cursor: 'pointer',
                                boxShadow: '0 4px 18px rgba(245,158,11,0.35)',
                              }}
                            >
                              <Award size={18} />
                              <span>View Module Badge Reward (Step 4) ↓</span>
                              <ArrowRight size={18} />
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setQuizSubmitted(false)
                                setQuizAnswers({})
                                setQuizCurrentIndex(0)
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '10px 20px',
                                borderRadius: '12px',
                                background: '#38bdf8',
                                color: '#0f172a',
                                fontSize: '0.86rem',
                                fontWeight: 800,
                                border: 'none',
                                cursor: 'pointer',
                              }}
                            >
                              <RotateCcw size={16} />
                              <span>Retake Assessment</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Interactive Question Flow */
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                        {/* Question Progress Dots */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#38bdf8' }}>
                            Question {quizCurrentIndex + 1} of {currentWeeklyQuiz.questions.length}
                          </span>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {currentWeeklyQuiz.questions.map((_, qIdx) => {
                              const isAnswered = quizAnswers[qIdx] !== undefined
                              const isCur = qIdx === quizCurrentIndex
                              return (
                                <button
                                  key={qIdx}
                                  onClick={() => setQuizCurrentIndex(qIdx)}
                                  style={{
                                    width: '24px',
                                    height: '24px',
                                    borderRadius: '6px',
                                    background: isCur
                                      ? '#38bdf8'
                                      : isAnswered
                                      ? 'rgba(34,197,94,0.3)'
                                      : 'rgba(255,255,255,0.08)',
                                    color: isCur ? '#0f172a' : isAnswered ? '#4ade80' : 'rgba(244,239,228,0.6)',
                                    border: 'none',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {qIdx + 1}
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        {/* Active Question Card */}
                        {(() => {
                          const q = currentWeeklyQuiz.questions[quizCurrentIndex]
                          if (!q) return null

                          return (
                            <div
                              style={{
                                padding: '20px',
                                borderRadius: '14px',
                                background: 'rgba(15, 23, 42, 0.7)',
                                border: '1px solid rgba(255,255,255,0.08)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '16px',
                              }}
                            >
                              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc', lineHeight: 1.5 }}>
                                {q.question}
                              </h4>

                              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {q.options.map((optionText, optIdx) => {
                                  const isSelected = quizAnswers[quizCurrentIndex] === optIdx
                                  const letter = String.fromCharCode(65 + optIdx)

                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() => {
                                        setQuizAnswers((prev) => ({
                                          ...prev,
                                          [quizCurrentIndex]: optIdx,
                                        }))
                                      }}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        padding: '12px 16px',
                                        borderRadius: '10px',
                                        border: isSelected
                                          ? '1px solid #38bdf8'
                                          : '1px solid rgba(255,255,255,0.08)',
                                        background: isSelected
                                          ? 'rgba(56,189,248,0.16)'
                                          : 'rgba(255,255,255,0.02)',
                                        color: isSelected ? '#f8fafc' : 'rgba(244,239,228,0.85)',
                                        textAlign: 'left',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                      }}
                                    >
                                      <div
                                        style={{
                                          width: '24px',
                                          height: '24px',
                                          borderRadius: '6px',
                                          background: isSelected ? '#38bdf8' : 'rgba(255,255,255,0.08)',
                                          color: isSelected ? '#0f172a' : 'rgba(244,239,228,0.7)',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          fontSize: '0.75rem',
                                          fontWeight: 900,
                                          flexShrink: 0,
                                        }}
                                      >
                                        {letter}
                                      </div>
                                      <span style={{ fontSize: '0.9rem', lineHeight: 1.45 }}>
                                        {optionText}
                                      </span>
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                          )
                        })()}

                        {/* Question Navigation Controls */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                          <button
                            type="button"
                            onClick={() => setQuizCurrentIndex((p) => Math.max(0, p - 1))}
                            disabled={quizCurrentIndex === 0}
                            style={{
                              padding: '9px 16px',
                              borderRadius: '10px',
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.1)',
                              color: quizCurrentIndex === 0 ? 'rgba(244,239,228,0.3)' : '#f8fafc',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: quizCurrentIndex === 0 ? 'not-allowed' : 'pointer',
                            }}
                          >
                            &larr; Previous
                          </button>

                          {quizCurrentIndex + 1 < currentWeeklyQuiz.questions.length ? (
                            <button
                              type="button"
                              onClick={() => setQuizCurrentIndex((p) => p + 1)}
                              style={{
                                padding: '9px 18px',
                                borderRadius: '10px',
                                background: 'rgba(56,189,248,0.16)',
                                border: '1px solid rgba(56,189,248,0.35)',
                                color: '#38bdf8',
                                fontSize: '0.82rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              Next &rarr;
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleGradeQuiz}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '10px 22px',
                                borderRadius: '10px',
                                background: 'linear-gradient(135deg, #06d6a0 0%, #059669 100%)',
                                color: '#042f2e',
                                fontSize: '0.85rem',
                                fontWeight: 900,
                                border: 'none',
                                cursor: 'pointer',
                                boxShadow: '0 4px 16px rgba(6,214,160,0.3)',
                              }}
                            >
                              <Check size={16} strokeWidth={3} />
                              <span>Submit Assessment</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ════════════════════════════════════════════════════════════════
                  PRACTICAL ASSESSMENT (REUSABLE ACROSS ALL TRACKS FOR WEEK >= 2)
                 ════════════════════════════════════════════════════════════════ */}
              {selectedWeek >= 2 && (
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '28px' }}>
                  <PracticalAssessmentCard
                    key={`${practicalCourseSlug}-w${selectedWeek}`}
                    courseSlug={practicalCourseSlug}
                    weekNumber={selectedWeek}
                    courseTitle={selectedSkill?.title}
                  />
                </div>
              )}

              {/* ════════════════════════════════════════════════════════════════
                  SECTION 4: MODULE BADGE & ACCREDITATION REWARD
                 ════════════════════════════════════════════════════════════════ */}
              <div id="section-badge" style={{ scrollMarginTop: '148px', display: 'flex', flexDirection: 'column', gap: '22px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#fbbf24' }}>
                    Step 4 of 4 • Module Badge &amp; Week Unlock
                  </span>
                  <SectionStatusBadge status={step4Status} />
                </div>
                {isStep4Complete ? (
                  /* Step 4 Stunning Unlocked Badge Showcase */
                  <div
                    style={{
                      borderRadius: '22px',
                      background: 'linear-gradient(145deg, #0b1522 0%, #060d13 100%)',
                      border: '2px solid rgba(245,158,11,0.4)',
                      boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 40px rgba(245,158,11,0.15)',
                      padding: '36px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      gap: '20px',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Decorative glowing background accent */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '-50px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: '280px',
                        height: '280px',
                        background: 'radial-gradient(circle, rgba(245,158,11,0.2) 0%, transparent 70%)',
                        filter: 'blur(30px)',
                        pointerEvents: 'none',
                      }}
                    />

                    {/* Glowing Badge Emblem */}
                    <div
                      style={{
                        width: '100px',
                        height: '100px',
                        borderRadius: '50%',
                        background: 'radial-gradient(circle at 30% 30%, #fef3c7, #f59e0b 60%, #b45309 100%)',
                        boxShadow: '0 0 30px rgba(245,158,11,0.5), 0 0 60px rgba(245,158,11,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '3rem',
                        border: '4px solid #fff',
                      }}
                    >
                      {currentWeeklyQuiz.badgeIcon}
                    </div>

                    {/* Badge Details */}
                    <div>
                      <span
                        style={{
                          display: 'inline-block',
                          fontSize: '0.75rem',
                          fontWeight: 900,
                          textTransform: 'uppercase',
                          color: '#fbbf24',
                          letterSpacing: '0.1em',
                          background: 'rgba(245,158,11,0.15)',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          border: '1px solid rgba(245,158,11,0.3)',
                          marginBottom: '8px',
                        }}
                      >
                        Week {selectedWeek} Official Vocational Badge
                      </span>
                      <h2 style={{ margin: '4px 0 6px', fontSize: '1.8rem', fontWeight: 900, color: '#f8fafc', letterSpacing: '-0.02em' }}>
                        {currentWeeklyQuiz.badgeTitle}
                      </h2>
                      <p style={{ margin: 0, fontSize: '0.95rem', color: '#22d3ee', fontWeight: 700 }}>
                        {selectedSkill?.title}
                      </p>
                    </div>

                    {/* Badge Description Card */}
                    <div
                      style={{
                        maxWidth: '520px',
                        width: '100%',
                        padding: '16px 20px',
                        borderRadius: '14px',
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: 'rgba(244,239,228,0.85)',
                        fontSize: '0.9rem',
                        lineHeight: 1.6,
                      }}
                    >
                      {currentWeeklyQuiz.badgeDescription}
                    </div>

                    {/* XP Reward & Module Completion Verification Pill */}
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          background: 'rgba(34,197,94,0.15)',
                          color: '#4ade80',
                          fontSize: '0.82rem',
                          fontWeight: 800,
                          border: '1px solid rgba(34,197,94,0.3)',
                        }}
                      >
                        <CheckCircle2 size={16} />
                        <span>Module {selectedWeek} 100% Completed</span>
                      </span>

                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          background: 'rgba(245,158,11,0.15)',
                          color: '#fbbf24',
                          fontSize: '0.82rem',
                          fontWeight: 800,
                          border: '1px solid rgba(245,158,11,0.3)',
                        }}
                      >
                        <Star size={16} />
                        <span>+{currentWeeklyQuiz.xpReward} XP Credited</span>
                      </span>
                    </div>

                    <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'rgba(244,239,228,0.5)', maxWidth: '440px' }}>
                      * Module badge verified. Official Course Completion Certificate is awarded upon completing all 8 weeks of the master track.
                    </p>

                    {/* Advancement Action Buttons */}
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '10px' }}>
                      {selectedWeek < availableWeeks.length ? (
                        <button
                          onClick={() => {
                            setSelectedWeek((prev) => prev + 1)
                            setActiveStep(1)
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '12px 24px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, #06d6a0 0%, #059669 100%)',
                            color: '#042f2e',
                            fontSize: '0.9rem',
                            fontWeight: 900,
                            border: 'none',
                            cursor: 'pointer',
                            boxShadow: '0 4px 18px rgba(6, 214, 160, 0.35)',
                          }}
                        >
                          <span>Continue to Week {selectedWeek + 1} Module</span>
                          <ArrowRight size={18} />
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowCelebrationModal(true)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '12px 24px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                            color: '#0f172a',
                            fontSize: '0.9rem',
                            fontWeight: 900,
                            border: 'none',
                            cursor: 'pointer',
                            boxShadow: '0 4px 18px rgba(245,158,11,0.35)',
                          }}
                        >
                          <Award size={18} />
                          <span>View Full Track Master Certificate</span>
                        </button>
                      )}

                      <button
                        onClick={() => scrollToSection('section-reading', 1)}
                        style={{
                          padding: '12px 20px',
                          borderRadius: '12px',
                          background: 'rgba(255,255,255,0.06)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          color: '#f8fafc',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Re-read Learning Notes ↑
                      </button>
                    </div>

                    {/* 2-Milestone Credential Unlock Display (Week 4 Badge / Week 8 Certificate) */}
                    {(() => {
                      const trackBadge = earnedCredentials.find(
                        (c) => c.track_slug === trackSlug && c.credential_type === 'milestone_badge'
                      )
                      const trackCert = earnedCredentials.find(
                        (c) => c.track_slug === trackSlug && c.credential_type === 'final_certificate'
                      )
                      if (selectedWeek === 4 && trackBadge) {
                        return (
                          <div style={{ width: '100%', maxWidth: '640px', marginTop: '14px', textAlign: 'left' }}>
                            <MilestoneBadgeCard data={trackBadge} />
                          </div>
                        )
                      }
                      if (selectedWeek === 8 && trackCert) {
                        return (
                          <div style={{ width: '100%', maxWidth: '760px', marginTop: '14px', textAlign: 'left' }}>
                            <FinalCompletionCertificateCard data={trackCert} />
                          </div>
                        )
                      }
                      if (trackBadge || trackCert) {
                        return (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginTop: '8px' }}>
                            {trackBadge && (
                              <button
                                type="button"
                                onClick={() => setActiveCredentialModal(trackBadge)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '8px 14px',
                                  borderRadius: '10px',
                                  background: 'rgba(245,158,11,0.16)',
                                  border: '1px solid rgba(251,191,36,0.45)',
                                  color: '#fde68a',
                                  fontSize: '0.8rem',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                <Award size={14} />
                                <span>View Week 4 Milestone Badge</span>
                              </button>
                            )}
                            {trackCert && (
                              <button
                                type="button"
                                onClick={() => setActiveCredentialModal(trackCert)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '8px 14px',
                                  borderRadius: '10px',
                                  background: 'rgba(16,185,129,0.16)',
                                  border: '1px solid rgba(52,211,153,0.45)',
                                  color: '#a7f3d0',
                                  fontSize: '0.8rem',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                <Award size={14} />
                                <span>View Final Completion Certificate</span>
                              </button>
                            )}
                          </div>
                        )
                      }
                      return null
                    })()}
                  </div>
                ) : (
                  /* Step 4 Preview / Encouragement Card */
                  <div
                    style={{
                      padding: '30px 24px',
                      borderRadius: '20px',
                      background: 'rgba(12, 24, 34, 0.6)',
                      border: '1px dashed rgba(245,158,11,0.3)',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '16px',
                        background: 'rgba(245,158,11,0.12)',
                        border: '1px solid rgba(245,158,11,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fbbf24',
                      }}
                    >
                      <Award size={26} />
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#f8fafc' }}>
                      Step 4: Module Badge Reward
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(244,239,228,0.7)', maxWidth: '460px', lineHeight: 1.55 }}>
                      Score 75% or higher on the <strong>Step 3 Summary Assessment</strong> above to unlock and receive the official Week {selectedWeek} Module Badge: <em>"{currentWeeklyQuiz.badgeTitle}"</em>.
                    </p>
                    <button
                      type="button"
                      onClick={() => scrollToSection('section-quiz', 3)}
                      style={{
                        marginTop: '6px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '10px 20px',
                        borderRadius: '12px',
                        background: '#38bdf8',
                        color: '#0f172a',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <span>Take Assessment in Step 3 ↑</span>
                    </button>
                  </div>
                )}
              </div>

              {/* ── AI STUDY & DIAGNOSTICS ASSISTANT WIDGET (COLLAPSIBLE) ── */}
              <div
                style={{
                  marginTop: '20px',
                  borderRadius: '16px',
                  background: 'rgba(12, 24, 34, 0.75)',
                  border: '1px solid rgba(168,85,247,0.25)',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={18} style={{ color: '#c084fc' }} />
                    <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc' }}>
                      EduMinds AI Study &amp; Trade Diagnostics Assistant
                    </span>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#c084fc', background: 'rgba(168,85,247,0.15)', padding: '3px 8px', borderRadius: '6px' }}>
                    Offline / Online Hybrid
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={aiTutor.question}
                    onChange={(e) => setAiTutor((p) => ({ ...p, question: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAskAiTutor()
                    }}
                    placeholder={`Ask about Week ${selectedWeek} SOPs, tool calibrations, or troubleshooting…`}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: 'rgba(0,0,0,0.4)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      color: '#fff',
                      fontSize: '0.86rem',
                    }}
                  />
                  <button
                    onClick={() => handleAskAiTutor()}
                    disabled={aiTutor.loading || !aiTutor.question.trim()}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
                      color: '#fff',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      border: 'none',
                      cursor: aiTutor.loading ? 'wait' : 'pointer',
                      opacity: aiTutor.loading || !aiTutor.question.trim() ? 0.6 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {aiTutor.loading ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                    <span>Ask</span>
                  </button>
                </div>

                {aiTutor.answer && (
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: '12px',
                      background: 'rgba(8,17,24,0.92)',
                      border: '1px solid rgba(168,85,247,0.25)',
                      fontSize: '0.88rem',
                      color: 'rgba(244,239,228,0.92)',
                      lineHeight: 1.6,
                    }}
                  >
                    {aiTutor.answer}
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      )}

      {/* ── WEEK UNLOCKED CELEBRATION BANNER / TOAST ── */}
      {unlockToast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 90,
            maxWidth: '420px',
            width: 'calc(100vw - 32px)',
            borderRadius: '18px',
            background: 'linear-gradient(135deg, #052e16 0%, #064e3b 65%, #0f172a 100%)',
            border: '2px solid #4ade80',
            boxShadow: '0 20px 50px rgba(0,0,0,0.7), 0 0 28px rgba(34,197,94,0.35)',
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '12px',
                  background: '#22c55e',
                  color: '#052e16',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Award size={22} strokeWidth={2.8} />
              </div>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#ffffff' }}>
                  {unlockToast.message}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#bbf7d0', marginTop: '2px' }}>
                  You reached 100% completion. Week {unlockToast.weekNumber} is now ready to start.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUnlockToast(null)}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: 'none',
                borderRadius: '8px',
                padding: '4px',
                color: '#cbd5e1',
                cursor: 'pointer',
              }}
              aria-label="Dismiss unlock banner"
            >
              <X size={15} />
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                const nextWk = unlockToast.weekNumber
                setUnlockToast(null)
                setSelectedWeek(nextWk)
                setActiveStep(1)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
                color: '#052e16',
                fontSize: '0.82rem',
                fontWeight: 900,
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <span>Continue to Week {unlockToast.weekNumber}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ── SEQUENTIAL LOCK NOTICE TOAST ── */}
      {lockWarningToast && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            bottom: unlockToast ? '156px' : '24px',
            right: '24px',
            zIndex: 88,
            maxWidth: '400px',
            width: 'calc(100vw - 32px)',
            borderRadius: '14px',
            background: 'rgba(15, 23, 42, 0.98)',
            border: '1px solid rgba(251, 191, 36, 0.6)',
            boxShadow: '0 14px 36px rgba(0,0,0,0.65)',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            color: '#fde68a',
            fontSize: '0.82rem',
            fontWeight: 700,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lock size={16} style={{ color: '#fbbf24', flexShrink: 0 }} />
            <span>{lockWarningToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setLockWarningToast(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '2px',
            }}
            aria-label="Dismiss lock notice"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── FULL 8-WEEK TRACK COMPLETION CELEBRATION MODAL ── */}
      {showCelebrationModal && celebrationCert && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '100%',
              borderRadius: '20px',
              background: 'linear-gradient(145deg, #0f172a 0%, #060d13 100%)',
              border: '2px solid rgba(245,158,11,0.5)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.7), 0 0 30px rgba(245,158,11,0.2)',
              padding: '26px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              position: 'relative',
            }}
          >
            <button
              onClick={() => setShowCelebrationModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'rgba(255,255,255,0.06)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(244,239,228,0.6)',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: 'rgba(245,158,11,0.15)',
                  border: '2px solid rgba(245,158,11,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fbbf24',
                }}
              >
                <Award size={32} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc' }}>
                Full Track Completed! 🎉
              </h3>
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#fbbf24' }}>
                Congratulations! You have completed all 8 weekly modules for {selectedSkill?.title}.
              </p>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(245,158,11,0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                textAlign: 'center',
              }}
            >
              <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.1em' }}>
                Official Certificate of Professional Proficiency
              </span>
              <p style={{ margin: '2px 0', fontSize: '1.15rem', fontWeight: 800, color: '#22d3ee' }}>
                {selectedSkill?.title}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '0.78rem', color: 'rgba(244,239,228,0.6)' }}>
                <span>Certificate ID: <strong style={{ color: '#fff' }}>{celebrationCert.cert_id}</strong></span>
                <span>Score: <strong style={{ color: '#4ade80' }}>100% (Mastery)</strong></span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a
                href={`${API_ORIGIN}/api/v1/certificates/download/${celebrationCert.cert_id}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#000',
                  fontSize: '0.88rem',
                  fontWeight: 800,
                  textDecoration: 'none',
                  boxShadow: '0 4px 15px rgba(245,158,11,0.3)',
                }}
              >
                <Download size={16} />
                <span>Download Official PDF Certificate</span>
              </a>

              <Link
                to={`/portfolio/me`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '10px',
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#f4efe4',
                  fontSize: '0.82rem',
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={14} />
                <span>View in Professional Portfolio</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 2-Milestone Credential Modal (Week 4 Milestone Badge / Week 8 Final Certificate) */}
      {activeCredentialModal && (
        <div
          onClick={() => setActiveCredentialModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            background: 'rgba(2, 6, 23, 0.88)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '820px',
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              borderRadius: '24px',
              background: '#0b1220',
              border: '1px solid rgba(255,255,255,0.14)',
              padding: '20px',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#fbbf24' }}>
                {activeCredentialModal.credential_type === 'milestone_badge'
                  ? 'Mid-Track Milestone Unlocked (Week 4 · 50%)'
                  : 'Official Final Completion Certificate Unlocked (Week 8 · 100%)'}
              </span>
              <button
                type="button"
                onClick={() => setActiveCredentialModal(null)}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: 'none',
                  borderRadius: '9999px',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#e2e8f0',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>
            {activeCredentialModal.credential_type === 'milestone_badge' ? (
              <MilestoneBadgeCard data={activeCredentialModal} />
            ) : (
              <FinalCompletionCertificateCard data={activeCredentialModal} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
