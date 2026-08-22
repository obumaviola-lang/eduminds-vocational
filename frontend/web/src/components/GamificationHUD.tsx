/**
 * GamificationHUD.tsx
 *
 * Gamification HUD & Status Bar for EduMinds Vocational
 *
 * Displays live student XP, level progression, daily streak flames,
 * unlocked milestone badges, and leaderboard rankings across the platform.
 */

import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Flame,
  Award,
  Trophy,
  X,
  Loader2,
  CheckCircle2,
  Lock,
} from 'lucide-react'
import { API_ORIGIN } from '../api/config'
import { getStoredToken } from '../lib/auth'

// ── Types ─────────────────────────────────────────────────────────────────────

interface BadgeItem {
  id: string
  name: string
  description: string
  icon: string
  category: string
  is_unlocked: boolean
  unlocked_at?: string
}

interface GamificationStatus {
  user_id: number
  username: string
  full_name?: string
  xp: number
  level: number
  level_title: string
  xp_in_current_level: number
  xp_for_next_level: number
  level_progress_percent: number
  streak_days: number
  is_streak_active_today: boolean
  total_tasks_completed: number
  badges: BadgeItem[]
}

interface LeaderboardEntry {
  rank: number
  user_id: number
  username: string
  full_name?: string
  avatar_initials: string
  xp: number
  level: number
  level_title: string
  streak_days: number
  badges_count: number
  primary_track?: string
}

