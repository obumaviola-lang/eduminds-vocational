/**
 * LocalizedLessonToggle.tsx
 *
 * Comprehensive Multi-Language & Vernacular Localization Selector for EduMinds Vocational lessons.
 * Integrates NKENNEAi translation capabilities for Nigerian Pidgin (Naijá), Yorùbá, Hausa, and Igbo
 * alongside Standard English and Dual View mode.
 */

import React, { useState } from 'react'
import { Sparkles, Globe2, Loader2, ChevronDown } from 'lucide-react'

export type LessonLanguageMode = 'en' | 'pcm' | 'yo' | 'ha' | 'ig' | 'dual'

export interface LanguageOption {
  code: LessonLanguageMode
  label: string
  shortLabel: string
  nativeName: string
  flag: string
  color: string
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', shortLabel: 'EN', nativeName: 'Standard English', flag: '🇬🇧', color: '#38bdf8' },
  { code: 'pcm', label: 'Naijá', shortLabel: 'PCM', nativeName: 'Nigerian Pidgin', flag: '🇳🇬', color: '#06d6a0' },
  { code: 'yo', label: 'Yorùbá', shortLabel: 'YO', nativeName: 'Èdè Yorùbá', flag: '🇳🇬', color: '#f59e0b' },
  { code: 'ha', label: 'Hausa', shortLabel: 'HA', nativeName: 'Harshen Hausa', flag: '🇳🇬', color: '#10b981' },
  { code: 'ig', label: 'Igbo', shortLabel: 'IG', nativeName: 'Asụsụ Igbo', flag: '🇳🇬', color: '#ec4899' },
  { code: 'dual', label: 'Dual View', shortLabel: 'Dual', nativeName: 'English + Vernacular', flag: '🔀', color: '#c084fc' },
]

export interface LocalizedLessonToggleProps {
  id?: string
  currentLanguage: LessonLanguageMode
  onLanguageChange: (mode: LessonLanguageMode) => void
  isLoading?: boolean
  compact?: boolean
  className?: string
  style?: React.CSSProperties
  // Optional context props
  courseId?: string | number
  weekNumber?: number
  currentText?: string
  onTranslate?: (text: string, lang: LessonLanguageMode) => Promise<string | void>
}

