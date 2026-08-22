const envOrigin =
  (import.meta as unknown as { env?: Record<string, string> })?.env?.VITE_API_ORIGIN ||
  (import.meta as unknown as { env?: Record<string, string> })?.env?.VITE_API_URL ||
  (import.meta as unknown as { env?: Record<string, string> })?.env?.VITE_BACKEND_URL

function resolveApiOrigin(): string {
  if (envOrigin && envOrigin.trim()) {
    return envOrigin.trim()
  }
  if (typeof window !== 'undefined') {
    const globalCustom = (window as unknown as { __EDUMINDS_API_ORIGIN__?: string }).__EDUMINDS_API_ORIGIN__
    if (globalCustom && globalCustom.trim()) {
      return globalCustom.trim()
    }
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') {
      if (window.location.port === '8000') {
        return window.location.origin
      }
      return `http://${host}:8000`
    }
  }
  return 'https://eduminds-app-1.onrender.com'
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
