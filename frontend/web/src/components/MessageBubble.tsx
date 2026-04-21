/**
 * MessageBubble.tsx
 *
 * Renders a single chat message bubble with an inline "Syncing…" indicator
 * for messages that are still being persisted to the Azure database.
 *
 * Status meanings (mirrors LocalMessageStatus from messageQueue.ts):
 *   pending  — written to localStorage only; not yet sent to server
 *   syncing  — saved in server message_queue; waiting for /sync to complete
 *   sent     — fully persisted in the messages table
 *   failed   — could not be delivered; user should retry
 */

import { useEffect, useState } from 'react'
import { RefreshCw, CheckCheck, AlertCircle } from 'lucide-react'

export type MessageStatus = 'pending' | 'syncing' | 'sent' | 'failed'

export interface MessageBubbleProps {
  /** Display name shown above the bubble for incoming messages. */
  senderName?: string
  content: string
  timestamp: string | Date
  /** Whether this bubble belongs to the currently logged-in user. */
  isSelf: boolean
  status?: MessageStatus
}

function _formatTime(ts: string | Date): string {
  try {
    const d = typeof ts === 'string' ? new Date(ts) : ts
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function StatusIndicator({ status }: { status: MessageStatus }) {
  if (status === 'sent') {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs text-green-600"
        aria-label="Message delivered"
      >
        <CheckCheck size={12} />
      </span>
    )
  }

  if (status === 'failed') {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs text-red-500"
        aria-label="Failed to deliver"
        title="Message failed to send. It will be retried when you are back online."
      >
        <AlertCircle size={12} />
        <span>Failed</span>
      </span>
    )
  }

  // pending | syncing — show animated "Syncing…" indicator
  return (
    <span
      className="inline-flex items-center gap-1 text-xs text-amber-500 animate-pulse"
      aria-label="Syncing message"
    >
      <RefreshCw size={12} className="animate-spin" />
      <span>Syncing…</span>
    </span>
  )
}

export default function MessageBubble({
  senderName,
  content,
  timestamp,
  isSelf,
  status = 'sent',
}: MessageBubbleProps) {
  // Keep a stable local copy of status so the component can be updated from
  // a parent that polls the message queue without full re-mounts.
  const [currentStatus, setCurrentStatus] = useState<MessageStatus>(status)

  useEffect(() => {
    setCurrentStatus(status)
  }, [status])

  const bubbleBase =
    'max-w-xs md:max-w-md lg:max-w-lg rounded-2xl px-4 py-2 text-sm shadow-sm'
  const selfStyle = 'bg-blue-600 text-white rounded-br-none self-end'
  const otherStyle = 'bg-white text-gray-800 border border-gray-200 rounded-bl-none self-start'

  return (
    <div className={`flex flex-col gap-0.5 ${isSelf ? 'items-end' : 'items-start'}`}>
      {!isSelf && senderName && (
        <span className="text-xs text-gray-500 px-1">{senderName}</span>
      )}

      <div className={`${bubbleBase} ${isSelf ? selfStyle : otherStyle}`}>
        <p className="whitespace-pre-wrap break-words">{content}</p>
      </div>

      <div className={`flex items-center gap-2 px-1 ${isSelf ? 'flex-row-reverse' : 'flex-row'}`}>
        <span className="text-xs text-gray-400">{_formatTime(timestamp)}</span>
        {isSelf && <StatusIndicator status={currentStatus} />}
      </div>
    </div>
  )
}
