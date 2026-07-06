'use client'

/**
 * Reactive CRUD hooks for the IndexedDB-backed Repository pattern.
 *
 * SOLID — Single Responsibility Principle:
 *   - `useCollection` owns: load a list, expose mutation helpers,
 *     re-sync after writes.
 *   - `useRecord`   owns: load a single record by id, expose
 *     per-record mutations.
 *   - `useCreateMutation` / `useUpdateMutation` / `useDeleteMutation`
 *     are pure-action hooks when a view doesn't need the list to live
 *     in memory.
 *
 * SOLID — Open/Closed Principle:
 *   - The hooks are generic over `T extends Entity`. Adding a new
 *     entity type requires zero changes here.
 *
 * SOLID — Dependency Inversion Principle:
 *   - All hooks accept a `Repository<T>` (the abstraction) rather than
 *     a concrete class. This makes them trivially testable with a fake.
 *
 * Optimistic-update strategy:
 *   Each mutation immediately patches the local state so the UI feels
 *   instant, then awaits the repository write, then re-syncs from the
 *   source of truth. If the write fails, we re-sync to "roll back".
 */

import * as React from 'react'
import { useSyncExternalStore } from 'react'
import type { Entity, NewEntity, Repository, ID } from '@/lib/db/repository'

// ============================================================================
// Cross-tab sync
// ----------------------------------------------------------------------------
// Each RepositoryCache announces its writes on a shared BroadcastChannel
// keyed by the IDB store name. When another tab writes to the same store,
// we re-read from IndexedDB so the UI reflects the change immediately.
//
// Why BroadcastChannel instead of the `storage` event?
//   - The `storage` event only fires for `localStorage`, and we just
//     moved auth to `sessionStorage`. More importantly, IndexedDB
//     writes don't trigger any storage event at all, so we need a
//     dedicated channel to tell other tabs "your cache is stale".
//   - BroadcastChannel is supported in every modern browser and is
//     cheap: one message per write, no payload, listeners just call
//     `refresh()`.
// ============================================================================

type StoreChangeMessage = { store: string }

const channels = new Map<string, BroadcastChannel>()

function getChannel(storeName: string): BroadcastChannel | null {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return null
  let ch = channels.get(storeName)
  if (!ch) {
    ch = new BroadcastChannel(`solo-repo:${storeName}`)
    channels.set(storeName, ch)
  }
  return ch
}

/** Broadcast a "this store changed" ping to other tabs. No-op on the server. */
function announceChange(storeName: string): void {
  const ch = getChannel(storeName)
  // Skip the round-trip if there are no listeners in this tab — but we
  // still want to reach OTHER tabs, so always post when we have a channel.
  ch?.postMessage({ store: storeName } satisfies StoreChangeMessage)
}

// ============================================================================
// Internal: a tiny pub/sub store per repository so multiple components
// mounted at once stay in sync without prop-drilling or a global store.
// ============================================================================

type Listener = () => void

interface CollectionState<T> {
  items: T[]
  loading: boolean
  error: Error | null
}

/**
 * In-memory cache keyed by the repository instance. We listen to writes
 * and notify every subscribed component. This is intentionally minimal —
 * we don't need a full query client for this app.
 */
class RepositoryCache<T extends Entity> {
  private items: T[] | null = null
  private loading = false
  private error: Error | null = null
  private listeners = new Set<Listener>()
  private inflight: Promise<T[]> | null = null
  private crossTabUnsubscribe: (() => void) | null = null
  /**
   * Cached snapshot — MUST be a stable reference between notifications
   * or `useSyncExternalStore` will infinite-loop on every render.
   * We invalidate this cache in `notify()` so consumers get a fresh
   * object only when state actually changes.
   */
  private snapshot: CollectionState<T> = SERVER_EMPTY_STATE

