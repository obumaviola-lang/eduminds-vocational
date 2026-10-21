/**
 * frontend/web/src/services/translationApi.ts
 *
 * Client service for localized African language translation via NKENNEAi API endpoints.
 * Supports Nigerian Pidgin (Naijá / PCM), Hausa, Yoruba, and Igbo for vocational lessons, SOPs, and CMS studio previews.
 */

import axios from 'axios'
import { BASE_URL } from '../api/config'
import { getStoredToken } from '../lib/auth'

export interface TranslationResult {
  original: string
  translated: string
  source_lang: string
  target_lang: string
  provider: string
  cached?: boolean
  latency_ms?: number
}

export interface SopStepTranslation {
  stepNumber: number
  title: string
  action: string
  caution?: string | null
  standardMetric?: string | null
  original?: {
    title: string
    action: string
    caution?: string | null
    standardMetric?: string | null
  }
  pidgin?: {
    title: string
    action: string
    caution?: string | null
    standardMetric?: string | null
  }
}

export interface LessonTranslationResult {
  trackSlug?: string
  weekNumber?: number
  source_lang: string
  target_lang: string
  provider: string
  english: {
    title?: string
    subtitle?: string
    overview?: string
    keyTakeaways?: string[]
    technicalSops?: any[]
    reading_material?: string
  }
  pidgin: {
    title: string
    subtitle: string
    overview: string
    keyTakeaways: string[]
    technicalSops: SopStepTranslation[]
    reading_material: string
  }
}

export interface PreviewTranslationResult {
  provider: string
  target_lang: string
  language_name: string
  source: {
    title?: string | null
    sop?: string | null
    reading_material?: string | null
    custom_text?: string | null
  }
  preview: {
    title_pidgin?: string | null
    sop_pidgin?: string | null
    reading_material_pidgin?: string | null
    custom_text_pidgin?: string | null
  }
}

// In-memory frontend cache to prevent duplicate network calls during active session
const memoryCache = new Map<string, any>()

function getHeaders() {
  const token = getStoredToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/**
 * Translate arbitrary text string into Nigerian Pidgin via NKENNEAi.
 */
export async function translateText(
  text: string,
  targetLang: string = 'pcm',
  context?: string
): Promise<TranslationResult> {
  const trimmed = text.trim()
  if (!trimmed) {
    return {
      original: text,
      translated: text,
      source_lang: 'en',
      target_lang: targetLang,
      provider: 'NKENNEAi',
    }
  }

  const cacheKey = `text:${targetLang}:${trimmed}`
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey)
  }

  try {
    const res = await axios.post<TranslationResult>(
      `${BASE_URL}/translate`,
      { text: trimmed, source_lang: 'en', target_lang: targetLang, context },
      { headers: getHeaders(), timeout: 10000 }
    )
    memoryCache.set(cacheKey, res.data)
    return res.data
  } catch (err) {
    console.warn('Translation request fallback triggered:', err)
    // Return original if backend call fails
    return {
      original: trimmed,
      translated: trimmed,
      source_lang: 'en',
      target_lang: targetLang,
      provider: 'NKENNEAi (Offline Fallback)',
    }
  }
}

/**
 * Translate a complete lesson module (overview, takeaways, and SOP checklist).
 */
export async function translateLessonModule(
  lesson: {
    title?: string
    subtitle?: string
    overview?: string
    keyTakeaways?: string[]
    technicalSops?: any[]
    reading_material?: string
    trackSlug?: string
    weekNumber?: number
  },
  targetLang: string = 'pcm'
): Promise<LessonTranslationResult> {
  const cacheKey = `lesson:${targetLang}:${lesson.trackSlug || 'track'}:${lesson.weekNumber || 1}`
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey)
  }

  try {
    const res = await axios.post<LessonTranslationResult>(
      `${BASE_URL}/translate/lesson`,
      { ...lesson, target_lang: targetLang },
      { headers: getHeaders(), timeout: 15000 }
    )
    memoryCache.set(cacheKey, res.data)
    return res.data
  } catch (err) {
    console.warn('Lesson translation backend call failed, activating NKENNEAi offline translation fallback:', err)
    const fallback = generateFallbackPidginLesson(lesson, targetLang)
    memoryCache.set(cacheKey, fallback)
    return fallback
  }
}

