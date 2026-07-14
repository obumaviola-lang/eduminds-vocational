import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, Wrench, Upload, TrendingUp, Award, MessageSquare, Library, Video, Plus, PlayCircle } from 'lucide-react'
import axios from 'axios'
import RoadmapDashboard from './RoadmapDashboard'
import { API_ORIGIN, BASE_URL, normalizeSkillOption } from '../api/config'

type DashboardProps = {
  role: string
  onLogout: () => void
}

type ApiStatus = 'checking' | 'online' | 'offline'

// ── Admin: Mentor Interactions Panel ────────────────────────────────────────

interface MentorReview {
  id: number
  submission_id: number
  submission_type: string
  reviewer_id: number
  comment: string
  voice_note_url: string | null
  created_at: string
}

function AdminMentorPanel() {
  const [reviews, setReviews] = useState<MentorReview[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token) { setLoading(false); return }

    axios
      .get<MentorReview[]>(`${BASE_URL}/mentor-reviews/admin/all`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 10_000,
      })
      .then((res) => setReviews(res.data ?? []))
      .catch(() => { /* silently skip */ })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div
      style={{
        padding: '20px',
        borderRadius: '20px',
        border: '1px solid rgba(99,102,241,0.2)',
        background: 'rgba(99,102,241,0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <MessageSquare size={16} style={{ color: '#6366f1' }} />
        <p
          style={{
            margin: 0,
            fontSize: '0.78rem',
            fontWeight: 700,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            color: '#6366f1',
          }}
        >
          Mentor-Student Interactions
        </p>
      </div>

      {loading && <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(244,239,228,0.4)' }}>Loading…</p>}
      {!loading && reviews.length === 0 && (
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(244,239,228,0.35)' }}>
          No mentor reviews submitted yet.
        </p>
      )}
      {reviews.map((review) => (
        <div
          key={review.id}
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            border: '1px solid rgba(244,239,228,0.08)',
            background: 'rgba(244,239,228,0.03)',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', marginBottom: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#818cf8', textTransform: 'uppercase' }}>
              {review.submission_type}
            </span>
            <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.3)' }}>
              {review.submission_type} #{review.submission_id} · Reviewer #{review.reviewer_id}
            </span>
            <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.3)', marginLeft: 'auto' }}>
              {new Date(review.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#f4efe4', lineHeight: 1.5 }}>{review.comment}</p>
        </div>
      ))}
    </div>
  )
}

// ── Admin: Video URL Assignment Panel ──────────────────────────────────────

interface VocationalSkillBasic {
  id: number
  title: string
  category: string
}

interface ChapterBasic {
  id: number
  title: string
  start_time: number
  video_url: string | null
  reading_material: string | null
  week_number: number | null
}

interface DashboardCourseProgress {
  course_id: number
  course_title: string
  completed_weeks: number
  total_weeks: number
  progress_percentage: number
  next_lesson_title: string | null
}

interface DashboardResponse {
  user_id: number
  enrolled_courses: DashboardCourseProgress[]
}

