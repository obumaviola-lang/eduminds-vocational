/**
 * MentorEditView.tsx
 *
 * A self-service profile editor for mentors registered on EduMinds.
 * Mentors can update their bio, hourly rate (₦), and profile image URL.
 *
 * The component calls PUT /api/v1/mentors/me using the stored JWT token.
 * The backend matches the token's username against Mentor.auth_id to find
 * and update the correct mentor record.
 */

import { useState } from 'react'
import axios from 'axios'
import { CheckCircle2, Loader2, AlertCircle, User } from 'lucide-react'
import { getStoredToken } from '../lib/auth'

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

type SaveState = 'idle' | 'saving' | 'success' | 'error'

export default function MentorEditView() {
  const [bio, setBio] = useState('')
  const [rateNgn, setRateNgn] = useState('')
  const [profileImage, setProfileImage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const token = getStoredToken()
    if (!token) {
      setErrorMsg('You must be logged in to update your profile.')
      setSaveState('error')
      return
    }

    setSaveState('saving')
    setErrorMsg('')

    const payload: Record<string, string | number> = {}
    if (bio.trim()) payload.bio = bio.trim()
    if (rateNgn.trim()) {
      const rate = parseInt(rateNgn, 10)
      if (!isNaN(rate) && rate > 0) payload.rate_ngn = rate
    }
    if (profileImage.trim()) payload.profile_image = profileImage.trim()

    try {
      await axios.put(`${API_BASE}/api/v1/mentors/me`, payload, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
      })
      setSaveState('success')
      setTimeout(() => setSaveState('idle'), 3000)
    } catch (err: unknown) {
      const detail =
        axios.isAxiosError(err)
          ? err.response?.data?.detail ?? err.message
          : 'Unable to save changes. Please try again.'
      setErrorMsg(typeof detail === 'string' ? detail : JSON.stringify(detail))
      setSaveState('error')
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-cyan-500/30 to-amber-500/30">
          <User size={20} className="text-white/70" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white/90">Mentor Profile</h2>
          <p className="text-xs text-white/40">Update your bio and session rate</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-4">
        {/* Bio */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-white/50">
            Bio
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell students about your expertise and experience…"
            rows={4}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </div>

        {/* Rate */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-white/50">
            Session Rate (₦/hr)
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-amber-400">
              ₦
            </span>
            <input
              type="number"
              min={0}
              value={rateNgn}
              onChange={(e) => setRateNgn(e.target.value)}
              placeholder="e.g. 5000"
              className="w-full rounded-xl border border-white/15 bg-white/5 py-3 pl-9 pr-4 text-sm text-white placeholder-white/30 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
            />
          </div>
        </div>

        {/* Profile image URL */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-white/50">
            Profile Image URL
          </label>
          <input
            type="url"
            value={profileImage}
            onChange={(e) => setProfileImage(e.target.value)}
            placeholder="https://…"
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </div>

        {/* Inline error */}
        {saveState === 'error' && errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle size={14} className="shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Success message */}
        {saveState === 'success' && (
          <div className="flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300">
            <CheckCircle2 size={14} className="shrink-0" />
            Profile updated successfully!
          </div>
        )}

        <button
          type="submit"
          disabled={saveState === 'saving'}
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-3 text-sm font-bold text-[#101820] shadow-sm transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
        >
          {saveState === 'saving' ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Saving…
            </>
          ) : (
            'Save Profile'
          )}
        </button>
      </form>
    </section>
  )
}
