/**
 * CredentialVisuals.tsx
 *
 * Reusable 2-Milestone Credential Visual Components for EduMinds Vocational:
 *  1. MilestoneBadgeCard (Week 4 / 50% Mid-Track Milestone — Dark Theme, Amber/Gold & Green)
 *     - One-click Download PNG Image & Share action
 *  2. FinalCompletionCertificateCard (Week 8 / 100% Completion — Print/PDF Ready)
 *     - One-click Download / Print action
 *
 * Global Learner Framing:
 * - Achievement headlines and body copy are globally welcoming and location-neutral.
 * - "Yenagoa, Bayelsa State, Nigeria" appears exclusively in the registered issuer Head Office footer.
 */

import React, { useState } from 'react'
import {
  Award,
  Check,
  CheckCircle2,
  Download,
  Globe,
  Printer,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

export interface CredentialVisualData {
  student_name: string
  surname?: string | null
  other_names?: string | null
  track_title: string
  track_slug?: string
  credential_id: string
  credential_type: 'milestone_badge' | 'final_certificate' | string
  title?: string
  milestone_week?: number
  issued_at?: string | null
  verification_url?: string
}

const KNOWN_HANDLE_DISPLAY_NAMES: Record<string, string> = {
  obumaniebisu: 'Obuma Ni-ebisu',
  obumaebema: 'Obuma Ni-ebisu',
}

function cleanNamePart(raw?: string | null): string {
  const collapsed = (raw || '').trim().replace(/\s+/g, ' ')
  if (!collapsed) return ''
  return collapsed
    .split(' ')
    .map((word) => {
      if (word.includes('-')) {
        if (word !== word.toLowerCase() && word !== word.toUpperCase()) return word
        const segs = word.split('-').filter(Boolean)
        if (segs.length === 0) return ''
        return (
          segs[0].charAt(0).toUpperCase() +
          segs[0].slice(1).toLowerCase() +
          (segs.length > 1 ? '-' + segs.slice(1).map((s) => s.toLowerCase()).join('-') : '')
        )
      }
      if (word === word.toLowerCase() || word === word.toUpperCase()) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      }
      return word
    })
    .filter(Boolean)
    .join(' ')
}

/**
 * Ensures learner names on Badges, Certificates, and Admin tables are always properly spaced
 * as "Surname Other Name(s)" and never run together as a single jammed lowercase username.
 */
export function formatCredentialDisplayName(
  data: Pick<CredentialVisualData, 'student_name' | 'surname' | 'other_names'>
): string {
  const sur = cleanNamePart(data.surname)
  const oth = cleanNamePart(data.other_names)
  if (sur || oth) {
    return [sur, oth].filter(Boolean).join(' ')
  }

  let raw = (data.student_name || '').trim()
  if (!raw) return 'Obuma Ni-ebisu'
  if (raw.includes('@')) {
    raw = raw.split('@')[0]
  }

  const compact = raw.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (KNOWN_HANDLE_DISPLAY_NAMES[compact]) {
    return KNOWN_HANDLE_DISPLAY_NAMES[compact]
  }

  if (/\s+/.test(raw)) {
    return cleanNamePart(raw)
  }

  const spaced = raw
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_.]+/g, ' ')
    .replace(/([a-zA-Z])(\d+)$/, '$1')
    .replace(/\s+/g, ' ')
    .trim()

  if (spaced.includes(' ')) {
    return cleanNamePart(spaced)
  }

  if (spaced.includes('-')) {
    const parts = spaced.split('-').filter(Boolean)
    if (parts.length >= 2 && parts.every((p) => p.length >= 3)) {
      return parts.map((p) => cleanNamePart(p)).join(' ')
    }
  }

  return cleanNamePart(spaced) || 'Learner'
}

const ISSUER_FOOTER_TEXT =
  'Issued by EduMinds Vocational, a product of EduMinds Vocational Venture • Head Office: Yenagoa, Bayelsa State, Nigeria'
const OFFICIAL_URL = 'https://learneduminds.com'

