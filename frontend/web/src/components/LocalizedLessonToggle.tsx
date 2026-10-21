/**
 * LocalizedLessonToggle.tsx
 *
 * Lightweight Language & Vernacular Toggle Component for EduMinds Vocational linear lesson pages.
 * Integrates NKENNEAi translation capabilities for Nigerian Pidgin (Naijá) alongside English.
 */

import React from 'react'
import { Sparkles, Globe2, Loader2 } from 'lucide-react'

export type LessonLanguageMode = 'en' | 'pcm' | 'dual'

interface LocalizedLessonToggleProps {
  id?: string
  currentLanguage: LessonLanguageMode
  onLanguageChange: (mode: LessonLanguageMode) => void
  isLoading?: boolean
  compact?: boolean
  className?: string
  style?: React.CSSProperties
}

export const LocalizedLessonToggle: React.FC<LocalizedLessonToggleProps> = ({
  id = 'localized-lesson-toggle',
  currentLanguage,
  onLanguageChange,
  isLoading = false,
  compact = false,
  className = '',
  style = {},
}) => {
  return (
    <div
      id={id}
      data-testid={id}
      className={`inline-flex items-center gap-1.5 p-1 rounded-lg bg-slate-950/80 border border-slate-700/60 shadow-md backdrop-blur-md transition-all ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '3px 6px',
        borderRadius: '8px',
        background: 'rgba(0, 0, 0, 0.35)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
        zIndex: 10,
        ...style,
      }}
      role="region"
      aria-label="Lesson Language Localization Toggle"
    >
      {/* NKENNEAi Interactive Language Translator Button */}
      <button
        id="btn-language-translator"
        data-testid="btn-language-translator"
        type="button"
        onClick={() => {
          if (currentLanguage === 'en') {
            onLanguageChange('pcm')
          } else if (currentLanguage === 'pcm') {
            onLanguageChange('dual')
          } else {
            onLanguageChange('en')
          }
        }}
        className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-bold transition-all"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          padding: '4px 8px',
          borderRadius: '6px',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          background:
            currentLanguage === 'pcm'
              ? 'rgba(6, 214, 160, 0.22)'
              : currentLanguage === 'dual'
              ? 'rgba(168, 85, 247, 0.22)'
              : 'rgba(56, 189, 248, 0.15)',
          color:
            currentLanguage === 'pcm'
              ? '#06d6a0'
              : currentLanguage === 'dual'
              ? '#c084fc'
              : '#38bdf8',
          fontSize: '0.74rem',
          fontWeight: 800,
          cursor: isLoading ? 'wait' : 'pointer',
          userSelect: 'none',
          transition: 'all 0.15s ease',
        }}
        title={`Click to cycle lesson language (Current: ${currentLanguage.toUpperCase()}) — English ↔ Naijá ↔ Dual View`}
        aria-label="Toggle language translation between English and Nigerian Pidgin"
      >
        <div className="relative flex items-center justify-center">
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ width: 13, height: 13, color: '#34d399' }} />
          ) : (
            <>
              <Globe2 className="w-3.5 h-3.5 text-emerald-400" style={{ width: 13, height: 13, color: currentLanguage === 'pcm' ? '#06d6a0' : currentLanguage === 'dual' ? '#c084fc' : '#38bdf8' }} />
              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping opacity-75" />
            </>
          )}
        </div>
        {(!compact || currentLanguage !== 'en') && (
          <span
            className="font-extrabold tracking-wide uppercase text-[10px]"
            style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              letterSpacing: '0.02em',
            }}
          >
            {isLoading
              ? 'Translating...'
              : currentLanguage === 'pcm'
              ? 'Naijá Active'
              : currentLanguage === 'dual'
              ? 'Dual Active'
              : 'Translate'}
          </span>
        )}
      </button>

      {/* Language Mode Pill Selector */}
      <div className="flex items-center gap-1" style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
        {/* English Button */}
        <button
          id="btn-lang-en"
          data-testid="btn-lang-en"
          type="button"
          onClick={() => onLanguageChange('en')}
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition-all ${
            currentLanguage === 'en'
              ? 'bg-sky-500/25 text-sky-300 border border-sky-400/50 shadow-sm shadow-sky-950/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
          }`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 8px',
            borderRadius: '6px',
            fontSize: '0.72rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            background: currentLanguage === 'en' ? 'rgba(56, 189, 248, 0.25)' : 'transparent',
            color: currentLanguage === 'en' ? '#38bdf8' : '#94a3b8',
            border: currentLanguage === 'en' ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid transparent',
          }}
          title="Switch to Standard English"
        >
          <span style={{ fontSize: '11px', lineHeight: 1 }}>🇬🇧</span>
          <span>{compact ? 'En' : 'English'}</span>
        </button>

        {/* Nigerian Pidgin Button */}
        <button
          id="btn-lang-pcm"
          data-testid="btn-lang-pcm"
          type="button"
          onClick={() => onLanguageChange('pcm')}
          disabled={isLoading && currentLanguage !== 'pcm'}
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition-all relative ${
            currentLanguage === 'pcm'
              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/60 shadow-sm shadow-emerald-950/50 ring-1 ring-emerald-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
          }`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 8px',
            borderRadius: '6px',
            fontSize: '0.72rem',
            fontWeight: 700,
            cursor: isLoading && currentLanguage !== 'pcm' ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease',
            background: currentLanguage === 'pcm' ? 'rgba(6, 214, 160, 0.25)' : 'transparent',
            color: currentLanguage === 'pcm' ? '#06d6a0' : '#94a3b8',
            border: currentLanguage === 'pcm' ? '1px solid rgba(6, 214, 160, 0.45)' : '1px solid transparent',
          }}
          title="Switch to Nigerian Pidgin (Naijá) localized summaries and SOPs"
        >
          <span style={{ fontSize: '11px', lineHeight: 1 }}>🇳🇬</span>
          <span>Naijá</span>
          {currentLanguage === 'pcm' && !isLoading && (
            <Sparkles className="w-2.5 h-2.5 text-emerald-400 animate-pulse ml-0.5" style={{ width: 11, height: 11, color: '#06d6a0' }} />
          )}
          {isLoading && currentLanguage === 'pcm' && (
            <Loader2 className="w-2.5 h-2.5 text-emerald-400 animate-spin ml-0.5" style={{ width: 11, height: 11, color: '#06d6a0' }} />
          )}
        </button>

        {/* Dual View Button */}
        <button
          id="btn-lang-dual"
          data-testid="btn-lang-dual"
          type="button"
          onClick={() => onLanguageChange('dual')}
          disabled={isLoading && currentLanguage !== 'dual'}
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition-all ${
            currentLanguage === 'dual'
              ? 'bg-purple-500/25 text-purple-300 border border-purple-400/50 shadow-sm shadow-purple-950/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
          }`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 8px',
            borderRadius: '6px',
            fontSize: '0.72rem',
            fontWeight: 700,
            cursor: isLoading && currentLanguage !== 'dual' ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease',
            background: currentLanguage === 'dual' ? 'rgba(168, 85, 247, 0.25)' : 'transparent',
            color: currentLanguage === 'dual' ? '#c084fc' : '#94a3b8',
            border: currentLanguage === 'dual' ? '1px solid rgba(168, 85, 247, 0.45)' : '1px solid transparent',
          }}
          title="View English & Nigerian Pidgin side-by-side"
        >
          <span style={{ fontSize: '11px', lineHeight: 1 }}>🔀</span>
          <span>Dual</span>
          {isLoading && currentLanguage === 'dual' && (
            <Loader2 className="w-2.5 h-2.5 text-purple-400 animate-spin ml-0.5" style={{ width: 11, height: 11, color: '#c084fc' }} />
          )}
        </button>
      </div>

      {/* Loading Shimmer Badge */}
      {isLoading && (
        <span
          className="items-center gap-1 text-[11px] font-medium text-emerald-400 px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-800/40 animate-pulse"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.7rem',
            color: '#34d399',
            padding: '2px 6px',
            borderRadius: '4px',
            background: 'rgba(6, 214, 160, 0.12)',
            border: '1px solid rgba(6, 214, 160, 0.3)',
          }}
        >
          <Loader2 className="w-2.5 h-2.5 animate-spin" style={{ width: 10, height: 10 }} />
          <span>Translating...</span>
        </span>
      )}
    </div>
  )
}

export default LocalizedLessonToggle
