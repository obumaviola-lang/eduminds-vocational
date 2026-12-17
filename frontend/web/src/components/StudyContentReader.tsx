import React, { useState, useEffect } from 'react'
import {
  BookOpen,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  VolumeX,
  Maximize2,
  X,
  Info,
  Layers,
  Wifi,
  WifiOff,
  Printer,
  Award,
  Wrench,
  Search,
  ChevronDown,
  ChevronUp,
  MapPin,
  Check,
  Video,
  Sparkles,
  Lock,
} from 'lucide-react'
import {
  SectionCountdownButton,
  SectionStatusBadge,
  type SectionStatus,
} from './StickyProgressTracker'
import type { StudyModuleData, ReadingSection } from '../data/studyModules/types'
import { getAllStudyModulesForTrack } from '../data/studyModules'
import { exportModuleAsPdf, exportTrackFullCurriculumPdf } from '../utils/pdfExportUtils'
import { getWeeklyQuiz } from '../data/quizzes/trackQuizzes'
import AutomatedQuizModal from './AutomatedQuizModal'
import { LocalizedLessonToggle, type LessonLanguageMode } from './LocalizedLessonToggle'
import { translateLessonModule, translateText, type LessonTranslationResult } from '../services/translationApi'

function getLanguageDialectLabel(mode: LessonLanguageMode): { name: string; flag: string; badge: string; prefix: string } {
  switch (mode) {
    case 'yo':
      return { name: 'Yorùbá', flag: '🇳🇬', badge: 'Yorùbá • NKENNEAi', prefix: '🇳🇬 Yorùbá' }
    case 'ha':
      return { name: 'Hausa', flag: '🇳🇬', badge: 'Hausa • NKENNEAi', prefix: '🇳🇬 Hausa' }
    case 'ig':
      return { name: 'Igbo', flag: '🇳🇬', badge: 'Igbo • NKENNEAi', prefix: '🇳🇬 Igbo' }
    case 'pcm':
      return { name: 'Naijá', flag: '🇳🇬', badge: 'Naijá • NKENNEAi', prefix: '🇳🇬 Naijá' }
    case 'dual':
      return { name: 'Dual View', flag: '🔀', badge: 'Dual View (🇬🇧 & 🇳🇬)', prefix: '🇳🇬 Naijá' }
    default:
      return { name: 'English', flag: '🇬🇧', badge: 'English Standard', prefix: '🇬🇧 English' }
  }
}

interface StudyContentReaderProps {
  studyModule: StudyModuleData
  onOpenPractical?: (week: number) => void
  onJumpToVideoTimestamp?: (seconds: number) => void
  renderMarkdownCustom?: (markdown: string) => React.ReactNode
  /** Sequential progress tracker: list of completed section IDs for the active week (e.g. ["reading-1"]). */
  completedSectionIds?: string[]
  /** When true (Founder/Admin View), all reading sections are previewable without sequential blocks. */
  isFounderPreview?: boolean
  /** Callback fired when a learner completes a reading section after the anti-skip countdown. */
  onCompleteReadingSection?: (sectionId: string, elapsedSeconds: number) => void
}

/**
 * Sanitizes markdown and text blocks to remove any legacy Naira pricing sentences
 * (e.g. ₦3,500–₦7,000), pricing headings, and raw Markdown tokens (##, ###, **, >).
 */
