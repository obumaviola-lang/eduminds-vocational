/**
 * ChatWindow.tsx
 *
 * A compact floating chat window used to exchange messages between a student
 * and a mentor.  Optimised for low-bandwidth connections in Bayelsa, Nigeria:
 *   - Messages are sent through the offline-first queue (messageQueue.ts).
 *   - Conversation history is fetched from GET /api/v1/chat/{partner_id}.
 *   - A simple polling interval (5 s) refreshes incoming messages without
 *     requiring a WebSocket connection.
 */

import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { Send, X, Loader2, AlertCircle } from 'lucide-react'
import { getStoredToken } from '../lib/auth'
import { enqueueMessage } from '../lib/messageQueue'
import MessageBubble from './MessageBubble'
import type { MessageStatus } from './MessageBubble'

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

/** Current user's numeric id, decoded from the JWT sub claim. */
function _decodeUserId(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    // FastAPI / Jose puts the user id in the "sub" claim as a string
    const id = parseInt(payload.sub, 10)
    return isNaN(id) ? null : id
  } catch {
    return null
  }
}

interface RemoteMessage {
  id: number
  sender_id: number
  receiver_id: number
  content: string
  timestamp: string
  is_read: boolean
}

interface LocalOptimisticMessage {
  localId: string
  content: string
  timestamp: string
  status: MessageStatus
}

export interface ChatWindowProps {
  /** The mentor (or peer) this window is chatting with. */
  partnerId: number
  partnerName: string
  onClose: () => void
}

export default function ChatWindow({ partnerId, partnerName, onClose }: ChatWindowProps) {
  const token = getStoredToken()
  const myId = token ? _decodeUserId(token) : null

  const [history, setHistory] = useState<RemoteMessage[]>([])
  const [optimistic, setOptimistic] = useState<LocalOptimisticMessage[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Fetch history + set up polling (paused when tab is hidden)
  useEffect(() => {
    if (!token) return

    async function fetchHistory() {
      if (document.hidden) return
      try {
        const res = await axios.get<RemoteMessage[]>(
          `${API_BASE}/api/v1/chat/${partnerId}`,
          { headers: { Authorization: `Bearer ${token}` }, timeout: 10000 },
        )
        setHistory(res.data ?? [])
        setHistoryError('')
        // Remove optimistic messages that are now in the canonical history
        setOptimistic((prev) =>
          prev.filter((o) => !res.data.some((m) => m.content === o.content)),
        )
      } catch {
        setHistoryError('Could not load messages — will retry.')
      } finally {
        setHistoryLoading(false)
      }
    }

    void fetchHistory()
    const interval = setInterval(() => { void fetchHistory() }, 5000)
    document.addEventListener('visibilitychange', fetchHistory)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', fetchHistory)
    }
  }, [partnerId, token])

  // Auto-scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history, optimistic])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const content = draft.trim()
    if (!content || sending) return

    setSending(true)
    setDraft('')

    const localId = crypto.randomUUID()
    const timestamp = new Date().toISOString()

    // Add optimistic bubble immediately
    setOptimistic((prev) => [
      ...prev,
      { localId, content, timestamp, status: 'pending' as MessageStatus },
    ])

    try {
      await enqueueMessage(partnerId, content)
      setOptimistic((prev) =>
        prev.map((o) => (o.localId === localId ? { ...o, status: 'sent' as MessageStatus } : o)),
      )
    } catch {
      setOptimistic((prev) =>
        prev.map((o) => (o.localId === localId ? { ...o, status: 'failed' as MessageStatus } : o)),
      )
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div
      className="fixed bottom-6 right-6 z-50 flex w-80 flex-col rounded-2xl border border-white/15 bg-[#101820] shadow-2xl"
      role="dialog"
      aria-label={`Chat with ${partnerName}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between rounded-t-2xl border-b border-white/10 bg-white/5 px-4 py-3">
        <div>
          <p className="text-sm font-bold text-white/90">{partnerName}</p>
          <p className="text-xs text-white/40">Mentor Chat</p>
        </div>
        <button
          onClick={onClose}
          className="rounded-full p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
          aria-label="Close chat"
        >
          <X size={16} />
        </button>
      </div>

      {/* Message list */}
      <div className="flex max-h-72 flex-col gap-3 overflow-y-auto px-3 py-4">
        {historyLoading && (
          <div className="flex items-center justify-center gap-2 py-4 text-white/40">
            <Loader2 size={16} className="animate-spin" />
            <span className="text-xs">Loading…</span>
          </div>
        )}

        {!historyLoading && historyError && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            <AlertCircle size={12} className="shrink-0" />
            {historyError}
          </div>
        )}

        {history.map((msg) => (
          <MessageBubble
            key={msg.id}
            content={msg.content}
            timestamp={msg.timestamp}
            isSelf={msg.sender_id === myId}
            senderName={msg.sender_id !== myId ? partnerName : undefined}
            status="sent"
          />
        ))}

        {optimistic.map((o) => (
          <MessageBubble
            key={o.localId}
            content={o.content}
            timestamp={o.timestamp}
            isSelf={true}
            status={o.status}
          />
        ))}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-white/10 px-3 py-3"
      >
        <input
          ref={inputRef}
          type="text"
          placeholder="Type a message…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={!token}
          className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/30 outline-none transition focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending || !token}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-500 text-white transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          {sending ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Send size={14} />
          )}
        </button>
      </form>

      {!token && (
        <p className="rounded-b-2xl bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-300">
          Log in to send messages
        </p>
      )}
    </div>
  )
}
