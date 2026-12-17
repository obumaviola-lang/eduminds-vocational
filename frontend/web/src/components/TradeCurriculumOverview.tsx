import React, { useState } from 'react'
import {
  BookOpen,
  Clock,
  Sparkles,
  ArrowRight,
  Download,
  Wrench,
  ChevronRight,
  Video,
  CheckSquare,
  Compass,
  ArrowLeft,
  Share2,
  Check,
  Lock,
} from 'lucide-react'
import { SectionStatusBadge, type SectionStatus } from './StickyProgressTracker'
import {
  getTrackDirectoryMeta,
  getStructuredTrackSyllabus,
  type VocationalSkill,
  type StructuredTrackData,
  type RoadmapWeek,
} from '../data/vocationalCurricula'
import { getAllStudyModulesForTrack } from '../data/studyModules'
import { exportTrackFullCurriculumPdf } from '../utils/pdfExportUtils'

export interface TradeCurriculumOverviewProps {
  skill: VocationalSkill
  completedWeeks?: number[]
  highestUnlockedWeek?: number
  isFounderPreview?: boolean
  onSelectWeek: (weekNumber: number) => void
  onBackToDirectory: () => void
  onOpenPracticalWorkbench?: (weekNumber: number) => void
}

export const TradeCurriculumOverview: React.FC<TradeCurriculumOverviewProps> = ({
  skill,
  completedWeeks = [],
  highestUnlockedWeek,
  isFounderPreview = false,
  onSelectWeek,
  onBackToDirectory,
  onOpenPracticalWorkbench,
}) => {
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [expandedWeek, setExpandedWeek] = useState<number | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  const meta = getTrackDirectoryMeta(skill.title)
  const IconComp = meta.icon

  // Retrieve structured 8-week syllabus data
  const syllabus: StructuredTrackData = getStructuredTrackSyllabus(meta.slug, skill.id, skill.title)
  const studyModules = getAllStudyModulesForTrack(meta.slug)

  const totalWeeks = 8
  const completedCount = completedWeeks.length
  const progressPercent = Math.round((completedCount / totalWeeks) * 100)

  // Find next uncompleted week or default to week 1
  const nextWeekToResume = Math.min(
    totalWeeks,
    Math.max(1, (completedWeeks.length > 0 ? Math.max(...completedWeeks) + 1 : 1))
  )

  const handleTriggerSelectWeek = (
    e: React.MouseEvent | React.TouchEvent | React.KeyboardEvent,
    weekNum: number
  ) => {
    e.stopPropagation()
    onSelectWeek(weekNum)
  }

  const handleTriggerPractical = (
    e: React.MouseEvent | React.TouchEvent,
    weekNum: number
  ) => {
    e.stopPropagation()
    if ('cancelable' in e && (e as unknown as TouchEvent).cancelable) {
      e.preventDefault()
    }
    if (onOpenPracticalWorkbench) {
      onOpenPracticalWorkbench(weekNum)
    }
  }

  const handleTriggerToggleExpand = (
    e: React.MouseEvent | React.TouchEvent,
    weekNum: number
  ) => {
    e.stopPropagation()
    if ('cancelable' in e && (e as unknown as TouchEvent).cancelable) {
      e.preventDefault()
    }
    setExpandedWeek((prev) => (prev === weekNum ? null : weekNum))
  }

  const handleDownloadFullPdf = (e?: React.MouseEvent | React.TouchEvent) => {
    if (e) {
      e.stopPropagation()
      if ('cancelable' in e && (e as unknown as TouchEvent).cancelable) {
        e.preventDefault()
      }
    }
    setDownloadingPdf(true)
    try {
      if (studyModules && studyModules.length > 0) {
        exportTrackFullCurriculumPdf(`${skill.title} 8-Week Master Curriculum`, studyModules)
      } else {
        alert('Compiling curriculum handbook...')
      }
    } finally {
      setTimeout(() => setDownloadingPdf(false), 800)
    }
  }

  const handleShare = (e?: React.MouseEvent | React.TouchEvent) => {
    if (e) {
      e.stopPropagation()
      if ('cancelable' in e && (e as unknown as TouchEvent).cancelable) {
        e.preventDefault()
      }
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    }
  }

  const handleBackToDirectory = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation()
    if ('cancelable' in e && (e as unknown as TouchEvent).cancelable) {
      e.preventDefault()
    }
    onBackToDirectory()
  }

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '24px 20px 80px',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ── TOP NAV BAR ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={handleBackToDirectory}
          onTouchEnd={handleBackToDirectory}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            color: '#cbd5e1',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.18s ease',
            touchAction: 'manipulation',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'
            e.currentTarget.style.color = '#ffffff'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'
            e.currentTarget.style.color = '#cbd5e1'
          }}
        >
          <ArrowLeft size={16} />
          <span>All Trade Tracks</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={handleShare}
            onTouchEnd={handleShare}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#94a3b8',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              touchAction: 'manipulation',
            }}
          >
            {copiedLink ? <Check size={14} style={{ color: '#06d6a0' }} /> : <Share2 size={14} />}
            <span>{copiedLink ? 'Link Copied!' : 'Share Track'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadFullPdf}
            onTouchEnd={handleDownloadFullPdf}
            disabled={downloadingPdf}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '12px',
              background: 'rgba(6, 214, 160, 0.12)',
              border: '1px solid rgba(6, 214, 160, 0.35)',
              color: '#06d6a0',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: downloadingPdf ? 'wait' : 'pointer',
              touchAction: 'manipulation',
            }}
          >
            <Download size={14} />
            <span>{downloadingPdf ? 'Exporting PDF...' : 'Full 8-Week PDF Handbook'}</span>
          </button>
        </div>
      </div>

      {/* ── HERO BANNER ── */}
      <header
        style={{
          borderRadius: '24px',
          padding: 'clamp(18px, 4vw, 32px) clamp(16px, 3.5vw, 28px)',
          background: `linear-gradient(135deg, rgba(8, 17, 26, 0.95) 0%, rgba(15, 23, 42, 0.9) 100%), ${meta.gradient}`,
          border: `1px solid ${meta.borderColor}`,
          boxShadow: `0 20px 50px -20px ${meta.accentColor}33, 0 10px 30px rgba(0, 0, 0, 0.6)`,
          marginBottom: '32px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-50px',
            right: '-50px',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            background: `${meta.accentColor}18`,
            filter: 'blur(50px)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', position: 'relative', zIndex: 1 }}>
          {/* Top Row Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                padding: '4px 12px',
                borderRadius: '20px',
                background: `${meta.accentColor}22`,
                color: meta.accentColor,
                border: `1px solid ${meta.accentColor}44`,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Sparkles size={13} />
              {skill.category} Track
            </span>

            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '4px 12px',
                borderRadius: '20px',
                background: 'rgba(56, 189, 248, 0.12)',
                color: '#38bdf8',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Clock size={13} />
              8-Week Modular Curriculum
            </span>

            {skill.bayelsa_focus && (
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: '20px',
                  background: 'rgba(251, 191, 36, 0.12)',
                  color: '#fbbf24',
                  border: '1px solid rgba(251, 191, 36, 0.25)',
                }}
              >
                🇳🇬 Bayelsa Market Calibrated
              </span>
            )}
          </div>

          {/* Main Title & Description */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px', flexWrap: 'wrap' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '18px',
                background: 'rgba(8, 17, 26, 0.85)',
                border: `1.5px solid ${meta.accentColor}88`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: meta.accentColor,
                flexShrink: 0,
                boxShadow: `0 8px 24px ${meta.accentColor}33`,
              }}
            >
              <IconComp size={32} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <h1
                style={{
                  margin: '0 0 10px',
                  fontSize: 'clamp(1.5rem, 3.5vw, 2.4rem)',
                  fontWeight: 900,
                  color: '#ffffff',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.2,
                }}
              >
                {skill.title}
              </h1>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.98rem',
                  color: '#cbd5e1',
                  lineHeight: 1.6,
                  maxWidth: '850px',
                }}
              >
                {meta.description}
              </p>
            </div>
          </div>

          {/* Progress & Quick Action CTA Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 20px',
              borderRadius: '16px',
              background: 'rgba(0, 0, 0, 0.35)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: 'min(100%, 240px)' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#cbd5e1' }}>
                    Curriculum Progress
                  </span>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: meta.accentColor }}>
                    {completedCount} of {totalWeeks} Weeks ({progressPercent}%)
                  </span>
                </div>
                <div
                  style={{
                    height: '8px',
                    borderRadius: '4px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${progressPercent}%`,
                      background: `linear-gradient(90deg, ${meta.accentColor}, #06d6a0)`,
                      borderRadius: '4px',
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                onClick={(e) => handleTriggerSelectWeek(e, nextWeekToResume)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 24px',
                  borderRadius: '14px',
                  background: `linear-gradient(135deg, ${meta.accentColor} 0%, #06d6a0 100%)`,
                  color: '#060d13',
                  fontSize: '0.92rem',
                  fontWeight: 900,
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: `0 6px 20px ${meta.accentColor}44`,
                  transition: 'transform 0.18s ease',
                  touchAction: 'manipulation',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <span>{completedCount === 0 ? 'Start Week 1' : `Resume Week ${nextWeekToResume}`}</span>
                <ArrowRight size={16} />
              </button>

              {onOpenPracticalWorkbench && (
                <button
                  type="button"
                  onClick={(e) => handleTriggerPractical(e, nextWeekToResume)}
                  onTouchEnd={(e) => handleTriggerPractical(e, nextWeekToResume)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 18px',
                    borderRadius: '14px',
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#f8fafc',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    touchAction: 'manipulation',
                  }}
                >
                  <Wrench size={16} style={{ color: '#38bdf8' }} />
                  <span>Practical Workbench</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── 8-WEEK SYLLABUS ROADMAP ── */}
      <section style={{ marginBottom: '40px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '18px',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div>
            <h2
              style={{
                margin: '0 0 4px',
                fontSize: '1.4rem',
                fontWeight: 800,
                color: '#ffffff',
                letterSpacing: '-0.01em',
              }}
            >
              8-Week Technical Roadmap &amp; Practical Modules
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#94a3b8' }}>
              Select any week to launch interactive study readings, video players, diagrams, and AI-graded practical projects.
            </p>
          </div>

          <span
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              background: 'rgba(34, 211, 238, 0.12)',
              border: '1px solid rgba(34, 211, 238, 0.3)',
              color: '#22d3ee',
              fontSize: '0.8rem',
              fontWeight: 800,
            }}
          >
            {totalWeeks} Accredited Modules
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {Array.from({ length: totalWeeks }, (_, idx) => {
            const weekNum = idx + 1
            const isCompleted = completedWeeks.includes(weekNum)
            const weekData = syllabus.roadmap.weeks.find((w: RoadmapWeek) => w.week === weekNum)
            const studyModule = studyModules.find((m) => m.weekNumber === weekNum)

            const weekTitle =
              studyModule?.title ||
              weekData?.title ||
              `Week ${weekNum} Core Competencies`

            const weekSubtitle =
              studyModule?.subtitle ||
              studyModule?.overview ||
              (weekData?.objectives && weekData.objectives[0]) ||
              'Standard practical operating procedures and technical masterclass.'

            const objectives =
              studyModule?.keyTakeaways ||
              weekData?.objectives ||
              ['Master standard operating procedures', 'Execute practical workshop tasks', 'Comply with quality standards']

            const sops = studyModule?.technicalSops || []
            const isExpanded = expandedWeek === weekNum
            const effectiveUnlockedMax =
              highestUnlockedWeek ??
              Math.max(1, completedWeeks.length > 0 ? Math.max(...completedWeeks) + 1 : 1)
            const isLocked = !isFounderPreview && weekNum > effectiveUnlockedMax
            const weekStatus: SectionStatus = isCompleted
              ? 'completed'
              : isLocked
              ? 'locked'
              : 'in_progress'

            return (
              <div
                key={weekNum}
                style={{
                  borderRadius: '18px',
                  background: isLocked
                    ? 'rgba(15, 23, 42, 0.42)'
                    : isCompleted
                    ? 'rgba(6, 214, 160, 0.04)'
                    : 'rgba(15, 23, 42, 0.65)',
                  border: isCompleted
                    ? '1px solid rgba(6, 214, 160, 0.35)'
                    : isLocked
                    ? '1px dashed rgba(148, 163, 184, 0.25)'
                    : '1px solid rgba(251, 191, 36, 0.3)',
                  boxShadow: isLocked ? 'none' : '0 4px 20px rgba(0, 0, 0, 0.25)',
                  overflow: 'hidden',
                  transition: 'all 0.2s ease',
                  opacity: isLocked ? 0.68 : 1,
                }}
              >
                {/* Week Header Row */}
                <div
                  onClick={(e) => {
                    if (!isLocked) handleTriggerSelectWeek(e, weekNum)
                  }}
                  role="button"
                  tabIndex={isLocked ? -1 : 0}
                  aria-disabled={isLocked}
                  onKeyDown={(e) => {
                    if (!isLocked && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault()
                      handleTriggerSelectWeek(e, weekNum)
                    }
                  }}
                  style={{
                    padding: 'clamp(14px, 3vw, 22px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    cursor: isLocked ? 'not-allowed' : 'pointer',
                    flexWrap: 'wrap',
                    touchAction: 'manipulation',
                  }}
                  onMouseEnter={(e) => {
                    if (!isLocked) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flex: 1, minWidth: 0 }}>
                    {/* Week Number Circle */}
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '14px',
                        background: isLocked
                          ? 'rgba(148, 163, 184, 0.14)'
                          : isCompleted
                          ? 'rgba(6, 214, 160, 0.2)'
                          : `${meta.accentColor}18`,
                        border: `1.5px solid ${
                          isLocked ? '#64748b' : isCompleted ? '#06d6a0' : meta.accentColor
                        }`,
                        color: isLocked ? '#94a3b8' : isCompleted ? '#06d6a0' : meta.accentColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.95rem',
                        fontWeight: 900,
                        flexShrink: 0,
                      }}
                    >
                      {isCompleted ? <Check size={20} strokeWidth={3} /> : isLocked ? <Lock size={18} /> : `W${weekNum}`}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                            color: isLocked ? '#94a3b8' : isCompleted ? '#06d6a0' : '#38bdf8',
                          }}
                        >
                          Week {weekNum} of 8
                        </span>

                        <SectionStatusBadge status={weekStatus} compact />
                      </div>

                      <h3
                        style={{
                          margin: '0 0 4px',
                          fontSize: '1.08rem',
                          fontWeight: 800,
                          color: '#ffffff',
                          letterSpacing: '-0.01em',
                        }}
                      >
                        {weekTitle}
                      </h3>

                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.84rem',
                          color: '#94a3b8',
                          lineHeight: 1.5,
                        }}
                      >
                        {weekSubtitle}
                      </p>
                    </div>
                  </div>

                  {/* Feature Badges & Enter Lesson CTA */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {/* Media tags */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span
                        title="Theory Text Reading Included"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          background: 'rgba(56, 189, 248, 0.1)',
                          color: '#38bdf8',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}
                      >
                        <BookOpen size={12} />
                        <span>Text</span>
                      </span>

                      <span
                        title="Video Demonstration Included"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          background: 'rgba(6, 214, 160, 0.1)',
                          color: '#06d6a0',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}
                      >
                        <Video size={12} />
                        <span>Video</span>
                      </span>

                      <span
                        title="SOP Checklist Included"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          background: 'rgba(251, 191, 36, 0.1)',
                          color: '#fbbf24',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}
                      >
                        <CheckSquare size={12} />
                        <span>SOP</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={(e) => {
                        if (!isLocked) handleTriggerSelectWeek(e, weekNum)
                      }}
                      title={
                        isLocked
                          ? `Complete Week ${weekNum - 1} (100%) to unlock Week ${weekNum}`
                          : `Enter Week ${weekNum} Lesson`
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 16px',
                        borderRadius: '10px',
                        background: isLocked
                          ? 'rgba(148, 163, 184, 0.12)'
                          : 'rgba(34, 211, 238, 0.14)',
                        border: isLocked
                          ? '1px solid rgba(148, 163, 184, 0.3)'
                          : '1px solid rgba(34, 211, 238, 0.35)',
                        color: isLocked ? '#94a3b8' : '#22d3ee',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        cursor: isLocked ? 'not-allowed' : 'pointer',
                        whiteSpace: 'nowrap',
                        touchAction: 'manipulation',
                      }}
                    >
                      {isLocked ? (
                        <>
                          <Lock size={13} />
                          <span>Locked</span>
                        </>
                      ) : (
                        <>
                          <span>Enter Lesson</span>
                          <ChevronRight size={14} />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Quick Objectives Preview Accordion Footer */}
                <div
                  style={{
                    padding: '10px 22px',
                    background: 'rgba(0, 0, 0, 0.25)',
                    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.76rem',
                    color: '#94a3b8',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, color: '#cbd5e1' }}>
                      Key Focus: {objectives[0] || 'Standard Operating Procedures'}
                    </span>
                    {sops.length > 0 && (
                      <span style={{ color: '#06d6a0' }}>
                        • {sops.length} Calibrated SOP Steps
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleTriggerToggleExpand(e, weekNum)}
                    onTouchEnd={(e) => handleTriggerToggleExpand(e, weekNum)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#38bdf8',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      touchAction: 'manipulation',
                    }}
                  >
                    {isExpanded ? 'Hide Details' : 'Preview Syllabus'}
                  </button>
                </div>

                {/* Expanded Syllabus Breakdown */}
                {isExpanded && (
                  <div
                    style={{
                      padding: '18px 22px',
                      background: 'rgba(0, 0, 0, 0.4)',
                      borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
                      <div>
                        <div style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', marginBottom: '8px' }}>
                          Core Learning Objectives
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '18px', color: '#cbd5e1', fontSize: '0.82rem', lineHeight: 1.6 }}>
                          {objectives.map((obj: string, oIdx: number) => (
                            <li key={oIdx}>{obj}</li>
                          ))}
                        </ul>
                      </div>

                      {sops.length > 0 && (
                        <div>
                          <div style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#06d6a0', marginBottom: '8px' }}>
                            Step-by-Step SOP Procedures
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {sops.slice(0, 3).map((sop, sIdx) => (
                              <div key={sIdx} style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                                <strong style={{ color: '#06d6a0' }}>Step {sop.stepNumber}:</strong> {sop.title}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        onClick={(e) => handleTriggerSelectWeek(e, weekNum)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          background: '#06d6a0',
                          color: '#060d13',
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          border: 'none',
                          cursor: 'pointer',
                          touchAction: 'manipulation',
                        }}
                      >
                        Launch Week {weekNum} Classroom →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* ── BAYELSA INDUSTRY & MARKET SPOTLIGHT ── */}
      {syllabus.curriculum.bayelsa_section && (
        <section
          style={{
            padding: 'clamp(16px, 3.5vw, 24px) clamp(16px, 3.5vw, 28px)',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.08) 0%, rgba(245, 158, 11, 0.03) 100%)',
            border: '1px solid rgba(251, 191, 36, 0.25)',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.3)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <Compass size={20} style={{ color: '#fbbf24' }} />
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#fbbf24' }}>
              {syllabus.curriculum.bayelsa_section.headline}
            </h3>
          </div>

          <p style={{ margin: '0 0 16px', fontSize: '0.9rem', color: '#e2e8f0', lineHeight: 1.6 }}>
            {syllabus.curriculum.bayelsa_section.description}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '12px' }}>
            {syllabus.curriculum.bayelsa_section.workshops.map((w: { name: string; type: string; location: string }, wIdx: number) => (
              <div
                key={wIdx}
                style={{
                  padding: '12px 16px',
                  borderRadius: '12px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#f8fafc' }}>{w.name}</div>
                <div style={{ fontSize: '0.74rem', color: '#fbbf24', marginTop: '2px' }}>{w.type}</div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>📍 {w.location}</div>
              </div>
            ))}
          </div>

          {syllabus.curriculum.bayelsa_section.tip && (
            <div
              style={{
                marginTop: '16px',
                padding: '12px 16px',
                borderRadius: '10px',
                background: 'rgba(251, 191, 36, 0.1)',
                borderLeft: '4px solid #fbbf24',
                fontSize: '0.84rem',
                color: '#fef3c7',
                lineHeight: 1.5,
              }}
            >
              <strong>💡 Field Enterprise Tip:</strong> {syllabus.curriculum.bayelsa_section.tip}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default TradeCurriculumOverview
