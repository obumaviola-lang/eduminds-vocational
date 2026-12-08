import axios from 'axios'
import { API_ORIGIN as BACKEND_URL } from '../api/config'
import { getStoredToken } from './auth'

const VISITOR_FP_KEY = 'eduminds_visitor_fp'

let lastTrackedPath = ''
let lastTrackedAt = 0

/**
 * Returns a persistent, privacy-safe anonymous visitor fingerprint stored in localStorage.
 * Allows grouping multi-page anonymous journeys (e.g. / -> /signup -> /login) without cookies.
 */
export function getOrCreateVisitorFingerprint(): string {
  try {
    const existing = localStorage.getItem(VISITOR_FP_KEY)
    if (existing && existing.trim().length >= 8) {
      return existing.trim()
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
    const generated = `anon-${randomPart}`
    localStorage.setItem(VISITOR_FP_KEY, generated)
    return generated
  } catch {
    return `anon-${Math.random().toString(36).slice(2, 14)}`
  }
}

/**
 * Fires non-blocking pageview telemetry to POST /api/v1/admin/visitors/track.
 * - Includes Bearer Authorization header when a real authenticated learner token exists
 *   so backend separates Authenticated Learner Sessions from Anonymous Visitors.
 * - Deduplicates rapid identical route fires within 2 seconds.
 */
export function trackPageVisit(pathname: string): void {
  const cleanPath = (pathname || '/').trim() || '/'
  const now = Date.now()
  if (cleanPath === lastTrackedPath && now - lastTrackedAt < 2000) {
    return
  }
  lastTrackedPath = cleanPath
  lastTrackedAt = now

  try {
    const token = getStoredToken()
    const isRealToken = Boolean(token && !token.startsWith('mock-session.'))
    const headers: Record<string, string> = {}
    if (isRealToken && token) {
      headers.Authorization = `Bearer ${token}`
    }

    const visitorFingerprint = getOrCreateVisitorFingerprint()

    void axios
      .post(
        `${BACKEND_URL}/api/v1/admin/visitors/track`,
        {
          path: cleanPath,
          referrer: document.referrer || undefined,
          user_agent: navigator.userAgent,
          visitor_fingerprint: visitorFingerprint,
        },
        {
          headers,
          timeout: 5000,
        }
      )
      .catch(() => {
        // Never interrupt user navigation on background telemetry errors
      })
  } catch {
    // Ignore storage/telemetry errors
  }
}
