/**
 * StickyProgressTracker.tsx
 *
 * Reusable, high-contrast Sticky Progress Tracker, Section Status Badges,
 * and Anti-Skip Countdown Completion Button for all EduMinds Vocational tracks.
 */

import React, { useEffect, useState } from 'react'
import { Check, Clock, Crown, Lock, Sparkles } from 'lucide-react'
import { MIN_SECTION_READ_SECONDS } from '../config/progressConfig'

export type SectionStatus = 'completed' | 'in_progress' | 'locked'

export interface TrackedSectionItem {
  id: string
  label: string
  shortLabel: string
  domId: string
  status: SectionStatus
  type: 'reading' | 'video' | 'quiz' | 'module'
}

interface SectionStatusBadgeProps {
  status: SectionStatus
  compact?: boolean
}

export const SectionStatusBadge: React.FC<SectionStatusBadgeProps> = ({ status, compact = false }) => {
  if (status === 'completed') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: compact ? '3px 8px' : '5px 11px',
          borderRadius: '999px',
          background: 'rgba(34, 197, 94, 0.18)',
          border: '1px solid rgba(74, 222, 128, 0.55)',
          color: '#4ade80',
          fontSize: compact ? '0.68rem' : '0.74rem',
          fontWeight: 800,
          letterSpacing: '0.02em',
          whiteSpace: 'nowrap',
        }}
      >
        <Check size={compact ? 11 : 13} strokeWidth={3.2} />
        <span>Completed ✓</span>
      </span>
    )
  }

  if (status === 'in_progress') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: compact ? '3px 8px' : '5px 11px',
          borderRadius: '999px',
          background: 'rgba(245, 158, 11, 0.2)',
          border: '1px solid rgba(251, 191, 36, 0.6)',
          color: '#fbbf24',
          fontSize: compact ? '0.68rem' : '0.74rem',
          fontWeight: 800,
          letterSpacing: '0.02em',
          whiteSpace: 'nowrap',
        }}
      >
        <Clock size={compact ? 11 : 12} />
        <span>In Progress</span>
      </span>
    )
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: compact ? '3px 8px' : '5px 11px',
        borderRadius: '999px',
        background: 'rgba(148, 163, 184, 0.14)',
        border: '1px solid rgba(148, 163, 184, 0.35)',
        color: '#94a3b8',
        fontSize: compact ? '0.68rem' : '0.74rem',
        fontWeight: 800,
        letterSpacing: '0.02em',
        whiteSpace: 'nowrap',
      }}
    >
      <Lock size={compact ? 10 : 12} />
      <span>Locked 🔒</span>
    </span>
  )
}

interface StickyProgressTrackerProps {
  trackTitle: string
  weekNumber: number
  totalWeeks: number
  completedWeeksCount: number
  completedSectionsCount: number
  totalSectionsCount: number
  sections: TrackedSectionItem[]
  isFounderPreview: boolean
  onSelectSection: (section: TrackedSectionItem) => void
  topOffsetPx?: number
}