export function formatCredentialDate(iso?: string | null): string {
  if (!iso) {
    return new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return iso
    return d.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Generates and downloads a crisp 1200x675 shareable PNG image of the Mid-Track Milestone Badge.
 */
function downloadMilestoneBadgePng(data: CredentialVisualData): void {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 675
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 1200, 675)
  bg.addColorStop(0, '#071019')
  bg.addColorStop(0.55, '#0d1b2a')
  bg.addColorStop(1, '#091420')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1200, 675)

  // Subtle gold/green ambient glow circles
  const glowGold = ctx.createRadialGradient(210, 180, 10, 210, 180, 280)
  glowGold.addColorStop(0, 'rgba(245, 158, 11, 0.25)')
  glowGold.addColorStop(1, 'rgba(245, 158, 11, 0)')
  ctx.fillStyle = glowGold
  ctx.fillRect(0, 0, 600, 500)

  const glowGreen = ctx.createRadialGradient(1020, 500, 10, 1020, 500, 280)
  glowGreen.addColorStop(0, 'rgba(34, 197, 94, 0.22)')
  glowGreen.addColorStop(1, 'rgba(34, 197, 94, 0)')
  ctx.fillStyle = glowGreen
  ctx.fillRect(600, 200, 600, 475)

  // Outer & inner frames
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)'
  ctx.lineWidth = 4
  ctx.strokeRect(26, 26, 1148, 623)

  ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(40, 40, 1120, 595)

  // Left Emblem Circle
  const cx = 200
  const cy = 290
  const sealGrad = ctx.createRadialGradient(cx - 25, cy - 25, 10, cx, cy, 105)
  sealGrad.addColorStop(0, '#fef3c7')
  sealGrad.addColorStop(0.55, '#f59e0b')
  sealGrad.addColorStop(1, '#92400e')
  ctx.beginPath()
  ctx.arc(cx, cy, 102, 0, Math.PI * 2)
  ctx.fillStyle = sealGrad
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = '#fde68a'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, 84, 0, Math.PI * 2)
  ctx.fillStyle = '#071019'
  ctx.fill()

  ctx.fillStyle = '#4ade80'
  ctx.font = 'bold 20px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('WEEK 4', cx, cy - 16)
  ctx.fillStyle = '#fbbf24'
  ctx.font = '900 34px Inter, system-ui, sans-serif'
  ctx.fillText('50%', cx, cy + 20)
  ctx.fillStyle = '#e2e8f0'
  ctx.font = 'bold 14px Inter, system-ui, sans-serif'
  ctx.fillText('VERIFIED', cx, cy + 46)

  // Right Content Column
  ctx.textAlign = 'left'
  ctx.fillStyle = '#fbbf24'
  ctx.font = 'bold 20px Inter, system-ui, sans-serif'
  ctx.fillText('EDUMINDS VOCATIONAL  •  MID-TRACK MILESTONE BADGE', 350, 118)

  ctx.fillStyle = '#4ade80'
  ctx.font = 'bold 22px Inter, system-ui, sans-serif'
  ctx.fillText(`${data.track_title} Foundations — Verified (Week 4 Milestone)`, 350, 165)

  ctx.fillStyle = '#94a3b8'
  ctx.font = '600 18px Inter, system-ui, sans-serif'
  ctx.fillText('AWARDED TO', 350, 232)

  const displayName = formatCredentialDisplayName(data)
  ctx.fillStyle = '#ffffff'
  ctx.font = '900 48px Inter, system-ui, sans-serif'
  ctx.fillText(displayName, 350, 290)

  ctx.fillStyle = '#cbd5e1'
  ctx.font = '400 20px Inter, system-ui, sans-serif'
  ctx.fillText(
    'For achieving 100% completion of Weeks 1–4 foundational training,',
    350,
    344
  )
  ctx.fillText(
    'practical demonstrations, and competency assessments.',
    350,
    374
  )

  // Metadata strip
  const issuedDate = formatCredentialDate(data.issued_at)
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  ctx.fillRect(350, 420, 770, 88)
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 1
  ctx.strokeRect(350, 420, 770, 88)

  ctx.fillStyle = '#94a3b8'
  ctx.font = 'bold 14px Inter, system-ui, sans-serif'
  ctx.fillText('DATE ISSUED', 376, 450)
  ctx.fillText('VERIFICATION CODE', 630, 450)
  ctx.fillText('OFFICIAL WEBSITE', 900, 450)

  ctx.fillStyle = '#f8fafc'
  ctx.font = 'bold 20px Inter, system-ui, sans-serif'
  ctx.fillText(issuedDate, 376, 484)
  ctx.fillStyle = '#fbbf24'
  ctx.font = 'bold 20px monospace'
  ctx.fillText(data.credential_id, 630, 484)
  ctx.fillStyle = '#38bdf8'
  ctx.font = 'bold 18px Inter, system-ui, sans-serif'
  ctx.fillText('learneduminds.com', 900, 484)

  // Registered Office Issuer Footer
  ctx.fillStyle = '#94a3b8'
  ctx.font = '600 15px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(ISSUER_FOOTER_TEXT, 600, 594)

  const link = document.createElement('a')
  link.download = `eduminds-milestone-badge-${data.credential_id.toLowerCase()}.png`
  link.href = canvas.toDataURL('image/png')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Opens a clean print/PDF-ready window for the official Final Completion Certificate.
 */
