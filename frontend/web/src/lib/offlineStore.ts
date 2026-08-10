/**
 * offlineStore.ts
 *
 * IndexedDB-based offline store for EduMinds learner data.
 *
 * Stores:
 *  - Pending quiz submissions (for sync when back online)
 *  - Cached certificate metadata
 *  - Cached progress snapshots
 *
 * Uses the `idb` library for a clean Promise-based API.
 */

import { openDB, type IDBPDatabase } from 'idb'

const DB_NAME: string = 'EduMindsOffline'
const DB_VERSION = 1

// ── Schema ───────────────────────────────────────────────────────────────────

export interface PendingQuiz {
  id?: number
  studentId: number
  courseId: number
  chapterId: number
  quizScore: number
  createdAt: string // ISO-8601
  synced: boolean
}

export interface CachedCertificate {
  certId: string
  studentName: string
  courseName: string
  issueDate: string
  cachedAt: string
}

export interface CachedProgress {
  studentId: number
  courseId: number
  overallProgressPercent: number
  completedChapters: number
  totalChapters: number
  cachedAt: string
}

// ── Database Initialisation ──────────────────────────────────────────────────

let _dbPromise: Promise<IDBPDatabase> | null = null

async function _getDb(): Promise<IDBPDatabase> {
  if (!_dbPromise) {
    _dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Pending quiz submissions — keyed by auto-increment id
        if (!db.objectStoreNames.contains('pendingQuizzes')) {
          const store = db.createObjectStore('pendingQuizzes', {
            keyPath: 'id',
            autoIncrement: true,
          })
          store.createIndex('by-synced', 'synced')
        }

        // Cached certificate metadata — keyed by certId
        if (!db.objectStoreNames.contains('cachedCertificates')) {
          const store = db.createObjectStore('cachedCertificates', {
            keyPath: 'certId',
          })
          store.createIndex('by-cachedAt', 'cachedAt')
        }

        // Cached progress snapshots — keyed by [studentId, courseId]
        if (!db.objectStoreNames.contains('cachedProgress')) {
          const store = db.createObjectStore('cachedProgress', {
            keyPath: ['studentId', 'courseId'],
          })
          store.createIndex('by-cachedAt', 'cachedAt')
        }
      },
    })
  }
return _dbPromise as Promise<IDBPDatabase>
}

// ── Pending Quiz Operations ─────────────────────────────────────────────────

export async function addPendingQuiz(quiz: Omit<PendingQuiz, 'id' | 'synced'>): Promise<number> {
  const db = await _getDb()
  const key = await db.add('pendingQuizzes', { ...quiz, synced: false })
  return key as number
}

export async function getUnsyncedQuizzes(): Promise<PendingQuiz[]> {
  const db = await _getDb()
  const index = db.transaction('pendingQuizzes').store.index('by-synced')
  return index.getAll(IDBKeyRange.only(false))
}

export async function markQuizSynced(id: number): Promise<void> {
  const db = await _getDb()
  const tx = db.transaction('pendingQuizzes', 'readwrite')
  const item = await tx.store.get(id)
  if (item) {
    item.synced = true
    await tx.store.put(item)
  }
  await tx.done
}

export async function removeSyncedQuizzes(): Promise<void> {
  const db = await _getDb()
  const tx = db.transaction('pendingQuizzes', 'readwrite')
  const index = tx.store.index('by-synced')
  const syncedItems = await index.getAllKeys(IDBKeyRange.only(true))
  for (const key of syncedItems) {
    await tx.store.delete(key)
  }
  await tx.done
}

// ── Cached Certificate Operations ───────────────────────────────────────────

export async function cacheCertificate(cert: CachedCertificate): Promise<void> {
  const db = await _getDb()
  await db.put('cachedCertificates', cert)
}

export async function getCachedCertificate(certId: string): Promise<CachedCertificate | undefined> {
  const db = await _getDb()
  return db.get('cachedCertificates', certId)
}

export async function getAllCachedCertificates(): Promise<CachedCertificate[]> {
  const db = await _getDb()
  return db.getAll('cachedCertificates')
}

// ── Cached Progress Operations ──────────────────────────────────────────────

export async function cacheProgress(progress: CachedProgress): Promise<void> {
  const db = await _getDb()
  await db.put('cachedProgress', progress)
}

export async function getCachedProgress(
  studentId: number,
  courseId: number,
): Promise<CachedProgress | undefined> {
  const db = await _getDb()
  return db.get('cachedProgress', [studentId, courseId])
}

// ── Sync Helper ─────────────────────────────────────────────────────────────

export async function syncPendingQuizzes(
  submitFn: (quiz: PendingQuiz) => Promise<boolean>,
): Promise<{ synced: number; failed: number }> {
  const pending = await getUnsyncedQuizzes()
  let synced = 0
  let failed = 0

  for (const quiz of pending) {
    try {
      const success = await submitFn(quiz)
      if (success) {
        await markQuizSynced(quiz.id!)
        synced++
      } else {
        failed++
      }
    } catch {
      failed++
    }
  }

  // Clean up fully synced items
  await removeSyncedQuizzes()

  return { synced, failed }
}