export const StickyProgressTracker: React.FC<StickyProgressTrackerProps> = ({
  trackTitle,
  weekNumber,
  totalWeeks,
  completedWeeksCount,
  completedSectionsCount,
  totalSectionsCount,
  sections,
  isFounderPreview,
  onSelectSection,
  topOffsetPx = 52,
}) => {
  const safeTotal = Math.max(1, totalSectionsCount)
  const clampedDone = Math.min(safeTotal, Math.max(0, completedSectionsCount))
  const weekPercent = Math.round((clampedDone / safeTotal) * 100)
  const isWeekComplete = weekPercent >= 100

  const barGradient = isWeekComplete
    ? 'linear-gradient(90deg, #16a34a 0%, #22c55e 50%, #4ade80 100%)'
    : 'linear-gradient(90deg, #d97706 0%, #f59e0b 55%, #fbbf24 100%)'

  const barGlow = isWeekComplete
    ? '0 0 18px rgba(34, 197, 94, 0.5)'
    : '0 0 18px rgba(245, 158, 11, 0.45)'

  return (
    <div
      role="region"
      aria-label={`Week ${weekNumber} Progress Tracker`}
      style={{
        position: 'sticky',
        top: `${topOffsetPx}px`,
        zIndex: 28,
        background: 'linear-gradient(180deg, rgba(9, 17, 27, 0.98) 0%, rgba(12, 22, 34, 0.97) 100%)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderBottom: isWeekComplete
          ? '2px solid rgba(34, 197, 94, 0.45)'
          : '2px solid rgba(245, 158, 11, 0.4)',
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.55)',
        padding: '12px 18px',
      }}
    >
      <div
        style={{
          maxWidth: '1080px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        {/* Top Row: Bold Week Progress + Overall Track Progress */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.96rem',
                fontWeight: 900,
                color: '#ffffff',
                letterSpacing: '-0.01em',
              }}
            >
              Week {weekNumber} Progress:{' '}
              <span style={{ color: isWeekComplete ? '#4ade80' : '#fbbf24' }}>
                {weekPercent}% Complete
              </span>
            </span>
            <span
              style={{
                padding: '3px 10px',
                borderRadius: '999px',
                background: isWeekComplete ? 'rgba(34,197,94,0.18)' : 'rgba(245,158,11,0.18)',
                border: `1px solid ${isWeekComplete ? 'rgba(74,222,128,0.45)' : 'rgba(251,191,36,0.45)'}`,
                color: isWeekComplete ? '#86efac' : '#fde68a',
                fontSize: '0.76rem',
                fontWeight: 800,
              }}
            >
              ({clampedDone} of {safeTotal} {safeTotal === 1 ? 'section' : 'sections'})
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.76rem',
                fontWeight: 800,
                color: '#e2e8f0',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                padding: '4px 10px',
                borderRadius: '8px',
              }}
            >
              {trackTitle}: Week {weekNumber} of {totalWeeks} · {completedWeeksCount}/{totalWeeks} Weeks Done
            </span>

            {isFounderPreview ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: '#fbbf24',
                  background: 'rgba(245, 158, 11, 0.16)',
                  border: '1px solid rgba(251, 191, 36, 0.45)',
                  padding: '4px 9px',
                  borderRadius: '8px',
                }}
                title="Founder/Admin View can preview all weeks and sections without sequential blocks"
              >
                <Crown size={12} />
                <span>Founder Preview</span>
              </span>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: '#38bdf8',
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  padding: '4px 9px',
                  borderRadius: '8px',
                }}
              >
                <Lock size={11} />
                <span>Sequential Path</span>
              </span>
            )}
          </div>
        </div>

        {/* High-Contrast Progress Track */}
        <div
          role="progressbar"
          aria-valuenow={weekPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{
            width: '100%',
            height: '12px',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${Math.max(weekPercent, weekPercent > 0 ? 4 : 0)}%`,
              height: '100%',
              borderRadius: '999px',
              background: barGradient,
              boxShadow: weekPercent > 0 ? barGlow : 'none',
              transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </div>

        {/* Compact Section Pills Row */}
        {sections.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              overflowX: 'auto',
              paddingBottom: '2px',
            }}
          >
            {sections.map((sec, idx) => {
              const isLocked = sec.status === 'locked' && !isFounderPreview
              const isDone = sec.status === 'completed'
              const isCurrent = sec.status === 'in_progress'

              return (
                <button
                  key={sec.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) onSelectSection(sec)
                  }}
                  title={
                    isLocked
                      ? `Locked: Complete "${sections[idx - 1]?.label || 'previous section'}" first`
                      : sec.label
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 10px',
                    borderRadius: '9px',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    cursor: isLocked ? 'not-allowed' : 'pointer',
                    opacity: isLocked ? 0.55 : 1,
                    transition: 'all 0.15s ease',
                    border: isDone
                      ? '1px solid rgba(74, 222, 128, 0.45)'
                      : isCurrent
                      ? '1px solid rgba(251, 191, 36, 0.65)'
                      : '1px solid rgba(148, 163, 184, 0.25)',
                    background: isDone
                      ? 'rgba(34, 197, 94, 0.15)'
                      : isCurrent
                      ? 'rgba(245, 158, 11, 0.2)'
                      : 'rgba(148, 163, 184, 0.08)',
                    color: isDone ? '#4ade80' : isCurrent ? '#fde68a' : '#94a3b8',
                  }}
                >
                  {isDone ? (
                    <Check size={12} strokeWidth={3.2} />
                  ) : isLocked ? (
                    <Lock size={11} />
                  ) : (
                    <Sparkles size={11} />
                  )}
                  <span>{sec.shortLabel}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

interface SectionCountdownButtonProps {
  sectionKey: string
  isCompleted: boolean
  isLocked: boolean
  isFounderPreview: boolean
  minSeconds?: number
  overrideUnlocked?: boolean
  overrideReason?: string
  buttonLabel?: string
  completedLabel?: string
  onComplete: (elapsedSeconds: number) => void
}

/**
 * Anti-Skip Guardrail Completion Button:
 * Keeps "Mark Section Complete" disabled with a countdown (e.g. "Read for 30s to unlock")
 * until the student spends `MIN_SECTION_READ_SECONDS` active visible seconds on the section
 * OR reaches `overrideUnlocked` (such as >= 80% video playback or Founder Preview mode).
 */
export const SectionCountdownButton: React.FC<SectionCountdownButtonProps> = ({
  sectionKey,
  isCompleted,
  isLocked,
  isFounderPreview,
  minSeconds = MIN_SECTION_READ_SECONDS,
  overrideUnlocked = false,
  overrideReason,
  buttonLabel = 'Mark Section Complete',
  completedLabel = 'Completed ✓',
  onComplete,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)

  // Reset timer when section changes
  useEffect(() => {
    setElapsedSeconds(0)
  }, [sectionKey])

  // Tick only while section is active, unlocked, not completed, and tab is visible
  useEffect(() => {
    if (isCompleted || isLocked || isFounderPreview || overrideUnlocked) return
    if (elapsedSeconds >= minSeconds) return

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setElapsedSeconds((prev) => prev + 1)
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isCompleted, isLocked, isFounderPreview, overrideUnlocked, elapsedSeconds, minSeconds])

  const remaining = Math.max(0, minSeconds - elapsedSeconds)
  const canClick =
    !isLocked && (isCompleted || isFounderPreview || overrideUnlocked || remaining === 0)

  if (isCompleted) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          padding: '10px 18px',
          borderRadius: '11px',
          background: 'rgba(34, 197, 94, 0.18)',
          border: '1px solid rgba(74, 222, 128, 0.5)',
          color: '#4ade80',
          fontSize: '0.84rem',
          fontWeight: 900,
        }}
      >
        <Check size={16} strokeWidth={3.2} />
        <span>{completedLabel}</span>
      </span>
    )
  }

  if (isLocked && !isFounderPreview) {
    return (
      <button
        type="button"
        disabled
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          padding: '10px 18px',
          borderRadius: '11px',
          background: 'rgba(148, 163, 184, 0.12)',
          border: '1px solid rgba(148, 163, 184, 0.3)',
          color: '#94a3b8',
          fontSize: '0.82rem',
          fontWeight: 800,
          cursor: 'not-allowed',
        }}
      >
        <Lock size={14} />
        <span>Locked — Complete previous section first</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      disabled={!canClick}
      onClick={() => {
        if (canClick) onComplete(elapsedSeconds)
      }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '10px 20px',
        borderRadius: '11px',
        border: canClick
          ? 'none'
          : '1px solid rgba(251, 191, 36, 0.45)',
        background: canClick
          ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
          : 'rgba(245, 158, 11, 0.14)',
        color: canClick ? '#052e16' : '#fde68a',
        fontSize: '0.85rem',
        fontWeight: 900,
        cursor: canClick ? 'pointer' : 'not-allowed',
        boxShadow: canClick ? '0 4px 18px rgba(34, 197, 94, 0.35)' : 'none',
        transition: 'all 0.2s ease',
      }}
      title={
        canClick
          ? overrideReason || 'Click to mark this section complete and unlock the next section'
          : `Spend ${remaining}s reading this section to unlock completion`
      }
    >
      {canClick ? (
        <>
          <Check size={16} strokeWidth={3.2} />
          <span>{buttonLabel}</span>
        </>
      ) : (
        <>
          <Clock size={15} />
          <span>Read for {remaining}s to unlock</span>
        </>
      )}
    </button>
  )
}
