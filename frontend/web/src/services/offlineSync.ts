/**
 * offlineSync.ts
 *
 * Offline-First progress synchronization for EduMinds.
 *
 * Stores learner progress (completed weeks, quiz scores, and checklist items)
 * in an IndexedDB queue via the `idb` library, then flushes the buffered
 * payloads to the backend in a single batch when the device regains
 * connectivity.
 *
 * Strategy (optimised for low-bandwidth Bayelsa learners):
 *  1. `queueProgressUpdate(progress)` writes the update to an IndexedDB store
 *     (`progress_queue`) immediately, so no progress is ever lost while the
 *     learner is offline.
 *  2. `flushProgressQueue()` reads all buffered updates, groups them into a
 *     single batch, and POSTs them to `/api/v1/sync/progress`. On success it
 *     deletes only the records acknowledged by the server, inside a single
 *     readwrite transaction so the queue is always consistent.
 *  3. `registerProgressAutoSync()` wires up `online` + `visibilitychange`
 *     listeners so the queue is flushed automatically in the background when
 *     the learner regains connectivity.
 *
 * Robustness:
 *  - A concurrency guard prevents two flushes from running at once.
 *  - Batches are capped at MAX_BATCH_SIZE updates to bound payload size.
 *  - Network failures are caught and silently retried on the next trigger.
 *  - Only updates confirmed by the server are removed from the queue.
 */

import { openDB, type IDBPDatabase } from 'idb'
import axios from 'axios'

const DB_NAME = 'EduMindsProgressSync'
const DB_VERSION = 2
const QUEUE_STORE = 'progress_queue'
const CACHED_CHAPTERS_STORE = 'cached_chapters'
const CACHED_ROADMAPS_STORE = 'cached_roadmaps'
const MAX_BATCH_SIZE = 100
const MAX_QUEUE_ITEMS = 2000

// ── Deployment target resolution ────────────────────────────────────────────
// Matches the pattern in lib/syncDispatcher.ts so local offline hubs route to
// the local gateway while cloud nodes route to the public API origin.
const PROGRESS_SYNC_PATH = '/api/v1/sync/progress'

/**
 * Resolve the progress sync endpoint based on the current deployment target.
 * - `localhost` or a `192.168.*` host → local gateway on the current origin.
 * - Anything else → the configured API origin (cloud).
 */
export function resolveProgressSyncEndpoint(): string {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : ''
  const isLocal =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.startsWith('192.168.')

  if (isLocal) {
    const origin = window.location.origin
    return `${origin}${PROGRESS_SYNC_PATH}`
  }

  // Cloud deployment: use the same API origin the rest of the app uses.
  // Inlined reflectively to avoid a hard import cycle on api/config.
  const apiOrigin = (globalThis as { __EDUMINDS_API_ORIGIN__?: string })
    .__EDUMINDS_API_ORIGIN__
  if (apiOrigin) {
    return `${apiOrigin}${PROGRESS_SYNC_PATH}`
  }
  return `${PROGRESS_SYNC_PATH}`
}

// ── Progress update types (mirror the backend Pydantic model) ───────────────

export type ProgressTrackKey =
  | 'marine-engine'
  | 'aquaculture'
  | 'welding'
  | 'plumbing'
  | 'carpentry'
  | 'solar'
  | 'fashion'
  | 'modern-grooming'

export type ProgressEventType =
  | 'WEEK_COMPLETE'
  | 'QUIZ_SUBMIT'
  | 'CHECKLIST_ITEM'
  | 'CHAPTER_COMPLETE'
  | 'VIDEO_MILESTONE'

export interface ProgressUpdate {
  userId?: string | null
  trackKey: ProgressTrackKey
  eventType: ProgressEventType
  weekNumber?: number | null
  quizScore?: number | null
  checklistItem?: string | null
  chapterId?: number | null
  metadata?: Record<string, unknown>
  timestamp: number // epoch milliseconds recorded on the client
}

// ── IndexedDB queue record ─────────────────────────────────────────────────

interface QueuedProgress {
  id?: number
  event: ProgressUpdate
  queuedAt: number // epoch ms when the update was buffered
}