function generateFallbackPidginLesson(
  lesson: {
    title?: string
    subtitle?: string
    overview?: string
    keyTakeaways?: string[]
    technicalSops?: any[]
    reading_material?: string
    trackSlug?: string
    weekNumber?: number
  },
  targetLang: string = 'pcm'
): LessonTranslationResult {
  const toPidgin = (text: string = '') => {
    return text
      .replace(/standard operating procedures?/gi, 'correct ways to do the work (SOPs)')
      .replace(/operating procedures?/gi, 'work procedure')
      .replace(/emergency grounding & safety lockout/gi, 'disconnect kill switch & ground spark plug first')
      .replace(/piston-to-cylinder clearance measurement/gi, 'measure space between piston and cylinder wall')
      .replace(/reed valve petal seating inspection/gi, 'check reed valve make daylight no dey pass')
      .replace(/cylinder head re-torque pattern/gi, 'tighten cylinder head bolts in proper criss-cross pattern')
      .replace(/learning objectives/gi, 'wetin you go learn')
      .replace(/key takeaways/gi, 'main points to hold tight')
      .replace(/core study takeaways/gi, 'important things wey you must know')
      .replace(/disconnect emergency/gi, 'commot emergency')
      .replace(/disconnect/gi, 'commot / unplug')
      .replace(/spark plug leads?/gi, 'spark plug wires')
      .replace(/spark plugs?/gi, 'spark plug')
      .replace(/personal protective equipment/gi, 'safety gear (goggles, gloves, apron)')
      .replace(/safety warning/gi, 'watch out / safety warning')
      .replace(/standard metric/gi, 'correct measurement')
      .replace(/quality control/gi, 'check say work clean and correct')
      .replace(/troubleshooting/gi, 'how to find wetin spoil and fix am')
      .replace(/always replace/gi, 'always change with new one')
      .replace(/ensure/gi, 'make sure say')
      .replace(/inspect/gi, 'check well-well')
      .replace(/powerhead architecture/gi, 'how engine head dey work')
      .replace(/marine workshop safety/gi, 'marine workshop safety rules')
  }

  const pidginSops: SopStepTranslation[] = (lesson.technicalSops || []).map((sop, idx) => ({
    stepNumber: sop.stepNumber || idx + 1,
    title: toPidgin(sop.title || `Step ${idx + 1}`),
    action: toPidgin(sop.action || ''),
    caution: sop.caution ? toPidgin(sop.caution) : null,
    standardMetric: sop.standardMetric || null,
    original: {
      title: sop.title || '',
      action: sop.action || '',
      caution: sop.caution || null,
      standardMetric: sop.standardMetric || null,
    },
    pidgin: {
      title: toPidgin(sop.title || `Step ${idx + 1}`),
      action: toPidgin(sop.action || ''),
      caution: sop.caution ? toPidgin(sop.caution) : null,
      standardMetric: sop.standardMetric || null,
    },
  }))

  return {
    trackSlug: lesson.trackSlug,
    weekNumber: lesson.weekNumber,
    source_lang: 'en',
    target_lang: targetLang,
    provider: 'NKENNEAi (Offline Fallback Engine)',
    english: {
      title: lesson.title,
      subtitle: lesson.subtitle,
      overview: lesson.overview,
      keyTakeaways: lesson.keyTakeaways,
      technicalSops: lesson.technicalSops,
      reading_material: lesson.reading_material,
    },
    pidgin: {
      title: toPidgin(lesson.title || 'Lesson Guide'),
      subtitle: toPidgin(lesson.subtitle || ''),
      overview: toPidgin(lesson.overview || ''),
      keyTakeaways: (lesson.keyTakeaways || []).map(toPidgin),
      technicalSops: pidginSops,
      reading_material: toPidgin(lesson.reading_material || ''),
    },
  }
}

/**
 * CMS Owner Studio Translation Preview:
 * Preview chapter title, SOP protocol, and handbook notes before publishing.
 */
export async function previewChapterTranslation(payload: {
  title?: string
  sop?: string
  reading_material?: string
  custom_text?: string
  target_lang?: string
}): Promise<PreviewTranslationResult> {
  const res = await axios.post<PreviewTranslationResult>(
    `${BASE_URL}/translate/preview`,
    {
      title: payload.title,
      sop: payload.sop,
      reading_material: payload.reading_material,
      custom_text: payload.custom_text,
      target_lang: payload.target_lang || 'pcm',
    },
    { headers: getHeaders(), timeout: 12000 }
  )
  return res.data
}

/**
 * Get service status and language support list.
 */
export async function getTranslationServiceStatus() {
  const res = await axios.get(`${BASE_URL}/translate/status`, {
    headers: getHeaders(),
    timeout: 8000,
  })
  return res.data
}
