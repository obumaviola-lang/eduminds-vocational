import type { StudyModuleData } from './types'
import { BARBING_STUDY_MODULES } from './barbingStudyModules'
import { SOLAR_STUDY_MODULES } from './solarStudyModules'
import { TAILORING_STUDY_MODULES } from './tailoringStudyModules'
import { CATERING_STUDY_MODULES } from './cateringStudyModules'
import { HAIRDRESSING_STUDY_MODULES } from './hairdressingStudyModules'

import { MARINE_ENGINE_STUDY_MODULES } from './marineEngineStudyModules'
import { AQUACULTURE_STUDY_MODULES } from './aquacultureStudyModules'
import { WELDING_STUDY_MODULES } from './weldingStudyModules'
import { PLUMBING_STUDY_MODULES } from './plumbingStudyModules'

export * from './types'
export { BARBING_STUDY_MODULES } from './barbingStudyModules'
export { SOLAR_STUDY_MODULES } from './solarStudyModules'
export { TAILORING_STUDY_MODULES } from './tailoringStudyModules'
export { CATERING_STUDY_MODULES } from './cateringStudyModules'
export { HAIRDRESSING_STUDY_MODULES } from './hairdressingStudyModules'
export { MARINE_ENGINE_STUDY_MODULES } from './marineEngineStudyModules'
export { AQUACULTURE_STUDY_MODULES } from './aquacultureStudyModules'
export { WELDING_STUDY_MODULES } from './weldingStudyModules'
export { PLUMBING_STUDY_MODULES } from './plumbingStudyModules'

export const STUDY_MODULES_BY_TRACK: Record<string, StudyModuleData[]> = {
  barbing: BARBING_STUDY_MODULES,
  'modern-grooming': BARBING_STUDY_MODULES,
  solar: SOLAR_STUDY_MODULES,
  'solar-inverter': SOLAR_STUDY_MODULES,
  tailoring: TAILORING_STUDY_MODULES,
  fashion: TAILORING_STUDY_MODULES,
  catering: CATERING_STUDY_MODULES,
  culinary: CATERING_STUDY_MODULES,
  hairdressing: HAIRDRESSING_STUDY_MODULES,
  cosmetology: HAIRDRESSING_STUDY_MODULES,
  'marine-engine': MARINE_ENGINE_STUDY_MODULES,
  marine: MARINE_ENGINE_STUDY_MODULES,
  aquaculture: AQUACULTURE_STUDY_MODULES,
  fisheries: AQUACULTURE_STUDY_MODULES,
  welding: WELDING_STUDY_MODULES,
  fabrication: WELDING_STUDY_MODULES,
  plumbing: PLUMBING_STUDY_MODULES,
  irrigation: PLUMBING_STUDY_MODULES,
}

export function normalizeTrackSlug(input?: string | number): string {
  if (typeof input === 'number') {
    switch (input) {
      case 7:
        return 'barbing'
      case 6:
        return 'solar'
      case 5:
        return 'tailoring'
      case 8:
        return 'catering'
      case 1:
        return 'marine-engine'
      case 2:
        return 'aquaculture'
      case 3:
        return 'welding'
      case 4:
        return 'plumbing'
      default:
        return 'general'
    }
  }

  const s = (input || '').toLowerCase()
  if (s.includes('barb') || s.includes('groom')) return 'barbing'
  if (s.includes('solar') || s.includes('inverter') || s.includes('energy')) return 'solar'
  if (s.includes('tailor') || s.includes('fashion') || s.includes('garment') || s.includes('sew')) return 'tailoring'
  if (s.includes('cater') || s.includes('culinary') || s.includes('cook') || s.includes('food')) return 'catering'
  if (s.includes('hair') || s.includes('cosmetology') || s.includes('braid') || s.includes('weave')) return 'hairdressing'
  if (s.includes('marine') || s.includes('outboard') || s.includes('engine')) return 'marine-engine'
  if (s.includes('aqua') || s.includes('fish')) return 'aquaculture'
  if (s.includes('weld') || s.includes('fabricat')) return 'welding'
  if (s.includes('plumb') || s.includes('pipe') || s.includes('irrigat')) return 'plumbing'

  return s || 'general'
}

/**
 * Retrieve a full structured study module for a given track and week.
 */
export function getStudyModule(trackSlugOrId: string | number, weekNumber: number): StudyModuleData | null {
  const slug = normalizeTrackSlug(trackSlugOrId)
  const modules = STUDY_MODULES_BY_TRACK[slug]

  if (modules && modules.length > 0) {
    const found = modules.find((m) => m.weekNumber === weekNumber)
    if (found) return found
  }

  return null
}

/**
 * Get all available study modules for a track.
 */
export function getAllStudyModulesForTrack(trackSlugOrId: string | number): StudyModuleData[] {
  const slug = normalizeTrackSlug(trackSlugOrId)
  return STUDY_MODULES_BY_TRACK[slug] || []
}