// ── Server response shape ────────────────────────────────────────────────────

interface ProgressSyncResponse {
  batchId: string
  accepted: number
  duplicates: number
  rejected: number
  serverTimestamp: number
  status: string
}

// ── Concurrency guard ────────────────────────────────────────────────────────
let _flushInFlight = false

// ── Database initialisation ──────────────────────────────────────────────────

let _dbPromise: Promise<IDBPDatabase> | null = null

async function _getDb(): Promise<IDBPDatabase> {
  if (!_dbPromise) {
    _dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(QUEUE_STORE)) {
          const store = db.createObjectStore(QUEUE_STORE, {
            keyPath: 'id',
            autoIncrement: true,
          })
          store.createIndex('by-queuedAt', 'queuedAt')
        }
        if (!db.objectStoreNames.contains(CACHED_CHAPTERS_STORE)) {
          db.createObjectStore(CACHED_CHAPTERS_STORE, {
            keyPath: 'skillId',
          })
        }
        if (!db.objectStoreNames.contains(CACHED_ROADMAPS_STORE)) {
          db.createObjectStore(CACHED_ROADMAPS_STORE, {
            keyPath: 'skillId',
          })
        }
      },
    })
  }
  return _dbPromise
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Buffer a progress update in the local IndexedDB queue.
 *
 * The update is written immediately and the queue is pruned to a bounded size
 * so a long offline period cannot grow the store without limit. Returns the
 * auto-increment id of the queued record.
 */
export async function queueProgressUpdate(event: ProgressUpdate): Promise<number> {
  const db = await _getDb()
  const tx = db.transaction(QUEUE_STORE, 'readwrite')
  const id = await tx.store.add({
    event,
    queuedAt: Date.now(),
  })

  // Prune the oldest entries if the queue has grown beyond the cap.
  const count = await tx.store.count()
  if (count > MAX_QUEUE_ITEMS) {
    const overflow = count - MAX_QUEUE_ITEMS
    const index = tx.store.index('by-queuedAt')
    const oldest = await index.getAllKeys(undefined, overflow)
    for (const key of oldest) {
      await tx.store.delete(key)
    }
  }

  await tx.done
  return id as number
}

/**
 * Read all progress updates currently waiting in the queue.
 */
export async function getQueuedProgress(): Promise<QueuedProgress[]> {
  const db = await _getDb()
  return db.getAll(QUEUE_STORE)
}

/**
 * Build a stable dedup key for a progress update so the backend can reject
 * replayed events idempotently.
 */
export function progressDedupKey(event: ProgressUpdate): string {
  const metadata = event.metadata ?? {}
  const canonical = JSON.stringify(metadata)
  return [
    event.userId ?? '',
    event.trackKey,
    event.eventType,
    String(event.weekNumber ?? ''),
    String(event.quizScore ?? ''),
    event.checklistItem ?? '',
    String(event.chapterId ?? ''),
    canonical,
    String(event.timestamp),
  ].join('|')
}

/**
 * Flush the buffered progress queue to the backend.
 *
 * Reads up to MAX_BATCH_SIZE updates, POSTs them to /api/v1/sync/progress,
 * and deletes only the records the server acknowledged. Returns a summary of
 * the flush. If the network is unavailable, a RetryableProgressFlushError is
 * thrown and the queue is left intact for the next trigger.
 */
export async function flushProgressQueue(): Promise<{
  synced: number
  failed: number
  remaining: number
}> {
  if (_flushInFlight) {
    return { synced: 0, failed: 0, remaining: -1 }
  }
  _flushInFlight = true

  try {
    return await _doFlush()
  } finally {
    _flushInFlight = false
  }
}

