export const PRODUCTION_API_ORIGIN = 'https://eduminds-app-1.onrender.com'

export const API_ORIGIN =
  (import.meta.env.VITE_API_BASE_URL ?? PRODUCTION_API_ORIGIN).replace(/\/$/, '')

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