function printFinalCertificate(data: CredentialVisualData): void {
  const issuedDate = formatCredentialDate(data.issued_at)
  const displayName = formatCredentialDisplayName(data)
  const safeStudent = escapeHtml(displayName)
  const safeTrack = escapeHtml(data.track_title)
  const safeCode = escapeHtml(data.credential_id)

  const printWin = window.open('', '_blank', 'width=1120,height=780')
  if (!printWin) {
    window.print()
    return
  }

  printWin.document.write(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>EduMinds Vocational Certificate — ${safeStudent}</title>
  <style>
    @page { size: landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #e2e8f0;
      font-family: Georgia, 'Times New Roman', serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    .sheet {
      width: 1020px;
      background: #fcfbf7;
      color: #0f172a;
      border: 8px solid #0f172a;
      outline: 3px solid #d97706;
      outline-offset: -18px;
      padding: 46px 56px;
      position: relative;
      text-align: center;
    }
    .eyebrow {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: #b45309;
    }
    h1 {
      margin: 10px 0 6px;
      font-size: 38px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #0f172a;
    }
    .divider {
      width: 140px;
      height: 3px;
      background: linear-gradient(90deg, #f59e0b, #16a34a);
      margin: 14px auto 22px;
    }
    .lead {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 15px;
      color: #475569;
      margin: 0;
    }
    .student {
      font-size: 42px;
      font-weight: 700;
      color: #0f172a;
      margin: 14px 0;
      border-bottom: 2px solid #e2e8f0;
      display: inline-block;
      padding: 0 28px 8px;
    }
    .body-copy {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 15px;
      line-height: 1.65;
      color: #334155;
      max-width: 740px;
      margin: 10px auto 0;
    }
    .track {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 24px;
      font-weight: 800;
      color: #b45309;
      margin: 14px 0 26px;
    }
    .meta {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 24px;
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid #cbd5e1;
      font-family: system-ui, -apple-system, sans-serif;
      text-align: left;
    }
    .meta-col { flex: 1; }
    .meta-col.center { text-align: center; }
    .meta-col.right { text-align: right; }
    .meta-label {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #64748b;
    }
    .meta-val {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 4px;
    }
    .code {
      font-family: monospace;
      color: #b45309;
      font-size: 15px;
    }
    .footer {
      margin-top: 26px;
      padding-top: 14px;
      border-top: 1px dashed #cbd5e1;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11px;
      color: #475569;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { width: 100%; border-width: 6px; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="eyebrow">EduMinds Vocational • Official Credential</div>
    <h1>Certificate of Completion</h1>
    <div class="divider"></div>
    <p class="lead">This certifies that</p>
    <div class="student">${safeStudent}</div>
    <p class="body-copy">
      has successfully completed all 8 weeks of practical vocational training, guided assessments,
      and competency verification requirements in
    </p>
    <div class="track">${safeTrack}</div>

    <div class="meta">
      <div class="meta-col">
        <div class="meta-label">Date Issued</div>
        <div class="meta-val">${escapeHtml(issuedDate)}</div>
      </div>
      <div class="meta-col center">
        <div class="meta-label">Unique Verification Code</div>
        <div class="meta-val code">${safeCode}</div>
      </div>
      <div class="meta-col right">
        <div class="meta-label">Official Verification Portal</div>
        <div class="meta-val">${OFFICIAL_URL}</div>
      </div>
    </div>

    <div class="footer">
      ${ISSUER_FOOTER_TEXT}
    </div>
  </div>
  <script>
    window.onload = function() { window.print(); };
  </script>
</body>
</html>`)
  printWin.document.close()
}

// ── 1. Mid-Track Milestone Badge Card (Week 4 — 50%) ──────────────────────────

interface MilestoneBadgeCardProps {
  data: CredentialVisualData
  isSamplePreview?: boolean
}

export const MilestoneBadgeCard: React.FC<MilestoneBadgeCardProps> = ({
  data,
  isSamplePreview = false,
}) => {
  const [sharedFeedback, setSharedFeedback] = useState(false)
  const issuedDate = formatCredentialDate(data.issued_at)
  const displayName = formatCredentialDisplayName(data)

  async function handleShare() {
    const shareText = `I earned the ${data.track_title} Foundations — Verified (Week 4 Milestone) badge from EduMinds Vocational! Verification Code: ${data.credential_id} • ${OFFICIAL_URL}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${data.track_title} Foundations — Verified`,
          text: shareText,
          url: OFFICIAL_URL,
        })
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText)
      }
      setSharedFeedback(true)
      window.setTimeout(() => setSharedFeedback(false), 2600)
    } catch {
      // User dismissed share sheet
    }
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-amber-400/55 bg-gradient-to-br from-[#071019] via-[#0d1b2a] to-[#08131e] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
      {/* Ambient gold & green corner accents */}
      <div className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full bg-amber-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-16 h-52 w-52 rounded-full bg-emerald-500/20 blur-3xl" />

      <div className="relative flex flex-col gap-5">
        {/* Top Brand & Status Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-md shadow-amber-500/30">
              <ShieldCheck size={18} strokeWidth={2.6} />
            </span>
            <div>
              <div className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
                EduMinds Vocational
              </div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Mid-Track Milestone Badge · 50% Mastery
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSamplePreview && (
              <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-cyan-200">
                Sample Preview
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-extrabold text-emerald-300">
              <CheckCircle2 size={12} />
              Verified Milestone
            </span>
          </div>
        </div>

        {/* Main Badge Emblem + Recipient Details */}
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          {/* Metallic Gold/Green Emblem */}
          <div className="relative flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-full border-4 border-amber-300/80 bg-gradient-to-br from-amber-300 via-amber-500 to-amber-800 p-1.5 shadow-[0_0_32px_rgba(245,158,11,0.45)]">
            <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-slate-950 text-center">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                Week 4
              </span>
              <span className="text-2xl font-black leading-none text-amber-300">50%</span>
              <span className="mt-1 inline-flex items-center gap-0.5 text-[9px] font-extrabold uppercase tracking-wider text-slate-200">
                <Sparkles size={9} className="text-amber-300" />
                Verified
              </span>
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-xs font-extrabold text-amber-200">
              <Award size={13} className="text-amber-400" />
              <span>{data.track_title} Foundations — Verified (Week 4 Milestone)</span>
            </div>

            <div className="mt-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Awarded To
            </div>
            <h3 className="mt-0.5 text-2xl font-black tracking-tight text-white">
              {displayName}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Recognized for achieving 100% completion of Weeks 1–4 foundational training,
              practical demonstrations, and competency assessments on EduMinds Vocational.
            </p>
          </div>
        </div>

        {/* Verification Metadata Strip */}
        <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-white/10 bg-slate-950/70 p-3.5 sm:grid-cols-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Date Issued
            </div>
            <div className="mt-0.5 text-xs font-bold text-white">{issuedDate}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Verification Code
            </div>
            <div className="mt-0.5 font-mono text-xs font-black text-amber-300">
              {data.credential_id}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Official Platform
            </div>
            <a
              href={OFFICIAL_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:text-cyan-200"
            >
              <Globe size={11} />
              <span>learneduminds.com</span>
            </a>
          </div>
        </div>

        {/* Actions + Registered Head Office Footer */}
        <div className="flex flex-col gap-3 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => downloadMilestoneBadgePng(data)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 sm:flex-none"
            >
              <Download size={14} />
              <span>Download Image (PNG)</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 sm:flex-none"
            >
              {sharedFeedback ? <Check size={14} /> : <Share2 size={14} />}
              <span>{sharedFeedback ? 'Share Details Copied!' : 'Share Badge'}</span>
            </button>
          </div>

          <p className="text-center text-[10px] leading-relaxed text-slate-400">
            {ISSUER_FOOTER_TEXT}
          </p>
        </div>
      </div>
    </div>
  )
}

// ── 2. Final Completion Certificate Card (Week 8 — 100%) ──────────────────────

interface FinalCompletionCertificateCardProps {
  data: CredentialVisualData
  isSamplePreview?: boolean
}

export const FinalCompletionCertificateCard: React.FC<FinalCompletionCertificateCardProps> = ({
  data,
  isSamplePreview = false,
}) => {
  const issuedDate = formatCredentialDate(data.issued_at)
  const displayName = formatCredentialDisplayName(data)

  return (
    <div className="flex flex-col gap-3">
      {/* Print-Ready Official Certificate Canvas */}
      <div className="relative overflow-hidden rounded-3xl border-[6px] border-slate-900 bg-[#fcfbf7] p-6 text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.55)] ring-2 ring-amber-500/70 sm:p-9">
        {/* Inner ornate gold border */}
        <div className="pointer-events-none absolute inset-3 rounded-2xl border-2 border-amber-500/60" />
        <div className="pointer-events-none absolute inset-4 rounded-xl border border-slate-300/80" />

        <div className="relative flex flex-col items-center text-center">
          {/* Top Brand Line */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-[0.24em] text-amber-700">
              EduMinds Vocational
            </span>
            {isSamplePreview && (
              <span className="rounded-full border border-amber-600/40 bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                Sample Preview
              </span>
            )}
          </div>

          <h3
            className="mt-2 text-2xl font-black uppercase tracking-[0.08em] text-slate-900 sm:text-3xl"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Certificate of Completion
          </h3>

          <div className="my-3 h-1 w-28 rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-600" />

          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            This certifies that
          </p>

          <div
            className="mt-2 border-b-2 border-slate-300 px-6 pb-2 text-3xl font-bold text-slate-950 sm:text-4xl"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            {displayName}
          </div>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-700">
            has successfully completed the full 8-week practical vocational training curriculum,
            hands-on demonstrations, and competency assessments in
          </p>

          <div className="mt-2 rounded-xl border border-amber-500/35 bg-amber-50 px-5 py-2 text-lg font-black tracking-tight text-amber-900 sm:text-xl">
            {data.track_title}
          </div>

          {/* Seal + Verification Metadata Row */}
          <div className="mt-6 grid w-full grid-cols-1 items-center gap-4 border-t border-slate-200 pt-5 text-left sm:grid-cols-3">
            <div className="text-center sm:text-left">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                Date Issued
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">{issuedDate}</div>
            </div>

            <div className="flex flex-col items-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-600 bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 text-slate-950 shadow-md">
                <Award size={28} strokeWidth={2.4} />
              </div>
              <div className="mt-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                Verification Code
              </div>
              <div className="font-mono text-xs font-black text-amber-800">
                {data.credential_id}
              </div>
            </div>

            <div className="text-center sm:text-right">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                Official Website
              </div>
              <a
                href={OFFICIAL_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-0.5 inline-block text-sm font-bold text-slate-900 underline decoration-amber-500/60 underline-offset-2 hover:text-amber-800"
              >
                {OFFICIAL_URL}
              </a>
            </div>
          </div>

          {/* Registered Head Office Issuer Footer (Strictly in Issuer Block) */}
          <div className="mt-6 w-full border-t border-dashed border-slate-300 pt-3.5 text-center text-[11px] font-semibold text-slate-600">
            {ISSUER_FOOTER_TEXT}
          </div>
        </div>
      </div>

      {/* Download / Print Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3">
        <span className="text-xs text-slate-300">
          Print-ready landscape layout · Save as PDF or print directly
        </span>
        <button
          type="button"
          onClick={() => printFinalCertificate(data)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-emerald-500 px-4 py-2 text-xs font-black text-slate-950 shadow-md shadow-emerald-500/20 transition hover:brightness-110"
        >
          <Printer size={14} />
          <span>Download / Print Certificate</span>
        </button>
      </div>
    </div>
  )
}