async function _doFlush(): Promise<{
  synced: number
  failed: number
  remaining: number
}> {
  const db = await _getDb()
  const queued = await db.getAll(QUEUE_STORE)
  if (queued.length === 0) {
    return { synced: 0, failed: 0, remaining: 0 }
  }

  const batch = queued.slice(0, MAX_BATCH_SIZE)
  const batchId = crypto.randomUUID()
  const clientId = `${navigator.userAgent.slice(0, 48)}`
  const endpoint = resolveProgressSyncEndpoint()

  // Exponential backoff: 1s → 2s → 4s → 8s → 16s (up to 5 attempts).
  const MAX_ATTEMPTS = 5
  const BACKOFF_BASE_MS = 1000

  let response: ProgressSyncResponse | null = null
  let lastError: unknown = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const { data } = await axios.post<ProgressSyncResponse>(
        endpoint,
        {
          batchId,
          clientId,
          clientSentAt: Date.now(),
          events: batch.map((item) => item.event),
        },
        { timeout: 15_000 },
      )
      response = data
      break
    } catch (err) {
      lastError = err
      if (attempt === MAX_ATTEMPTS - 1) {
        break
      }
      const delay = BACKOFF_BASE_MS * 2 ** attempt
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }

  if (!response) {
    throw new RetryableProgressFlushError(
      'Progress flush failed; will retry later.',
      lastError,
    )
  }

  // Delete only the records the server confirmed (accepted + duplicates).
  const toRemove = response.accepted + response.duplicates
  const confirmedCount = Math.min(toRemove, batch.length)
  const confirmedIds = batch
    .slice(0, confirmedCount)
    .map((item) => item.id!)
    .filter((id): id is number => id !== undefined)

  if (confirmedIds.length > 0) {
    const tx = db.transaction(QUEUE_STORE, 'readwrite')
    for (const id of confirmedIds) {
      await tx.store.delete(id)
    }
    await tx.done
  }

  const remaining = (await db.getAll(QUEUE_STORE)).length
  return {
    synced: confirmedIds.length,
    failed: response.rejected,
    remaining,
  }
}

/**
 * Register automatic background flushing when the learner comes back online.
 *
 * Adds `online` and `visibilitychange` listeners. Call once at app startup.
 * Returns a cleanup function that removes the listeners.
 */
export function registerProgressAutoSync(): () => void {
  const flush = () => {
    flushProgressQueue().catch(() => {
      /* silent — will retry on the next online/visibility event */
    })
  }

  const onOnline = () => flush()
  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      flush()
    }
  }

  window.addEventListener('online', onOnline)
  document.addEventListener('visibilitychange', onVisibility)

  return () => {
    window.removeEventListener('online', onOnline)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}

/**
 * Custom error thrown when a flush cannot complete due to a network failure.
 * The queue is left untouched so the updates can be retried later.
 */
export class RetryableProgressFlushError extends Error {
  cause?: unknown
  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = 'RetryableProgressFlushError'
    this.cause = cause
  }
}

/**
 * Get count of pending unsynced progress events in IndexedDB.
 */
export async function getQueuedProgressCount(): Promise<number> {
  try {
    const db = await _getDb()
    return await db.count(QUEUE_STORE)
  } catch {
    return 0
  }
}

/**
 * Cache track chapters and checklists in IndexedDB for full offline study.
 */
export async function cacheTrackChapters(skillId: number, chapters: unknown[]): Promise<void> {
  try {
    const db = await _getDb()
    await db.put('cached_chapters', { skillId, chapters, cachedAt: Date.now() })
  } catch (err) {
    console.warn('Failed to cache chapters offline:', err)
  }
}

/**
 * Retrieve cached track chapters when offline.
 */
export async function getCachedTrackChapters<T = unknown>(skillId: number): Promise<T[] | null> {
  try {
    const db = await _getDb()
    const entry = await db.get('cached_chapters', skillId)
    return entry?.chapters ?? null
  } catch {
    return null
  }
}

/**
 * Cache 12-week roadmap for offline study.
 */
export async function cacheTrackRoadmap(skillId: number, roadmap: unknown): Promise<void> {
  try {
    const db = await _getDb()
    await db.put('cached_roadmaps', { skillId, roadmap, cachedAt: Date.now() })
  } catch (err) {
    console.warn('Failed to cache roadmap offline:', err)
  }
}

/**
 * Retrieve cached roadmap when offline.
 */
export async function getCachedTrackRoadmap<T = unknown>(skillId: number): Promise<T | null> {
  try {
    const db = await _getDb()
    const entry = await db.get('cached_roadmaps', skillId)
    return entry?.roadmap ?? null
  } catch {
    return null
  }
}