function LearnerProgressSnapshot() {
  const token = localStorage.getItem('access_token')
  const [loading, setLoading] = useState(Boolean(token))
  const [error, setError] = useState<string | null>(null)
  const [courses, setCourses] = useState<DashboardCourseProgress[]>([])

  useEffect(() => {
    if (!token) return

    async function loadDashboard() {
      try {
        const me = await axios.get<{ id: number }>(`${BASE_URL}/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 10000,
        })

        const dashboard = await axios.get<DashboardResponse>(
          `${BASE_URL}/dashboard/${me.data.id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000,
          },
        )
        setCourses(dashboard.data.enrolled_courses)
      } catch (error) {
        console.error('Failed to load learner dashboard progress', error)
        setError('Unable to load dashboard progress. Please check your connection and retry.')
      } finally {
        setLoading(false)
      }
    }

    void loadDashboard()
  }, [token])

  if (!token) return null

  // Show the newest enrollment first (backend orders by created_at desc).
  const latestCourse = courses[0]

  return (
    <div
      style={{
        marginTop: '16px',
        padding: '16px',
        borderRadius: '14px',
        border: '1px solid rgba(34,211,238,0.2)',
        background: 'rgba(34,211,238,0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <p style={{ margin: 0, fontSize: '0.78rem', letterSpacing: '0.05em', textTransform: 'uppercase', color: '#22d3ee', fontWeight: 700 }}>
        Learning Progress
      </p>

      {loading && <p style={{ margin: 0, color: 'rgba(244,239,228,0.55)', fontSize: '0.85rem' }}>Loading dashboard…</p>}
      {!loading && error && <p style={{ margin: 0, color: '#fca5a5', fontSize: '0.85rem' }}>{error}</p>}
      {!loading && !error && !latestCourse && (
        <p style={{ margin: 0, color: 'rgba(244,239,228,0.45)', fontSize: '0.85rem' }}>
          You are not enrolled in any course yet.
        </p>
      )}

      {!loading && !error && latestCourse && (
        <>
          <p style={{ margin: 0, fontSize: '0.92rem', color: '#f4efe4', fontWeight: 600 }}>{latestCourse.course_title}</p>
          <div style={{ width: '100%', height: '10px', borderRadius: '999px', background: 'rgba(244,239,228,0.14)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.max(0, Math.min(latestCourse.progress_percentage, 100))}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #22d3ee, #14b8a6)',
              }}
            />
          </div>
          <p style={{ margin: 0, color: 'rgba(244,239,228,0.7)', fontSize: '0.82rem' }}>
            {latestCourse.progress_percentage}% complete, Week {latestCourse.completed_weeks}/{latestCourse.total_weeks}
          </p>
          <p style={{ margin: 0, color: '#f4efe4', fontSize: '0.85rem' }}>
            Next Lesson: {latestCourse.next_lesson_title ?? 'Complete your current lesson to unlock the next one.'}
          </p>
        </>
      )}
    </div>
  )
}

function AdminVideoPanel() {
  const [skills, setSkills] = useState<VocationalSkillBasic[]>([])
  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(null)
  const [chapters, setChapters] = useState<ChapterBasic[]>([])
  const [editingChapter, setEditingChapter] = useState<ChapterBasic | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [readingMaterial, setReadingMaterial] = useState('')
  const [newChapterTitle, setNewChapterTitle] = useState('')
  const [newChapterStart, setNewChapterStart] = useState('')
  const [newChapterWeek, setNewChapterWeek] = useState('')
  const [newReadingMaterial, setNewReadingMaterial] = useState('')
  const [saving, setSaving] = useState(false)
  const [creating, setCreating] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [chaptersLoading, setChaptersLoading] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    setLoading(true)
    axios
      .get<VocationalSkillBasic[]>(`${BASE_URL}/skills`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 10000,
      })
      .then((res) => setSkills((res.data ?? []).map(normalizeSkillOption).filter((skill) => skill.title)))
      .catch((err) => { console.error('Failed to load skills:', err) })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedSkillId) { setChapters([]); return }
    const token = localStorage.getItem('access_token')
    setChaptersLoading(true)
    axios
      .get<ChapterBasic[]>(`${BASE_URL}/chapters/${selectedSkillId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 10000,
      })
      .then((res) => setChapters(res.data ?? []))
      .catch(() => setChapters([]))
      .finally(() => setChaptersLoading(false))
  }, [selectedSkillId])

  async function handleSaveVideoUrl(chapterId: number) {
    setSaving(true)
    setMessage(null)
    const token = localStorage.getItem('access_token')
    try {
      await axios.put(
        `${BASE_URL}/chapters/${chapterId}`,
        { video_url: videoUrl || null, reading_material: readingMaterial || null },
        { headers: token ? { Authorization: `Bearer ${token}` } : {}, timeout: 10000 },
      )
      setChapters((prev) => prev.map((ch) =>
        ch.id === chapterId
          ? { ...ch, video_url: videoUrl || null, reading_material: readingMaterial || null }
          : ch
      ))
      setEditingChapter(null)
      setVideoUrl('')
      setReadingMaterial('')
      setMessage({ type: 'ok', text: 'Chapter saved.' })
    } catch {
      setMessage({ type: 'err', text: 'Failed to save. Check your connection.' })
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateChapter() {
    if (!selectedSkillId || !newChapterTitle.trim()) return
    setCreating(true)
    setMessage(null)
    const token = localStorage.getItem('access_token')
    try {
      const res = await axios.post<ChapterBasic>(
        `${BASE_URL}/chapters/`,
        {
          vocational_skill_id: selectedSkillId,
          title: newChapterTitle.trim(),
          start_time: parseFloat(newChapterStart) || 0,
          week_number: newChapterWeek ? parseInt(newChapterWeek) : null,
          video_url: videoUrl || null,
          reading_material: newReadingMaterial || null,
          order_index: chapters.length,
          checklist_items: [],
        },
        { headers: token ? { Authorization: `Bearer ${token}` } : {}, timeout: 10000 },
      )
      setChapters((prev) => [...prev, res.data])
      setNewChapterTitle('')
      setNewChapterStart('')
      setNewChapterWeek('')
      setVideoUrl('')
      setNewReadingMaterial('')
      setMessage({ type: 'ok', text: 'Chapter created.' })
    } catch {
      setMessage({ type: 'err', text: 'Failed to create chapter.' })
    } finally {
      setCreating(false)
    }
  }

  async function handleSeedClassroom() {
    setSeeding(true)
    setMessage(null)
    const token = localStorage.getItem('access_token')
    try {
      await axios.post(
        `${BASE_URL}/internal/seed`,
        {},
        { headers: token ? { Authorization: `Bearer ${token}` } : {}, timeout: 30000 },
      )
      setMessage({ type: 'ok', text: 'Vocational skill tracks seeded: Marine Engine Repair, Welding, Aquaculture, and more.' })
      // Refresh chapters if a skill is selected
      if (selectedSkillId) {
        setChaptersLoading(true)
        axios
          .get<ChapterBasic[]>(`${BASE_URL}/chapters/${selectedSkillId}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            timeout: 10000,
          })
          .then((res) => setChapters(res.data ?? []))
          .catch(() => { /* silently skip */ })
          .finally(() => setChaptersLoading(false))
      }
    } catch {
      setMessage({ type: 'err', text: 'Seed failed. Check server logs.' })
    } finally {
      setSeeding(false)
    }
  }

  return (
    <div
      style={{
        padding: '20px',
        borderRadius: '20px',
        border: '1px solid rgba(242,137,37,0.2)',
        background: 'rgba(242,137,37,0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        marginTop: '16px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Video size={16} style={{ color: '#f28925' }} />
        <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#f28925' }}>
          Video Assignment — Chapters
        </p>
      </div>

      <div>
        <label style={{ display: 'block', fontSize: '0.78rem', color: 'rgba(244,239,228,0.55)', marginBottom: '4px' }}>
          Select Track
        </label>
        <select
          value={selectedSkillId ?? ''}
          onChange={(e) => setSelectedSkillId(e.target.value ? Number(e.target.value) : null)}
          disabled={loading}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: '10px',
            border: '1px solid rgba(244,239,228,0.15)',
            background: 'rgba(244,239,228,0.06)',
            color: '#f4efe4',
            fontSize: '0.875rem',
            outline: 'none',
          }}
        >
          <option value="">{loading ? 'Loading…' : 'Choose a track…'}</option>
          {skills.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
      </div>

      {selectedSkillId && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'rgba(244,239,228,0.45)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Chapters {chaptersLoading ? '(loading…)' : `(${chapters.length})`}
          </p>
          {chapters.map((ch) => (
            <div key={ch.id} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(244,239,228,0.08)', background: 'rgba(244,239,228,0.03)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f4efe4' }}>{ch.title}</span>
                  {ch.week_number && <span style={{ marginLeft: '6px', fontSize: '0.72rem', color: 'rgba(244,239,228,0.4)' }}>Wk {ch.week_number}</span>}
                </div>
                <button
                  onClick={() => { setEditingChapter(ch); setVideoUrl(ch.video_url ?? ''); setReadingMaterial(ch.reading_material ?? '') }}
                  style={{ padding: '3px 8px', borderRadius: '6px', border: '1px solid rgba(242,137,37,0.3)', background: 'rgba(242,137,37,0.06)', color: '#f28925', fontSize: '0.72rem', cursor: 'pointer' }}
                >
                  Edit
                </button>
              </div>
              {ch.video_url && (
                <p style={{ margin: 0, fontSize: '0.72rem', color: 'rgba(34,211,238,0.7)', wordBreak: 'break-all' }}>
                  {ch.video_url.length > 60 ? ch.video_url.slice(0, 60) + '…' : ch.video_url}
                </p>
              )}
              {editingChapter?.id === ch.id && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://example.com/video.mp4 or .m3u8"
                    style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(244,239,228,0.15)', background: 'rgba(244,239,228,0.06)', color: '#f4efe4', fontSize: '0.82rem', outline: 'none', width: '100%' }}
                  />
                  <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.45)', marginBottom: '2px' }}>
                    Reading Material (Markdown supported)
                  </label>
                  <textarea
                    value={readingMaterial}
                    onChange={(e) => setReadingMaterial(e.target.value)}
                    placeholder={'## Week Title\n\nEnter reading material in Markdown...'}
                    rows={6}
                    style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(244,239,228,0.15)', background: 'rgba(244,239,228,0.06)', color: '#f4efe4', fontSize: '0.82rem', outline: 'none', width: '100%', resize: 'vertical', fontFamily: 'monospace' }}
                  />
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={() => handleSaveVideoUrl(ch.id)} disabled={saving} style={{ flex: 1, padding: '6px', borderRadius: '8px', border: '1px solid rgba(34,211,238,0.3)', background: 'rgba(34,211,238,0.08)', color: '#22d3ee', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button onClick={() => { setEditingChapter(null); setVideoUrl(''); setReadingMaterial('') }} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid rgba(244,239,228,0.1)', background: 'transparent', color: 'rgba(244,239,228,0.5)', fontSize: '0.8rem', cursor: 'pointer' }}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedSkillId && (
        <div style={{ borderTop: '1px solid rgba(244,239,228,0.08)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Plus size={13} style={{ color: '#f28925' }} />
            <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700, color: '#f28925', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Add Chapter</p>
          </div>
          <input
            type="text"
            value={newChapterTitle}
            onChange={(e) => setNewChapterTitle(e.target.value)}
            placeholder="Chapter title"
            style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(244,239,228,0.15)', background: 'rgba(244,239,228,0.06)', color: '#f4efe4', fontSize: '0.82rem', outline: 'none' }}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="number"
              min={0}
              value={newChapterStart}
              onChange={(e) => setNewChapterStart(e.target.value)}
              placeholder="Start time (s)"
              style={{ flex: 1, padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(244,239,228,0.15)', background: 'rgba(244,239,228,0.06)', color: '#f4efe4', fontSize: '0.82rem', outline: 'none' }}
            />
            <input
              type="number"
              min={1}
              max={12}
              value={newChapterWeek}
              onChange={(e) => setNewChapterWeek(e.target.value)}
              placeholder="Week #"
              style={{ flex: 1, padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(244,239,228,0.15)', background: 'rgba(244,239,228,0.06)', color: '#f4efe4', fontSize: '0.82rem', outline: 'none' }}
            />
          </div>
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="Video URL (optional)"
            style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(244,239,228,0.15)', background: 'rgba(244,239,228,0.06)', color: '#f4efe4', fontSize: '0.82rem', outline: 'none' }}
          />
          <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.45)', marginBottom: '2px' }}>
            Reading Material (Markdown supported)
          </label>
          <textarea
            value={newReadingMaterial}
            onChange={(e) => setNewReadingMaterial(e.target.value)}
            placeholder={'## Week Title\n\nEnter reading material in Markdown...'}
            rows={4}
            style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(244,239,228,0.15)', background: 'rgba(244,239,228,0.06)', color: '#f4efe4', fontSize: '0.82rem', outline: 'none', resize: 'vertical', fontFamily: 'monospace' }}
          />
          <button
            onClick={handleCreateChapter}
            disabled={creating || !newChapterTitle.trim()}
            style={{ padding: '8px', borderRadius: '10px', border: '1px solid rgba(242,137,37,0.4)', background: 'rgba(242,137,37,0.08)', color: '#f28925', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
          >
            {creating ? 'Creating…' : '+ Create Chapter'}
          </button>
        </div>
      )}

      {/* Seed classroom content button */}
      <div style={{ borderTop: '1px solid rgba(244,239,228,0.08)', paddingTop: '14px' }}>
        <button
          onClick={handleSeedClassroom}
          disabled={seeding}
          style={{
            width: '100%',
            padding: '9px',
            borderRadius: '10px',
            border: '1px solid rgba(134,239,172,0.3)',
            background: 'rgba(134,239,172,0.06)',
            color: '#86efac',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: seeding ? 'wait' : 'pointer',
          }}
        >
          {seeding ? 'Seeding…' : '🌱 Seed Weeks 1–3 (Welding · Marine · Aquaculture)'}
        </button>
        <p style={{ margin: '4px 0 0', fontSize: '0.72rem', color: 'rgba(244,239,228,0.35)' }}>
          Adds placeholder videos, reading material, and safety checklists for the first 3 weeks of the three featured tracks. Safe to run multiple times.
        </p>
      </div>

      {message && (
        <p style={{ margin: 0, fontSize: '0.82rem', color: message.type === 'ok' ? '#86efac' : '#fca5a5' }}>
          {message.text}
        </p>
      )}
    </div>
  )
}

function SystemStatus() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')

  useEffect(() => {
    let cancelled = false

    async function ping() {
      if (document.hidden) {
        return
      }
      try {
        const res = await fetch(`${API_ORIGIN}/health`, { method: 'GET' })
        if (!cancelled) {
          setApiStatus(res.ok ? 'online' : 'offline')
        }
      } catch {
        if (!cancelled) {
          setApiStatus('offline')
        }
      }
    }

    void ping()
    const interval = setInterval(() => { void ping() }, 30_000)
    document.addEventListener('visibilitychange', ping)
    return () => {
      cancelled = true
      clearInterval(interval)
      document.removeEventListener('visibilitychange', ping)
    }
  }, [])

  const dotClass =
    apiStatus === 'online'
      ? 'system-status-dot system-status-dot--online'
      : apiStatus === 'offline'
        ? 'system-status-dot system-status-dot--offline'
        : 'system-status-dot system-status-dot--checking'

  const label =
    apiStatus === 'online' ? 'API Online' : apiStatus === 'offline' ? 'API Unreachable' : 'Checking…'

  return (
    <footer className="system-status-bar">
      <span className={dotClass} aria-hidden="true" />
      <span className="system-status-label">{label}</span>
    </footer>
  )
}

export default function Dashboard({ role, onLogout }: DashboardProps) {
  const isAdmin = role.toLowerCase() === 'admin'

  return (
    <section className="dashboard-shell">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <div>
            <p className="eyebrow">Session Established</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Link
              to="/classroom"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <PlayCircle size={16} />
              <span>Watch</span>
            </Link>
            <Link
              to="/upload-practical"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <Upload size={16} />
              <span>Upload Practical</span>
            </Link>
            <Link
              to="/progress"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <TrendingUp size={16} />
              <span>My Progress</span>
            </Link>
            <Link
              to="/portfolio/me"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <Award size={16} />
              <span>My Portfolio</span>
            </Link>
            <Link
              to="/dashboard/classroom"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <PlayCircle size={16} />
              <span>Classroom</span>
            </Link>
            <Link
              to="/resource-hub"
              className="ghost-button"
              style={{ display: 'inline-flex', textDecoration: 'none' }}
            >
              <Library size={16} />
              <span>Resource Hub</span>
            </Link>

            <button className="ghost-button" type="button" onClick={onLogout}>
              <LogOut size={18} />
              <span>Log out</span>
            </button>
          </div>
        </div>

        <div className="status-tile">
          <div className="status-icon">
            <Wrench size={20} />
          </div>
          <div>
            <p className="status-label">Signed-in role</p>
            <p className="status-value">{role}</p>
          </div>
        </div>

        <RoadmapDashboard role={role} />
        <LearnerProgressSnapshot />

        {isAdmin && <AdminMentorPanel />}
        {isAdmin && <AdminVideoPanel />}

        <SystemStatus />
      </div>
    </section>
  )
}
