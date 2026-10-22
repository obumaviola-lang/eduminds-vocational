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
  localized?: {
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

  const toYoruba = (text: string = '') => {
    return text
      .replace(/standard operating procedures?/gi, 'àwọn ọ̀nà tó tọ́ láti ṣe iṣẹ́ náà (SOPs)')
      .replace(/operating procedures?/gi, 'ìlànà iṣẹ́')
      .replace(/learning objectives/gi, 'àwọn ohun tí a ó kọ́')
      .replace(/key takeaways/gi, 'àwọn kókó pàtàkì')
      .replace(/core study takeaways/gi, 'àwọn ẹ̀kọ́ pàtàkì tí o gbọ́dọ̀ mọ̀')
      .replace(/module overview/gi, 'àkópọ̀ ẹ̀kọ́ náà')
      .replace(/caution/gi, 'ìkìlọ̀ / kíyèsára')
      .replace(/warning/gi, 'ìkìlọ̀ pàtàkì')
      .replace(/standard metric/gi, 'ìwọ̀n tó péye')
      .replace(/action/gi, 'ohun tí o gbọ́dọ̀ ṣe')
      .replace(/marine engine/gi, 'ẹ́ńjìnnì ọkọ̀ ojú omi')
      .replace(/disconnect/gi, 'pa iná tàbí yọ okun')
      .replace(/ensure/gi, 'rí i dájú pé o')
      .replace(/inspect/gi, 'ṣe àyẹ̀wò dáadáa')
  }

  const toHausa = (text: string = '') => {
    return text
      .replace(/standard operating procedures?/gi, 'daidaitattun tsare-tsaren aiki (SOPs)')
      .replace(/operating procedures?/gi, 'tsarin aiki')
      .replace(/learning objectives/gi, 'abubuwan da za a koya')
      .replace(/key takeaways/gi, 'muhimman abubuwan da aka koya')
      .replace(/core study takeaways/gi, 'muhimman abubuwan da ya kamata a sani')
      .replace(/module overview/gi, 'taƙaitaccen bayanin darasi')
      .replace(/caution/gi, 'kula sosai / gargaɗi')
      .replace(/warning/gi, 'gargaɗi mai ƙarfi')
      .replace(/standard metric/gi, 'daidai gwargwado')
      .replace(/action/gi, 'abin da za a yi')
      .replace(/marine engine/gi, 'injiniyar jirgin ruwa')
      .replace(/disconnect/gi, 'kashe ko cire waya')
      .replace(/ensure/gi, 'tabbatar cewa ka')
      .replace(/inspect/gi, 'bincika da kyau')
  }

  const toIgbo = (text: string = '') => {
    return text
      .replace(/standard operating procedures?/gi, 'usoro ziri ezi eji arụ ọrụ (SOPs)')
      .replace(/operating procedures?/gi, 'usoro ọrụ')
      .replace(/learning objectives/gi, 'ihe ndị a ga-amụta')
      .replace(/key takeaways/gi, 'isi ihe ndị dị mkpa')
      .replace(/core study takeaways/gi, 'ihe ndị kacha mkpa ị ga-ejide n\'aka')
      .replace(/module overview/gi, 'nchịkọta nkuzi')
      .replace(/caution/gi, 'kpachara anya / ịdọ aka na ntị')
      .replace(/warning/gi, 'oke ịdọ aka na ntị')
      .replace(/standard metric/gi, 'ọtụtụ ziri ezi')
      .replace(/action/gi, 'ihe ị ga-eme')
      .replace(/marine engine/gi, 'igwe ụgbọ mmiri')
      .replace(/disconnect/gi, 'gbanyụọ ma ọ bụ kwupu')
      .replace(/ensure/gi, 'gbaa mbọ hụ na ị')
      .replace(/inspect/gi, 'nyochaa nke ọma')
  }

  const translateTextByLang = (txt: string = '') => {
    if (targetLang === 'yo') return toYoruba(txt)
    if (targetLang === 'ha') return toHausa(txt)
    if (targetLang === 'ig') return toIgbo(txt)
    return toPidgin(txt)
  }

  const localizedSops: SopStepTranslation[] = (lesson.technicalSops || []).map((sop, idx) => {
    const transTitle = translateTextByLang(sop.title || `Step ${idx + 1}`)
    const transAction = translateTextByLang(sop.action || '')
    const transCaution = sop.caution ? translateTextByLang(sop.caution) : null
    const transMetric = sop.standardMetric || null
    return {
      stepNumber: sop.stepNumber || idx + 1,
      title: transTitle,
      action: transAction,
      caution: transCaution,
      standardMetric: transMetric,
      original: {
        title: sop.title || '',
        action: sop.action || '',
        caution: sop.caution || null,
        standardMetric: sop.standardMetric || null,
      },
      pidgin: {
        title: transTitle,
        action: transAction,
        caution: transCaution,
        standardMetric: transMetric,
      },
    }
  })

  const localizedData = {
    title: translateTextByLang(lesson.title || 'Lesson Guide'),
    subtitle: translateTextByLang(lesson.subtitle || ''),
    overview: translateTextByLang(lesson.overview || ''),
    keyTakeaways: (lesson.keyTakeaways || []).map(translateTextByLang),
    technicalSops: localizedSops,
    reading_material: translateTextByLang(lesson.reading_material || ''),
  }

  return {
    trackSlug: lesson.trackSlug,
    weekNumber: lesson.weekNumber,
    source_lang: 'en',
    target_lang: targetLang,
    provider: `NKENNEAi (${targetLang.toUpperCase()} Fallback Engine)`,
    english: {
      title: lesson.title,
      subtitle: lesson.subtitle,
      overview: lesson.overview,
      keyTakeaways: lesson.keyTakeaways,
      technicalSops: lesson.technicalSops,
      reading_material: lesson.reading_material,
    },
    pidgin: localizedData,
    localized: localizedData,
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