  constructor(private repo: Repository<T>) {}

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    // Lazy-load on first subscribe
    if (this.items === null && !this.loading) this.load()
    // Lazy-subscribe to cross-tab changes the first time anyone
    // listens. We keep one BroadcastChannel listener per cache; when
    // the last local listener goes away we tear it down.
    if (!this.crossTabUnsubscribe) this.startCrossTabSync()
    return () => {
      this.listeners.delete(listener)
      if (this.listeners.size === 0 && this.crossTabUnsubscribe) {
        this.crossTabUnsubscribe()
        this.crossTabUnsubscribe = null
      }
    }
  }

  getSnapshot = (): CollectionState<T> => this.snapshot

  /**
   * Server snapshot — must return a STABLE reference (same object across
   * calls) to avoid `useSyncExternalStore` infinite-looping on hydration.
   * We always return the empty initial state on the server.
   */
  getServerSnapshot = (): CollectionState<T> => SERVER_EMPTY_STATE

  private startCrossTabSync() {
    const ch = getChannel(this.repo.storeName)
    if (!ch) return
    const handler = (ev: MessageEvent<StoreChangeMessage>) => {
      // Other tab wrote to this store — re-read from IndexedDB.
      // `refresh()` re-fires `notify()` so subscribers re-render.
      void this.refresh()
    }
    ch.addEventListener('message', handler)
    this.crossTabUnsubscribe = () => ch.removeEventListener('message', handler)
  }

  private notify() {
    // Recompute the cached snapshot BEFORE notifying listeners so
    // `getSnapshot()` returns the new state on their next render.
    this.snapshot = {
      items: this.items ?? EMPTY,
      loading: this.loading,
      error: this.error,
    }
    for (const l of this.listeners) l()
  }

  async load(): Promise<void> {
    if (this.inflight) return this.inflight
    this.loading = true
    this.notify()

    this.inflight = this.repo.list().then(
      (items) => {
        this.items = items
        this.loading = false
        this.error = null
        this.inflight = null
        this.notify()
        return items
      },
      (err: unknown) => {
        this.error = err instanceof Error ? err : new Error(String(err))
        this.loading = false
        this.inflight = null
        this.notify()
        return EMPTY as T[]
      }
    )
    return this.inflight
  }

  /** Optimistic insert + background refresh. */
  async create(input: NewEntity<T>): Promise<T> {
    const created = await this.repo.create(input)
    if (this.items) {
      this.items = [created, ...this.items]
      this.notify()
    }
    announceChange(this.repo.storeName)
    return created
  }

  /** Optimistic update + background refresh. */
  async update(id: ID, patch: Partial<T>): Promise<T> {
    const prev = this.items
    if (prev) {
      this.items = prev.map((it) => (it.id === id ? { ...it, ...patch } : it))
      this.notify()
    }
    try {
      const updated = await this.repo.update(id, patch)
      if (this.items) {
        this.items = this.items.map((it) => (it.id === id ? updated : it))
        this.notify()
      }
      announceChange(this.repo.storeName)
      return updated
    } catch (err) {
      this.items = prev
      this.notify()
      throw err
    }
  }

  /** Optimistic delete. */
  async remove(id: ID): Promise<void> {
    const prev = this.items
    if (prev) {
      this.items = prev.filter((it) => it.id !== id)
      this.notify()
    }
    try {
      await this.repo.remove(id)
      announceChange(this.repo.storeName)
    } catch (err) {
      this.items = prev
      this.notify()
      throw err
    }
  }

  /**
   * Force a re-read from IndexedDB (e.g. after a cross-tab broadcast).
   *
   * IMPORTANT: we do NOT blank out `this.items` to `null` here. Doing
   * so would briefly render every subscriber with an empty list
   * (because `notify()` would push a snapshot with `items: EMPTY`),
   * causing the UI to flash empty and remount — which React's Fast
   * Refresh in dev (and sometimes the user, in prod) perceives as a
   * runtime error / full reload.
   *
   * Instead, we keep showing the existing items while we re-read in
   * the background, and only swap them in when the fresh data lands.
   * We bypass `load()`'s "set loading=true + notify" prefix by
   * inlining the read here so subscribers never see a loading flash.
   */
  async refresh(): Promise<void> {
    // If a load is already in flight, piggyback on it — it will
    // reflect the latest IDB state when it resolves.
    if (this.inflight) {
      await this.inflight
      return
    }

    // Read fresh data WITHOUT clearing `this.items` first. The
    // current items stay visible to subscribers until the new ones
    // arrive, then we atomically swap + notify once.
    this.inflight = this.repo.list().then(
      (items) => {
        this.items = items
        this.loading = false
        this.error = null
        this.inflight = null
        this.notify()
        return items
      },
      (err: unknown) => {
        this.error = err instanceof Error ? err : new Error(String(err))
        this.loading = false
        this.inflight = null
        this.notify()
        return EMPTY as unknown as T[]
      }
    )
    await this.inflight
  }
}