function sanitizeStudyText(raw?: string | null): string {
  if (!raw) return ''
  const cleaned = raw
    .replace(
      /In Yenagoa\s*\([^)]*\),?\s*salons displaying visible hospital-grade sanitation command\s*₦[\d,]+(?:\s*[–-]\s*₦?[\d,]+)?\s*per executive haircut\.?/gi,
      'Consistent 10-minute Barbicide immersion, 0.2mm blade clearance calibration, and dry corrosion-free tool storage protect client scalp health and preserve clipper motor longevity in humid coastal workshops.'
    )
    .replace(/BAYELSA\s+REGIONAL\s+ENTERPRISE\s*&\s*PRICING\s+NOTE\s*:/gi, 'TECHNICAL CRAFTSMANSHIP & HYGIENE NOTE:')
    .replace(/\[Bayelsa\s+Market\s*&\s*Pricing\s+Note\]/gi, '[Technical Craftsmanship & Hygiene Note]')
    .replace(/[^.!?\n]*₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?[^.!?\n]*[.!?]?/gi, '')
    .replace(/₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?/g, '')

  return cleaned
    .split('\n')
    .map((line) => {
      const s = line.trim()
      if (!s) return ''
      return s
        .replace(/^#{1,6}\s*/, '')
        .replace(/^>\s*/, '')
        .replace(/^\s*[-*]\s+\*\*([^*]+)\*\*/, '• $1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function cleanStudyModuleHeading(rawTitle: string, weekNumber: number): string {
  if (!rawTitle) return `Week ${weekNumber} Study Module`
  const cleaned = rawTitle
    .replace(/^(?:Week\s+\d+\s*[:\-–—•]\s*)+/i, '')
    .replace(/(\s*[—–-]\s*(?:Video|Part)\s*\d+)+$/i, '')
    .trim()
  return `Week ${weekNumber}: ${cleaned || rawTitle.trim()}`
}

export const StudyContentReader: React.FC<StudyContentReaderProps> = ({
  studyModule,
  onOpenPractical,
  onJumpToVideoTimestamp,
  renderMarkdownCustom,
  completedSectionIds,
  isFounderPreview = false,
  onCompleteReadingSection,
}) => {
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base')
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false)
  const [lowBandwidthMode, setLowBandwidthMode] = useState<boolean>(false)
  const [selectedReadingIndex, setSelectedReadingIndex] = useState<number | 'all'>('all')
  const [previewImage, setPreviewImage] = useState<{ url: string; caption?: string; title?: string } | null>(null)
  const [showQuizModal, setShowQuizModal] = useState<boolean>(false)
  const [completedSopSteps, setCompletedSopSteps] = useState<Record<number, boolean>>({})
  const [showSopSection, setShowSopSection] = useState<boolean>(true)
  const [showGlossarySection, setShowGlossarySection] = useState<boolean>(false)
  const [vocabSearch, setVocabSearch] = useState<string>('')

  // NKENNEAi Localized Nigerian Pidgin Translation State
  const [languageMode, setLanguageMode] = useState<LessonLanguageMode>(() => {
    try {
      return (localStorage.getItem('eduminds_lesson_language') as LessonLanguageMode) || 'en'
    } catch {
      return 'en'
    }
  })
  const [translatedData, setTranslatedData] = useState<LessonTranslationResult | null>(null)
  const [isTranslating, setIsTranslating] = useState<boolean>(false)

  const handleLanguageChange = async (mode: LessonLanguageMode) => {
    setLanguageMode(mode)
    try {
      localStorage.setItem('eduminds_lesson_language', mode)
    } catch {
      // localStorage may be disabled
    }

    if (mode !== 'en') {
      const targetLang = mode === 'dual' ? 'pcm' : mode
      // If already cached in state for this target language, don't re-fetch
      if (translatedData && translatedData.target_lang === targetLang) {
        return
      }

      setIsTranslating(true)
      try {
        const res = await translateLessonModule(
          {
            title: studyModule.title,
            subtitle: studyModule.subtitle,
            overview: studyModule.overview,
            keyTakeaways: studyModule.keyTakeaways,
            technicalSops: studyModule.technicalSops,
            reading_material: studyModule.markdownBody,
            trackSlug: studyModule.trackSlug,
            weekNumber: studyModule.weekNumber,
          },
          targetLang
        )
        setTranslatedData(res)
      } catch (err) {
        console.warn('Could not fetch lesson translation:', err)
      } finally {
        setIsTranslating(false)
      }
    }
  }

  useEffect(() => {
    setTranslatedData(null)
    if (languageMode !== 'en') {
      handleLanguageChange(languageMode)
    }
  }, [studyModule.id])

  const isVernacular = languageMode !== 'en' && languageMode !== 'dual'
  const activeLocalized = translatedData?.localized || translatedData?.pidgin
  const dialectInfo = getLanguageDialectLabel(languageMode)

  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
    }
    setSelectedReadingIndex('all')
  }, [studyModule.id])

  const toggleSpeech = () => {
    if (!('speechSynthesis' in window)) {
      alert('Text-to-speech is not supported in this browser.')
      return
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
    } else {
      const titleToRead = isVernacular && activeLocalized?.title ? activeLocalized.title : studyModule.title
      const subtitleToRead = isVernacular && activeLocalized?.subtitle ? activeLocalized.subtitle : studyModule.subtitle
      const overviewToRead = isVernacular && activeLocalized?.overview ? activeLocalized.overview : studyModule.overview
      const takeawaysToRead = isVernacular && activeLocalized?.keyTakeaways?.length
        ? activeLocalized.keyTakeaways.join('. ')
        : studyModule.keyTakeaways.join('. ')
      const textToRead = `${titleToRead}. ${subtitleToRead}. Overview: ${overviewToRead}. Key takeaways: ${takeawaysToRead}`
      const utterance = new SpeechSynthesisUtterance(textToRead)
      utterance.rate = 0.95
      utterance.pitch = 1.0
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)
      window.speechSynthesis.speak(utterance)
      setIsSpeaking(true)
    }
  }

  const toggleSopCheck = (stepNum: number) => {
    setCompletedSopSteps((prev) => ({
      ...prev,
      [stepNum]: !prev[stepNum],
    }))
  }

  const handleExportPdf = () => {
    exportModuleAsPdf(studyModule, `${studyModule.trackSlug.toUpperCase()} Vocational`)
  }

  const handleExportFullTrackPdf = () => {
    const trackModules = getAllStudyModulesForTrack(studyModule.trackSlug)
    exportTrackFullCurriculumPdf(`${studyModule.trackSlug.toUpperCase()} Masterclass`, trackModules)
  }

  const activeQuiz = getWeeklyQuiz(studyModule.trackSlug, studyModule.weekNumber)

  const renderInlineFormatting = (text: string): React.ReactNode => {
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g)
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} style={{ color: '#ffffff', fontWeight: 800 }}>
            {part.slice(2, -2)}
          </strong>
        )
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <em key={idx} style={{ color: '#94a3b8', fontStyle: 'italic' }}>
            {part.slice(1, -1)}
          </em>
        )
      }
      return part
    })
  }

  const renderReadingSection = (reading: ReadingSection, totalReadings: number) => {
    const sectionId = `reading-${reading.readingNumber}`
    const prevSectionId = `reading-${reading.readingNumber - 1}`
    const sequentialEnabled = Boolean(onCompleteReadingSection)
    const completedSet = new Set(completedSectionIds || [])
    const isCompleted = completedSet.has(sectionId)
    const isPrevDone = reading.readingNumber <= 1 || completedSet.has(prevSectionId)
    const isLocked = sequentialEnabled && !isFounderPreview && !isPrevDone
    const sectionStatus: SectionStatus = isCompleted
      ? 'completed'
      : isLocked
      ? 'locked'
      : 'in_progress'

    return (
      <article
        key={reading.id}
        id={`section-${sectionId}`}
        style={{
          scrollMarginTop: '148px',
          padding: 'clamp(20px, 3.5vw, 30px)',
          borderRadius: '18px',
          background: isLocked
            ? 'rgba(12, 18, 30, 0.72)'
            : lowBandwidthMode
            ? '#0c1424'
            : 'linear-gradient(180deg, rgba(15, 23, 42, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)',
          border: isCompleted
            ? '1px solid rgba(74, 222, 128, 0.4)'
            : isLocked
            ? '1px dashed rgba(148, 163, 184, 0.3)'
            : '1px solid rgba(251, 191, 36, 0.35)',
          boxShadow: lowBandwidthMode || isLocked ? 'none' : '0 12px 36px rgba(0,0,0,0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          width: '100%',
          boxSizing: 'border-box',
          overflow: 'hidden',
          opacity: isLocked ? 0.72 : 1,
        }}
      >
        {/* Reading Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '4px 12px',
                  borderRadius: '999px',
                  background: 'rgba(56, 189, 248, 0.16)',
                  color: '#38bdf8',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                }}
              >
                Module {reading.readingNumber} of {totalReadings}
              </span>
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.78rem',
                  color: '#94a3b8',
                }}
              >
                <Clock size={13} style={{ color: '#38bdf8' }} />
                {reading.estimatedTimeMinutes} min read
              </span>
              {sequentialEnabled && <SectionStatusBadge status={sectionStatus} />}
            </div>
            <h3
              style={{
                margin: 0,
                fontSize: fontSize === 'sm' ? '1.18rem' : fontSize === 'lg' ? '1.45rem' : '1.3rem',
                fontWeight: 900,
                color: isLocked ? '#94a3b8' : '#ffffff',
                lineHeight: 1.35,
                letterSpacing: '-0.015em',
              }}
            >
              {reading.title}
            </h3>
          </div>
        </div>

        {isLocked ? (
          <div
            style={{
              padding: '28px 20px',
              borderRadius: '14px',
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '10px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'rgba(148, 163, 184, 0.14)',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Lock size={20} />
            </div>
            <div style={{ fontSize: '0.94rem', fontWeight: 800, color: '#cbd5e1' }}>
              Module {reading.readingNumber} is Locked
            </div>
            <p style={{ margin: 0, maxWidth: '420px', fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.55 }}>
              Complete <strong>Module {reading.readingNumber - 1}</strong> above and click{' '}
              <strong>Mark Section Complete</strong> to unlock this section.
            </p>
          </div>
        ) : (
        <>

        {/* Card Content Grid: Side-by-Side on Desktop, Stacked on Mobile */}
        <div
          style={{
            display: reading.imageUrl ? 'grid' : 'block',
            gridTemplateColumns: reading.imageUrl ? 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' : '1fr',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          {/* Column 1: Instructional Text Block */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              color: '#e2e8f0',
              fontSize: fontSize === 'sm' ? '0.88rem' : fontSize === 'lg' ? '1.05rem' : '0.95rem',
              lineHeight: 1.7,
              width: '100%',
              overflowWrap: 'break-word',
            }}
          >
            {reading.paragraphs.map((p, pIdx) => {
              if (p.startsWith('### ')) {
                return (
                  <h4
                    key={pIdx}
                    style={{
                      margin: '14px 0 4px',
                      fontSize: fontSize === 'sm' ? '0.96rem' : fontSize === 'lg' ? '1.15rem' : '1.05rem',
                      fontWeight: 800,
                      color: '#38bdf8',
                    }}
                  >
                    {p.replace('### ', '')}
                  </h4>
                )
              }
              if (p.startsWith('• ') || p.startsWith('- ')) {
                return (
                  <div key={pIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: '3px 0' }}>
                    <span style={{ color: '#06d6a0', marginTop: '4px', fontSize: '0.75rem' }}>●</span>
                    <span style={{ flex: 1 }}>{renderInlineFormatting(p.substring(2))}</span>
                  </div>
                )
              }
              if (p.startsWith('⚠️ ') || p.startsWith('❌ ')) {
                const isWarning = p.startsWith('⚠️ ')
                return (
                  <div
                    key={pIdx}
                    style={{
                      padding: '9px 14px',
                      borderRadius: '8px',
                      background: isWarning ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      borderLeft: `3px solid ${isWarning ? '#f59e0b' : '#ef4444'}`,
                      color: isWarning ? '#fef08a' : '#fca5a5',
                      fontSize: '0.88rem',
                      margin: '4px 0',
                    }}
                  >
                    {renderInlineFormatting(p)}
                  </div>
                )
              }
              const numMatch = p.match(/^(\d+)\.\s+(.*)$/)
              if (numMatch) {
                return (
                  <div key={pIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: '4px 0' }}>
                    <span
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '6px',
                        background: 'rgba(56, 189, 248, 0.15)',
                        color: '#38bdf8',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      {numMatch[1]}
                    </span>
                    <span style={{ flex: 1 }}>{renderInlineFormatting(numMatch[2])}</span>
                  </div>
                )
              }
              return (
                <p key={pIdx} style={{ margin: '4px 0' }}>
                  {renderInlineFormatting(p)}
                </p>
              )
            })}
          </div>

          {/* Column 2: Matching Equipment Blueprint / Diagram Card */}
          {reading.imageUrl && (
            <div
              onClick={() =>
                setPreviewImage({
                  url: reading.imageUrl!,
                  caption: reading.imageCaption || reading.title,
                  title: `Reading ${reading.readingNumber}: ${reading.title}`,
                })
              }
              style={{
                borderRadius: '14px',
                overflow: 'hidden',
                background: '#070b14',
                border: '1px solid rgba(56, 189, 248, 0.28)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
                cursor: 'pointer',
                transition: 'transform 0.18s ease, border-color 0.18s ease',
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 14px',
                  background: 'rgba(15, 23, 42, 0.95)',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Layers size={13} style={{ color: '#38bdf8' }} />
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Equipment Blueprint
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#38bdf8', fontSize: '0.72rem', fontWeight: 700 }}>
                  <Maximize2 size={12} />
                  <span>Inspect / Zoom</span>
                </div>
              </div>

              <div
                style={{
                  padding: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#050811',
                  maxHeight: '380px',
                  width: '100%',
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={reading.imageUrl}
                  alt={reading.title}
                  className="w-full max-w-full h-auto"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '350px',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    borderRadius: '6px',
                    display: 'block',
                  }}
                />
              </div>

              {reading.imageCaption && (
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'rgba(15, 23, 42, 0.95)',
                    borderTop: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.8rem',
                    color: '#cbd5e1',
                  }}
                >
                  <Info size={13} style={{ color: '#06d6a0', flexShrink: 0 }} />
                  <span>{reading.imageCaption}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Key Takeaway Card */}
        {reading.keyTakeaway && (
          <div
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(6, 214, 160, 0.1) 0%, rgba(56, 189, 248, 0.06) 100%)',
              border: '1px solid rgba(6, 214, 160, 0.3)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
            }}
          >
            <CheckCircle2 size={16} style={{ color: '#06d6a0', marginTop: '3px', flexShrink: 0 }} />
            <div>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#06d6a0', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Key Reading Takeaway
              </span>
              <p style={{ margin: '3px 0 0', fontSize: '0.88rem', fontWeight: 600, color: '#f8fafc', lineHeight: 1.5 }}>
                {reading.keyTakeaway}
              </p>
            </div>
          </div>
        )}

        {/* Per-Section Anti-Skip Completion Bar */}
        {sequentialEnabled && onCompleteReadingSection && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              paddingTop: '14px',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>
              {isCompleted
                ? `Module ${reading.readingNumber} completed. Next section is unlocked.`
                : `Finish reviewing Module ${reading.readingNumber} to unlock ${
                    reading.readingNumber < totalReadings
                      ? `Module ${reading.readingNumber + 1}`
                      : 'the Video Demonstration'
                  }.`}
            </span>
            <SectionCountdownButton
              sectionKey={`${studyModule.id}:${sectionId}`}
              isCompleted={isCompleted}
              isLocked={isLocked}
              isFounderPreview={isFounderPreview}
              buttonLabel={
                reading.readingNumber < totalReadings
                  ? `Mark Module ${reading.readingNumber} Complete & Unlock Next`
                  : `Mark Module ${reading.readingNumber} Complete`
              }
              completedLabel={`Module ${reading.readingNumber} Completed ✓`}
              onComplete={(elapsed) => onCompleteReadingSection(sectionId, elapsed)}
            />
          </div>
        )}
        </>
        )}
      </article>
    )
  }

  const filteredVocab = studyModule.vocabulary.filter(
    (v) =>
      v.term.toLowerCase().includes(vocabSearch.toLowerCase()) ||
      v.definition.toLowerCase().includes(vocabSearch.toLowerCase()) ||
      (v.localContext && v.localContext.toLowerCase().includes(vocabSearch.toLowerCase()))
  )

  const hasReadings = studyModule.readings && studyModule.readings.length > 0
  const totalReadings = studyModule.readings?.length || 0

  return (
    <div
      style={{
        borderRadius: '18px',
        background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.94) 0%, rgba(10, 15, 29, 0.98) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 16px 48px rgba(0, 0, 0, 0.45)',
        color: '#f1f5f9',
        overflow: 'hidden',
        position: 'relative',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      {/* ── STREAMLINED READER HEADER & TOOLBAR ─────────────────────────── */}
      <div
        style={{
          padding: 'clamp(16px, 2.5vw, 24px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'linear-gradient(90deg, rgba(14, 165, 233, 0.12) 0%, rgba(6, 214, 160, 0.07) 100%)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {/* Top Header Bar: Status Badges & Prominent Localized Language Toggle */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            paddingBottom: '10px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'rgba(6, 214, 160, 0.16)',
                color: '#06d6a0',
                fontSize: '0.74rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                border: '1px solid rgba(6, 214, 160, 0.3)',
              }}
            >
              Week {studyModule.weekNumber} Study Guide
            </span>
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.76rem',
                color: '#94a3b8',
              }}
            >
              <Clock size={12} style={{ color: '#38bdf8' }} />
              {studyModule.estimatedReadTimeMinutes} min read
            </span>
            {hasReadings && (
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '6px',
                  background: 'rgba(56, 189, 248, 0.12)',
                  color: '#38bdf8',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                {totalReadings} Structured Readings
              </span>
            )}
            <span
              style={{
                padding: '3px 8px',
                borderRadius: '6px',
                background: 'rgba(6, 214, 160, 0.12)',
                color: '#06d6a0',
                fontSize: '0.72rem',
                fontWeight: 700,
              }}
            >
              Offline Ready
            </span>
          </div>

          {/* Prominent Localized Lesson Toggle (Multi-Dialect: Naijá, Yorùbá, Hausa, Igbo) */}
          <div id="reader-top-toggle-container" style={{ display: 'flex', alignItems: 'center' }}>
            <LocalizedLessonToggle
              id="reader-top-lang-toggle"
              currentLanguage={languageMode}
              onLanguageChange={handleLanguageChange}
              isLoading={isTranslating}
              weekNumber={studyModule.weekNumber}
              courseId={studyModule.trackSlug}
              currentText={studyModule.title}
              onTranslate={async (txt, lang) => {
                const res = await translateText(txt, lang === 'dual' ? 'pcm' : lang)
                return res.translated
              }}
            />
          </div>
        </div>

        {/* Title, Subtitle, and Quick Reader Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                fontSize: 'clamp(1.2rem, 2.2vw, 1.45rem)',
                fontWeight: 900,
                color: '#ffffff',
                lineHeight: 1.3,
                letterSpacing: '-0.01em',
              }}
            >
              {cleanStudyModuleHeading(
                isVernacular && activeLocalized?.title
                  ? activeLocalized.title
                  : studyModule.title,
                studyModule.weekNumber
              )}
            </h2>
            {languageMode === 'dual' && activeLocalized?.title && (
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#34d399', fontWeight: 600 }}>
                {dialectInfo.prefix}: {cleanStudyModuleHeading(activeLocalized.title, studyModule.weekNumber)}
              </p>
            )}
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '0.88rem',
                color: 'rgba(226, 232, 240, 0.85)',
                lineHeight: 1.45,
              }}
            >
              {isVernacular && activeLocalized?.subtitle
                ? activeLocalized.subtitle
                : studyModule.subtitle}
            </p>
            {languageMode === 'dual' && activeLocalized?.subtitle && (
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#6ee7b7' }}>
                {dialectInfo.prefix}: {activeLocalized.subtitle}
              </p>
            )}
          </div>

          {/* Reader Controls Toolbar */}
          <div
            id="reader-action-toolbar"
            data-testid="reader-action-toolbar"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}
          >
            {/* Low-Bandwidth Data Saver */}
            <button
              id="btn-data-saver"
              data-testid="btn-data-saver"
              onClick={() => setLowBandwidthMode((p) => !p)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 10px',
                borderRadius: '8px',
                background: lowBandwidthMode ? 'rgba(245, 158, 11, 0.2)' : 'rgba(0, 0, 0, 0.35)',
                color: lowBandwidthMode ? '#fbbf24' : '#94a3b8',
                border: `1px solid ${lowBandwidthMode ? 'rgba(245, 158, 11, 0.4)' : 'rgba(255,255,255,0.08)'}`,
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
              title={lowBandwidthMode ? 'Data Saver Active' : 'Switch to Data Saver Mode'}
            >
              {lowBandwidthMode ? <WifiOff size={13} /> : <Wifi size={13} />}
              <span>{lowBandwidthMode ? 'Data Saver ON' : 'Data Saver'}</span>
            </button>

            {/* Font Scaler */}
            <div
              id="font-scaler-controls"
              data-testid="font-scaler-controls"
              style={{
                display: 'flex',
                alignItems: 'center',
                background: 'rgba(0, 0, 0, 0.35)',
                borderRadius: '8px',
                padding: '2px 4px',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <button
                onClick={() => setFontSize('sm')}
                style={{
                  background: fontSize === 'sm' ? 'rgba(56,189,248,0.25)' : 'transparent',
                  color: fontSize === 'sm' ? '#38bdf8' : '#94a3b8',
                  border: 'none',
                  padding: '3px 6px',
                  borderRadius: '5px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="Small text"
              >
                A-
              </button>
              <button
                onClick={() => setFontSize('base')}
                style={{
                  background: fontSize === 'base' ? 'rgba(56,189,248,0.25)' : 'transparent',
                  color: fontSize === 'base' ? '#38bdf8' : '#94a3b8',
                  border: 'none',
                  padding: '3px 6px',
                  borderRadius: '5px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="Standard text"
              >
                A
              </button>
              <button
                onClick={() => setFontSize('lg')}
                style={{
                  background: fontSize === 'lg' ? 'rgba(56,189,248,0.25)' : 'transparent',
                  color: fontSize === 'lg' ? '#38bdf8' : '#94a3b8',
                  border: 'none',
                  padding: '3px 6px',
                  borderRadius: '5px',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="Large text"
              >
                A+
              </button>
            </div>

            {/* Localized Language / Multi-Dialect Toggle (NKENNEAi) */}
            <LocalizedLessonToggle
              id="reader-toolbar-lang-toggle"
              currentLanguage={languageMode}
              onLanguageChange={handleLanguageChange}
              isLoading={isTranslating}
              weekNumber={studyModule.weekNumber}
              courseId={studyModule.trackSlug}
              currentText={studyModule.title}
              onTranslate={async (txt, lang) => {
                const res = await translateText(txt, lang === 'dual' ? 'pcm' : lang)
                return res.translated
              }}
            />

            {/* TTS Listen Button */}
            <button
              onClick={toggleSpeech}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 10px',
                borderRadius: '8px',
                background: isSpeaking ? 'rgba(239, 68, 68, 0.2)' : 'rgba(56, 189, 248, 0.15)',
                color: isSpeaking ? '#f87171' : '#38bdf8',
                border: `1px solid ${isSpeaking ? 'rgba(239, 68, 68, 0.4)' : 'rgba(56, 189, 248, 0.3)'}`,
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
              title={isSpeaking ? 'Stop speech' : 'Listen to module summary'}
            >
              {isSpeaking ? <VolumeX size={13} /> : <Volume2 size={13} />}
              <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
            </button>

            {/* PDF Export Single Week */}
            <button
              onClick={handleExportPdf}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: '8px',
                background: 'rgba(56, 189, 248, 0.12)',
                color: '#38bdf8',
                border: '1px solid rgba(56, 189, 248, 0.28)',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
              title="Export Week PDF"
            >
              <Printer size={12} />
              <span>Export PDF</span>
            </button>

            {/* Full 8-Week PDF */}
            <button
              onClick={handleExportFullTrackPdf}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: '8px',
                background: 'rgba(192, 132, 252, 0.12)',
                color: '#c084fc',
                border: '1px solid rgba(192, 132, 252, 0.28)',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
              title="Export Full 8-Week Curriculum PDF"
            >
              <Printer size={12} />
              <span>8-Wk PDF</span>
            </button>

            {/* Video Masterclass Jump CTA */}
            {onJumpToVideoTimestamp && (
              <button
                onClick={() => onJumpToVideoTimestamp(0)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  background: 'rgba(6, 214, 160, 0.14)',
                  color: '#06d6a0',
                  border: '1px solid rgba(6, 214, 160, 0.35)',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
                title="Jump to Video Lesson"
              >
                <Video size={13} />
                <span>Watch Video</span>
              </button>
            )}

            {/* Practical Workbench Direct Link */}
            {onOpenPractical && (
              <button
                onClick={() => onOpenPractical(studyModule.weekNumber)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  background: 'rgba(251, 191, 36, 0.14)',
                  color: '#fbbf24',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
                title="Open Practical Workshop SOP"
              >
                <Wrench size={13} />
                <span>Practical SOP</span>
              </button>
            )}

            {/* Take Automated Quiz Modal Trigger */}
            {activeQuiz && (
              <button
                onClick={() => setShowQuizModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, rgba(6,214,160,0.2) 0%, rgba(56,189,248,0.2) 100%)',
                  color: '#06d6a0',
                  border: '1px solid rgba(6, 214, 160, 0.4)',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
                title="Take Weekly Assessment Quiz"
              >
                <Award size={13} />
                <span>Take Quiz</span>
              </button>
            )}
          </div>
        </div>

        {/* Key Takeaways Strip */}
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'rgba(6, 214, 160, 0.06)',
            borderLeft: '3px solid #06d6a0',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#06d6a0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {isVernacular
                ? `Important Points to Remember (${dialectInfo.badge})`
                : languageMode === 'dual'
                ? `Core Study Takeaways (Dual View 🇬🇧 & ${dialectInfo.name})`
                : 'Core Study Takeaways'}
            </span>
            {languageMode !== 'en' && (
              <span style={{ fontSize: '0.7rem', color: '#34d399', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                <Sparkles size={11} /> NKENNEAi Localized
              </span>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {(isVernacular && activeLocalized?.keyTakeaways?.length
              ? activeLocalized.keyTakeaways
              : studyModule.keyTakeaways
            ).slice(0, 3).map((takeaway, idx) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.82rem', color: '#e2e8f0' }}>
                  <CheckCircle2 size={13} style={{ color: '#06d6a0', marginTop: '2px', flexShrink: 0 }} />
                  <span>{takeaway}</span>
                </div>
                {languageMode === 'dual' && activeLocalized?.keyTakeaways?.[idx] && (
                  <div style={{ marginLeft: '19px', fontSize: '0.78rem', color: '#34d399', fontStyle: 'italic' }}>
                    {dialectInfo.prefix}: {activeLocalized.keyTakeaways[idx]}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── MAIN READING CONTAINER ───────────────────────────────────── */}
      <div style={{ padding: 'clamp(16px, 2.5vw, 24px)', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Readings Selector Pill Bar (If modular readings exist) */}
        {hasReadings && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              overflowX: 'auto',
              paddingBottom: '4px',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            <button
              onClick={() => setSelectedReadingIndex('all')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: selectedReadingIndex === 'all' ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                background: selectedReadingIndex === 'all' ? 'rgba(56,189,248,0.2)' : 'rgba(15,23,42,0.6)',
                color: selectedReadingIndex === 'all' ? '#38bdf8' : '#94a3b8',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              All Readings ({totalReadings})
            </button>

            {studyModule.readings!.map((r, idx) => (
              <button
                key={r.id}
                onClick={() => setSelectedReadingIndex(idx)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: selectedReadingIndex === idx ? '1px solid #06d6a0' : '1px solid rgba(255,255,255,0.08)',
                  background: selectedReadingIndex === idx ? 'rgba(6,214,160,0.18)' : 'rgba(15,23,42,0.6)',
                  color: selectedReadingIndex === idx ? '#06d6a0' : '#94a3b8',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Reading {r.readingNumber}: {r.title.split('&')[0].split(':')[0].trim()}
              </button>
            ))}
          </div>
        )}

        {/* Reading Cards Display */}
        {hasReadings ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {selectedReadingIndex === 'all'
              ? studyModule.readings!.map((reading) => renderReadingSection(reading, totalReadings))
              : renderReadingSection(studyModule.readings![selectedReadingIndex as number], totalReadings)}
          </div>
        ) : (
          /* Comprehensive Markdown Handbook Body */
          <div
            style={{
              padding: 'clamp(18px, 3vw, 28px)',
              borderRadius: '16px',
              background: lowBandwidthMode ? '#0c1424' : 'linear-gradient(180deg, rgba(15, 23, 42, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)',
              border: '1px solid rgba(56, 189, 248, 0.18)',
              boxShadow: lowBandwidthMode ? 'none' : '0 10px 30px rgba(0,0,0,0.35)',
              color: '#e2e8f0',
              lineHeight: 1.7,
              fontSize: fontSize === 'sm' ? '0.88rem' : fontSize === 'lg' ? '1.05rem' : '0.95rem',
            }}
          >
            {studyModule.markdownBody && renderMarkdownCustom ? (
              <div>{renderMarkdownCustom(sanitizeStudyText(studyModule.markdownBody))}</div>
            ) : (
              <div>
                <h3 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                  {isVernacular
                    ? `Module Overview & Learning Concepts (${dialectInfo.badge})`
                    : languageMode === 'dual'
                    ? `Module Overview & Learning Concepts (Dual View 🇬🇧 & ${dialectInfo.name})`
                    : 'Module Overview & Learning Concepts'}
                </h3>
                <p style={{ margin: '0 0 16px', color: '#cbd5e1' }}>
                  {sanitizeStudyText(
                    isVernacular && activeLocalized?.overview
                      ? activeLocalized.overview
                      : studyModule.overview
                  )}
                </p>

                {/* Dual View Localized Overview Box */}
                {languageMode === 'dual' && activeLocalized?.overview && (
                  <div
                    style={{
                      margin: '12px 0 16px',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      background: 'rgba(6, 214, 160, 0.08)',
                      border: '1px solid rgba(6, 214, 160, 0.28)',
                      color: '#d1fae5',
                      fontSize: '0.88rem',
                      lineHeight: 1.6,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 800, color: '#06d6a0', textTransform: 'uppercase', marginBottom: '6px' }}>
                      <Sparkles size={12} />
                      <span>NKENNEAi {dialectInfo.name} Translation</span>
                    </div>
                    <p style={{ margin: 0 }}>{sanitizeStudyText(activeLocalized.overview)}</p>
                  </div>
                )}
                {studyModule.markdownBody && (
                  <div style={{ whiteSpace: 'pre-line', marginTop: '12px' }}>
                    {sanitizeStudyText(studyModule.markdownBody)}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TECHNICAL SOPS & PRACTICAL EXECUTION CHECKLIST (INTEGRATED) ── */}
        {studyModule.technicalSops && studyModule.technicalSops.length > 0 && (
          <div
            style={{
              borderRadius: '16px',
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(6, 214, 160, 0.25)',
              overflow: 'hidden',
            }}
          >
            <div
              onClick={() => setShowSopSection((prev) => !prev)}
              style={{
                padding: '14px 18px',
                background: 'linear-gradient(90deg, rgba(6, 214, 160, 0.12) 0%, rgba(56, 189, 248, 0.06) 100%)',
                borderBottom: showSopSection ? '1px solid rgba(255,255,255,0.08)' : 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Wrench size={16} style={{ color: '#06d6a0' }} />
                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>
                  {isVernacular
                    ? `Technical Standard Operating Procedures (SOPs) — ${dialectInfo.name} Guide (${studyModule.technicalSops.length} Steps)`
                    : languageMode === 'dual'
                    ? `Technical Standard Operating Procedures (SOPs) — Dual English & ${dialectInfo.name} (${studyModule.technicalSops.length} Steps)`
                    : `Technical Standard Operating Procedures (SOPs) — ${studyModule.technicalSops.length} Steps`}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '0.78rem' }}>
                <span>
                  {Object.values(completedSopSteps).filter(Boolean).length}/{studyModule.technicalSops.length} Completed
                </span>
                {showSopSection ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {showSopSection && (
              <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {studyModule.technicalSops.map((sop, idx) => {
                  const isChecked = !!completedSopSteps[sop.stepNumber]
                  const translatedSop = activeLocalized?.technicalSops?.[idx]
                  const titleToDisplay = isVernacular && translatedSop?.title ? translatedSop.title : sop.title
                  const actionToDisplay = isVernacular && translatedSop?.action ? translatedSop.action : sop.action
                  const cautionToDisplay = isVernacular && translatedSop?.caution ? translatedSop.caution : sop.caution
                  const metricToDisplay = isVernacular && translatedSop?.standardMetric ? translatedSop.standardMetric : sop.standardMetric

                  return (
                    <div
                      key={sop.stepNumber}
                      onClick={() => toggleSopCheck(sop.stepNumber)}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '10px',
                        background: isChecked ? 'rgba(6, 214, 160, 0.08)' : 'rgba(0,0,0,0.25)',
                        border: `1px solid ${isChecked ? 'rgba(6, 214, 160, 0.35)' : 'rgba(255,255,255,0.06)'}`,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '6px',
                          background: isChecked ? '#06d6a0' : 'rgba(255,255,255,0.1)',
                          color: isChecked ? '#042f2e' : '#cbd5e1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: '2px',
                          fontWeight: 800,
                          fontSize: '0.72rem',
                        }}
                      >
                        {isChecked ? <Check size={14} /> : sop.stepNumber}
                      </div>

                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: isChecked ? '#06d6a0' : '#ffffff' }}>
                          {titleToDisplay}
                        </span>
                        <p style={{ margin: 0, fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                          {actionToDisplay}
                        </p>

                        {/* Dual View Localized SOP Pill */}
                        {languageMode === 'dual' && translatedSop && (
                          <div
                            style={{
                              marginTop: '6px',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              background: 'rgba(6, 214, 160, 0.07)',
                              border: '1px solid rgba(6, 214, 160, 0.22)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '2px',
                            }}
                          >
                            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#06d6a0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                              {dialectInfo.prefix} Step Instruction
                            </span>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc' }}>
                              {translatedSop.title}
                            </span>
                            <p style={{ margin: 0, fontSize: '0.8rem', color: '#a7f3d0', lineHeight: 1.45 }}>
                              {translatedSop.action}
                            </p>
                          </div>
                        )}

                        {metricToDisplay && (
                          <span style={{ fontSize: '0.76rem', color: '#38bdf8', fontWeight: 700, marginTop: '2px' }}>
                            Standard Metric: {metricToDisplay}
                          </span>
                        )}

                        {cautionToDisplay && (
                          <div
                            style={{
                              marginTop: '4px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              color: '#fbbf24',
                              fontSize: '0.76rem',
                            }}
                          >
                            <AlertTriangle size={12} style={{ color: '#f59e0b', flexShrink: 0 }} />
                            <span>{cautionToDisplay}</span>
                          </div>
                        )}

                        {languageMode === 'dual' && translatedSop?.caution && translatedSop.caution !== sop.caution && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              color: '#fde68a',
                              fontSize: '0.75rem',
                              fontStyle: 'italic',
                              marginTop: '2px',
                            }}
                          >
                            <span style={{ color: '#f59e0b' }}>⚠️ {dialectInfo.name} Warning:</span>
                            <span>{translatedSop.caution}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ── BAYELSA & NIGER DELTA MARKET SPOTLIGHT ──────────────────── */}
        {studyModule.bayelsaIndustrySpotlight && (
          <div
            style={{
              padding: '16px 20px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(217, 119, 6, 0.04) 100%)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={16} style={{ color: '#fbbf24' }} />
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Bayelsa Market &amp; Local Business Context: {studyModule.bayelsaIndustrySpotlight.locationFocus}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '0.88rem', color: '#fef3c7', lineHeight: 1.6 }}>
              {studyModule.bayelsaIndustrySpotlight.marketInsight}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.82rem', color: '#fde68a' }}>
                <span style={{ color: '#f59e0b', marginTop: '2px' }}>●</span>
                <span><strong>Equipment &amp; Care Standard:</strong> {studyModule.bayelsaIndustrySpotlight.equipmentSourcingTip}</span>
              </div>
            </div>
          </div>
        )}

        {/* ── VOCATIONAL TECHNICAL GLOSSARY (COLLAPSIBLE) ─────────────── */}
        {studyModule.vocabulary && studyModule.vocabulary.length > 0 && (
          <div
            style={{
              borderRadius: '16px',
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1px solid rgba(255,255,255,0.08)',
              overflow: 'hidden',
            }}
          >
            <div
              onClick={() => setShowGlossarySection((prev) => !prev)}
              style={{
                padding: '14px 18px',
                background: 'rgba(15, 23, 42, 0.9)',
                borderBottom: showGlossarySection ? '1px solid rgba(255,255,255,0.08)' : 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={16} style={{ color: '#38bdf8' }} />
                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>
                  Vocational Technical Glossary ({studyModule.vocabulary.length} Terms)
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '0.78rem' }}>
                <span>{showGlossarySection ? 'Hide Terms' : 'Show Terms'}</span>
                {showGlossarySection ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {showGlossarySection && (
              <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid rgba(255,255,255,0.1)',
                  }}
                >
                  <Search size={14} style={{ color: '#94a3b8' }} />
                  <input
                    type="text"
                    value={vocabSearch}
                    onChange={(e) => setVocabSearch(e.target.value)}
                    placeholder="Search terminology or local context..."
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#ffffff',
                      fontSize: '0.84rem',
                      outline: 'none',
                      width: '100%',
                    }}
                  />
                  {vocabSearch && (
                    <button
                      onClick={() => setVocabSearch('')}
                      style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '10px' }}>
                  {filteredVocab.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '12px',
                        borderRadius: '10px',
                        background: 'rgba(0,0,0,0.2)',
                        border: '1px solid rgba(56, 189, 248, 0.15)',
                      }}
                    >
                      <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#38bdf8', display: 'block' }}>
                        {item.term}
                      </span>
                      <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                        {item.definition}
                      </p>
                      {item.localContext && (
                        <span style={{ display: 'block', margin: '4px 0 0', fontSize: '0.74rem', color: '#06d6a0', fontStyle: 'italic' }}>
                          Local context: {item.localContext}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── AUTOMATED CERTIFICATION QUIZ CTA BANNER ─────────────────── */}
        {activeQuiz && (
          <div
            style={{
              marginTop: '10px',
              padding: '20px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(6, 214, 160, 0.15) 0%, rgba(56, 189, 248, 0.12) 100%)',
              border: '1px solid rgba(6, 214, 160, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Award size={28} style={{ color: '#06d6a0', flexShrink: 0 }} />
              <div>
                <span style={{ fontSize: '0.96rem', fontWeight: 900, color: '#ffffff', display: 'block' }}>
                  Week {studyModule.weekNumber} Mastery Certification Quiz
                </span>
                <span style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                  {activeQuiz.questions.length} scenario-based questions • Pass with {activeQuiz.passPercentage}% to unlock badge
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowQuizModal(true)}
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                background: '#06d6a0',
                color: '#042f2e',
                border: 'none',
                fontSize: '0.85rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(6, 214, 160, 0.35)',
              }}
            >
              Start Automated Quiz
            </button>
          </div>
        )}
        {/* ── FOOTER MULTIMEDIA & PRACTICAL WORKBENCH ACTIONS ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            padding: '16px 20px',
            borderRadius: '14px',
            background: 'rgba(15, 23, 42, 0.75)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#94a3b8' }}>
              Week {studyModule.weekNumber} Modules Ready:
            </span>
            <span style={{ fontSize: '0.78rem', color: '#06d6a0', background: 'rgba(6,214,160,0.1)', padding: '3px 8px', borderRadius: '6px' }}>
              ✓ Structured Readings
            </span>
            <span style={{ fontSize: '0.78rem', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '3px 8px', borderRadius: '6px' }}>
              ✓ Technical Blueprints
            </span>
            <span style={{ fontSize: '0.78rem', color: '#fbbf24', background: 'rgba(251,191,36,0.1)', padding: '3px 8px', borderRadius: '6px' }}>
              ✓ SOP Step Checklist
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {onJumpToVideoTimestamp && (
              <button
                type="button"
                onClick={() => onJumpToVideoTimestamp(0)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: 'rgba(6, 214, 160, 0.16)',
                  border: '1px solid rgba(6, 214, 160, 0.4)',
                  color: '#06d6a0',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
              >
                <Video size={14} />
                <span>Watch Video</span>
              </button>
            )}

            {onOpenPractical && (
              <button
                type="button"
                onClick={() => onOpenPractical(studyModule.weekNumber)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: '#06d6a0',
                  border: 'none',
                  color: '#042f2e',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(6, 214, 160, 0.3)',
                  touchAction: 'manipulation',
                }}
              >
                <Wrench size={14} />
                <span>Open Practical Workbench</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Lightbox Image Modal ────────────────────────────────────── */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '920px',
              width: '100%',
              background: '#0f172a',
              borderRadius: '20px',
              border: '1px solid rgba(255,255,255,0.15)',
              overflow: 'hidden',
              boxShadow: '0 25px 60px rgba(0,0,0,0.8)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 20px',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
                background: 'rgba(30, 41, 59, 0.6)',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#ffffff' }}>
                {previewImage.title || 'Technical Blueprint Inspection'}
              </h3>
              <button
                onClick={() => setPreviewImage(null)}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#070b14',
                maxHeight: '65vh',
                overflow: 'auto',
              }}
            >
              <img
                src={previewImage.url}
                alt={previewImage.title || 'Diagram'}
                className="w-full max-w-full h-auto"
                style={{ maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain' }}
              />
            </div>

            {previewImage.caption && (
              <div
                style={{
                  padding: '12px 20px',
                  background: 'rgba(15, 23, 42, 0.95)',
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '0.84rem',
                  color: '#cbd5e1',
                  lineHeight: 1.5,
                }}
              >
                {previewImage.caption}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Automated Certification Quiz Modal ───────────────────────── */}
      {showQuizModal && activeQuiz && (
        <AutomatedQuizModal
          quiz={activeQuiz}
          onClose={() => setShowQuizModal(false)}
          onQuizPassed={(week, score, badge) => {
            console.log(`Passed Week ${week} quiz with ${score}%! Unlocked ${badge}`)
          }}
        />
      )}
    </div>
  )
}
