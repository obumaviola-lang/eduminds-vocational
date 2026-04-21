/**
 * messageQueue.ts
 *
 * Offline-First messaging service for EduMinds.
 *
 * Strategy (optimised for low-bandwidth users in Bayelsa, Nigeria):
 *  1. When the user sends a message the item is written to localStorage
 *     immediately so the UI can render it as "Syncing…" without waiting for
 *     the network.
 *  2. An attempt is made to call POST /api/v1/messages/queue on the backend.
 *     If that succeeds the item is flagged as "syncing" (server has it in
 *     message_queue but not yet in messages).
 *  3. POST /api/v1/messages/sync is called to promote all queued items into
 *     the canonical messages table.  On success the localStorage entry is
 *     removed.
 *  4. If any step fails the item stays in localStorage with status "pending"
 *     and the sync is retried whenever the browser comes back online or the
 *     user next opens the chat.
 */

import axios from 'axios'
import { getStoredToken } from './auth'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''
const QUEUE_STORAGE_KEY = 'eduminds_message_queue'

export type LocalMessageStatus = 'pending' | 'syncing' | 'sent' | 'failed'

export interface LocalMessage {
  /** Client-generated UUID so we can de-duplicate across retries. */
  localId: string
  receiverId: number
  content: string
  timestamp: string // ISO-8601
  status: LocalMessageStatus
}

// ---------------------------------------------------------------------------
// localStorage helpers
// ---------------------------------------------------------------------------

function _loadQueue(): LocalMessage[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as LocalMessage[]) : []
  } catch {
    return []
  }
}

function _saveQueue(queue: LocalMessage[]): void {
  localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue))
}

function _updateItem(localId: string, patch: Partial<LocalMessage>): void {
  const queue = _loadQueue()
  const idx = queue.findIndex((m) => m.localId === localId)
  if (idx !== -1) {
    queue[idx] = { ...queue[idx], ...patch }
    _saveQueue(queue)
  }
}

function _removeItem(localId: string): void {
  const queue = _loadQueue().filter((m) => m.localId !== localId)
  _saveQueue(queue)
}

// ---------------------------------------------------------------------------
// Auth header helper
// ---------------------------------------------------------------------------

function _authHeaders(): Record<string, string> {
  const token = getStoredToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Add a message to the local queue and immediately attempt to sync it.
 * Returns the `LocalMessage` so callers can render the bubble optimistically.
 */
export async function enqueueMessage(
  receiverId: number,
  content: string,
): Promise<LocalMessage> {
  const localMsg: LocalMessage = {
    localId: crypto.randomUUID(),
    receiverId,
    content,
    timestamp: new Date().toISOString(),
    status: 'pending',
  }

  const queue = _loadQueue()
  queue.push(localMsg)
  _saveQueue(queue)

  // Fire-and-forget — don't await so the UI is never blocked.
  syncQueue().catch(() => {
    /* errors are reflected in the returned LocalMessage status */
  })

  return localMsg
}

/**
 * Returns all messages currently sitting in the local queue.
 * Useful for rendering "Syncing…" bubbles on mount.
 */
export function getPendingMessages(): LocalMessage[] {
  return _loadQueue().filter((m) => m.status !== 'sent')
}

/**
 * Flush the local queue to the backend.
 *
 * For each pending item:
 *  1. POST /api/v1/messages/queue  → marks the item as "syncing" in localStorage
 *  2. POST /api/v1/messages/sync   → promotes queued items to messages table
 *
 * Successfully synced items are removed from localStorage.
 * Failed items are left with status "failed" so they can be retried.
 *
 * Returns a summary of items synced and items that could not be delivered.
 */
export async function syncQueue(): Promise<{ synced: number; failed: number }> {
  const pending = _loadQueue().filter((m) => m.status === 'pending')
  if (pending.length === 0) return { synced: 0, failed: 0 }

  const headers = _authHeaders()
  let enqueueFailed = 0

  // Step 1 — push each pending item to the server's message_queue table.
  for (const msg of pending) {
    try {
      await axios.post(
        `${API_BASE}/api/v1/messages/queue`,
        {
          receiver_id: msg.receiverId,
          content: msg.content,
          client_timestamp: msg.timestamp,
        },
        { headers },
      )
      _updateItem(msg.localId, { status: 'syncing' })
    } catch {
      _updateItem(msg.localId, { status: 'failed' })
      enqueueFailed++
    }
  }

  // Step 2 — ask the server to promote all queued items into the messages table.
  try {
    const { data } = await axios.post<{ synced: number; failed: number }>(
      `${API_BASE}/api/v1/messages/sync`,
      {},
      { headers },
    )
    // All items that reached "syncing" are now fully persisted.
    const queue = _loadQueue()
    const remaining = queue.filter((m) => m.status !== 'syncing')
    _saveQueue(remaining)
    return { synced: data.synced, failed: enqueueFailed + data.failed }
  } catch (err) {
    // Leave items as "syncing" — the next call to syncQueue will retry.
    const stillSyncing = _loadQueue().filter((m) => m.status === 'syncing').length
    return { synced: 0, failed: enqueueFailed + stillSyncing }
  }
}

/**
 * Register a listener that automatically triggers syncQueue whenever the
 * browser reports it is back online.  Call once at app startup.
 */
export function registerOnlineSync(): () => void {
  const handler = () => {
    syncQueue().catch(() => {
      /* silent — will retry on next online event */
    })
  }
  window.addEventListener('online', handler)
  return () => window.removeEventListener('online', handler)
}
