/**
 * AdminCredentialsPanel.tsx
 *
 * Founder / Admin "Badges & Certificates" tab inside EduMinds Control Panel:
 *  1. Credentials Preview — instant inspection of both the Mid-Track Milestone Badge
 *     (Week 4 / 50%) and the Final Completion Certificate (Week 8 / 100%) for any
 *     vocational track using separate Surname and Other Name(s) inputs combined cleanly
 *     with a space, plus live PNG download, Share, and Print/PDF.
 *  2. Students Badges & Certificates Table — live overview of every student's properly
 *     spaced full name (with username/email muted underneath), track, current progress
 *     (e.g. "Week 4 — 50%" / "Week 8 — 100%"), Milestone Badge status ("Earned (Date)"
 *     or "Pending"), and Final Certificate status ("Issued (Date)" or "Pending").
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import {
  Award,
  CheckCircle2,
  Clock,
  Eye,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { BASE_URL } from '../api/config'
import { getStoredToken } from '../lib/auth'
import {
  type CredentialVisualData,
  FinalCompletionCertificateCard,
  MilestoneBadgeCard,
  formatCredentialDate,
  formatCredentialDisplayName,
} from './CredentialVisuals'

interface AdminStudentCredentialRow {
  user_id: number
  student_name: string
  surname?: string | null
  other_names?: string | null
  student_username?: string | null
  student_email: string
  track_slug: string
  track_title: string
  completed_weeks_count: number
  current_week: number
  total_weeks: number
  progress_percent: number
  progress_label: string
  milestone_badge_status: 'Earned' | 'Pending' | string
  milestone_badge_issued_at: string | null
  milestone_badge_code: string | null
  final_certificate_status: 'Issued' | 'Pending' | string
  final_certificate_issued_at: string | null
  final_certificate_code: string | null
}

interface AdminCredentialsOverview {
  total_students: number
  badges_earned_count: number
  certificates_issued_count: number
  rows: AdminStudentCredentialRow[]
}

interface CredentialPreviewResponse {
  student_name: string
  surname?: string
  other_names?: string
  track_slug: string
  track_title: string
  issuer_name: string
  issuer_entity: string
  head_office: string
  official_url: string
  milestone_badge: CredentialVisualData
  final_certificate: CredentialVisualData
}

const TRACK_OPTIONS: Array<{ slug: string; title: string }> = [
  { slug: 'modern-grooming', title: 'Barbing & Modern Grooming' },
  { slug: 'solar', title: 'Solar Energy Installation' },
  { slug: 'catering', title: 'Catering & Culinary Arts' },
  { slug: 'tailoring', title: 'Fashion Design & Tailoring' },
  { slug: 'hairdressing', title: 'Hairdressing & Cosmetology' },
  { slug: 'marine-engine', title: 'Marine Engine Maintenance' },
  { slug: 'aquaculture', title: 'Aquaculture & Fish Farming' },
  { slug: 'welding', title: 'Welding & Fabrication' },
  { slug: 'plumbing', title: 'Plumbing & Pipefitting' },
]

function buildFallbackPreview(
  trackSlug: string,
  surname: string,
  otherNames: string
): CredentialPreviewResponse {
  const track = TRACK_OPTIONS.find((t) => t.slug === trackSlug) || TRACK_OPTIONS[0]
  const cleanSurname = surname.trim()
  const cleanOther = otherNames.trim()
  const combinedName = formatCredentialDisplayName({
    student_name: [cleanSurname, cleanOther].filter(Boolean).join(' ') || 'Obuma Ni-ebisu',
    surname: cleanSurname || undefined,
    other_names: cleanOther || undefined,
  })
  const nowIso = new Date().toISOString()

  return {
    student_name: combinedName,
    surname: cleanSurname || 'Obuma',
    other_names: cleanOther || 'Ni-ebisu',
    track_slug: track.slug,
    track_title: track.title,
    issuer_name: 'EduMinds Vocational',
    issuer_entity: 'EduMinds Vocational Venture',
    head_office: 'Yenagoa, Bayelsa State, Nigeria',
    official_url: 'https://learneduminds.com',
    milestone_badge: {
      student_name: combinedName,
      surname: cleanSurname || undefined,
      other_names: cleanOther || undefined,
      track_slug: track.slug,
      track_title: track.title,
      credential_type: 'milestone_badge',
      credential_id: 'EDM-MB-SAMPLE4',
      title: `${track.title} Foundations — Verified`,
      milestone_week: 4,
      issued_at: nowIso,
      verification_url: 'https://learneduminds.com/verify/EDM-MB-SAMPLE4',
    },
    final_certificate: {
      student_name: combinedName,
      surname: cleanSurname || undefined,
      other_names: cleanOther || undefined,
      track_slug: track.slug,
      track_title: track.title,
      credential_type: 'final_certificate',
      credential_id: 'EDM-FC-SAMPLE8',
      title: `${track.title} — Certificate of Completion`,
      milestone_week: 8,
      issued_at: nowIso,
      verification_url: 'https://learneduminds.com/verify/EDM-FC-SAMPLE8',
    },
  }
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return iso
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export const AdminCredentialsPanel: React.FC = () => {
  // Separate Surname and Other Name(s) inputs (never a combined username handle)
  const [previewTrack, setPreviewTrack] = useState<string>('modern-grooming')
  const [previewSurname, setPreviewSurname] = useState<string>('Obuma')
  const [previewOtherNames, setPreviewOtherNames] = useState<string>('Ni-ebisu')
  const [previewData, setPreviewData] = useState<CredentialPreviewResponse>(() =>
    buildFallbackPreview('modern-grooming', 'Obuma', 'Ni-ebisu')
  )
  const [previewLoading, setPreviewLoading] = useState<boolean>(false)

  // Table state
  const [overview, setOverview] = useState<AdminCredentialsOverview | null>(null)
  const [overviewLoading, setOverviewLoading] = useState<boolean>(true)
  const [overviewError, setOverviewError] = useState<string | null>(null)
  const [trackFilter, setTrackFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Modal for inspecting an actual student's earned credential
  const [inspectedCredential, setInspectedCredential] = useState<CredentialVisualData | null>(null)

  const getAuthHeaders = useCallback(() => {
    const token = getStoredToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }, [])

  const fetchPreview = useCallback(
    async (slug: string, surname: string, otherNames: string) => {
      setPreviewLoading(true)
      // Update immediately with properly spaced local preview so the UI stays crisp
      setPreviewData(buildFallbackPreview(slug, surname, otherNames))
      try {
        const res = await axios.get<CredentialPreviewResponse>(`${BASE_URL}/credentials/preview`, {
          headers: getAuthHeaders(),
          params: {
            track: slug,
            surname: surname.trim() || undefined,
            other_names: otherNames.trim() || undefined,
          },
          timeout: 8000,
        })
        if (res.data) {
          setPreviewData(res.data)
        }
      } catch {
        // Graceful fallback already rendered
      } finally {
        setPreviewLoading(false)
      }
    },
    [getAuthHeaders]
  )

  const fetchOverview = useCallback(
    async (filterSlug: string) => {
      setOverviewLoading(true)
      setOverviewError(null)
      try {
        const res = await axios.get<AdminCredentialsOverview>(
          `${BASE_URL}/credentials/admin/overview`,
          {
            headers: getAuthHeaders(),
            params: filterSlug !== 'all' ? { track: filterSlug } : undefined,
            timeout: 12000,
          }
        )
        setOverview(res.data)
      } catch (err: unknown) {
        let message = 'Could not load student credentials overview.'
        if (axios.isAxiosError(err)) {
          const detail = (err.response?.data as { detail?: string } | undefined)?.detail
          message = detail || `${err.response?.status || 'Network'} error loading credentials table.`
        }
        setOverviewError(message)
      } finally {
        setOverviewLoading(false)
      }
    },
    [getAuthHeaders]
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchPreview(previewTrack, previewSurname, previewOtherNames)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [previewTrack, previewSurname, previewOtherNames, fetchPreview])

  useEffect(() => {
    fetchOverview(trackFilter)
  }, [trackFilter, fetchOverview])

  const filteredRows = useMemo(() => {
    const rows = overview?.rows || []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => {
      const displayName = formatCredentialDisplayName({
        student_name: r.student_name,
        surname: r.surname,
        other_names: r.other_names,
      }).toLowerCase()
      return (
        displayName.includes(q) ||
        (r.student_username && r.student_username.toLowerCase().includes(q)) ||
        r.student_email.toLowerCase().includes(q) ||
        r.track_title.toLowerCase().includes(q) ||
        (r.milestone_badge_code && r.milestone_badge_code.toLowerCase().includes(q)) ||
        (r.final_certificate_code && r.final_certificate_code.toLowerCase().includes(q))
      )
    })
  }, [overview, searchQuery])

  return (
    <div className="space-y-8 pb-20">
      {/* ── SECTION 1: CREDENTIALS PREVIEW (FOUNDER DESIGN REVIEW) ─────────────── */}
      <section className="rounded-3xl border border-amber-500/30 bg-slate-900/75 p-5 shadow-2xl backdrop-blur sm:p-7">
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              <Sparkles size={13} />
              <span>Credentials Preview · 2-Milestone System</span>
            </div>
            <h2 className="mt-2 text-xl font-black tracking-tight text-white sm:text-2xl">
              Mid-Track Milestone Badge &amp; Final Completion Certificate
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Week 4 (100% complete / 50% of track) automatically unlocks the{' '}
              <strong className="text-amber-300">Milestone Badge</strong>. Week 8 (100% complete)
              automatically issues the{' '}
              <strong className="text-emerald-300">Final Completion Certificate</strong>.
            </p>
          </div>

          {/* Interactive Track + Separate Surname & Other Name(s) Inputs */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Preview Track
              </label>
              <select
                value={previewTrack}
                onChange={(e) => setPreviewTrack(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white focus:border-amber-400 focus:outline-none sm:w-52"
              >
                {TRACK_OPTIONS.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Surname
              </label>
              <input
                type="text"
                value={previewSurname}
                onChange={(e) => setPreviewSurname(e.target.value)}
                placeholder="e.g. Obuma"
                className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none sm:w-40"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Other Name(s)
              </label>
              <input
                type="text"
                value={previewOtherNames}
                onChange={(e) => setPreviewOtherNames(e.target.value)}
                placeholder="e.g. Ni-ebisu"
                className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none sm:w-44"
              />
            </div>

            {previewLoading && (
              <span className="inline-flex items-center gap-1.5 pb-2 text-[11px] font-semibold text-amber-300">
                <RefreshCw size={12} className="animate-spin" />
                Syncing…
              </span>
            )}
          </div>
        </div>

        {/* Live Visual Preview Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Sample Mid-Track Milestone Badge (Week 4) */}
          <div className="flex flex-col gap-2.5 xl:col-span-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <ShieldCheck size={15} />
                1. Mid-Track Milestone Badge (Week 4 · 50%)
              </span>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                Auto-Issued at Week 4
              </span>
            </div>
            <MilestoneBadgeCard data={previewData.milestone_badge} isSamplePreview />
          </div>

          {/* Sample Final Completion Certificate (Week 8) */}
          <div className="flex flex-col gap-2.5 xl:col-span-7">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                <Award size={15} />
                2. Final Completion Certificate (Week 8 · 100%)
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                Auto-Issued at Week 8
              </span>
            </div>
            <FinalCompletionCertificateCard data={previewData.final_certificate} isSamplePreview />
          </div>
        </div>
      </section>

      {/* ── SECTION 2: STUDENTS BADGES & CERTIFICATES TABLE ───────────────────── */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/75 p-5 shadow-xl backdrop-blur sm:p-7">
        {/* KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-cyan-300">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Tracked Students
              </span>
              <Users size={17} />
            </div>
            <div className="mt-1.5 text-2xl font-black text-white">
              {overview?.total_students ?? 0}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">Active learners across 8-week tracks</p>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-amber-300">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Week 4 Milestone Badges
              </span>
              <ShieldCheck size={17} />
            </div>
            <div className="mt-1.5 text-2xl font-black text-amber-300">
              {overview?.badges_earned_count ?? 0}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Earned upon 100% Week 4 completion (50% track)
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-500/25 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-emerald-300">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Week 8 Final Certificates
              </span>
              <Award size={17} />
            </div>
            <div className="mt-1.5 text-2xl font-black text-emerald-300">
              {overview?.certificates_issued_count ?? 0}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Issued upon 100% Week 8 completion (Full track)
            </p>
          </div>
        </div>

        {/* Table Header & Controls */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-white">
              Students Progress, Milestone Badges &amp; Certificates
            </h3>
            <p className="text-xs text-slate-400">
              Click any issued verification code to inspect or print that student&apos;s official credential.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search learner name, email, or code..."
                className="w-56 rounded-xl border border-white/15 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value)}
              className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="all">All Vocational Tracks</option>
              {TRACK_OPTIONS.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => fetchOverview(trackFilter)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-slate-700"
            >
              <RefreshCw size={13} className={overviewLoading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {overviewError && (
          <div className="mt-4 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
            {overviewError}
          </div>
        )}

        {/* Students Credentials Table */}
        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[780px] text-left text-xs text-slate-200">
            <thead className="border-b border-white/10 bg-slate-950/80 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Learner Full Name</th>
                <th className="px-4 py-3.5">Vocational Track</th>
                <th className="px-4 py-3.5">Current Progress</th>
                <th className="px-4 py-3.5">Milestone Badge (Week 4)</th>
                <th className="px-4 py-3.5">Final Certificate (Week 8)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-slate-900/40">
              {overviewLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    Loading student progress &amp; credentials…
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    No matching students found for this filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const badgeEarned = row.milestone_badge_status === 'Earned'
                  const certIssued = row.final_certificate_status === 'Issued'
                  const displayName = formatCredentialDisplayName({
                    student_name: row.student_name,
                    surname: row.surname,
                    other_names: row.other_names,
                  })
                  const showHandle =
                    Boolean(row.student_username) &&
                    row.student_username!.toLowerCase() !== displayName.toLowerCase() &&
                    row.student_username!.toLowerCase() !== row.student_email.toLowerCase()

                  return (
                    <tr
                      key={`${row.user_id}-${row.track_slug}`}
                      className="transition hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-white">{displayName}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {showHandle ? `@${row.student_username} · ` : ''}
                          {row.student_email}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-lg border border-white/10 bg-slate-800/80 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                          {row.track_title}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="text-white">{row.progress_label}</span>
                          <span className="text-slate-400">
                            {row.completed_weeks_count}/{row.total_weeks} wks
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-40 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all ${
                              row.progress_percent >= 100
                                ? 'bg-gradient-to-r from-emerald-400 to-green-500'
                                : row.progress_percent >= 50
                                  ? 'bg-gradient-to-r from-amber-400 to-emerald-400'
                                  : 'bg-gradient-to-r from-amber-400 to-orange-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, row.progress_percent))}%` }}
                          />
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        {badgeEarned ? (
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300">
                              <CheckCircle2 size={12} />
                              <span>
                                Earned ({formatShortDate(row.milestone_badge_issued_at)})
                              </span>
                            </span>
                            {row.milestone_badge_code && (
                              <button
                                type="button"
                                onClick={() =>
                                  setInspectedCredential({
                                    student_name: displayName,
                                    surname: row.surname,
                                    other_names: row.other_names,
                                    track_title: row.track_title,
                                    track_slug: row.track_slug,
                                    credential_id: row.milestone_badge_code!,
                                    credential_type: 'milestone_badge',
                                    milestone_week: 4,
                                    issued_at: row.milestone_badge_issued_at,
                                  })
                                }
                                className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-amber-300 hover:underline"
                              >
                                <Eye size={11} />
                                {row.milestone_badge_code}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-400">
                            <Clock size={11} />
                            <span>Pending</span>
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        {certIssued ? (
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200">
                              <Award size={12} className="text-amber-300" />
                              <span>
                                Issued ({formatShortDate(row.final_certificate_issued_at)})
                              </span>
                            </span>
                            {row.final_certificate_code && (
                              <button
                                type="button"
                                onClick={() =>
                                  setInspectedCredential({
                                    student_name: displayName,
                                    surname: row.surname,
                                    other_names: row.other_names,
                                    track_title: row.track_title,
                                    track_slug: row.track_slug,
                                    credential_id: row.final_certificate_code!,
                                    credential_type: 'final_certificate',
                                    milestone_week: 8,
                                    issued_at: row.final_certificate_issued_at,
                                  })
                                }
                                className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-emerald-300 hover:underline"
                              >
                                <Eye size={11} />
                                {row.final_certificate_code}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-400">
                            <Clock size={11} />
                            <span>Pending</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── MODAL: INSPECT ISSUED STUDENT CREDENTIAL ──────────────────────────── */}
      {inspectedCredential && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => setInspectedCredential(null)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h4 className="text-sm font-black text-white">
                  Issued Credential · {formatCredentialDisplayName(inspectedCredential)}
                </h4>
                <p className="text-[11px] text-slate-400">
                  {inspectedCredential.track_title} · Issued{' '}
                  {formatCredentialDate(inspectedCredential.issued_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedCredential(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            {inspectedCredential.credential_type === 'milestone_badge' ? (
              <MilestoneBadgeCard data={inspectedCredential} />
            ) : (
              <FinalCompletionCertificateCard data={inspectedCredential} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminCredentialsPanel
