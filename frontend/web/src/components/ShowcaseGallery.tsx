/**
 * ShowcaseGallery.tsx
 *
 * Peer Showcase Gallery for EduMinds Vocational
 *
 * Community project upload and feed system where students share photos of
 * their practical builds (welding seams, solar arrays, engine teardowns,
 * tailored garments, haircut fades, plumbing systems), upvote, and comment.
 * Integrates with S3-compatible file upload and the Gamification Engine.
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  Heart,
  MessageSquare,
  Upload,
  Search,
  Camera,
  CheckCircle2,
  TrendingUp,
  Clock,
  Flame,
  ArrowLeft,
  X,
  Loader2,
  Send,
  Plus,
} from 'lucide-react'
import { API_ORIGIN, normalizeSkillOption } from '../api/config'
import { getStoredToken } from '../lib/auth'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Comment {
  id: number
  post_id: number
  user_id: number
  author_name: string
  content: string
  created_at: string
}

interface ShowcasePost {
  id: number
  user_id: number
  author_name: string
  author_role?: string
  skill_id?: number
  track_title?: string
  title: string
  description: string
  image_url: string
  media_type: string
  tags: string[]
  upvotes_count: number
  comments_count: number
  is_featured: boolean
  has_upvoted: boolean
  created_at: string
  recent_comments: Comment[]
}

interface VocationalSkill {
  id: number
  title: string
  category: string
}

export default function ShowcaseGallery() {
  const [posts, setPosts] = useState<ShowcasePost[]>([])
  const [loading, setLoading] = useState(true)
  const [skills, setSkills] = useState<VocationalSkill[]>([])

  // Filters
  const [selectedSkillId, setSelectedSkillId] = useState<string>('')
  const [sortBy, setSortBy] = useState<'newest' | 'trending' | 'top'>('newest')
  const [searchQuery, setSearchQuery] = useState('')

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadSkillId, setUploadSkillId] = useState<string>('')
  const [uploadTags, setUploadTags] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null)

  // Comments / Post Detail Modal
  const [selectedPost, setSelectedPost] = useState<ShowcasePost | null>(null)
  const [newComment, setNewComment] = useState('')
  const [commentSending, setCommentSending] = useState(false)

  // Load Skills on Mount
  useEffect(() => {
    axios
      .get<VocationalSkill[]>(`${API_ORIGIN}/api/v1/skills`)
      .then((res) => {
        const list = (res.data ?? []).map(normalizeSkillOption).filter((s) => s.title)
        setSkills(list)
      })
      .catch(() => {})
  }, [])

  // Fetch Feed on Filter Change
  useEffect(() => {
    fetchFeed()
  }, [selectedSkillId, sortBy, searchQuery])

  function fetchFeed() {
    setLoading(true)
    const token = getStoredToken()
    const headers: Record<string, string> = {}
    if (token) headers['Authorization'] = `Bearer ${token}`

    const params: Record<string, any> = {
      sort_by: sortBy,
    }
    if (selectedSkillId) params.skill_id = Number(selectedSkillId)
    if (searchQuery.trim()) params.q = searchQuery.trim()

    axios
      .get<{ total: number; posts: ShowcasePost[] }>(`${API_ORIGIN}/api/v1/showcase/posts`, {
        params,
        headers,
      })
      .then((res) => {
        setPosts(res.data.posts || [])
      })
      .catch(() => {
        setPosts([])
      })
      .finally(() => setLoading(false))
  }

  // Handle File Selection for Upload
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setUploadFile(file)
      setPreviewUrl(URL.createObjectURL(file))
    }
  }

  // Handle Post Creation
  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault()
    if (!uploadFile) {
      setUploadError('Please select a project photo or build log image.')
      return
    }

    const token = getStoredToken()
    if (!token) {
      setUploadError('Please sign in to share your practical projects.')
      return
    }

    setIsUploading(true)
    setUploadError(null)

    try {
      // 1. Upload media to S3/local endpoint
      const formData = new FormData()
      formData.append('file', uploadFile)

      const uploadRes = await axios.post<{ url: string }>(`${API_ORIGIN}/api/v1/showcase/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      })

      const imageUrl = uploadRes.data.url

      // 2. Create post
      const tagList = uploadTags
        .split(',')
        .map((t) => t.trim().toLowerCase().replace('#', ''))
        .filter(Boolean)

      await axios.post(
        `${API_ORIGIN}/api/v1/showcase/posts`,
        {
          title: uploadTitle,
          description: uploadDescription,
          image_url: imageUrl,
          skill_id: uploadSkillId ? Number(uploadSkillId) : null,
          tags: tagList,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      setUploadSuccess('Project shared with the community! +80 XP earned.')
      setTimeout(() => {
        setShowUploadModal(false)
        setUploadFile(null)
        setPreviewUrl(null)
        setUploadTitle('')
        setUploadDescription('')
        setUploadTags('')
        setUploadSuccess(null)
        fetchFeed()
      }, 1500)
    } catch (err: any) {
      setUploadError(err.response?.data?.detail || 'Failed to publish post. Please check connection.')
    } finally {
      setIsUploading(false)
    }
  }

  // Handle Upvote
  async function handleToggleUpvote(postId: number, e: React.MouseEvent) {
    e.stopPropagation()
    const token = getStoredToken()
    if (!token) {
      alert('Please sign in to upvote peer projects and award XP.')
      return
    }

    // Optimistic UI update
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id === postId) {
          const nextHasUpvoted = !p.has_upvoted
          return {
            ...p,
            has_upvoted: nextHasUpvoted,
            upvotes_count: nextHasUpvoted ? p.upvotes_count + 1 : Math.max(0, p.upvotes_count - 1),
          }
        }
        return p
      })
    )

    try {
      const res = await axios.post<{ upvoted: boolean; upvotes_count: number }>(
        `${API_ORIGIN}/api/v1/showcase/posts/${postId}/upvote`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (selectedPost && selectedPost.id === postId) {
        setSelectedPost((prev) => (prev ? { ...prev, upvotes_count: res.data.upvotes_count, has_upvoted: res.data.upvoted } : null))
      }
    } catch {
      // Revert on error
      fetchFeed()
    }
  }

  // Handle Add Comment
  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedPost || !newComment.trim()) return

    const token = getStoredToken()
    if (!token) {
      alert('Please sign in to post constructive comments.')
      return
    }

    setCommentSending(true)
    try {
      const res = await axios.post<Comment>(
        `${API_ORIGIN}/api/v1/showcase/posts/${selectedPost.id}/comments`,
        { content: newComment.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      setSelectedPost((prev) =>
        prev
          ? {
              ...prev,
              comments_count: prev.comments_count + 1,
              recent_comments: [...prev.recent_comments, res.data],
            }
          : null
      )
      setNewComment('')
      fetchFeed()
    } catch {
      alert('Failed to submit comment.')
    } finally {
      setCommentSending(false)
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
          background: 'rgba(5, 11, 17, 0.94)',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Link
              to="/dashboard"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: 'rgba(244,239,228,0.7)',
                textDecoration: 'none',
                fontSize: '0.82rem',
                padding: '6px 12px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <ArrowLeft size={14} />
              <span>Dashboard</span>
            </Link>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Camera size={22} style={{ color: '#22d3ee' }} />
              <div>
                <h1 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#f4efe4' }}>
                  Peer Showcase Gallery
                </h1>
                <span style={{ fontSize: '0.68rem', color: '#22d3ee', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Vocational Community Builds & Practical Logs · Niger Delta
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setShowUploadModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '12px',
                border: 'none',
                background: 'linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)',
                color: '#050b11',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={16} />
              <span>Share Your Build (+80 XP)</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Container ── */}
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px 80px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* ── Filter Bar ── */}
        <section
          style={{
            padding: '14px',
            borderRadius: '16px',
            background: 'rgba(12, 24, 34, 0.7)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          {/* Search Input */}
          <div
            style={{
              flex: '1 1 240px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 12px',
              borderRadius: '10px',
              background: 'rgba(0,0,0,0.5)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <Search size={15} style={{ color: 'rgba(244,239,228,0.4)' }} />
            <input
              type="text"
              placeholder="Search projects, tags, or techniques..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#f4efe4',
                fontSize: '0.84rem',
                outline: 'none',
                width: '100%',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Track Selector */}
            <select
              value={selectedSkillId}
              onChange={(e) => setSelectedSkillId(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '10px',
                background: 'rgba(0,0,0,0.5)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#f4efe4',
                fontSize: '0.82rem',
                outline: 'none',
              }}
            >
              <option value="">All Vocational Trades</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id} style={{ background: '#0c1822', color: '#f4efe4' }}>
                  {s.title}
                </option>
              ))}
            </select>

            {/* Sort Filter */}
            <div style={{ display: 'flex', background: 'rgba(0,0,0,0.5)', borderRadius: '10px', padding: '3px', border: '1px solid rgba(255,255,255,0.1)' }}>
              {[
                { key: 'newest', label: 'Newest', icon: Clock },
                { key: 'trending', label: 'Trending', icon: Flame },
                { key: 'top', label: 'Top Voted', icon: TrendingUp },
              ].map((s) => {
                const Icon = s.icon
                const active = sortBy === s.key
                return (
                  <button
                    key={s.key}
                    onClick={() => setSortBy(s.key as any)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '5px 10px',
                      borderRadius: '7px',
                      background: active ? 'rgba(34,211,238,0.2)' : 'transparent',
                      border: 'none',
                      color: active ? '#22d3ee' : 'rgba(244,239,228,0.6)',
                      fontSize: '0.76rem',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    <Icon size={12} />
                    <span>{s.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── Feed Grid ── */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(244,239,228,0.5)' }}>
            <Loader2 size={30} className="spin" style={{ margin: '0 auto 10px', color: '#22d3ee' }} />
            <p style={{ fontSize: '0.88rem' }}>Loading practical showcase builds…</p>
          </div>
        ) : posts.length === 0 ? (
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
            <Camera size={36} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
            <h4 style={{ margin: '0 0 4px', fontSize: '1.1rem', color: '#f4efe4' }}>No showcase builds found</h4>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'rgba(244,239,228,0.45)' }}>
              Be the first to share your workshop project or practical progress!
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
            {posts.map((post) => (
              <article
                key={post.id}
                onClick={() => setSelectedPost(post)}
                style={{
                  borderRadius: '18px',
                  background: 'rgba(12, 24, 34, 0.8)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
                  transition: 'transform 0.2s, border-color 0.2s',
                }}
              >
                {/* Post Image Container */}
                <div style={{ position: 'relative', width: '100%', height: '220px', background: '#020609', overflow: 'hidden' }}>
                  <img
                    src={post.image_url.startsWith('/') ? `${API_ORIGIN}${post.image_url}` : post.image_url}
                    alt={post.title}
                    className="w-full max-w-full h-auto"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                      // Fallback placeholder if image fails
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80'
                    }}
                  />
                  {post.track_title && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '12px',
                        left: '12px',
                        padding: '4px 10px',
                        borderRadius: '20px',
                        background: 'rgba(5,11,17,0.85)',
                        backdropFilter: 'blur(8px)',
                        border: '1px solid rgba(34,211,238,0.3)',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        color: '#22d3ee',
                      }}
                    >
                      {post.track_title}
                    </span>
                  )}
                </div>

                {/* Post Details */}
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                  {/* Author Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#fff',
                      }}
                    >
                      {post.author_name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#f4efe4' }}>{post.author_name}</div>
                      <div style={{ fontSize: '0.68rem', color: 'rgba(244,239,228,0.45)' }}>
                        {new Date(post.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#f4efe4', lineHeight: 1.3 }}>
                    {post.title}
                  </h3>

                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.5, flex: 1 }}>
                    {post.description.length > 110 ? `${post.description.slice(0, 110)}…` : post.description}
                  </p>

                  {/* Tags */}
                  {post.tags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {post.tags.slice(0, 3).map((t, idx) => (
                        <span
                          key={idx}
                          style={{
                            fontSize: '0.66rem',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background: 'rgba(255,255,255,0.04)',
                            color: '#94a3b8',
                          }}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Action Bar (Upvote & Comments) */}
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '10px',
                      borderTop: '1px solid rgba(255,255,255,0.06)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <button
                      onClick={(e) => handleToggleUpvote(post.id, e)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        background: post.has_upvoted ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.04)',
                        border: `1px solid ${post.has_upvoted ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.08)'}`,
                        color: post.has_upvoted ? '#f87171' : 'rgba(244,239,228,0.7)',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Heart size={14} fill={post.has_upvoted ? '#f87171' : 'none'} />
                      <span>{post.upvotes_count}</span>
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', color: 'rgba(244,239,228,0.6)' }}>
                      <MessageSquare size={14} />
                      <span>{post.comments_count} Comments</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* ── UPLOAD PROJECT MODAL ── */}
      {showUploadModal && (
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
              onClick={() => setShowUploadModal(false)}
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
                Peer Showcase
              </span>
              <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                Share Your Practical Workshop Build
              </h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.6)' }}>
                Upload photos of your welds, solar installations, engine overhauls, or garments to earn +80 XP.
              </p>
            </div>

            {uploadSuccess ? (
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
                <CheckCircle2 size={32} style={{ margin: '0 auto 8px' }} />
                {uploadSuccess}
              </div>
            ) : (
              <form onSubmit={handleCreatePost} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {uploadError && (
                  <div style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', fontSize: '0.78rem' }}>
                    {uploadError}
                  </div>
                )}

                {/* File Dropzone / Picker */}
                <div
                  style={{
                    border: '2px dashed rgba(34,211,238,0.3)',
                    borderRadius: '12px',
                    padding: '20px',
                    textAlign: 'center',
                    background: 'rgba(0,0,0,0.3)',
                    cursor: 'pointer',
                    position: 'relative',
                  }}
                >
                  {previewUrl ? (
                    <div style={{ position: 'relative', height: '160px' }}>
                      <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '8px' }} />
                      <button
                        type="button"
                        onClick={() => {
                          setUploadFile(null)
                          setPreviewUrl(null)
                        }}
                        style={{
                          position: 'absolute',
                          top: '4px',
                          right: '4px',
                          background: 'rgba(0,0,0,0.7)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '50%',
                          padding: '4px',
                          cursor: 'pointer',
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <label style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <Upload size={28} style={{ color: '#22d3ee' }} />
                      <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#f4efe4' }}>Click to select project photo</span>
                      <span style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.5)' }}>Supports JPG, PNG, WEBP, MP4 (Up to 10MB)</span>
                      <input type="file" accept="image/*,video/*" onChange={handleFileChange} style={{ display: 'none' }} />
                    </label>
                  )}
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Project Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 5kVA Solar Inverter & Battery Bank Install in Yenagoa"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Vocational Trade</label>
                    <select
                      value={uploadSkillId}
                      onChange={(e) => setUploadSkillId(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    >
                      <option value="">Select Trade Track</option>
                      {skills.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Tags (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="e.g. solar, mppt, bayelsa"
                      value={uploadTags}
                      onChange={(e) => setUploadTags(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.6)', display: 'block', marginBottom: '3px' }}>Build Description & Key Techniques *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe your wiring choices, safety precautions taken, tools used, and challenges overcome..."
                    value={uploadDescription}
                    onChange={(e) => setUploadDescription(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#f4efe4', fontSize: '0.84rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUploading}
                  style={{
                    marginTop: '8px',
                    padding: '12px',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)',
                    color: '#050b11',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: isUploading ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  {isUploading ? <Loader2 size={16} className="spin" /> : <Upload size={16} />}
                  <span>Publish to Showcase (+80 XP)</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── POST DETAIL & COMMENT MODAL ── */}
      {selectedPost && (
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
              maxWidth: '800px',
              width: '100%',
              borderRadius: '20px',
              background: '#0c1822',
              border: '1px solid rgba(255,255,255,0.15)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <button
              onClick={() => setSelectedPost(null)}
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                zIndex: 10,
                background: 'rgba(0,0,0,0.6)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <div style={{ display: 'flex', flex: 1, overflow: 'hidden', flexDirection: 'column' }}>
              {/* Media Display */}
              <div style={{ width: '100%', height: '300px', background: '#020609', overflow: 'hidden' }}>
                <img
                  src={selectedPost.image_url.startsWith('/') ? `${API_ORIGIN}${selectedPost.image_url}` : selectedPost.image_url}
                  alt={selectedPost.title}
                  className="w-full max-w-full h-auto"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </div>

              {/* Content and Comments Container */}
              <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.74rem', color: '#22d3ee', fontWeight: 700 }}>
                      {selectedPost.track_title || 'Vocational Practical'}
                    </span>
                    <span style={{ color: 'rgba(244,239,228,0.3)' }}>•</span>
                    <span style={{ fontSize: '0.74rem', color: 'rgba(244,239,228,0.5)' }}>
                      By {selectedPost.author_name} ({selectedPost.author_role || 'Student'})
                    </span>
                  </div>

                  <h2 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800, color: '#f4efe4' }}>
                    {selectedPost.title}
                  </h2>

                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(244,239,228,0.8)', lineHeight: 1.6 }}>
                    {selectedPost.description}
                  </p>
                </div>

                {/* Upvote Pill */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <button
                    onClick={(e) => handleToggleUpvote(selectedPost.id, e)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 16px',
                      borderRadius: '10px',
                      background: selectedPost.has_upvoted ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.06)',
                      border: `1px solid ${selectedPost.has_upvoted ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.1)'}`,
                      color: selectedPost.has_upvoted ? '#f87171' : '#f4efe4',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Heart size={16} fill={selectedPost.has_upvoted ? '#f87171' : 'none'} />
                    <span>{selectedPost.upvotes_count} Upvotes</span>
                  </button>
                </div>

                {/* Comment Thread */}
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: '#f4efe4' }}>
                    Constructive Peer Feedback ({selectedPost.recent_comments.length})
                  </h4>

                  {selectedPost.recent_comments.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '10px',
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <strong style={{ fontSize: '0.8rem', color: '#22d3ee' }}>{c.author_name}</strong>
                        <span style={{ fontSize: '0.68rem', color: 'rgba(244,239,228,0.4)' }}>
                          {new Date(c.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(244,239,228,0.8)', lineHeight: 1.4 }}>
                        {c.content}
                      </p>
                    </div>
                  ))}

                  {/* Comment Input */}
                  <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                    <input
                      type="text"
                      placeholder="Add constructive feedback or ask a technical question..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      style={{
                        flex: 1,
                        padding: '10px 14px',
                        borderRadius: '10px',
                        background: 'rgba(0,0,0,0.5)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: '#f4efe4',
                        fontSize: '0.84rem',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={commentSending || !newComment.trim()}
                      style={{
                        padding: '10px 18px',
                        borderRadius: '10px',
                        border: 'none',
                        background: '#22d3ee',
                        color: '#050b11',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        cursor: commentSending ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {commentSending ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                      <span>Post</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
