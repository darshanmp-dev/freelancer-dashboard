/**
 * IndexedDB connection manager.
 *
 * SOLID — Single Responsibility Principle:
 * This module's only job is to open, version, and expose a singleton
 * IndexedDB connection. It does NOT know about entities, schemas, or CRUD.
 *
 * SOLID — Open/Closed Principle:
 * New object stores are registered via the `stores` config in `DB_SCHEMA`
 * without modifying the connection logic itself.
 */

const DB_NAME = 'solo-freelance-os'
const DB_VERSION = 2

/**
 * Central registry of all object stores.
 * Adding a new entity = adding one entry here. No other file needs to change.
 */
export const DB_SCHEMA = [
  'users',
  'sessions',
  'conversations',
  'directMessages',
  'clients',
  'projects',
  'tasks',
  'timeEntries',
  'invoices',
  'expenses',
  'leads',
  'meetings',
  'calendarEvents',
  'messages',
  'notes',
  'kbArticles',
  'goals',
  'notifications',
  'files',
  'payments',
  'contracts',
  'settings',
] as const

export type StoreName = (typeof DB_SCHEMA)[number]

let dbInstance: IDBDatabase | null = null
let openPromise: Promise<IDBDatabase> | null = null

/**
 * Open (or reuse) the singleton IndexedDB connection.
 * SSR-safe: returns a rejected promise on the server so callers can guard.
 */
export function openDatabase(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available in this environment'))
  }

  if (dbInstance) return Promise.resolve(dbInstance)
  if (openPromise) return openPromise

  openPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      for (const store of DB_SCHEMA) {
        if (!db.objectStoreNames.contains(store)) {
          // keyPath 'id' — every entity must have an `id` field
          db.createObjectStore(store, { keyPath: 'id' })
        }
      }
    }

    request.onsuccess = () => {
      dbInstance = request.result
      // Auto-close on unexpected close, so the next call reopens cleanly.
      dbInstance.onversionchange = () => {
        dbInstance?.close()
        dbInstance = null
        openPromise = null
      }
      resolve(dbInstance)
    }

    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('IndexedDB open blocked'))
  })

  return openPromise
}

/**
 * Drop the entire database. Useful for tests / "reset workspace".
 */
export async function resetDatabase(): Promise<void> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') return
  dbInstance?.close()
  dbInstance = null
  openPromise = null
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
    req.onblocked = () => resolve()
  })
}
