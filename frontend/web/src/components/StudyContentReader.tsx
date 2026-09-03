import React, { useState, useEffect } from 'react'
import {
  BookOpen,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Sparkles,
  ChevronRight,
  ShieldAlert,
  Search,
  Wrench,
  DollarSign,
  Maximize2,
  X,
  Info,
  Layers,
  PlayCircle,
} from 'lucide-react'
import type { StudyModuleData, EquipmentDiagram } from '../data/studyModules/types'

interface StudyContentReaderProps {
  studyModule: StudyModuleData
  onOpenPractical?: (week: number) => void
  onJumpToVideoTimestamp?: (seconds: number) => void
  renderMarkdownCustom?: (markdown: string) => React.ReactNode
}

type TabKey = 'handbook' | 'sop' | 'schematics' | 'video' | 'bayelsa' | 'vocabulary' | 'safety'

export const StudyContentReader: React.FC<StudyContentReaderProps> = ({
  studyModule,
  onOpenPractical,
  onJumpToVideoTimestamp,
  renderMarkdownCustom,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('handbook')
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base')
  const [copiedSop, setCopiedSop] = useState<boolean>(false)
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false)
  const [vocabSearch, setVocabSearch] = useState<string>('')
  const [completedSopSteps, setCompletedSopSteps] = useState<Record<number, boolean>>({})
  const [previewImage, setPreviewImage] = useState<{ url: string; caption?: string; title?: string } | null>(null)
  const [selectedDiagramId, setSelectedDiagramId] = useState<string | null>(
    studyModule.equipmentDiagrams && studyModule.equipmentDiagrams.length > 0
      ? studyModule.equipmentDiagrams[0].id
      : null
  )

  useEffect(() => {
    // Reset or cancel speech synthesis on module change
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
    }
    if (studyModule.equipmentDiagrams && studyModule.equipmentDiagrams.length > 0) {
      setSelectedDiagramId(studyModule.equipmentDiagrams[0].id)
    } else {
      setSelectedDiagramId(null)
    }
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
      const textToRead = `${studyModule.title}. ${studyModule.subtitle}. Overview: ${studyModule.overview}. Key takeaways: ${studyModule.keyTakeaways.join('. ')}`
      const utterance = new SpeechSynthesisUtterance(textToRead)
      utterance.rate = 0.95
      utterance.pitch = 1.0
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)
      window.speechSynthesis.speak(utterance)
      setIsSpeaking(true)
    }
  }

  const copySopsToClipboard = () => {
    const text = studyModule.technicalSops
      .map(
        (s) =>
          `Step ${s.stepNumber}: ${s.title}\nAction: ${s.action}\nStandard Metric: ${s.standardMetric || 'N/A'}\nCaution: ${s.caution || 'None'}\n`
      )
      .join('\n')
    navigator.clipboard.writeText(text)
    setCopiedSop(true)
    setTimeout(() => setCopiedSop(false), 2000)
  }

  const toggleSopCheck = (stepNum: number) => {
    setCompletedSopSteps((prev) => ({
      ...prev,
      [stepNum]: !prev[stepNum],
    }))
  }

  const filteredVocab = studyModule.vocabulary.filter(
    (v) =>
      v.term.toLowerCase().includes(vocabSearch.toLowerCase()) ||
      v.definition.toLowerCase().includes(vocabSearch.toLowerCase()) ||
      (v.localContext && v.localContext.toLowerCase().includes(vocabSearch.toLowerCase()))
  )

  const activeDiagram: EquipmentDiagram | null =
    studyModule.equipmentDiagrams?.find((d) => d.id === selectedDiagramId) ||
    studyModule.equipmentDiagrams?.[0] ||
    null

  const fontSizeClass =
    fontSize === 'sm' ? '0.85rem' : fontSize === 'lg' ? '1.05rem' : '0.94rem'

  return (
    <div
      style={{
        borderRadius: '20px',
        background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.92) 0%, rgba(10, 15, 29, 0.97) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.45)',
        color: '#f1f5f9',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* ── Top Header Banner with Hero Media ─────────────────────────── */}
      <div
        style={{
          padding: '24px 28px 18px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'linear-gradient(90deg, rgba(14, 165, 233, 0.12) 0%, rgba(6, 214, 160, 0.08) 100%)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ flex: '1 1 500px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: 'rgba(6, 214, 160, 0.18)',
                  color: '#06d6a0',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  border: '1px solid rgba(6, 214, 160, 0.3)',
                }}
              >
                Week {studyModule.weekNumber} Modular Study Guide
              </span>
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.78rem',
                  color: '#94a3b8',
                }}
              >
                <Clock size={13} style={{ color: '#38bdf8' }} />
                {studyModule.estimatedReadTimeMinutes} min read
              </span>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(56, 189, 248, 0.12)',
                  color: '#38bdf8',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                Offline Ready
              </span>
              {studyModule.equipmentDiagrams && studyModule.equipmentDiagrams.length > 0 && (
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '6px',
                    background: 'rgba(168, 85, 247, 0.12)',
                    color: '#c084fc',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                  }}
                >
                  Visual Schematics Included
                </span>
              )}
            </div>
            <h2
              style={{
                margin: 0,
                fontSize: '1.45rem',
                fontWeight: 800,
                color: '#ffffff',
                lineHeight: 1.3,
                letterSpacing: '-0.01em',
              }}
            >
              {studyModule.title}
            </h2>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '0.9rem',
                color: 'rgba(226, 232, 240, 0.85)',
                lineHeight: 1.45,
              }}
            >
              {studyModule.subtitle}
            </p>
          </div>

          {/* Reader Controls Toolbar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Font Scaler */}
            <div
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
                  padding: '4px 7px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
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
                  padding: '4px 7px',
                  borderRadius: '6px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="Normal text"
              >
                A
              </button>
              <button
                onClick={() => setFontSize('lg')}
                style={{
                  background: fontSize === 'lg' ? 'rgba(56,189,248,0.25)' : 'transparent',
                  color: fontSize === 'lg' ? '#38bdf8' : '#94a3b8',
                  border: 'none',
                  padding: '4px 7px',
                  borderRadius: '6px',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="Large text"
              >
                A+
              </button>
            </div>

            {/* TTS Listen Button */}
            <button
              onClick={toggleSpeech}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '8px',
                background: isSpeaking ? 'rgba(239, 68, 68, 0.2)' : 'rgba(56, 189, 248, 0.15)',
                color: isSpeaking ? '#f87171' : '#38bdf8',
                border: `1px solid ${isSpeaking ? 'rgba(239, 68, 68, 0.4)' : 'rgba(56, 189, 248, 0.3)'}`,
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              title={isSpeaking ? 'Stop listening' : 'Listen to module summary'}
            >
              {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
              {isSpeaking ? 'Stop' : 'Listen'}
            </button>
          </div>
        </div>

        {/* Hero Visual Card (if available) */}
        {studyModule.heroImageUrl && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
              padding: '16px',
              borderRadius: '14px',
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              flexWrap: 'wrap',
            }}
          >
            <div
              onClick={() =>
                setPreviewImage({
                  url: studyModule.heroImageUrl!,
                  caption: studyModule.heroImageCaption,
                  title: `${studyModule.title} Schematic`,
                })
              }
              style={{
                position: 'relative',
                width: '160px',
                height: '110px',
                borderRadius: '10px',
                overflow: 'hidden',
                background: '#070b14',
                border: '1px solid rgba(255,255,255,0.12)',
                cursor: 'pointer',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={studyModule.heroImageUrl}
                alt={studyModule.title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  padding: '6px',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(0,0,0,0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: 0,
                  transition: 'opacity 0.2s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = '0')}
              >
                <Maximize2 size={18} style={{ color: '#ffffff' }} />
              </div>
            </div>

            <div style={{ flex: '1 1 300px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <Info size={14} style={{ color: '#38bdf8' }} />
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase' }}>
                  Technical Visual Blueprint
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                {studyModule.heroImageCaption || studyModule.overview}
              </p>
            </div>
          </div>
        )}

        {/* ── Key Takeaways Highlights ────────────────────────────────── */}
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'rgba(6, 214, 160, 0.06)',
            borderLeft: '4px solid #06d6a0',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#06d6a0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Core Study Takeaways
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {studyModule.keyTakeaways.map((takeaway, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.85rem', color: '#e2e8f0' }}>
                <CheckCircle2 size={14} style={{ color: '#06d6a0', marginTop: '3px', flexShrink: 0 }} />
                <span>{takeaway}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Navigation Tabs Bar ──────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          overflowX: 'auto',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(15, 23, 42, 0.6)',
          padding: '0 16px',
          gap: '4px',
        }}
      >
        <button
          onClick={() => setActiveTab('handbook')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '14px 18px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'handbook' ? '3px solid #38bdf8' : '3px solid transparent',
            color: activeTab === 'handbook' ? '#38bdf8' : '#94a3b8',
            fontSize: '0.86rem',
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <BookOpen size={16} />
          Full Handbook
        </button>

        <button
          onClick={() => setActiveTab('sop')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '14px 18px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'sop' ? '3px solid #06d6a0' : '3px solid transparent',
            color: activeTab === 'sop' ? '#06d6a0' : '#94a3b8',
            fontSize: '0.86rem',
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <Wrench size={16} />
          Technical SOPs ({studyModule.technicalSops.length})
        </button>

        {studyModule.equipmentDiagrams && studyModule.equipmentDiagrams.length > 0 && (
          <button
            onClick={() => setActiveTab('schematics')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '14px 18px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'schematics' ? '3px solid #c084fc' : '3px solid transparent',
              color: activeTab === 'schematics' ? '#c084fc' : '#94a3b8',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <Layers size={16} />
            Equipment Schematics ({studyModule.equipmentDiagrams.length})
          </button>
        )}

        {studyModule.videoTimestamps && studyModule.videoTimestamps.length > 0 && (
          <button
            onClick={() => setActiveTab('video')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '14px 18px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'video' ? '3px solid #06d6a0' : '3px solid transparent',
              color: activeTab === 'video' ? '#06d6a0' : '#94a3b8',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <PlayCircle size={16} />
            Video Chapters ({studyModule.videoTimestamps.length})
            {studyModule.videoDuration && (
              <span
                style={{
                  fontSize: '0.68rem',
                  padding: '1px 6px',
                  borderRadius: '6px',
                  background: 'rgba(6,214,160,0.15)',
                  color: '#06d6a0',
                }}
              >
                {studyModule.videoDuration}
              </span>
            )}
          </button>
        )}

        <button
          onClick={() => setActiveTab('bayelsa')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '14px 18px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'bayelsa' ? '3px solid #f59e0b' : '3px solid transparent',
            color: activeTab === 'bayelsa' ? '#f59e0b' : '#94a3b8',
            fontSize: '0.86rem',
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <MapPin size={16} />
          Bayelsa Spotlight
        </button>

        <button
          onClick={() => setActiveTab('vocabulary')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '14px 18px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'vocabulary' ? '3px solid #38bdf8' : '3px solid transparent',
            color: activeTab === 'vocabulary' ? '#38bdf8' : '#94a3b8',
            fontSize: '0.86rem',
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <Sparkles size={16} />
          Vocational Glossary ({studyModule.vocabulary.length})
        </button>

        <button
          onClick={() => setActiveTab('safety')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '14px 18px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'safety' ? '3px solid #ef4444' : '3px solid transparent',
            color: activeTab === 'safety' ? '#ef4444' : '#94a3b8',
            fontSize: '0.86rem',
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <ShieldAlert size={16} />
          Safety &amp; Sanitation
        </button>
      </div>

      {/* ── Tab Content Area ─────────────────────────────────────────── */}
      <div style={{ padding: '24px 28px', fontSize: fontSizeClass, lineHeight: 1.7 }}>
        {/* TAB 1: FULL HANDBOOK */}
        {activeTab === 'handbook' && (
          <div>
            {renderMarkdownCustom ? (
              renderMarkdownCustom(studyModule.markdownBody)
            ) : (
              <div style={{ whiteSpace: 'pre-line', color: '#e2e8f0' }}>
                {studyModule.markdownBody}
              </div>
            )}

            {/* Direct Workflow Link */}
            {onOpenPractical && (
              <div
                style={{
                  marginTop: '32px',
                  padding: '20px',
                  borderRadius: '14px',
                  background: 'linear-gradient(90deg, rgba(6,214,160,0.12) 0%, rgba(56,189,248,0.08) 100%)',
                  border: '1px solid rgba(6,214,160,0.3)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, color: '#06d6a0', fontSize: '1rem', marginBottom: '2px' }}>
                    Ready for Workshop Practice?
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                    Launch the Step-by-Step Practical Workbench for Week {studyModule.weekNumber} to begin live photo/video capture and grading.
                  </div>
                </div>
                <button
                  onClick={() => onOpenPractical(studyModule.weekNumber)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    background: '#06d6a0',
                    color: '#042f2e',
                    border: 'none',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(6,214,160,0.35)',
                  }}
                >
                  Start Practical Workflow
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TECHNICAL SOPS WITH STEP THUMBNAILS */}
        {activeTab === 'sop' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#f8fafc' }}>
                  Standard Operating Procedures (SOP)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  Step-by-step technical execution with visual thumbnails and metric standards.
                </p>
              </div>
              <button
                onClick={copySopsToClipboard}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: copiedSop ? '#06d6a0' : '#cbd5e1',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {copiedSop ? <Check size={14} /> : <Copy size={14} />}
                {copiedSop ? 'Copied SOP' : 'Copy All Steps'}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {studyModule.technicalSops.map((sop) => {
                const isChecked = !!completedSopSteps[sop.stepNumber]
                return (
                  <div
                    key={sop.stepNumber}
                    style={{
                      padding: '18px 20px',
                      borderRadius: '16px',
                      background: isChecked ? 'rgba(6, 214, 160, 0.08)' : 'rgba(30, 41, 59, 0.55)',
                      border: `1px solid ${isChecked ? 'rgba(6, 214, 160, 0.35)' : 'rgba(255, 255, 255, 0.08)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
                      <div
                        onClick={() => toggleSopCheck(sop.stepNumber)}
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', flex: 1 }}
                      >
                        <div
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '8px',
                            background: isChecked ? '#06d6a0' : 'rgba(255,255,255,0.1)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: isChecked ? '#042f2e' : '#ffffff',
                            fontWeight: 800,
                            fontSize: '0.78rem',
                            flexShrink: 0,
                          }}
                        >
                          {isChecked ? <Check size={15} /> : sop.stepNumber}
                        </div>
                        <span style={{ fontWeight: 800, color: '#ffffff', fontSize: '0.98rem' }}>
                          {sop.title}
                        </span>
                      </div>

                      {sop.standardMetric && (
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            background: 'rgba(56, 189, 248, 0.15)',
                            color: '#38bdf8',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            border: '1px solid rgba(56, 189, 248, 0.3)',
                          }}
                        >
                          {sop.standardMetric}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                      {/* Visual Thumbnail */}
                      {sop.imageUrl && (
                        <div
                          onClick={() =>
                            setPreviewImage({
                              url: sop.imageUrl!,
                              caption: sop.imageCaption || sop.action,
                              title: `Step ${sop.stepNumber}: ${sop.title}`,
                            })
                          }
                          style={{
                            position: 'relative',
                            width: '120px',
                            height: '80px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            background: '#070b14',
                            border: '1px solid rgba(255,255,255,0.12)',
                            cursor: 'pointer',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <img
                            src={sop.imageUrl}
                            alt={sop.title}
                            style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }}
                          />
                          {sop.thumbnailBadge && (
                            <span
                              style={{
                                position: 'absolute',
                                bottom: '4px',
                                left: '4px',
                                right: '4px',
                                padding: '1px 4px',
                                borderRadius: '4px',
                                background: 'rgba(0,0,0,0.75)',
                                color: '#38bdf8',
                                fontSize: '0.62rem',
                                fontWeight: 700,
                                textAlign: 'center',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {sop.thumbnailBadge}
                            </span>
                          )}
                        </div>
                      )}

                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <p style={{ margin: 0, color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.55 }}>
                          {sop.action}
                        </p>

                        {sop.caution && (
                          <div
                            style={{
                              padding: '8px 12px',
                              borderRadius: '8px',
                              background: 'rgba(239, 68, 68, 0.1)',
                              borderLeft: '3px solid #ef4444',
                              color: '#fca5a5',
                              fontSize: '0.82rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                            <span><strong>Caution:</strong> {sop.caution}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* TAB 3: SCHEMATICS & EQUIPMENT BREAKDOWN */}
        {activeTab === 'schematics' && (
          <div>
            <div style={{ marginBottom: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#f8fafc' }}>
                Equipment Breakdown &amp; Technical Diagrams
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                High-definition tool schematics, part nomenclature, and anatomical clearance guides.
              </p>
            </div>

            {studyModule.equipmentDiagrams && studyModule.equipmentDiagrams.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Diagram Selector Tabs if multiple */}
                {studyModule.equipmentDiagrams.length > 1 && (
                  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                    {studyModule.equipmentDiagrams.map((d) => (
                      <button
                        key={d.id}
                        onClick={() => setSelectedDiagramId(d.id)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '8px',
                          background: selectedDiagramId === d.id ? 'rgba(192, 132, 252, 0.2)' : 'rgba(255,255,255,0.05)',
                          color: selectedDiagramId === d.id ? '#c084fc' : '#cbd5e1',
                          border: `1px solid ${selectedDiagramId === d.id ? 'rgba(192, 132, 252, 0.4)' : 'rgba(255,255,255,0.1)'}`,
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {d.title}
                      </button>
                    ))}
                  </div>
                )}

                {activeDiagram && (
                  <div
                    style={{
                      borderRadius: '16px',
                      background: 'rgba(30, 41, 59, 0.6)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: 'rgba(192, 132, 252, 0.15)',
                              color: '#c084fc',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                            }}
                          >
                            {activeDiagram.category}
                          </span>
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#ffffff' }}>
                            {activeDiagram.title}
                          </h4>
                        </div>
                        <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#94a3b8' }}>
                          {activeDiagram.description}
                        </p>
                      </div>

                      <button
                        onClick={() =>
                          setPreviewImage({
                            url: activeDiagram.diagramUrl,
                            caption: activeDiagram.caption || activeDiagram.description,
                            title: activeDiagram.title,
                          })
                        }
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          background: 'rgba(56, 189, 248, 0.15)',
                          color: '#38bdf8',
                          border: '1px solid rgba(56, 189, 248, 0.3)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Maximize2 size={13} />
                        Fullscreen Schematic
                      </button>
                    </div>

                    {/* Diagram Display Canvas */}
                    <div
                      style={{
                        width: '100%',
                        minHeight: '260px',
                        maxHeight: '420px',
                        background: '#070b14',
                        borderRadius: '12px',
                        border: '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        padding: '16px',
                      }}
                    >
                      <img
                        src={activeDiagram.diagramUrl}
                        alt={activeDiagram.title}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                        }}
                      />
                    </div>

                    {activeDiagram.caption && (
                      <div style={{ fontSize: '0.82rem', color: '#94a3b8', fontStyle: 'italic', textAlign: 'center' }}>
                        {activeDiagram.caption}
                      </div>
                    )}

                    {/* Annotations & Technical Parts Callouts */}
                    {activeDiagram.annotations && activeDiagram.annotations.length > 0 && (
                      <div style={{ marginTop: '8px' }}>
                        <h5 style={{ margin: '0 0 10px', fontSize: '0.88rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase' }}>
                          Component Annotations &amp; Engineering Specs
                        </h5>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
                          {activeDiagram.annotations.map((ann, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: '12px 14px',
                                borderRadius: '10px',
                                background: 'rgba(15, 23, 42, 0.6)',
                                border: '1px solid rgba(255, 255, 255, 0.06)',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                <span style={{ fontWeight: 800, color: '#f8fafc', fontSize: '0.88rem' }}>
                                  {ann.label}
                                </span>
                                {ann.badge && (
                                  <span
                                    style={{
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      background: 'rgba(6, 214, 160, 0.15)',
                                      color: '#06d6a0',
                                      fontSize: '0.68rem',
                                      fontWeight: 700,
                                    }}
                                  >
                                    {ann.badge}
                                  </span>
                                )}
                              </div>
                              <p style={{ margin: 0, fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.45 }}>
                                {ann.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: '36px',
                  borderRadius: '16px',
                  background: 'rgba(30, 41, 59, 0.4)',
                  textAlign: 'center',
                  color: '#94a3b8',
                }}
              >
                No specific equipment diagrams uploaded for this week.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: VIDEO CHAPTERS & SYNCHRONIZED DEMONSTRATIONS */}
        {activeTab === 'video' && studyModule.videoTimestamps && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                padding: '16px 20px',
                borderRadius: '14px',
                background: 'rgba(6,214,160,0.08)',
                border: '1px solid rgba(6,214,160,0.25)',
              }}
            >
              <div>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#06d6a0', letterSpacing: '0.06em' }}>
                  Synchronized Masterclass Video Chapters
                </span>
                <h3 style={{ margin: '4px 0 0', fontSize: '1.15rem', fontWeight: 800, color: '#f8fafc' }}>
                  Week {studyModule.weekNumber} Video Demonstration Chapters
                </h3>
              </div>
              {studyModule.videoDuration && (
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#06d6a0', background: 'rgba(6,214,160,0.18)', padding: '4px 12px', borderRadius: '12px' }}>
                  Runtime: {studyModule.videoDuration}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {studyModule.videoTimestamps.map((vt, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    gap: '14px',
                    flexWrap: 'wrap',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        background: 'rgba(6,214,160,0.15)',
                        border: '1px solid rgba(6,214,160,0.3)',
                        color: '#06d6a0',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        fontFamily: 'monospace',
                        flexShrink: 0,
                      }}
                    >
                      {vt.timestamp}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc' }}>
                        {vt.title}
                      </h4>
                      {vt.description && (
                        <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'rgba(244,239,228,0.65)', lineHeight: 1.4 }}>
                          {vt.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (onJumpToVideoTimestamp) {
                        onJumpToVideoTimestamp(vt.seconds)
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, rgba(6,214,160,0.2) 0%, rgba(34,211,238,0.2) 100%)',
                      border: '1px solid rgba(6,214,160,0.4)',
                      color: '#06d6a0',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <PlayCircle size={14} />
                    <span>Watch Chapter ({vt.timestamp})</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: BAYELSA SPOTLIGHT */}
        {activeTab === 'bayelsa' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                padding: '20px 24px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(217, 119, 6, 0.05) 100%)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <MapPin size={18} style={{ color: '#f59e0b' }} />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#fcd34d' }}>
                  Regional Location Focus
                </h3>
              </div>
              <p style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: '#ffffff' }}>
                {studyModule.bayelsaIndustrySpotlight.locationFocus}
              </p>
            </div>

            <div
              style={{
                padding: '20px 24px',
                borderRadius: '16px',
                background: 'rgba(30, 41, 59, 0.6)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <h4 style={{ margin: '0 0 8px', fontSize: '0.92rem', fontWeight: 800, color: '#38bdf8' }}>
                Local Market Dynamics &amp; Environmental Factors
              </h4>
              <p style={{ margin: 0, color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.6 }}>
                {studyModule.bayelsaIndustrySpotlight.marketInsight}
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '14px',
              }}
            >
              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: '14px',
                  background: 'rgba(6, 214, 160, 0.08)',
                  border: '1px solid rgba(6, 214, 160, 0.25)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', color: '#06d6a0', fontWeight: 800, fontSize: '0.84rem' }}>
                  <Wrench size={15} />
                  Equipment Sourcing Hubs
                </div>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#cbd5e1' }}>
                  {studyModule.bayelsaIndustrySpotlight.equipmentSourcingTip}
                </p>
              </div>

              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: '14px',
                  background: 'rgba(168, 85, 247, 0.08)',
                  border: '1px solid rgba(168, 85, 247, 0.25)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', color: '#c084fc', fontWeight: 800, fontSize: '0.84rem' }}>
                  <DollarSign size={15} />
                  Bayelsa Market Pricing Guide
                </div>
                <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700, color: '#ffffff' }}>
                  {studyModule.bayelsaIndustrySpotlight.pricingGuidelineNgn}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: VOCATIONAL GLOSSARY */}
        {activeTab === 'vocabulary' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#f8fafc' }}>
                  Vocational Jargon &amp; Local Glossary
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  Master both international technical terms and colloquial workshop terminology.
                </p>
              </div>

              <div style={{ position: 'relative', minWidth: '220px' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="text"
                  placeholder="Search terms..."
                  value={vocabSearch}
                  onChange={(e) => setVocabSearch(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '7px 12px 7px 32px',
                    borderRadius: '8px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#ffffff',
                    fontSize: '0.82rem',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
              {filteredVocab.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '16px 18px',
                    borderRadius: '14px',
                    background: 'rgba(30, 41, 59, 0.5)',
                    border: '1px solid rgba(192, 132, 252, 0.2)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 800, color: '#c084fc', fontSize: '1rem' }}>
                      {item.term}
                    </span>
                    {item.phonetic && (
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic' }}>
                        /{item.phonetic}/
                      </span>
                    )}
                  </div>
                  <p style={{ margin: '0 0 8px', fontSize: '0.88rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                    {item.definition}
                  </p>
                  {item.localContext && (
                    <div
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        background: 'rgba(192, 132, 252, 0.08)',
                        fontSize: '0.78rem',
                        color: '#d8b4fe',
                      }}
                    >
                      <strong>Local Context:</strong> {item.localContext}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: SAFETY & SANITATION */}
        {activeTab === 'safety' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <ShieldAlert size={20} style={{ color: '#ef4444' }} />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#f87171' }}>
                Non-Negotiable Safety &amp; Infection Control Protocols
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {studyModule.safetyAndSanitation.map((safetyItem, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '14px 18px',
                    borderRadius: '12px',
                    background: 'rgba(239, 68, 68, 0.08)',
                    borderLeft: '4px solid #ef4444',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                  }}
                >
                  <AlertTriangle size={16} style={{ color: '#f87171', marginTop: '3px', flexShrink: 0 }} />
                  <span style={{ color: '#fecaca', fontSize: '0.9rem', lineHeight: 1.5 }}>
                    {safetyItem}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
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
            padding: '24px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '900px',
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
                padding: '16px 24px',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
                background: 'rgba(30, 41, 59, 0.6)',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#ffffff' }}>
                {previewImage.title || 'Technical Diagram Preview'}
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
                padding: '24px',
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
                style={{ maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain' }}
              />
            </div>

            {previewImage.caption && (
              <div
                style={{
                  padding: '14px 24px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '0.86rem',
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
    </div>
  )
}
