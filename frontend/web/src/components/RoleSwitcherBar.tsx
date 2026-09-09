import { useEffect, useState } from 'react'
import { Crown, Briefcase, GraduationCap, RotateCcw, Sparkles, ChevronDown, ChevronUp, Eye } from 'lucide-react'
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
  const [isCollapsed, setIsCollapsed] = useState(false)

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

  // Only render for genuine founders or co-founders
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
      style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
        maxWidth: '92vw',
        pointerEvents: 'auto',
      }}
    >
      {/* Floating Toolbar Container */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: isCollapsed ? '6px 14px' : '8px 14px',
          borderRadius: '24px',
          background: 'rgba(8, 17, 26, 0.94)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: isSimulating
            ? '1px solid rgba(245, 158, 11, 0.75)'
            : '1px solid rgba(255, 255, 255, 0.15)',
          boxShadow: isSimulating
            ? '0 12px 36px -6px rgba(245, 158, 11, 0.4), 0 0 20px rgba(245, 158, 11, 0.2)'
            : '0 12px 36px -8px rgba(0, 0, 0, 0.75)',
          transition: 'all 240ms ease',
          maxWidth: 'calc(100vw - 32px)',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        {/* Header Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingRight: '4px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              background: isSimulating ? 'rgba(245, 158, 11, 0.25)' : 'rgba(35, 129, 151, 0.25)',
              color: isSimulating ? '#fde047' : '#67e8f9',
            }}
          >
            {isSimulating ? <Eye size={13} /> : <Sparkles size={13} />}
          </span>
          {!isCollapsed && (
            <span
              style={{
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: isSimulating ? '#fef08a' : 'rgba(244, 239, 228, 0.85)',
                whiteSpace: 'nowrap',
              }}
            >
              {isSimulating ? 'Simulating View:' : 'Role View:'}
            </span>
          )}
        </div>

        {/* View Switching Buttons */}
        {!isCollapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {/* 1. 👑 Founder View Button */}
            <button
              type="button"
              onClick={() => handleSelectView('founder')}
              title="Switch to Platform Founder View (Owner controls, cap table, team management)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '16px',
                fontSize: '0.78rem',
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
                boxShadow: effectiveTier === 'founder' ? '0 0 12px rgba(234, 179, 8, 0.3)' : 'none',
              }}
            >
              <Crown size={14} style={{ color: '#facc15' }} />
              <span>Founder View</span>
            </button>

            {/* 2. 💼 Co-Founder View Button */}
            <button
              type="button"
              onClick={() => handleSelectView('cofounder')}
              title="Switch to Co-Founder Executive View (Executive summaries & project controls)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '16px',
                fontSize: '0.78rem',
                fontWeight: effectiveTier === 'cofounder' ? 700 : 500,
                border: effectiveTier === 'cofounder'
                  ? '1px solid rgba(35, 129, 151, 0.8)'
                  : '1px solid rgba(244, 239, 228, 0.1)',
                background: effectiveTier === 'cofounder'
                  ? 'linear-gradient(135deg, rgba(35, 129, 151, 0.35), rgba(8, 17, 24, 0.6))'
                  : 'rgba(255, 255, 255, 0.04)',
                color: effectiveTier === 'cofounder' ? '#67e8f9' : 'rgba(244, 239, 228, 0.75)',
                cursor: 'pointer',
                transition: 'all 160ms ease',
                boxShadow: effectiveTier === 'cofounder' ? '0 0 12px rgba(35, 129, 151, 0.3)' : 'none',
              }}
            >
              <Briefcase size={13} style={{ color: '#38bdf8' }} />
              <span>Co-Founder View</span>
            </button>

            {/* 3. 🎓 Student View Button */}
            <button
              type="button"
              onClick={() => handleSelectView('student')}
              title="Switch to Student Community View (Pure student experience with zero executive controls)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '16px',
                fontSize: '0.78rem',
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
                boxShadow: effectiveTier === 'student' ? '0 0 12px rgba(242, 137, 37, 0.3)' : 'none',
              }}
            >
              <GraduationCap size={14} style={{ color: '#fb923c' }} />
              <span>Student View</span>
            </button>

            {/* Reset to Actual Role Button */}
            {isSimulating && (
              <button
                type="button"
                onClick={handleReset}
                title={`Reset view back to your actual ${actualTier === 'founder' ? 'Founder' : 'Co-Founder'} role`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 10px',
                  borderRadius: '16px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  background: 'rgba(239, 68, 68, 0.15)',
                  color: '#fca5a5',
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                }}
              >
                <RotateCcw size={12} />
                <span>Reset View</span>
              </button>
            )}
          </div>
        )}

        {/* Collapse / Expand Toggle Button */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? 'Expand Role Switcher Toolbar' : 'Collapse Role Switcher Toolbar'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            border: '1px solid rgba(244, 239, 228, 0.15)',
            background: 'rgba(255, 255, 255, 0.06)',
            color: 'rgba(244, 239, 228, 0.8)',
            cursor: 'pointer',
            marginLeft: '2px',
          }}
        >
          {isCollapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>
    </aside>
  )
}
