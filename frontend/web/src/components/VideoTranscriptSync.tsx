import React, { useState } from 'react';
import { LocalizedLessonToggle, type LessonLanguageMode } from './LocalizedLessonToggle';
import { translateText } from '../services/translationApi';

export interface TranscriptSegment {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

/**
 * Strips raw Markdown tokens (##, ###, - **, **, >) and removes any legacy
 * Naira pricing references (e.g. ₦3,500–₦7,000) so the Interactive Lesson
 * Transcript renders clean, readable technical sentences.
 */
export function sanitizeTranscriptText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(
      /In Yenagoa\s*\([^)]*\),?\s*salons displaying visible hospital-grade sanitation command\s*₦[\d,]+(?:\s*[–-]\s*₦?[\d,]+)?\s*per executive haircut\.?/gi,
      'Consistent 10-minute Barbicide immersion, 0.2mm blade clearance calibration, and dry corrosion-free tool storage protect client scalp health and preserve clipper motor longevity in humid coastal workshops.'
    )
    .replace(/[^.!?\n]*₦\s*[\d,]+(?:\s*[–-]\s*₦?\s*[\d,]+)?[^.!?\n]*[.!?]?/gi, '')
    .replace(/(?:^|\n)\s*#{1,6}\s*/g, ' ')
    .replace(/#{2,6}\s*/g, '')
    .replace(/(?:^|\n)\s*>\s*/g, ' ')
    .replace(/(?:^|\n)\s*[-*•]\s+/g, ' ')
    .replace(/\s+-\s+\*\*/g, ' ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\s*[—–-]\s*(?:Video|Part)\s*\d+)+/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/\.\s*\./g, '.')
    .trim();
}

interface VideoTranscriptSyncProps {
  segments: TranscriptSegment[];
  currentTime: number;
  onSeek: (timeSec: number) => void;
}

export const VideoTranscriptSync: React.FC<VideoTranscriptSyncProps> = ({ segments, currentTime, onSeek }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [languageMode, setLanguageMode] = useState<LessonLanguageMode>('en');
  const [currentTranslatedLang, setCurrentTranslatedLang] = useState<string>('en');
  const [translatedSegments, setTranslatedSegments] = useState<Record<string, string>>({});
  const [isTranslating, setIsTranslating] = useState(false);

  const handleLanguageChange = async (mode: LessonLanguageMode) => {
    setLanguageMode(mode);
    if (mode !== 'en' && segments.length > 0) {
      const targetLang = mode === 'dual' ? 'pcm' : mode;
      if (currentTranslatedLang === targetLang && Object.keys(translatedSegments).length > 0) {
        return;
      }
      setIsTranslating(true);
      try {
        const translations: Record<string, string> = {};
        for (const seg of segments) {
          const cleanSegText = sanitizeTranscriptText(seg.text);
          const res = await translateText(cleanSegText, targetLang, 'video chapter transcript, vocational workshop');
          translations[seg.id] = sanitizeTranscriptText(res.translated);
        }
        setTranslatedSegments(translations);
        setCurrentTranslatedLang(targetLang);
      } catch (err) {
        console.warn('Transcript translation error:', err);
      } finally {
        setIsTranslating(false);
      }
    }
  };

  const isVernacular = languageMode !== 'en' && languageMode !== 'dual';

  const filteredSegments = segments.filter(seg => {
    const textToMatch = isVernacular && translatedSegments[seg.id]
      ? sanitizeTranscriptText(translatedSegments[seg.id])
      : sanitizeTranscriptText(seg.text);
    return textToMatch.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-[400px] text-slate-100">
      <div className="mb-3 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-sm font-bold text-slate-200">Interactive Lesson Transcript</h4>
          <LocalizedLessonToggle
            compact
            currentLanguage={languageMode}
            onLanguageChange={handleLanguageChange}
            isLoading={isTranslating}
          />
        </div>
        <input
          type="text"
          placeholder="Search transcript..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-sky-500"
        />
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
        {filteredSegments.map(seg => {
          const isActive = currentTime >= seg.startSec && currentTime < seg.endSec;
          const cleanEnglishText = sanitizeTranscriptText(seg.text);
          const localizedText = translatedSegments[seg.id]
            ? sanitizeTranscriptText(translatedSegments[seg.id])
            : '';

          return (
            <button
              key={seg.id}
              onClick={() => onSeek(seg.startSec)}
              className={`w-full text-left p-2 rounded-lg text-xs transition-colors flex gap-3 items-start ${
                isActive
                  ? 'bg-sky-950/60 text-sky-300 border border-sky-800/60 font-medium'
                  : 'hover:bg-slate-800/60 text-slate-300'
              }`}
            >
              <span className="font-mono text-[10px] text-slate-500 mt-0.5">
                {Math.floor(seg.startSec / 60)}:{String(Math.floor(seg.startSec % 60)).padStart(2, '0')}
              </span>
              <div className="flex-1 leading-relaxed space-y-0.5">
                {isVernacular ? (
                  <span className="text-emerald-300">{localizedText || cleanEnglishText}</span>
                ) : languageMode === 'dual' ? (
                  <>
                    <div>{cleanEnglishText}</div>
                    {localizedText && (
                      <div className="text-[11px] text-emerald-400 font-medium">
                        🇳🇬 {localizedText}
                      </div>
                    )}
                  </>
                ) : (
                  <span>{cleanEnglishText}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
