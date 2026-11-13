function cleanApiOrigin(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null
  let cleaned = url.trim()
  if (!cleaned) return null
  // Remove trailing slashes
  cleaned = cleaned.replace(/\/+$/, '')
  // Strip trailing /api/v1 or /api to ensure API_ORIGIN is strictly the host root
  cleaned = cleaned.replace(/\/api\/v1\/?$/, '').replace(/\/api\/?$/, '')
  return cleaned || null
}

const metaEnv = (import.meta as unknown as { env?: Record<string, string> })?.env
const envOrigin =
  metaEnv?.VITE_API_BASE_URL ||
  metaEnv?.VITE_API_ORIGIN ||
  metaEnv?.VITE_API_URL ||
  metaEnv?.VITE_BACKEND_URL ||
  metaEnv?.VITE_APP_API_URL

function resolveApiOrigin(): string {
  if (typeof window !== 'undefined') {
    const globalCustom = (window as unknown as { __EDUMINDS_API_ORIGIN__?: string }).__EDUMINDS_API_ORIGIN__
    const cleanedCustom = cleanApiOrigin(globalCustom)
    if (cleanedCustom && !cleanedCustom.includes('onrender.com')) {
      return cleanedCustom
    }
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') {
      if (window.location.port === '8000') {
        return window.location.origin
      }
      return `http://${host}:8000`
    }
    // When served via Nginx on DigitalOcean / custom domain, route via same origin
    if (window.location.origin && window.location.origin !== 'null' && !host.includes('netlify.app')) {
      return window.location.origin
    }
  }
  const cleanedEnv = cleanApiOrigin(envOrigin)
  if (cleanedEnv && !cleanedEnv.includes('onrender.com')) {
    return cleanedEnv
  }
  return 'http://67.205.146.185'
}

export const API_ORIGIN = resolveApiOrigin()

export const BASE_URL = `${API_ORIGIN}/api/v1`

type SkillRecord = {
  title?: string | null
  name?: string | null
  category?: string | null
  bayelsa_focus?: boolean | null
}

export function getSkillTitle(skill: SkillRecord): string {
  return (skill.title ?? skill.name ?? '').trim()
}

export function normalizeSkillOption<T extends SkillRecord>(skill: T): T & {
  title: string
  category: string
  bayelsa_focus: boolean
} {
  return {
    ...skill,
    title: getSkillTitle(skill),
    category: skill.category ?? 'Vocational',
    bayelsa_focus: Boolean(skill.bayelsa_focus),
  }
}
