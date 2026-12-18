/**
 * curriculumProgressApi.ts
 *
 * Persistence client for EduMinds Vocational sequential progress & locking.
 * Hydrates from FastAPI PostgreSQL (`GET /api/v1/progress/track/{slug}/state`)
 * and saves every completed section, video, and quiz (`POST /api/v1/progress/track/{slug}/section/complete`)
 * with offline localStorage backup so refreshing or switching devices preserves state.
 */

import axios from 'axios'
import { API_ORIGIN } from '../api/config'
import { getStoredToken, getUserTier } from '../lib/auth'
import type { CredentialVisualData } from '../components/CredentialVisuals'

export interface WeekProgressState {
  week_number: number
  is_unlocked: boolean
  is_completed: boolean
  completed_section_ids: string[]
  quiz_passed: boolean
  quiz_score?: number | null
}

export interface TrackProgressState {
  track_slug: string
  total_weeks: number
  highest_unlocked_week: number
  completed_weeks: number[]
  overall_progress_percent: number
  is_preview_mode: boolean
  weeks: Record<string, WeekProgressState>
  completed_section_ids: string[]
  newly_unlocked_week?: number | null
  newly_issued_credentials?: CredentialVisualData[]
  message?: string | null
}

export interface TrackCredentialsStatus {
  track_slug: string
  track_title: string
  completed_weeks_count: number
  total_weeks: number
  progress_percent: number
  milestone_badge_earned: boolean
  milestone_badge?: CredentialVisualData | null
  final_certificate_earned: boolean
  final_certificate?: CredentialVisualData | null
}

export interface StudentCredentialsSummary {
  user_id: number
  student_name: string
  total_earned_badges: number
  total_earned_certificates: number
  tracks: TrackCredentialsStatus[]
  credentials: CredentialVisualData[]
}

export interface CompleteSectionPayload {
  skill_id?: number | null
  week_number: number
  section_id: string
  section_type: 'reading' | 'video' | 'quiz' | 'module'
  ordered_section_ids: string[]
  active_seconds?: number
  score?: number
  passed?: boolean
  total_weeks?: number
}

const LOCAL_CACHE_PREFIX = 'eduminds_seq_progress_v1:'

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {}
  const token = getStoredToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  // Forward effective RoleSwitcherBar view mode so Founder testing Student View hits real backend locks
  headers['X-EduMinds-View-Mode'] = getUserTier() === 'founder' ? 'founder' : 'student'
  return headers
}

export function loadLocalTrackProgress(trackSlug: string): TrackProgressState | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_CACHE_PREFIX}${trackSlug}`)
    if (!raw) return null
    return JSON.parse(raw) as TrackProgressState
  } catch {
    return null
  }
}

export function saveLocalTrackProgress(trackSlug: string, state: TrackProgressState): void {
  try {
    localStorage.setItem(`${LOCAL_CACHE_PREFIX}${trackSlug}`, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchTrackProgressState(
  trackSlug: string,
  totalWeeks = 8
): Promise<TrackProgressState | null> {
  const token = getStoredToken()
  if (!token || !navigator.onLine) {
    return loadLocalTrackProgress(trackSlug)
  }

  try {
    const res = await axios.get<TrackProgressState>(
      `${API_ORIGIN}/api/v1/progress/track/${encodeURIComponent(trackSlug)}/state`,
      {
        headers: buildHeaders(),
        params: { total_weeks: totalWeeks },
        timeout: 8000,
      }
    )
    if (res.data) {
      saveLocalTrackProgress(trackSlug, res.data)
      return res.data
    }
    return loadLocalTrackProgress(trackSlug)
  } catch {
    return loadLocalTrackProgress(trackSlug)
  }
}

export async function persistSectionCompletion(
  trackSlug: string,
  payload: CompleteSectionPayload
): Promise<{ ok: true; state: TrackProgressState } | { ok: false; error: string }> {
  const token = getStoredToken()
  if (!token || !navigator.onLine) {
    return { ok: false, error: 'Offline or unauthenticated — saved locally only.' }
  }

  try {
    const res = await axios.post<TrackProgressState>(
      `${API_ORIGIN}/api/v1/progress/track/${encodeURIComponent(trackSlug)}/section/complete`,
      payload,
      {
        headers: buildHeaders(),
        timeout: 10000,
      }
    )
    if (res.data) {
      saveLocalTrackProgress(trackSlug, res.data)
      return { ok: true, state: res.data }
    }
    return { ok: false, error: 'Unexpected empty response from progress API.' }
  } catch (err: unknown) {
    const detail =
      axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
        ? err.response.data.detail
        : 'Could not sync section progress to server.'
    return { ok: false, error: detail }
  }
}

export async function fetchMyCredentials(): Promise<StudentCredentialsSummary | null> {
  const token = getStoredToken()
  if (!token || !navigator.onLine) {
    return null
  }
  try {
    const res = await axios.get<StudentCredentialsSummary>(
      `${API_ORIGIN}/api/v1/credentials/me`,
      {
        headers: buildHeaders(),
        timeout: 8000,
      }
    )
    return res.data || null
  } catch {
    return null
  }
}
