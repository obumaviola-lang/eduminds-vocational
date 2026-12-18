import { useEffect, useState } from 'react'
import { Crown, GraduationCap, RotateCcw, Sparkles, ChevronDown, ChevronUp, Eye } from 'lucide-react'
import {
  getActualUserTier,
  getRoleOverrideView,
  getUserTier,
  isActualExecutiveOrOwner,
  resetRoleOverrideView,
  setRoleOverrideView,
  type RoleViewTier,
} from '../lib/auth'

export default function RoleSwitcherBar() {
  const [actualTier, setActualTier] = useState<RoleViewTier>('student')
  const [effectiveTier, setEffectiveTier] = useState<RoleViewTier>('student')
  const [overrideView, setOverrideView] = useState<RoleViewTier | null>(null)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('eduminds_role_switcher_collapsed') === '1'
    } catch {
      return false
    }
  })

  function toggleCollapsed() {
    setIsCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('eduminds_role_switcher_collapsed', next ? '1' : '0')
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

  function refreshState() {
    const authorized = isActualExecutiveOrOwner()
    setIsAuthorized(authorized)
    if (authorized) {
      setActualTier(getActualUserTier())
      setEffectiveTier(getUserTier())
      setOverrideView(getRoleOverrideView())
    }
  }

  useEffect(() => {
    refreshState()

    function handleOverrideChange() {
      refreshState()
    }

    function handleStorageChange() {
      refreshState()
    }

    window.addEventListener('eduminds:role-override-changed', handleOverrideChange)
    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('eduminds:role-override-changed', handleOverrideChange)
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  // Only render for genuine founders
  if (!isAuthorized) {
    return null
  }

  function handleSelectView(tier: RoleViewTier) {
    if (tier === actualTier && !overrideView) {
      return
    }
    setRoleOverrideView(tier)
  }

  function handleReset() {
    resetRoleOverrideView()
  }

  const isSimulating = overrideView !== null && overrideView !== actualTier

  return (
    <aside
      aria-label="Role Switcher Toolbar"
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-1.5"
      style={{
        maxWidth: 'calc(100vw - 24px)',
        pointerEvents: 'auto',
      }}
    >
      {/* Compact Corner Floating Toolbar Container */}
      <div
        className="no-scrollbar"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: isCollapsed ? '4px 8px' : '4px 7px',
          borderRadius: '9999px',
          background: 'rgba(8, 17, 26, 0.92)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          border: isSimulating
            ? '1px solid rgba(245, 158, 11, 0.7)'
            : '1px solid rgba(255, 255, 255, 0.14)',
          boxShadow: isSimulating
            ? '0 8px 24px -6px rgba(245, 158, 11, 0.35), 0 0 14px rgba(245, 158, 11, 0.15)'
            : '0 8px 24px -6px rgba(0, 0, 0, 0.65)',
          transition: 'all 200ms ease',
          maxWidth: 'calc(100vw - 24px)',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        {/* Header Indicator */}
        <div
          onClick={isCollapsed ? toggleCollapsed : undefined}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            paddingRight: '2px',
            flexShrink: 0,
            cursor: isCollapsed ? 'pointer' : 'default',
          }}
          title={isCollapsed ? 'Click to expand Founder / Student View switcher' : undefined}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: isSimulating ? 'rgba(245, 158, 11, 0.25)' : 'rgba(35, 129, 151, 0.25)',
              color: isSimulating ? '#fde047' : '#67e8f9',
            }}
          >
            {isSimulating ? <Eye size={11} /> : <Sparkles size={11} />}
          </span>
          {isCollapsed ? (
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.03em',
                color: isSimulating ? '#fef08a' : 'rgba(244, 239, 228, 0.85)',
                whiteSpace: 'nowrap',
              }}
            >
              {effectiveTier === 'founder' ? 'Founder' : 'Student'}
            </span>
          ) : (
            <span
              className="hidden lg:inline"
              style={{
                fontSize: '0.66rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: isSimulating ? '#fef08a' : 'rgba(244, 239, 228, 0.78)',
                whiteSpace: 'nowrap',
              }}
            >
              {isSimulating ? 'Sim:' : 'View:'}
            </span>
          )}
        </div>

        {/* View Switching Buttons */}
        {!isCollapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {/* 1. Founder View Button */}
            <button
              type="button"
              onClick={() => handleSelectView('founder')}
              title="Switch to Platform Founder View (Owner controls, cap table, team management)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 8px',
                borderRadius: '9999px',
                fontSize: '0.7rem',
                fontWeight: effectiveTier === 'founder' ? 700 : 500,
                border: effectiveTier === 'founder'
                  ? '1px solid rgba(234, 179, 8, 0.8)'
                  : '1px solid rgba(244, 239, 228, 0.1)',
                background: effectiveTier === 'founder'
                  ? 'linear-gradient(135deg, rgba(234, 179, 8, 0.35), rgba(180, 83, 9, 0.3))'
                  : 'rgba(255, 255, 255, 0.04)',
                color: effectiveTier === 'founder' ? '#fef08a' : 'rgba(244, 239, 228, 0.75)',
                cursor: 'pointer',
                transition: 'all 160ms ease',
                boxShadow: effectiveTier === 'founder' ? '0 0 10px rgba(234, 179, 8, 0.25)' : 'none',
                whiteSpace: 'nowrap',
              }}
            >
              <Crown size={11} style={{ color: '#facc15' }} />
              <span>Founder<span className="hidden sm:inline"> View</span></span>
            </button>

            {/* 2. Student View Button */}
            <button
              type="button"
              onClick={() => handleSelectView('student')}
              title="Switch to Student Community View (Pure student experience with zero executive controls)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 8px',
                borderRadius: '9999px',
                fontSize: '0.7rem',
                fontWeight: effectiveTier === 'student' ? 700 : 500,
                border: effectiveTier === 'student'
                  ? '1px solid rgba(242, 137, 37, 0.8)'
                  : '1px solid rgba(244, 239, 228, 0.1)',
                background: effectiveTier === 'student'
                  ? 'linear-gradient(135deg, rgba(242, 137, 37, 0.35), rgba(8, 17, 24, 0.6))'
                  : 'rgba(255, 255, 255, 0.04)',
                color: effectiveTier === 'student' ? '#fdba74' : 'rgba(244, 239, 228, 0.75)',
                cursor: 'pointer',
                transition: 'all 160ms ease',
                boxShadow: effectiveTier === 'student' ? '0 0 10px rgba(242, 137, 37, 0.25)' : 'none',
                whiteSpace: 'nowrap',
              }}
            >
              <GraduationCap size={11} style={{ color: '#fb923c' }} />
              <span>Student<span className="hidden sm:inline"> View</span></span>
            </button>

            {/* Reset to Actual Role Button */}
            {isSimulating && (
              <button
                type="button"
                onClick={handleReset}
                title="Reset view back to your actual Founder role"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '4px 7px',
                  borderRadius: '9999px',
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  background: 'rgba(239, 68, 68, 0.15)',
                  color: '#fca5a5',
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <RotateCcw size={11} />
                <span>Reset</span>
              </button>
            )}
          </div>
        )}

        {/* Collapse / Expand Toggle Button */}
        <button
          type="button"
          onClick={toggleCollapsed}
          title={isCollapsed ? 'Expand Role Switcher Toolbar' : 'Collapse Role Switcher Toolbar'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '22px',
            height: '22px',
            borderRadius: '50%',
            border: '1px solid rgba(244, 239, 228, 0.14)',
            background: 'rgba(255, 255, 255, 0.06)',
            color: 'rgba(244, 239, 228, 0.8)',
            cursor: 'pointer',
            marginLeft: '1px',
            flexShrink: 0,
          }}
        >
          {isCollapsed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      </div>
    </aside>
  )
}