export const LocalizedLessonToggle: React.FC<LocalizedLessonToggleProps> = ({
  id = 'localized-lesson-toggle',
  currentLanguage = 'en',
  onLanguageChange,
  isLoading = false,
  compact = false,
  className = '',
  style = {},
}) => {
  const [showDropdown, setShowDropdown] = useState<boolean>(false)

  const activeOption =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) || SUPPORTED_LANGUAGES[0]

  const handleSelectLanguage = (lang: LessonLanguageMode) => {
    setShowDropdown(false)
    if (lang !== currentLanguage) {
      onLanguageChange(lang)
    }
  }

  return (
    <div
      id={id}
      data-testid={id}
      className={`relative inline-flex items-center gap-1.5 p-1 rounded-xl shadow-lg transition-all ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '3px 6px',
        borderRadius: '10px',
        background: 'rgba(10, 18, 30, 0.85)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)',
        zIndex: 20,
        ...style,
      }}
      role="region"
      aria-label="Vocational Lesson Language Localization Selector"
    >
      {/* Main Trigger / Indicator Button */}
      <button
        id={`${id}-trigger`}
        data-testid="btn-language-translator"
        type="button"
        onClick={() => setShowDropdown((p) => !p)}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px 9px',
          borderRadius: '7px',
          border: `1px solid ${activeOption.color}55`,
          background: `${activeOption.color}1c`,
          color: activeOption.color,
          fontSize: '0.74rem',
          fontWeight: 800,
          cursor: 'pointer',
          userSelect: 'none',
          transition: 'all 0.15s ease',
        }}
        title={`Current: ${activeOption.nativeName} (${activeOption.label}) — Click to change language`}
        aria-label={`Language selector: ${activeOption.label}`}
      >
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isLoading ? (
            <Loader2 style={{ width: 13, height: 13, color: activeOption.color, animation: 'spin 1s linear infinite' }} />
          ) : (
            <>
              <Globe2 style={{ width: 13, height: 13, color: activeOption.color }} />
              <span
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  background: activeOption.color,
                }}
              />
            </>
          )}
        </div>

        <span style={{ fontSize: '12px', lineHeight: 1 }}>{activeOption.flag}</span>

        <span style={{ fontWeight: 800, letterSpacing: '0.01em' }}>
          {isLoading ? 'Translating...' : activeOption.label}
        </span>

        <ChevronDown
          size={12}
          style={{
            transform: showDropdown ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.15s ease',
            color: activeOption.color,
          }}
        />
      </button>

      {/* Inline Quick Selector Pills for Top Languages */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isSelected = currentLanguage === lang.code
          return (
            <button
              key={lang.code}
              id={`btn-lang-${lang.code}`}
              data-testid={`btn-lang-${lang.code}`}
              type="button"
              onClick={() => handleSelectLanguage(lang.code)}
              disabled={isLoading && isSelected}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                padding: '3px 7px',
                borderRadius: '6px',
                fontSize: '0.71rem',
                fontWeight: 700,
                cursor: isSelected ? 'default' : 'pointer',
                transition: 'all 0.15s ease',
                background: isSelected ? `${lang.color}28` : 'transparent',
                color: isSelected ? lang.color : 'rgba(203, 213, 225, 0.75)',
                border: isSelected ? `1px solid ${lang.color}66` : '1px solid transparent',
              }}
              title={`Switch to ${lang.nativeName} (${lang.label})`}
            >
              <span style={{ fontSize: '11px', lineHeight: 1 }}>{lang.flag}</span>
              <span>{compact ? lang.shortLabel : lang.label}</span>
              {isSelected && !isLoading && lang.code !== 'en' && (
                <Sparkles style={{ width: 10, height: 10, color: lang.color }} />
              )}
            </button>
          )
        })}
      </div>

      {/* Expanded Modal / Dropdown Menu for Detailed Dialect Selection */}
      {showDropdown && (
        <div
          id={`${id}-dropdown`}
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            background: 'rgba(11, 19, 32, 0.98)',
            border: '1px solid rgba(56, 189, 248, 0.4)',
            borderRadius: '12px',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.7)',
            padding: '6px',
            minWidth: '220px',
            zIndex: 100,
            backdropFilter: 'blur(12px)',
          }}
        >
          <div
            style={{
              padding: '6px 8px 8px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: '0.68rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#94a3b8',
              letterSpacing: '0.06em',
            }}
          >
            Select Lesson Vernacular (NKENNEAi)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginTop: '4px' }}>
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = currentLanguage === lang.code
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleSelectLanguage(lang.code)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '7px 10px',
                    borderRadius: '8px',
                    background: isSelected ? `${lang.color}20` : 'transparent',
                    border: isSelected ? `1px solid ${lang.color}45` : '1px solid transparent',
                    color: isSelected ? lang.color : '#f1f5f9',
                    fontSize: '0.78rem',
                    fontWeight: isSelected ? 800 : 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '14px' }}>{lang.flag}</span>
                    <div>
                      <div style={{ lineHeight: 1.2 }}>{lang.label}</div>
                      <div style={{ fontSize: '0.68rem', color: isSelected ? `${lang.color}cc` : '#94a3b8' }}>
                        {lang.nativeName}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span
                      style={{
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '0.64rem',
                        fontWeight: 800,
                        background: `${lang.color}33`,
                        color: lang.color,
                      }}
                    >
                      Active
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Loading Shimmer Badge */}
      {isLoading && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.7rem',
            color: activeOption.color,
            padding: '2px 6px',
            borderRadius: '4px',
            background: `${activeOption.color}15`,
            border: `1px solid ${activeOption.color}33`,
          }}
        >
          <Loader2 style={{ width: 10, height: 10, animation: 'spin 1s linear infinite' }} />
          <span>Translating...</span>
        </span>
      )}
    </div>
  )
}

export default LocalizedLessonToggle
