/**
 * syncDispatcher.ts
 *
 * Offline-First telemetry + progress synchronization dispatcher for EduMinds.
 *
 * Strategy (optimised for low-bandwidth Bayelsa learners):
 *  1. `queueTelemetryEvent(event)` writes the event to an IndexedDB store
 *     (`telemetry_queue`) immediately, so no analytics is ever lost while the
 *     learner is offline.
 *  2. `flushTelemetryQueue()` reads all buffered events, batches them, and
 *     POSTs them to /api/v1/telemetry/sync. On success it deletes only the
 *     records that were accepted (acknowledged) by the server, inside a
 *     single readwrite transaction so the queue is always consistent.
 *  3. `registerAutoSync()` wires up `online` + `visibilitychange` listeners
 *     so the queue is flushed automatically in the background when the
 *     learner regains connectivity.
 *
 * Robustness:
 *  - A concurrency guard prevents two flushes from running at once.
 *  - Batches are capped at MAX_BATCH_SIZE events to bound payload size.
 *  - Network failures are caught and silently retried on the next trigger.
 *  - Only events confirmed by the server are removed from the queue.
 */

import { openDB, type IDBPDatabase } from 'idb'
import axios from 'axios'

const DB_NAME = 'EduMindsSync'
const DB_VERSION = 1
const QUEUE_STORE = 'telemetry_queue'
const MAX_BATCH_SIZE = 100
const MAX_QUEUE_ITEMS = 2000

// ── Universal deployment target resolution ──────────────────────────────────
// EduMinds runs in two deployment modes:
//  1. Local offline hubs / dev — the FastAPI backend is served from the same
//     host (e.g. a Raspberry Pi gateway on the LAN). localhost / 192.168.*
//     hosts route to the gateway on the current origin.
//  2. Regional cloud nodes — production traffic routes to the public cloud
//     gateway.
const PRODUCTION_SYNC_ENDPOINT = 'https://api.eduminds.org/v1/telemetry/sync'

/**
 * Resolve the telemetry sync endpoint based on the current deployment target.
 *
 * - `localhost` or a `192.168.*` host → local gateway on the current origin
 *   (`http://<host>/api/v1/telemetry/sync`).
 * - Anything else → the production cloud endpoint.
 */
export function resolveSyncEndpoint(): string {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : ''
  const isLocal =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.startsWith('192.168.')

  if (isLocal) {
    // Preserve the host + port (e.g. http://192.168.1.10:8000) so the local
    // gateway is reachable regardless of the port it is served on.
    const origin = window.location.origin
    return `${origin}/api/v1/telemetry/sync`
  }

  return PRODUCTION_SYNC_ENDPOINT
}

// ── Telemetry event type (mirrors the backend Pydantic model) ────────────────

export type TelemetryEventType =
  | 'PROGRESS_UPDATE'
  | 'QUIZ_SUBMIT'
  | 'VIDEO_MILESTONE'
  | 'CHAPTER_COMPLETE'
  | 'HANDBOOK_DOWNLOAD'
  | 'RESOURCE_VIEW'

export type TelemetryTrackKey = 'marine-engine' | 'aquaculture' | 'welding'

export interface TelemetryEvent {
  userId?: string | null
  trackKey: TelemetryTrackKey
  eventType: TelemetryEventType
  metadata?: Record<string, unknown>
  timestamp: number // epoch milliseconds recorded on the client
}

// ── IndexedDB queue record ───────────────────────────────────────────────────

interface QueuedTelemetry {
  id?: number
  event: TelemetryEvent
  queuedAt: number // epoch ms when the event was buffered
}

// ── Server response shape ────────────────────────────────────────────────────

interface SyncBatchResponse {
  batchId: string
  accepted: number
  duplicates: number
  rejected: number
  serverTimestamp: number
  status: string
}

// ── Concurrency guard ────────────────────────────────────────────────────────
// Prevents two flushes from running at the same time (e.g. a visibilitychange
// firing while an online-triggered flush is already in-flight).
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
      },
    })
  }
  return _dbPromise
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Buffer a telemetry event in the local IndexedDB queue.
 *
 * The event is written immediately and the queue is pruned to a bounded size
 * so a long offline period cannot grow the store without limit. Returns the
 * auto-increment id of the queued record.
 */
export async function queueTelemetryEvent(event: TelemetryEvent): Promise<number> {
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
 * Read all telemetry events currently waiting in the queue.
 */
export async function getQueuedTelemetry(): Promise<QueuedTelemetry[]> {
  const db = await _getDb()
  return db.getAll(QUEUE_STORE)
}

/**
 * Flush the buffered telemetry queue to the backend.
 *
 * Reads up to MAX_BATCH_SIZE events, POSTs them to /api/v1/telemetry/sync,
 * and deletes only the records the server acknowledged. Returns a summary of
 * the flush. If the network is unavailable, a RetryableFlushError is thrown
 * and the queue is left intact for the next trigger.
 */
export async function flushTelemetryQueue(): Promise<{
  synced: number
  failed: number
  remaining: number
}> {
  // Prevent overlapping flushes (e.g. online event + visibilitychange).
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
  const endpoint = resolveSyncEndpoint()

  // Exponential backoff: 1s → 2s → 4s → 8s → 16s (up to 5 attempts).
  const MAX_ATTEMPTS = 5
  const BACKOFF_BASE_MS = 1000

  let response: SyncBatchResponse | null = null
  let lastError: unknown = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const { data } = await axios.post<SyncBatchResponse>(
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
      // If this is the last attempt, give up and leave the queue intact.
      if (attempt === MAX_ATTEMPTS - 1) {
        break
      }
      // Otherwise wait with exponential backoff before retrying.
      const delay = BACKOFF_BASE_MS * 2 ** attempt
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }

  if (!response) {
    // Network failure after all attempts — leave the queue intact for a later
    // retry (e.g. the next online event or visibility change).
    throw new RetryableFlushError('Telemetry flush failed; will retry later.', lastError)
  }

  // The server acknowledges `accepted` events. Duplicates are also safe to
  // delete because they are already persisted server-side (idempotent replay).
  // Delete only the records the server confirmed in a single readwrite
  // transaction so the cleanup is atomic and consistent.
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
export function registerAutoSync(): () => void {
  const flush = () => {
    flushTelemetryQueue().catch(() => {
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
 * The queue is left untouched so the events can be retried later.
 */
export class RetryableFlushError extends Error {
  cause?: unknown
  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = 'RetryableFlushError'
    this.cause = cause
  }
}