export default function GamificationHUD() {
  const [status, setStatus] = useState<GamificationStatus | null>(null)
  const [showBadgesModal, setShowBadgesModal] = useState(false)
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [userRank, setUserRank] = useState<number | null>(null)
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false)

  useEffect(() => {
    const token = getStoredToken()
    if (!token) return

    axios
      .get<GamificationStatus>(`${API_ORIGIN}/api/v1/gamification/status`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setStatus(res.data))
      .catch(() => {})
  }, [])

  function handleOpenLeaderboard() {
    setShowLeaderboardModal(true)
    setLoadingLeaderboard(true)
    const token = getStoredToken()
    const headers: Record<string, string> = {}
    if (token) headers['Authorization'] = `Bearer ${token}`

    axios
      .get<{ leaderboard: LeaderboardEntry[]; current_user_rank?: number }>(
        `${API_ORIGIN}/api/v1/gamification/leaderboard`,
        { headers }
      )
      .then((res) => {
        setLeaderboard(res.data.leaderboard || [])
        setUserRank(res.data.current_user_rank || null)
      })
      .catch(() => setLeaderboard([]))
      .finally(() => setLoadingLeaderboard(false))
  }

  if (!status) return null

  const unlockedCount = status.badges.filter((b) => b.is_unlocked).length

  return (
    <>
      {/* ── Top Floating HUD Pill ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '6px 14px',
          borderRadius: '16px',
          background: 'rgba(12, 24, 34, 0.85)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(34, 211, 238, 0.25)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
        }}
      >
        {/* Streak Flame */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            color: '#f97316',
            fontSize: '0.82rem',
            fontWeight: 800,
          }}
          title={`${status.streak_days} Day Learning Streak`}
        >
          <Flame size={16} fill="#f97316" />
          <span>{status.streak_days}d</span>
        </div>

        <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.1)' }} />

        {/* Level & XP Progress */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '120px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem' }}>
            <span style={{ fontWeight: 800, color: '#22d3ee' }}>
              Lvl {status.level} {status.level_title.split(' ')[0]}
            </span>
            <span style={{ color: 'rgba(244,239,228,0.6)', fontFamily: 'monospace' }}>
              {status.xp} XP
            </span>
          </div>

          {/* Mini XP Progress Bar */}
          <div style={{ width: '100%', height: '5px', borderRadius: '3px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${status.level_progress_percent}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #22d3ee 0%, #a855f7 100%)',
                borderRadius: '3px',
                transition: 'width 0.3s',
              }}
            />
          </div>
        </div>

        <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.1)' }} />

        {/* Badges Button */}
        <button
          onClick={() => setShowBadgesModal(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'none',
            border: 'none',
            color: '#fbbf24',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            padding: 0,
          }}
          title="View Unlocked Badges"
        >
          <Award size={15} />
          <span>{unlockedCount}/{status.badges.length}</span>
        </button>

        {/* Leaderboard Button */}
        <button
          onClick={handleOpenLeaderboard}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'rgba(168,85,247,0.15)',
            border: '1px solid rgba(168,85,247,0.3)',
            borderRadius: '8px',
            color: '#c084fc',
            fontSize: '0.72rem',
            fontWeight: 700,
            cursor: 'pointer',
            padding: '3px 8px',
          }}
        >
          <Trophy size={13} />
          <span>Rank</span>
        </button>
      </div>

      {/* ── BADGES MODAL ── */}
      {showBadgesModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              maxWidth: '600px',
              width: '100%',
              borderRadius: '20px',
              background: '#0c1822',
              border: '1px solid rgba(251,191,36,0.3)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.7)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <button
              onClick={() => setShowBadgesModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'rgba(255,255,255,0.06)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(244,239,228,0.6)',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#fbbf24' }}>
                Vocational Achievements
              </span>
              <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                Milestone Trophies ({unlockedCount} / {status.badges.length} Unlocked)
              </h3>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '10px' }}>
              {status.badges.map((b) => (
                <div
                  key={b.id}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    background: b.is_unlocked ? 'rgba(251,191,36,0.06)' : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${b.is_unlocked ? 'rgba(251,191,36,0.3)' : 'rgba(255,255,255,0.06)'}`,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    opacity: b.is_unlocked ? 1 : 0.5,
                  }}
                >
                  <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{b.icon}</span>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ fontSize: '0.86rem', color: b.is_unlocked ? '#f4efe4' : 'rgba(244,239,228,0.5)' }}>
                        {b.name}
                      </strong>
                      {b.is_unlocked ? (
                        <CheckCircle2 size={12} style={{ color: '#4ade80' }} />
                      ) : (
                        <Lock size={12} style={{ color: 'rgba(244,239,228,0.4)' }} />
                      )}
                    </div>
                    <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: 'rgba(244,239,228,0.6)', lineHeight: 1.3 }}>
                      {b.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── LEADERBOARD MODAL ── */}
      {showLeaderboardModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              maxWidth: '600px',
              width: '100%',
              borderRadius: '20px',
              background: '#0c1822',
              border: '1px solid rgba(168,85,247,0.3)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.7)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <button
              onClick={() => setShowLeaderboardModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'rgba(255,255,255,0.06)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(244,239,228,0.6)',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#c084fc' }}>
                Platform Rankings
              </span>
              <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                Vocational Leaderboard
              </h3>
              {userRank && (
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#22d3ee', fontWeight: 600 }}>
                  Your Current Rank: #{userRank} · {status.xp} XP
                </p>
              )}
            </div>

            {loadingLeaderboard ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <Loader2 size={24} className="spin" style={{ margin: '0 auto', color: '#c084fc' }} />
              </div>
            ) : leaderboard.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'rgba(244,239,228,0.5)' }}>
                No ranked students yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {leaderboard.map((entry) => {
                  const isMe = entry.user_id === status.user_id
                  return (
                    <div
                      key={entry.user_id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '12px',
                        background: isMe ? 'rgba(34,211,238,0.12)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${isMe ? 'rgba(34,211,238,0.35)' : 'rgba(255,255,255,0.06)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {/* Rank Badge */}
                        <div
                          style={{
                            width: '24px',
                            fontWeight: 800,
                            fontSize: '0.86rem',
                            color: entry.rank === 1 ? '#fbbf24' : entry.rank === 2 ? '#94a3b8' : entry.rank === 3 ? '#b45309' : 'rgba(244,239,228,0.5)',
                            textAlign: 'center',
                          }}
                        >
                          {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`}
                        </div>

                        {/* Avatar Initials */}
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            color: '#fff',
                          }}
                        >
                          {entry.avatar_initials}
                        </div>

                        <div>
                          <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#f4efe4' }}>
                            {entry.full_name || entry.username} {isMe && '(You)'}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'rgba(244,239,228,0.5)' }}>
                            Lvl {entry.level} {entry.level_title} {entry.primary_track ? `· ${entry.primary_track}` : ''}
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#22d3ee' }}>
                          {entry.xp} XP
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#f97316', fontWeight: 600 }}>
                          🔥 {entry.streak_days}d streak
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
