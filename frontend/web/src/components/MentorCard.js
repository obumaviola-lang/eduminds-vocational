import { useRef, useState } from 'react'
import axios from 'axios'
import { AlertCircle, CheckCircle2, Loader2, MapPin, MessageSquare, RefreshCw, User } from 'lucide-react'
import ChatWindow from './ChatWindow'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

// Show "Retrying connection..." after this many milliseconds without a response
const RETRY_INDICATOR_MS = 5000

/**
 * MentorCard
 *
 * Displays a mentor's name, their Bayelsa-specific expertise, and a
 * "Request Session" button that integrates with Paystack.
 * Also surfaces a "Message Mentor" button that opens an inline chat window.
 *
 * Props:
 *   mentor — { id, name, expertise, bio, rate_ngn }
 */
export default function MentorCard({ mentor }) {
  // idle | loading | retrying | success | error
  const [btnState, setBtnState] = useState('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const retryTimerRef = useRef(null)
  const [chatOpen, setChatOpen] = useState(false)

  async function handleRequestSession() {
    if (btnState === 'loading' || btnState === 'retrying') return

    setBtnState('loading')
    setErrorMsg('')

    // Escalate to "retrying" if Paystack takes too long
    retryTimerRef.current = setTimeout(
      () => setBtnState('retrying'),
      RETRY_INDICATOR_MS,
    )

    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/v1/mentors/${mentor.id}/request-session`,
        { mentor_id: mentor.id },
        { timeout: 20000 },
      )
      clearTimeout(retryTimerRef.current)

      const checkoutUrl = res.data?.checkout_url
      if (checkoutUrl) {
        window.location.href = checkoutUrl
      } else {
        setBtnState('success')
        setTimeout(() => setBtnState('idle'), 3000)
      }
    } catch (err) {
      clearTimeout(retryTimerRef.current)
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Connection timed out — please try again.'
          : err.response?.data?.detail || err.message || 'Unable to reach payment provider.'
      setErrorMsg(msg)
      setBtnState('error')
      setTimeout(() => setBtnState('idle'), 4000)
    }
  }

  const buttonLabel = {
    idle: 'Request Session',
    loading: (
      <>
        <Loader2 size={14} className="animate-spin" />
        Connecting…
      </>
    ),
    retrying: (
      <>
        <RefreshCw size={14} className="animate-spin" />
        Retrying connection…
      </>
    ),
    success: (
      <>
        <CheckCircle2 size={14} />
        Session Requested!
      </>
    ),
    error: (
      <>
        <AlertCircle size={14} />
        Try Again
      </>
    ),
  }

  const buttonColour = {
    idle: 'bg-gradient-to-r from-amber-500 to-orange-600 text-[#101820] hover:-translate-y-0.5',
    loading: 'bg-amber-500/60 text-[#101820] cursor-wait',
    retrying: 'bg-amber-400/60 text-[#101820] cursor-wait',
    success: 'bg-green-500/80 text-white',
    error: 'bg-red-500/70 text-white',
  }

  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/8">
        {/* Avatar + name */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-cyan-500/30 to-amber-500/30 overflow-hidden">
            {mentor.profile_image ? (
              <img
                src={mentor.profile_image}
                alt={mentor.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <User size={20} className="text-white/70" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-bold text-white/90">{mentor.name}</p>
            <p className="text-xs text-white/50">
              {mentor.rate_ngn != null
                ? `₦${mentor.rate_ngn.toLocaleString()}/hr`
                : 'Rate on request'}
            </p>
          </div>
        </div>

        {/* Bayelsa expertise tag */}
        <div className="flex items-center gap-1.5">
          <MapPin size={12} className="shrink-0 text-amber-400" />
          <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
            {mentor.expertise}
          </span>
        </div>

        {/* Optional bio */}
        {mentor.bio && (
          <p className="text-xs leading-relaxed text-white/55 line-clamp-2">{mentor.bio}</p>
        )}

        {/* Inline error */}
        {errorMsg && (
          <p className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            <AlertCircle size={12} className="shrink-0" />
            {errorMsg}
          </p>
        )}

        {/* Action buttons */}
        <div className="mt-auto flex flex-col gap-2">
          {/* Paystack "Request Session" button */}
          <button
            onClick={handleRequestSession}
            disabled={btnState === 'loading' || btnState === 'retrying'}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm transition disabled:cursor-wait ${buttonColour[btnState]}`}
          >
            {buttonLabel[btnState]}
          </button>

          {/* Message Mentor button */}
          <button
            onClick={() => setChatOpen((prev) => !prev)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-300 transition hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-cyan-200"
          >
            <MessageSquare size={14} className="shrink-0" />
            {chatOpen ? 'Close Chat' : 'Message Mentor'}
          </button>
        </div>
      </div>

      {/* Floating chat window */}
      {chatOpen && (
        <ChatWindow
          partnerId={mentor.id}
          partnerName={mentor.name}
          onClose={() => setChatOpen(false)}
        />
      )}
    </>
  )
}