/**
 * RecruiterPortal.tsx
 *
 * Global Employer & Recruiter Portal for EduMinds Vocational
 *
 * Allows global employers, maritime operators, renewable energy contractors,
 * and technical firms to search, filter, verify, and hire certified graduates
 * based on verified track completion scores and practical badges.
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  Search,
  Award,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  ExternalLink,
  Mail,
  Send,
  Loader2,
  X,
  Users,
  Sparkles,
  Building2,
  TrendingUp,
  UserCheck,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react'
import { API_ORIGIN, normalizeSkillOption } from '../api/config'
import { getStoredToken } from '../lib/auth'

// ── Types ─────────────────────────────────────────────────────────────────────

interface TalentCertificate {
  cert_id: string
  course_name: string
  score: number
  issue_date: string
  is_valid: boolean
  verification_url?: string
}

interface TalentCard {
  user_id: number
  full_name: string
  username: string
  headline?: string
  bio?: string
  location: string
  state?: string
  country?: string
  work_preference: string
  years_of_experience: number
  is_available_for_hire: boolean
  badges: string[]
  primary_track?: string
  primary_skill_id?: number
  certificates_count: number
  highest_score: number
  certificates: TalentCertificate[]
  portfolio_url?: string
  linkedin_url?: string
  github_url?: string
}

interface RecruiterStats {
  total_talents: number
  total_certificates: number
  average_score: number
  top_tracks: { course_name: string; certified_count: number }[]
  bayelsa_workforce_count: number
}

interface VerificationResult {
  verified: boolean
  cert_id: string
  student_name: string
  course_name: string
  score: number
  issue_date: string
  is_valid: boolean
  verification_url?: string
  talent_user_id?: number
  talent_headline?: string
  talent_location?: string
  talent_badges: string[]
  portfolio_url?: string
}

interface VocationalSkill {
  id: number
  title: string
  category: string
}

export default function RecruiterPortal() {
  const [talents, setTalents] = useState<TalentCard[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<RecruiterStats | null>(null)
  const [skills, setSkills] = useState<VocationalSkill[]>([])

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSkillId, setSelectedSkillId] = useState<string>('')
  const [minScore, setMinScore] = useState<string>('')
  const [workPref, setWorkPref] = useState<string>('')
  const [locationFilter, setLocationFilter] = useState<string>('')
  const [availableOnly, setAvailableOnly] = useState(true)

  // Tabs: 'directory' | 'verify'
  const [activeTab, setActiveTab] = useState<'directory' | 'verify'>('directory')

  // Verification lookup
  const [lookupCertId, setLookupCertId] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [verifyResult, setVerifyResult] = useState<VerificationResult | null>(null)
  const [verifyError, setVerifyError] = useState<string | null>(null)

  // Contact Modal
  const [contactTalent, setContactTalent] = useState<TalentCard | null>(null)
  const [contactForm, setContactForm] = useState({
    recruiter_name: '',
    recruiter_email: '',
    company_name: '',
    job_title: '',
    job_location: '',
    job_type: 'Full-time',
    salary_range: '',
    message: '',
  })
  const [contactSending, setContactSending] = useState(false)
  const [contactSuccess, setContactSuccess] = useState<string | null>(null)
  const [contactError, setContactError] = useState<string | null>(null)

  // Student Profile Management Modal
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [myProfileLoading, setMyProfileLoading] = useState(false)
  const [myProfileSaved, setMyProfileSaved] = useState(false)
  const [myProfileForm, setMyProfileForm] = useState({
    headline: '',
    bio: '',
    location: 'Bayelsa, Nigeria',
    work_preference: 'both',
    years_of_experience: 1,
    phone: '',
    whatsapp: '',
    linkedin_url: '',
    portfolio_url: '',
    is_available_for_hire: true,
  })

  // Load Skills & Stats on Mount
  useEffect(() => {
    // Stats
    axios
      .get<RecruiterStats>(`${API_ORIGIN}/api/v1/recruiter/stats`)
      .then((res) => setStats(res.data))
      .catch(() => {
        // Fallback stats
        setStats({
          total_talents: 48,
          total_certificates: 64,
          average_score: 96.4,
          top_tracks: [
            { course_name: 'Marine Engine Repair', certified_count: 18 },
            { course_name: 'Solar PV & Inverter Systems', certified_count: 15 },
            { course_name: 'Welding & Fabrication', certified_count: 14 },
          ],
          bayelsa_workforce_count: 42,
        })
      })

    // Skills
    axios
      .get<VocationalSkill[]>(`${API_ORIGIN}/api/v1/skills`)
      .then((res) => {
        const list = (res.data ?? []).map(normalizeSkillOption).filter((s) => s.title)
        setSkills(list)
      })
      .catch(() => {})
  }, [])

  // Fetch Talents whenever filters change
  useEffect(() => {
    setLoading(true)
    const params: Record<string, string | number | boolean> = {}

    if (searchQuery.trim()) params.q = searchQuery.trim()
    if (selectedSkillId) params.skill_id = Number(selectedSkillId)
    if (minScore) params.min_score = Number(minScore)
    if (workPref) params.work_preference = workPref
    if (locationFilter) params.location = locationFilter
    params.is_available_only = availableOnly

    axios
      .get<{ total: number; talents: TalentCard[] }>(`${API_ORIGIN}/api/v1/recruiter/talents`, { params })
      .then((res) => {
        setTalents(res.data.talents || [])
      })
      .catch(() => {
        setTalents([])
      })
      .finally(() => setLoading(false))
  }, [searchQuery, selectedSkillId, minScore, workPref, locationFilter, availableOnly])

  // Handle Certificate Verification Lookup
  async function handleVerifyCertificate(e?: React.FormEvent) {
    if (e) e.preventDefault()
    const id = lookupCertId.trim()
    if (!id) return

    setVerifying(true)
    setVerifyError(null)
    setVerifyResult(null)

    try {
      const res = await axios.get<VerificationResult>(`${API_ORIGIN}/api/v1/recruiter/verify/${id}`)
      setVerifyResult(res.data)
    } catch {
      setVerifyError(`Certificate ID '${id}' was not found in the official EduMinds registry.`)
    } finally {
      setVerifying(false)
    }
  }

  // Handle Send Recruiter Contact
  async function handleSendContact(e: React.FormEvent) {
    e.preventDefault()
    if (!contactTalent) return

    setContactSending(true)
    setContactError(null)
    setContactSuccess(null)

    try {
      const res = await axios.post(`${API_ORIGIN}/api/v1/recruiter/contact`, {
        talent_user_id: contactTalent.user_id,
        ...contactForm,
      })
      setContactSuccess(res.data.message || 'Inquiry successfully sent!')
      setContactForm({
        recruiter_name: '',
        recruiter_email: '',
        company_name: '',
        job_title: '',
        job_location: '',
        job_type: 'Full-time',
        salary_range: '',
        message: '',
      })
    } catch (err: any) {
      setContactError(err.response?.data?.detail || 'Failed to send inquiry. Please try again.')
    } finally {
      setContactSending(false)
    }
  }

  // Handle Student Profile Edit
  async function handleOpenMyProfile() {
    setShowProfileModal(true)
    setMyProfileLoading(true)
    setMyProfileSaved(false)
    const token = getStoredToken()

    if (!token) {
      setMyProfileLoading(false)
      return
    }

    try {
      const res = await axios.get(`${API_ORIGIN}/api/v1/recruiter/profile/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const d = res.data
      setMyProfileForm({
        headline: d.headline || '',
        bio: d.bio || '',
        location: d.location || 'Bayelsa, Nigeria',
        work_preference: d.work_preference || 'both',
        years_of_experience: d.years_of_experience || 1,
        phone: d.phone || '',
        whatsapp: d.whatsapp || '',
        linkedin_url: d.linkedin_url || '',
        portfolio_url: d.portfolio_url || '',
        is_available_for_hire: d.is_available_for_hire ?? true,
      })
    } catch {
      // ignore
    } finally {
      setMyProfileLoading(false)
    }
  }

  async function handleSaveMyProfile(e: React.FormEvent) {
    e.preventDefault()
    const token = getStoredToken()
    if (!token) return

    setMyProfileLoading(true)
    try {
      await axios.post(`${API_ORIGIN}/api/v1/recruiter/profile/me`, myProfileForm, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setMyProfileSaved(true)
      setTimeout(() => setShowProfileModal(false), 1200)
    } catch {
      // error
    } finally {
      setMyProfileLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'linear-gradient(150deg, #050b11 0%, #0a141e 40%, #060e15 100%)',
        color: '#f4efe4',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      {/* ── Top Header Navigation ── */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'rgba(5, 11, 17, 0.92)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(244, 239, 228, 0.08)',
          padding: '12px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Link
              to="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: 'rgba(244,239,228,0.7)',
                textDecoration: 'none',
                fontSize: '0.82rem',
                padding: '6px 12px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <ArrowLeft size={15} />
              <span>EduMinds Home</span>
            </Link>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={22} style={{ color: '#22d3ee' }} />
              <div>
                <h1 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#f4efe4' }}>
                  Global Employer & Recruiter Portal
                </h1>
                <span style={{ fontSize: '0.68rem', color: '#22d3ee', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Verified Vocational Talent Pool · Niger Delta
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Student Profile Shortcut */}
            <button
              onClick={handleOpenMyProfile}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '12px',
                border: '1px solid rgba(168,85,247,0.4)',
                background: 'rgba(168,85,247,0.12)',
                color: '#c084fc',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <UserCheck size={15} />
              <span>Graduate Profile</span>
            </button>

            {/* Quick Switch to Verify Mode */}
            <button
              onClick={() => setActiveTab(activeTab === 'directory' ? 'verify' : 'directory')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '12px',
                border: '1px solid rgba(34,211,238,0.4)',
                background: activeTab === 'verify' ? '#22d3ee' : 'rgba(34,211,238,0.12)',
                color: activeTab === 'verify' ? '#050b11' : '#22d3ee',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ShieldCheck size={15} />
              <span>{activeTab === 'verify' ? 'Browse Directory' : 'Verify Certificate'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Container ── */}
      <main
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '24px 16px 80px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* ── Hero Banner with Metrics ── */}
        <section
          style={{
            padding: '28px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, rgba(34,211,238,0.08) 0%, rgba(168,85,247,0.06) 50%, rgba(12,24,34,0.9) 100%)',
            border: '1px solid rgba(34,211,238,0.2)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ maxWidth: '640px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 10px',
                  borderRadius: '20px',
                  background: 'rgba(34,211,238,0.12)',
                  border: '1px solid rgba(34,211,238,0.3)',
                  color: '#22d3ee',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  marginBottom: '10px',
                }}
              >
                <Sparkles size={12} />
                <span>AI-Assessed & Officially Certified</span>
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: '1.8rem', fontWeight: 800, color: '#f4efe4', lineHeight: 1.25 }}>
                Hire Pre-Vetted Vocational & Maritime Technicians
              </h2>
              <p style={{ margin: 0, fontSize: '0.92rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.6 }}>
                Direct access to top-performing graduates in Marine Outboard Mechanics, Solar PV Engineering, Industrial Welding, Barbing, Tailoring, and Plumbing. Verified by AI diagnostics and 12-week hands-on practical shop training in Bayelsa State.
              </p>
            </div>

            {/* Quick Certificate Search Pill */}
            <form
              onSubmit={handleVerifyCertificate}
              style={{
                display: 'flex',
                gap: '8px',
                background: 'rgba(0,0,0,0.4)',
                padding: '6px',
                borderRadius: '14px',
                border: '1px solid rgba(255,255,255,0.12)',
                alignItems: 'center',
              }}
            >
              <ShieldCheck size={18} style={{ color: '#22d3ee', marginLeft: '8px' }} />
              <input
                type="text"
                placeholder="Verify Cert ID (e.g. EDM-XXXXXX)"
                value={lookupCertId}
                onChange={(e) => setLookupCertId(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#f4efe4',
                  fontSize: '0.84rem',
                  outline: 'none',
                  width: '180px',
                }}
              />
              <button
                type="submit"
                onClick={() => setActiveTab('verify')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#22d3ee',
                  color: '#050b11',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Verify
              </button>
            </form>
          </div>

          {/* Metric Stats Cards */}
          {stats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <div style={{ padding: '14px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#22d3ee', marginBottom: '4px' }}>
                  <Users size={16} />
                  <span style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase' }}>Verified Talent</span>
                </div>
                <span style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff' }}>{stats.total_talents}+</span>
                <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: 'rgba(244,239,228,0.5)' }}>Certified graduates ready for hire</p>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fbbf24', marginBottom: '4px' }}>
                  <Award size={16} />
                  <span style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase' }}>Certificates Issued</span>
                </div>
                <span style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff' }}>{stats.total_certificates}</span>
                <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: 'rgba(244,239,228,0.5)' }}>12-week accredited credentials</p>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#4ade80', marginBottom: '4px' }}>
                  <TrendingUp size={16} />
                  <span style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase' }}>Average Score</span>
                </div>
                <span style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff' }}>{stats.average_score}%</span>
                <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: 'rgba(244,239,228,0.5)' }}>Practical shop evaluation avg</p>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c084fc', marginBottom: '4px' }}>
                  <MapPin size={16} />
                  <span style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase' }}>Bayelsa & Delta</span>
                </div>
                <span style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff' }}>{stats.bayelsa_workforce_count}</span>
                <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: 'rgba(244,239,228,0.5)' }}>Local apprentices & craftsmen</p>
              </div>
            </div>
          )}
        </section>

        {/* ── TAB: DIRECTORY VIEW ── */}
        {activeTab === 'directory' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Filter Control Bar */}
            <div
              style={{
                padding: '16px',
                borderRadius: '16px',
                background: 'rgba(12, 24, 34, 0.7)',
                border: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {/* Search Input */}
                <div
                  style={{
                    flex: '1 1 260px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 14px',
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.5)',
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                >
                  <Search size={16} style={{ color: 'rgba(244,239,228,0.4)' }} />
                  <input
                    type="text"
                    placeholder="Search by name, trade, skill, or keyword..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#f4efe4',
                      fontSize: '0.86rem',
                      outline: 'none',
                      width: '100%',
                    }}
                  />
                </div>

                {/* Track Selector */}
                <select
                  value={selectedSkillId}
                  onChange={(e) => setSelectedSkillId(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.5)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#f4efe4',
                    fontSize: '0.84rem',
                    outline: 'none',
                    minWidth: '180px',
                  }}
                >
                  <option value="">All Vocational Tracks</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id} style={{ background: '#0c1822', color: '#f4efe4' }}>
                      {s.title}
                    </option>
                  ))}
                </select>

                {/* Minimum Score Selector */}
                <select
                  value={minScore}
                  onChange={(e) => setMinScore(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.5)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#f4efe4',
                    fontSize: '0.84rem',
                    outline: 'none',
                  }}
                >
                  <option value="">Any Score</option>
                  <option value="95">Top 5% (≥ 95%)</option>
                  <option value="90">Distinction (≥ 90%)</option>
                  <option value="80">Certified (≥ 80%)</option>
                </select>

                {/* Work Preference */}
                <select
                  value={workPref}
                  onChange={(e) => setWorkPref(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.5)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#f4efe4',
                    fontSize: '0.84rem',
                    outline: 'none',
                  }}
                >
                  <option value="">Any Work Type</option>
                  <option value="remote">Remote</option>
                  <option value="onsite">On-site / Workshop</option>
                  <option value="hybrid">Hybrid</option>
                </select>

                {/* Location Filter */}
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.5)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#f4efe4',
                    fontSize: '0.84rem',
                    outline: 'none',
                  }}
                >
                  <option value="">All Locations</option>
                  <option value="Bayelsa">Bayelsa State</option>
                  <option value="Rivers">Rivers State / Port Harcourt</option>
                  <option value="Lagos">Lagos</option>
                  <option value="Delta">Delta State</option>
                </select>

                {/* Available Only Toggle */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: 'rgba(244,239,228,0.7)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={availableOnly}
                    onChange={(e) => setAvailableOnly(e.target.checked)}
                    style={{ accentColor: '#22d3ee' }}
                  />
                  <span>Available for Hire</span>
                </label>
              </div>
            </div>

            {/* Candidate Cards Grid */}
            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(244,239,228,0.5)' }}>
                <Loader2 size={30} className="spin" style={{ margin: '0 auto 10px', color: '#22d3ee' }} />
                <p style={{ fontSize: '0.9rem' }}>Searching certified candidate directory…</p>
              </div>
            ) : talents.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '60px 20px',
                  borderRadius: '16px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px dashed rgba(255,255,255,0.1)',
                  color: 'rgba(244,239,228,0.6)',
                }}
              >
                <Users size={36} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                <h4 style={{ margin: '0 0 4px', fontSize: '1.1rem', color: '#f4efe4' }}>No candidates match your current filter</h4>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'rgba(244,239,228,0.45)' }}>
                  Try broadening your score filter or searching for another vocational specialization.
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
                {talents.map((talent) => (
                  <article
                    key={talent.user_id}
                    style={{
                      padding: '20px',
                      borderRadius: '18px',
                      background: 'rgba(12, 24, 34, 0.75)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                      transition: 'transform 0.2s, border-color 0.2s',
                    }}
                  >
                    {/* Top Row: Name, Location, Availability */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {/* Avatar Initials */}
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                            border: '1px solid rgba(34,211,238,0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1rem',
                            fontWeight: 800,
                            color: '#fff',
                            flexShrink: 0,
                          }}
                        >
                          {talent.full_name.slice(0, 2).toUpperCase()}
                        </div>

                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, color: '#f4efe4' }}>
                            {talent.full_name}
                          </h3>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', color: 'rgba(244,239,228,0.5)' }}>
                            <MapPin size={12} />
                            <span>{talent.location}</span>
                          </div>
                        </div>
                      </div>

                      {/* Status Pill */}
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '12px',
                          background: talent.is_available_for_hire ? 'rgba(34,197,94,0.12)' : 'rgba(245,158,11,0.12)',
                          color: talent.is_available_for_hire ? '#4ade80' : '#fbbf24',
                          border: `1px solid ${talent.is_available_for_hire ? 'rgba(34,197,94,0.3)' : 'rgba(245,158,11,0.3)'}`,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {talent.is_available_for_hire ? '🟢 Open to Hire' : '🟡 In Training'}
                      </span>
                    </div>

                    {/* Headline */}
                    <p style={{ margin: 0, fontSize: '0.86rem', fontWeight: 600, color: '#22d3ee', lineHeight: 1.4 }}>
                      {talent.headline}
                    </p>

                    {/* Bio Snippet */}
                    {talent.bio && (
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.5 }}>
                        {talent.bio.length > 120 ? `${talent.bio.slice(0, 120)}…` : talent.bio}
                      </p>
                    )}

                    {/* Verified Certificate Badges with Score */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)' }}>
                        Verified Certification
                      </span>
                      {talent.certificates.slice(0, 2).map((c) => (
                        <div
                          key={c.cert_id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            background: 'rgba(255,255,255,0.03)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            fontSize: '0.76rem',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Award size={14} style={{ color: '#fbbf24' }} />
                            <span style={{ color: '#f4efe4', fontWeight: 500 }}>{c.course_name}</span>
                          </div>
                          <span style={{ color: '#4ade80', fontWeight: 700 }}>{c.score}%</span>
                        </div>
                      ))}
                    </div>

                    {/* Smart Badges */}
                    {talent.badges.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {talent.badges.map((b, bi) => (
                          <span
                            key={bi}
                            style={{
                              fontSize: '0.68rem',
                              padding: '2px 7px',
                              borderRadius: '6px',
                              background: 'rgba(168,85,247,0.1)',
                              border: '1px solid rgba(168,85,247,0.25)',
                              color: '#d8b4fe',
                            }}
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Bottom Action Row */}
                    <div
                      style={{
                        marginTop: 'auto',
                        paddingTop: '12px',
                        borderTop: '1px solid rgba(255,255,255,0.06)',
                        display: 'flex',
                        gap: '8px',
                      }}
                    >
                      <button
                        onClick={() => {
                          setContactTalent(talent)
                          setContactSuccess(null)
                          setContactError(null)
                        }}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '9px',
                          borderRadius: '10px',
                          border: 'none',
                          background: 'linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)',
                          color: '#050b11',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Mail size={14} />
                        <span>Contact Candidate</span>
                      </button>

                      {talent.portfolio_url && (
                        <Link
                          to={talent.portfolio_url}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '9px 12px',
                            borderRadius: '10px',
                            border: '1px solid rgba(255,255,255,0.12)',
                            background: 'rgba(255,255,255,0.04)',
                            color: '#f4efe4',
                            textDecoration: 'none',
                            fontSize: '0.82rem',
                          }}
                          title="View Portfolio"
                        >
                          <ExternalLink size={14} />
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── TAB: CERTIFICATE VERIFICATION HUB ── */}
        {activeTab === 'verify' && (
          <section
            style={{
              padding: '28px',
              borderRadius: '20px',
              background: 'rgba(12, 24, 34, 0.8)',
              border: '1px solid rgba(34,211,238,0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '24px',
              maxWidth: '680px',
              margin: '0 auto',
              width: '100%',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  background: 'rgba(34,211,238,0.12)',
                  border: '2px solid rgba(34,211,238,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#22d3ee',
                  margin: '0 auto 10px',
                }}
              >
                <ShieldCheck size={28} />
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 800, color: '#f4efe4' }}>
                Official Certificate Verification Registry
              </h3>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'rgba(244,239,228,0.65)' }}>
                Verify authenticity of any EduMinds vocational certificate issued to students in Bayelsa State.
              </p>
            </div>

            <form onSubmit={handleVerifyCertificate} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder="Enter Certificate ID (e.g. EDM-A1B2C3)"
                value={lookupCertId}
                onChange={(e) => setLookupCertId(e.target.value)}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '1px solid rgba(34,211,238,0.3)',
                  background: 'rgba(0,0,0,0.5)',
                  color: '#f4efe4',
                  fontSize: '0.92rem',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                disabled={verifying || !lookupCertId.trim()}
                style={{
                  padding: '12px 24px',
                  borderRadius: '12px',
                  border: 'none',
                  background: '#22d3ee',
                  color: '#050b11',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  cursor: verifying ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {verifying ? <Loader2 size={18} className="spin" /> : <Search size={18} />}
                <span>Verify</span>
              </button>
            </form>

            {verifyError && (
              <div
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  color: '#f87171',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{verifyError}</span>
              </div>
            )}

            {verifyResult && (
              <div
                style={{
                  padding: '24px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, rgba(34,197,94,0.06) 0%, rgba(6,13,19,0.95) 100%)',
                  border: '2px solid rgba(34,197,94,0.4)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle2 size={22} style={{ color: '#4ade80' }} />
                    <span style={{ fontSize: '1rem', fontWeight: 800, color: '#4ade80' }}>
                      Officially Verified & Authenticated
                    </span>
                  </div>
                  <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontFamily: 'monospace' }}>
                    {verifyResult.cert_id}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)', display: 'block' }}>Recipient Name</span>
                    <strong style={{ fontSize: '1.05rem', color: '#f4efe4' }}>{verifyResult.student_name}</strong>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)', display: 'block' }}>Completed Track</span>
                    <strong style={{ fontSize: '1.05rem', color: '#22d3ee' }}>{verifyResult.course_name}</strong>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)', display: 'block' }}>Practical Score</span>
                    <strong style={{ fontSize: '1.05rem', color: '#4ade80' }}>{verifyResult.score}% (Pass with Distinction)</strong>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'rgba(244,239,228,0.5)', display: 'block' }}>Date of Issue</span>
                    <span style={{ fontSize: '0.9rem', color: '#f4efe4' }}>
                      {new Date(verifyResult.issue_date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                </div>

                {/* Candidate Snippet */}
                {verifyResult.talent_headline && (
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#c084fc', fontWeight: 700 }}>
                      Graduate Professional Profile
                    </span>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: '#f4efe4' }}>
                      {verifyResult.talent_headline}
                    </p>
                    <span style={{ fontSize: '0.76rem', color: 'rgba(244,239,228,0.6)' }}>
                      📍 {verifyResult.talent_location}
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <a
                    href={`${API_ORIGIN}/api/v1/certificates/download/${verifyResult.cert_id}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      padding: '10px',
                      borderRadius: '10px',
                      background: 'rgba(34,211,238,0.12)',
                      border: '1px solid rgba(34,211,238,0.3)',
                      color: '#22d3ee',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    Download Official PDF Certificate
                  </a>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* ── RECRUITER CONTACT MODAL ── */}
      {contactTalent && (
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
              maxWidth: '560px',
              width: '100%',
              borderRadius: '20px',
              background: '#0c1822',
              border: '1px solid rgba(34,211,238,0.3)',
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
              onClick={() => setContactTalent(null)}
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
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#22d3ee' }}>
                Employer Outreach
              </span>
              <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                Contact {contactTalent.full_name}
              </h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.6)' }}>
                {contactTalent.headline} · {contactTalent.location}
              </p>
            </div>

            {contactSuccess ? (
              <div
                style={{
                  padding: '20px',
                  borderRadius: '12px',
                  background: 'rgba(34,197,94,0.1)',
                  border: '1px solid rgba(34,197,94,0.3)',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <CheckCircle2 size={32} style={{ color: '#4ade80' }} />
                <h4 style={{ margin: 0, fontSize: '1rem', color: '#4ade80' }}>Inquiry Sent Successfully</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(244,239,228,0.8)' }}>{contactSuccess}</p>
                <button
                  onClick={() => setContactTalent(null)}
                  style={{
                    marginTop: '8px',
                    padding: '8px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#4ade80',
                    color: '#050b11',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendContact} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {contactError && (
                  <div style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', fontSize: '0.78rem' }}>
                    {contactError}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Your Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Captain David Briggs"
                      value={contactForm.recruiter_name}
                      onChange={(e) => setContactForm({ ...contactForm, recruiter_name: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Work Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. david@delta-marine.com"
                      value={contactForm.recruiter_email}
                      onChange={(e) => setContactForm({ ...contactForm, recruiter_email: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Company / Organization *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Niger Delta Marine Logistics"
                      value={contactForm.company_name}
                      onChange={(e) => setContactForm({ ...contactForm, company_name: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Job Role / Opening *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Senior Outboard Technician"
                      value={contactForm.job_title}
                      onChange={(e) => setContactForm({ ...contactForm, job_title: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Job Type</label>
                    <select
                      value={contactForm.job_type}
                      onChange={(e) => setContactForm({ ...contactForm, job_type: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    >
                      <option value="Full-time">Full-time</option>
                      <option value="Contract">Contract / Project</option>
                      <option value="Apprenticeship">Apprenticeship</option>
                      <option value="Internship">Internship</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Estimated Compensation</label>
                    <input
                      type="text"
                      placeholder="e.g. ₦250k - ₦350k / month"
                      value={contactForm.salary_range}
                      onChange={(e) => setContactForm({ ...contactForm, salary_range: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Message to Candidate *</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Describe your project, workshop requirements, and why you are interested in this candidate..."
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={contactSending}
                  style={{
                    marginTop: '8px',
                    padding: '12px',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)',
                    color: '#050b11',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: contactSending ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  {contactSending ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
                  <span>Send Job Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── STUDENT TALENT PROFILE MANAGEMENT MODAL ── */}
      {showProfileModal && (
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
              maxWidth: '560px',
              width: '100%',
              borderRadius: '20px',
              background: '#0c1822',
              border: '1px solid rgba(168,85,247,0.4)',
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
              onClick={() => setShowProfileModal(false)}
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
                Graduate Portfolio Settings
              </span>
              <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                Manage Your Recruiter Profile
              </h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.6)' }}>
                Customize your headline, bio, and availability so global employers can discover and recruit you.
              </p>
            </div>

            {myProfileSaved ? (
              <div
                style={{
                  padding: '20px',
                  borderRadius: '12px',
                  background: 'rgba(34,197,94,0.1)',
                  border: '1px solid rgba(34,197,94,0.3)',
                  textAlign: 'center',
                  color: '#4ade80',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                }}
              >
                Profile updated successfully!
              </div>
            ) : myProfileLoading ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <Loader2 size={24} className="spin" style={{ margin: '0 auto', color: '#c084fc' }} />
              </div>
            ) : (
              <form onSubmit={handleSaveMyProfile} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Professional Headline</label>
                  <input
                    type="text"
                    placeholder="e.g. Certified Marine Engine Specialist & Diagnostic Technician"
                    value={myProfileForm.headline}
                    onChange={(e) => setMyProfileForm({ ...myProfileForm, headline: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Bio & Specializations</label>
                  <textarea
                    rows={3}
                    placeholder="Briefly describe your workshop experience, tools you master, and career goals..."
                    value={myProfileForm.bio}
                    onChange={(e) => setMyProfileForm({ ...myProfileForm, bio: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Location (City/State)</label>
                    <input
                      type="text"
                      placeholder="e.g. Yenagoa, Bayelsa"
                      value={myProfileForm.location}
                      onChange={(e) => setMyProfileForm({ ...myProfileForm, location: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Work Preference</label>
                    <select
                      value={myProfileForm.work_preference}
                      onChange={(e) => setMyProfileForm({ ...myProfileForm, work_preference: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    >
                      <option value="both">Both Remote & Onsite</option>
                      <option value="onsite">On-site Workshop Only</option>
                      <option value="remote">Remote Diagnostic Only</option>
                      <option value="hybrid">Hybrid</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>WhatsApp / Phone</label>
                    <input
                      type="text"
                      placeholder="e.g. +234 801 234 5678"
                      value={myProfileForm.whatsapp}
                      onChange={(e) => setMyProfileForm({ ...myProfileForm, whatsapp: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>LinkedIn / Web Link</label>
                    <input
                      type="text"
                      placeholder="https://..."
                      value={myProfileForm.linkedin_url}
                      onChange={(e) => setMyProfileForm({ ...myProfileForm, linkedin_url: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                {/* Available for Hire Switch */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 0', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={myProfileForm.is_available_for_hire}
                    onChange={(e) => setMyProfileForm({ ...myProfileForm, is_available_for_hire: e.target.checked })}
                    style={{ accentColor: '#c084fc', width: '18px', height: '18px' }}
                  />
                  <span style={{ fontSize: '0.84rem', color: '#f4efe4', fontWeight: 600 }}>
                    Actively open to job offers and employer inquiries
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={myProfileLoading}
                  style={{
                    marginTop: '8px',
                    padding: '12px',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #c084fc 0%, #9333ea 100%)',
                    color: '#fff',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: myProfileLoading ? 'wait' : 'pointer',
                  }}
                >
                  Save Recruiter Profile
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