const EMPTY: readonly never[] = Object.freeze([]) as unknown as readonly never[]

/**
 * Stable "empty / loading=false" snapshot used both for the initial
 * client state and for the server snapshot. MUST be the same object
 * reference across calls — `useSyncExternalStore` requires this.
 */
const SERVER_EMPTY_STATE: CollectionState<never> = {
  items: EMPTY as never[],
  loading: false,
  error: null,
}

/**
 * One cache per repository instance. We use a WeakMap so the cache is
 * garbage-collected when the repository is — important for HMR.
 */
const cacheRegistry = new WeakMap<Repository<Entity>, RepositoryCache<Entity>>()

function getCache<T extends Entity>(repo: Repository<T>): RepositoryCache<T> {
  let cache = cacheRegistry.get(repo as Repository<Entity>) as RepositoryCache<T> | undefined
  if (!cache) {
    cache = new RepositoryCache(repo) as RepositoryCache<Entity> as RepositoryCache<T>
    cacheRegistry.set(repo as Repository<Entity>, cache as RepositoryCache<Entity>)
  }
  return cache
}

// ============================================================================
// Public hooks
// ============================================================================

/**
 * Subscribe to the full collection of T. Re-renders on any change.
 * Returns `{ items, loading, error, create, update, remove, refresh }`.
 */
export function useCollection<T extends Entity>(repo: Repository<T>) {
  const cache = getCache(repo)
  const state = useSyncExternalStore(cache.subscribe, cache.getSnapshot, cache.getServerSnapshot)

  // Stable callbacks
  const create = React.useCallback((input: NewEntity<T>) => cache.create(input), [cache])
  const update = React.useCallback((id: ID, patch: Partial<T>) => cache.update(id, patch), [cache])
  const remove = React.useCallback((id: ID) => cache.remove(id), [cache])
  const refresh = React.useCallback(() => cache.refresh(), [cache])

  return {
    items: state.items,
    loading: state.loading,
    error: state.error,
    create,
    update,
    remove,
    refresh,
  }
}

/**
 * Subscribe to a single record by id. Returns `{ record, loading, error }`
 * plus per-record `update` and `remove` helpers.
 */
export function useRecord<T extends Entity>(repo: Repository<T>, id: ID | null) {
  const [record, setRecord] = React.useState<T | null>(null)
  const [loading, setLoading] = React.useState<boolean>(!!id)
  const [error, setError] = React.useState<Error | null>(null)

  React.useEffect(() => {
    let active = true
    if (!id) {
      setRecord(null)
      setLoading(false)
      setError(null)
      return
    }
    setLoading(true)
    repo.findById(id).then(
      (r) => {
        if (!active) return
        setRecord(r ?? null)
        setLoading(false)
        setError(null)
      },
      (err: unknown) => {
        if (!active) return
        setError(err instanceof Error ? err : new Error(String(err)))
        setLoading(false)
      }
    )
    return () => { active = false }
  }, [repo, id])

  const update = React.useCallback(
    async (patch: Partial<T>) => {
      if (!id) throw new Error('Cannot update: no id')
      const updated = await repo.update(id, patch)
      setRecord(updated)
      announceChange(repo.storeName)
      return updated
    },
    [repo, id]
  )

  const remove = React.useCallback(async () => {
    if (!id) throw new Error('Cannot remove: no id')
    await repo.remove(id)
    setRecord(null)
    announceChange(repo.storeName)
  }, [repo, id])

  return { record, loading, error, update, remove }
}

/**
 * Hook for one-off writes when you don't need the list rendered.
 * Returns a stable `mutate(input)` function plus `pending` / `error`.
 */
export function useCreateMutation<T extends Entity>(repo: Repository<T>) {
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<Error | null>(null)

  const mutate = React.useCallback(
    async (input: NewEntity<T>): Promise<T> => {
      setPending(true)
      setError(null)
      try {
        const created = await repo.create(input)
        // Also push into the cache so list views update instantly.
        const cache = getCache(repo)
        cache.refresh()
        // Tell other tabs about the write so their caches refresh too.
        announceChange(repo.storeName)
        return created
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)))
        throw err
      } finally {
        setPending(false)
      }
    },
    [repo]
  )

  return { mutate, pending, error }
}
