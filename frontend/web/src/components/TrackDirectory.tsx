import React, { useState, useMemo } from 'react'
import {
  Search,
  X,
  Sparkles,
  ArrowRight,
  BookOpen,
  Award,
  CheckCircle2,
  Filter,
  Clock,
  FileText,
  Wrench,
} from 'lucide-react'
import {
  DEFAULT_VOCATIONAL_TRACKS,
  getTrackDirectoryMeta,
  type VocationalSkill,
} from '../data/vocationalCurricula'

export interface TrackDirectoryProps {
  skills?: VocationalSkill[]
  skillsLoading?: boolean
  onSelectTrack: (skillId: number) => void
  selectedSkillId?: number | null
}

const CATEGORY_FILTERS = [
  'All',
  'Technical',
  'Agriculture',
  'Creative',
  'Personal Services',
  'Hospitality',
  'Energy',
  'Bayelsa Focus',
] as const

export const TrackDirectory: React.FC<TrackDirectoryProps> = ({
  skills,
  skillsLoading = false,
  onSelectTrack,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('All')

  const effectiveSkills = useMemo(() => {
    return skills && skills.length > 0 ? skills : DEFAULT_VOCATIONAL_TRACKS
  }, [skills])

  const filteredSkills = useMemo(() => {
    return effectiveSkills.filter((s) => {
      const q = searchQuery.toLowerCase().trim()
      const meta = getTrackDirectoryMeta(s.title)

      const matchesSearch =
        q === '' ||
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        meta.description.toLowerCase().includes(q) ||
        meta.highlights.some((h) => h.toLowerCase().includes(q)) ||
        meta.badge.toLowerCase().includes(q)

      const cat = categoryFilter.toLowerCase()
      let matchesCategory = false

      if (categoryFilter === 'All') {
        matchesCategory = true
      } else if (categoryFilter === 'Bayelsa Focus') {
        matchesCategory = s.bayelsa_focus === true
      } else if (categoryFilter === 'Personal Services') {
        matchesCategory =
          s.category.toLowerCase().includes('personal') ||
          s.category.toLowerCase().includes('service') ||
          s.title.toLowerCase().includes('barb') ||
          s.title.toLowerCase().includes('groom')
      } else if (categoryFilter === 'Energy') {
        matchesCategory =
          s.category.toLowerCase().includes('energy') ||
          s.title.toLowerCase().includes('solar') ||
          s.title.toLowerCase().includes('inverter')
      } else if (categoryFilter === 'Technical') {
        matchesCategory =
          s.category.toLowerCase().includes('technical') ||
          s.title.toLowerCase().includes('marine') ||
          s.title.toLowerCase().includes('weld') ||
          s.title.toLowerCase().includes('plumb')
      } else if (categoryFilter === 'Agriculture') {
        matchesCategory =
          s.category.toLowerCase().includes('agri') ||
          s.title.toLowerCase().includes('aqua') ||
          s.title.toLowerCase().includes('fish')
      } else if (categoryFilter === 'Creative') {
        matchesCategory =
          s.category.toLowerCase().includes('creative') ||
          s.title.toLowerCase().includes('fashion') ||
          s.title.toLowerCase().includes('garment')
      } else if (categoryFilter === 'Hospitality') {
        matchesCategory =
          s.category.toLowerCase().includes('hosp') ||
          s.title.toLowerCase().includes('cater') ||
          s.title.toLowerCase().includes('culinary')
      } else {
        matchesCategory = s.category.toLowerCase().includes(cat)
      }

      return matchesSearch && matchesCategory
    })
  }, [effectiveSkills, searchQuery, categoryFilter])

  // Get track counts for each filter category
  const filterCounts = useMemo(() => {
    const counts: Record<string, number> = { All: effectiveSkills.length }
    CATEGORY_FILTERS.forEach((filter) => {
      if (filter === 'All') return
      counts[filter] = effectiveSkills.filter((s) => {
        if (filter === 'Bayelsa Focus') return s.bayelsa_focus
        if (filter === 'Personal Services')
          return s.category.includes('Personal') || s.title.includes('Barbing')
        if (filter === 'Energy')
          return s.category.includes('Energy') || s.title.includes('Solar')
        if (filter === 'Technical')
          return s.category.includes('Technical')
        if (filter === 'Agriculture')
          return s.category.includes('Agriculture')
        if (filter === 'Creative')
          return s.category.includes('Creative')
        if (filter === 'Hospitality')
          return s.category.includes('Hospitality')
        return false
      }).length
    })
    return counts
  }, [effectiveSkills])

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '36px 20px 88px',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ── HERO BANNER & PLATFORM HEADER ── */}
      <header style={{ marginBottom: '32px' }}>
        {/* Top Badges Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.76rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#06d6a0',
              background: 'rgba(6, 214, 160, 0.12)',
              padding: '5px 12px',
              borderRadius: '24px',
              border: '1px solid rgba(6, 214, 160, 0.32)',
              boxShadow: '0 0 16px rgba(6, 214, 160, 0.15)',
            }}
          >
            <Sparkles size={13} />
            EduMinds Interactive Workshop Platform
          </span>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: '#38bdf8',
              background: 'rgba(56, 189, 248, 0.1)',
              padding: '5px 12px',
              borderRadius: '24px',
              border: '1px solid rgba(56, 189, 248, 0.25)',
            }}
          >
            <Clock size={12} />
            8 Standard 8-Week Tracks
          </span>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: '#fbbf24',
              background: 'rgba(251, 191, 36, 0.1)',
              padding: '5px 12px',
              borderRadius: '24px',
              border: '1px solid rgba(251, 191, 36, 0.25)',
            }}
          >
            <Award size={12} />
            Bayelsa Focus &amp; Practical SOPs
          </span>
        </div>

        {/* Main Heading */}
        <h1
          style={{
            margin: '0 0 10px',
            fontSize: 'clamp(1.75rem, 3.5vw, 2.35rem)',
            fontWeight: 900,
            color: '#ffffff',
            letterSpacing: '-0.025em',
            lineHeight: 1.2,
          }}
        >
          Vocational Training Curriculum &amp; Workshop Reader
        </h1>

        {/* Subtitle */}
        <p
          style={{
            margin: 0,
            fontSize: '0.96rem',
            color: '#cbd5e1',
            maxWidth: '820px',
            lineHeight: 1.65,
          }}
        >
          Select any of the specialized trade tracks below to access the unified classroom, weekly 8-week module breakdown, step-by-step practical standard operating procedures, technical schematics, synchronized masterclass video reader, and downloadable field handbooks.
        </p>

        {/* Key Features Quick Stats Pill Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
            marginTop: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 14px',
              background: 'rgba(15, 23, 42, 0.55)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.07)',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(56, 189, 248, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8',
              }}
            >
              <BookOpen size={16} />
            </div>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#f8fafc' }}>
                64 Modular Lessons
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                8 weeks across all 8 tracks
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 14px',
              background: 'rgba(15, 23, 42, 0.55)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.07)',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(52, 211, 153, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#34d399',
              }}
            >
              <CheckCircle2 size={16} />
            </div>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#f8fafc' }}>
                Standard SOP Checklists
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                Metric-verified field operations
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 14px',
              background: 'rgba(15, 23, 42, 0.55)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.07)',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(251, 191, 36, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fbbf24',
              }}
            >
              <FileText size={16} />
            </div>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#f8fafc' }}>
                Offline PDF Handbooks
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                Full curriculum &amp; practical guides
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 14px',
              background: 'rgba(15, 23, 42, 0.55)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.07)',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(192, 132, 252, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#c084fc',
              }}
            >
              <Wrench size={16} />
            </div>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#f8fafc' }}>
                Workshop Diagnostics
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                Schematics &amp; safety protocols
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ── SEARCH & FILTER CONTROLS BAR ── */}
      <section
        aria-label="Filter trade tracks"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          marginBottom: '32px',
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          padding: '16px 20px',
          borderRadius: '18px',
          border: '1px solid rgba(255, 255, 255, 0.09)',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
        }}
      >
        {/* Search Input Row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              aria-label="Search vocational tracks"
              placeholder="Search across all 8 tracks (e.g., Marine Engine, Aquaculture, Welding, Plumbing, Fashion, Solar, Barbing, Catering)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 40px 11px 42px',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(2, 6, 23, 0.65)',
                color: '#ffffff',
                fontSize: '0.9rem',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.6)'
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(56, 189, 248, 0.15)'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.14)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '22px',
                  height: '22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#e2e8f0',
                  cursor: 'pointer',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div
            style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#94a3b8',
              whiteSpace: 'nowrap',
              padding: '0 4px',
            }}
          >
            Showing{' '}
            <span style={{ color: '#38bdf8', fontWeight: 800 }}>
              {filteredSkills.length}
            </span>{' '}
            of {effectiveSkills.length} Tracks
          </div>
        </div>

        {/* Filter Pills Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '2px',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#94a3b8',
              marginRight: '4px',
              whiteSpace: 'nowrap',
            }}
          >
            <Filter size={13} />
            <span>Category:</span>
          </div>

          {CATEGORY_FILTERS.map((cat) => {
            const isSelected = categoryFilter === cat
            const count = filterCounts[cat] ?? 0

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '12px',
                  border: isSelected
                    ? '1px solid #38bdf8'
                    : '1px solid rgba(255, 255, 255, 0.1)',
                  background: isSelected
                    ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.22) 0%, rgba(14, 165, 233, 0.12) 100%)'
                    : 'rgba(255, 255, 255, 0.04)',
                  color: isSelected ? '#38bdf8' : '#cbd5e1',
                  fontSize: '0.8rem',
                  fontWeight: isSelected ? 800 : 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.18s ease',
                  boxShadow: isSelected
                    ? '0 0 14px rgba(56, 189, 248, 0.2)'
                    : 'none',
                }}
              >
                <span>{cat}</span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: '10px',
                    background: isSelected
                      ? 'rgba(56, 189, 248, 0.35)'
                      : 'rgba(255, 255, 255, 0.08)',
                    color: isSelected ? '#ffffff' : '#94a3b8',
                  }}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* ── 8 TRADE TRACKS GRID ── */}
      {skillsLoading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '24px',
          }}
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              style={{
                height: '380px',
                borderRadius: '20px',
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                animation: 'pulse 1.8s infinite ease-in-out',
              }}
            />
          ))}
        </div>
      ) : filteredSkills.length === 0 ? (
        /* Empty State */
        <div
          style={{
            textAlign: 'center',
            padding: '64px 20px',
            background: 'rgba(15, 23, 42, 0.45)',
            borderRadius: '24px',
            border: '1px dashed rgba(255, 255, 255, 0.15)',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              margin: '0 auto 16px',
              borderRadius: '16px',
              background: 'rgba(56, 189, 248, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#38bdf8',
            }}
          >
            <Search size={26} />
          </div>
          <h3 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc' }}>
            No matching vocational tracks found
          </h3>
          <p style={{ margin: '0 0 20px', fontSize: '0.9rem', color: '#94a3b8' }}>
            We could not find any tracks matching &ldquo;{searchQuery}&rdquo; in category &ldquo;{categoryFilter}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setCategoryFilter('All')
            }}
            style={{
              padding: '10px 22px',
              borderRadius: '12px',
              background: '#38bdf8',
              color: '#081118',
              fontWeight: 800,
              fontSize: '0.86rem',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '24px',
          }}
        >
          {filteredSkills.map((s) => {
            const meta = getTrackDirectoryMeta(s.title)
            const IconComp = meta.icon

            return (
              <article
                key={s.id}
                onClick={() => onSelectTrack(s.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectTrack(s.id)
                  }
                }}
                style={{
                  borderRadius: '22px',
                  padding: '24px',
                  background: meta.gradient,
                  border: `1px solid ${meta.borderColor}`,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '18px',
                  transition: 'transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease',
                  boxShadow: '0 10px 30px -10px rgba(0, 0, 0, 0.55)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = `0 18px 40px -12px ${meta.accentColor}33, 0 8px 24px rgba(0,0,0,0.6)`
                  e.currentTarget.style.borderColor = meta.accentColor
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 10px 30px -10px rgba(0, 0, 0, 0.55)'
                  e.currentTarget.style.borderColor = meta.borderColor
                }}
              >
                {/* ── CARD CONTENT AREA (Flex 1 for uniform alignment) ── */}
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  {/* Top Row: Track Icon & Category Badge */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px',
                      marginBottom: '16px',
                    }}
                  >
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '14px',
                        background: 'rgba(8, 17, 26, 0.75)',
                        border: `1px solid ${meta.accentColor}66`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: meta.accentColor,
                        flexShrink: 0,
                        boxShadow: `0 4px 16px ${meta.accentColor}25`,
                      }}
                    >
                      <IconComp size={24} />
                    </div>

                    {/* Category & Focus Pill */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          padding: '4px 10px',
                          borderRadius: '12px',
                          background: 'rgba(8, 17, 26, 0.8)',
                          color: meta.accentColor,
                          border: `1px solid ${meta.accentColor}55`,
                          letterSpacing: '0.04em',
                          textAlign: 'right',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background: meta.accentColor,
                            boxShadow: `0 0 6px ${meta.accentColor}`,
                          }}
                        />
                        {meta.badge}
                      </span>

                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          color: '#94a3b8',
                          paddingRight: '2px',
                        }}
                      >
                        {s.category} • 8 Weeks
                      </span>
                    </div>
                  </div>

                  {/* Track Title */}
                  <h3
                    style={{
                      margin: '0 0 8px',
                      fontSize: '1.25rem',
                      fontWeight: 900,
                      color: '#ffffff',
                      lineHeight: 1.3,
                      letterSpacing: '-0.015em',
                      minHeight: '2.6rem',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {s.title}
                  </h3>

                  {/* Description */}
                  <p
                    style={{
                      margin: '0 0 16px',
                      fontSize: '0.86rem',
                      color: '#cbd5e1',
                      lineHeight: 1.55,
                      flex: 1,
                    }}
                  >
                    {meta.description}
                  </p>

                  {/* Highlights / Key Competencies */}
                  <div style={{ marginBottom: '8px' }}>
                    <div
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: '#94a3b8',
                        marginBottom: '8px',
                      }}
                    >
                      Key Competencies &amp; SOPs:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {meta.highlights.slice(0, 4).map((h, i) => (
                        <span
                          key={i}
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '4px 9px',
                            borderRadius: '8px',
                            background: 'rgba(8, 17, 26, 0.65)',
                            color: '#e2e8f0',
                            border: '1px solid rgba(255, 255, 255, 0.09)',
                            lineHeight: 1.3,
                          }}
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── CARD ACTION FOOTER ── */}
                <div style={{ paddingTop: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                  <button
                    type="button"
                    style={{
                      width: '100%',
                      padding: '12px 18px',
                      borderRadius: '14px',
                      border: 'none',
                      background: meta.isFeatured
                        ? 'linear-gradient(135deg, #06d6a0 0%, #22d3ee 100%)'
                        : `linear-gradient(135deg, ${meta.accentColor} 0%, #3b82f6 100%)`,
                      color: '#081118',
                      fontSize: '0.88rem',
                      fontWeight: 900,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: `0 6px 18px ${meta.accentColor}33`,
                      transition: 'filter 0.18s ease, transform 0.18s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.filter = 'brightness(1.1)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.filter = 'brightness(1)'
                    }}
                  >
                    <span>
                      {meta.isFeatured
                        ? 'Enter 8-Week Masterclass (Module 1)'
                        : 'Enter Unified Classroom (Module 1)'}
                    </span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default TrackDirectory
