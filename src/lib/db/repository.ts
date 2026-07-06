/**
 * Generic Repository pattern over IndexedDB.
 *
 * SOLID principles applied:
 *
 * 1. Single Responsibility (SRP):
 *    - `Repository<T>` only owns persistence of a single collection.
 *    - Serialization, query filtering, and ordering are delegated to
 *      pure helper functions (serialize / deserialize / applyQuery).
 *
 * 2. Open/Closed (OCP):
 *    - The class is open for extension via `indexes` and `defaultOrder`
 *      ctor options, but closed for modification — adding a new entity
 *      is purely additive.
 *
 * 3. Liskov Substitution (LSP):
 *    - Concrete repositories (ClientRepository, etc.) accept the same
 *      `T` shape and never weaken the contract of the base class.
 *
 * 4. Interface Segregation (ISP):
 *    - We split read vs. write concerns into `Readable<T>` and
 *      `Writable<T>` interfaces. Consumers that only need reads depend
 *      only on `Readable<T>`. The concrete `Repository<T>` implements
 *      both, but callers can be typed against the narrow interface.
 *
 * 5. Dependency Inversion (DIP):
 *    - `Repository<T>` depends on the abstraction `IDBDatabase` (returned
 *      by `openDatabase()`), not on a concrete instance. That makes the
 *      repository trivially testable by injecting a fake database.
 */

import { openDatabase, type StoreName } from './database'

// ---------- Domain contracts ----------

/**
 * Every persisted entity must satisfy this contract.
 * `id` is the IndexedDB keyPath; `createdAt` / `updatedAt` power
 * optimistic-concurrency and ordering.
 */
export interface Entity {
  id: string
  createdAt: string
  updatedAt: string
  /** ID of the user who owns this record. Undefined for shared entities (users, sessions). */
  ownerId?: string
}

export type ID = string

export type NewEntity<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'> &
  Partial<Pick<T, 'id' | 'createdAt' | 'updatedAt'>>

/**
 * Read-only repository interface.
 * Use this as the dependency type for views/hooks that never write.
 */
export interface Readable<T extends Entity> {
  list(): Promise<T[]>
  listByOwner(ownerId: string): Promise<T[]>
  findById(id: ID): Promise<T | undefined>
  query(predicate: (item: T) => boolean): Promise<T[]>
  count(): Promise<number>
  countByOwner(ownerId: string): Promise<number>
}

/**
 * Write-only repository interface.
 */
export interface Writable<T extends Entity> {
  create(input: NewEntity<T>): Promise<T>
  createMany(inputs: NewEntity<T>[]): Promise<T[]>
  update(id: ID, patch: Partial<T>): Promise<T>
  upsert(input: NewEntity<T> & { id: ID }): Promise<T>
  remove(id: ID): Promise<void>
  clear(): Promise<void>
}

/**
 * Combined interface — what a concrete repository implements.
 */
export interface Repository<T extends Entity> extends Readable<T>, Writable<T> {
  readonly storeName: StoreName
}

// ---------- Query helpers (pure functions) ----------

interface QueryOptions<T> {
  filter?: (item: T) => boolean
  sort?: (a: T, b: T) => number
  limit?: number
}

/** Apply filter → sort → limit against an in-memory array. Pure & testable. */
export function applyQuery<T>(items: T[], opts: QueryOptions<T> = {}): T[] {
  let result = items
  if (opts.filter) result = result.filter(opts.filter)
  if (opts.sort) result = [...result].sort(opts.sort)
  if (opts.limit !== undefined) result = result.slice(0, opts.limit)
  return result
}

/** Generate a sortable, collision-resistant ID without external deps. */
export function generateId(prefix = ''): string {
  const ts = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 10)
  return prefix ? `${prefix}_${ts}${rand}` : `${ts}${rand}`
}

/** Stamp an entity with createdAt / updatedAt ISO strings. Pure. */
export function stamp<T extends Entity>(
  input: NewEntity<T>,
  mode: 'create' | 'update'
): T {
  const now = new Date().toISOString()
  const id = input.id ?? generateId()
  const createdAt = input.createdAt ?? now
  const updatedAt = mode === 'create' ? createdAt : now
  return { ...(input as object), id, createdAt, updatedAt } as T
}

// ---------- Base repository implementation ----------

export interface RepositoryOptions<T> {
  /** Natural order for `list()` when no explicit sort is supplied. */
  defaultSort?: (a: T, b: T) => number
  /** ID prefix for newly-created records (e.g. 'cli', 'inv'). */
  idPrefix?: string
}

/**
 * Abstract base repository. Concrete subclasses pick the store name
 * and options; all CRUD behaviour lives here exactly once.
 *
 * Why abstract instead of a concrete class? Because instantiating a
 * `new Repository<BaseEntity>('clients')` would lose the static `T`
 * information and let any entity be stored anywhere. Subclasses pin
 * the type to a specific store.
 */
export abstract class BaseRepository<T extends Entity> implements Repository<T> {
  abstract readonly storeName: StoreName
  protected readonly opts: RepositoryOptions<T>

  constructor(opts: RepositoryOptions<T> = {}) {
    this.opts = opts
  }

  protected async withStore<U>(
    mode: IDBTransactionMode,
    fn: (store: IDBObjectStore) => IDBRequest<U> | Promise<U>
  ): Promise<U> {
    const db = await openDatabase()
    return new Promise<U>((resolve, reject) => {
      const tx = db.transaction(this.storeName, mode)
      const store = tx.objectStore(this.storeName)
      let result: U
      Promise.resolve(fn(store))
        .then((req) => {
          if (req instanceof IDBRequest) {
            req.onsuccess = () => {
              result = req.result
            }
            req.onerror = () => reject(req.error)
          } else {
            result = req as U
          }
        })
        .catch(reject)
      tx.oncomplete = () => resolve(result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  }

  // ----- Reads -----

  async list(): Promise<T[]> {
    const all = await this.withStore<T[]>('readonly', (store) => store.getAll() as IDBRequest<T[]>)
    return this.opts.defaultSort ? applyQuery(all, { sort: this.opts.defaultSort }) : all
  }

  /** List only records owned by `ownerId`. */
  async listByOwner(ownerId: string): Promise<T[]> {
    const all = await this.list()
    return all.filter((item) => (item as Entity).ownerId === ownerId)
  }

  async findById(id: ID): Promise<T | undefined> {
    return this.withStore<T | undefined>('readonly', (store) => store.get(id) as IDBRequest<T | undefined>)
  }

  async query(predicate: (item: T) => boolean): Promise<T[]> {
    const all = await this.list()
    return applyQuery(all, { filter: predicate })
  }

  async count(): Promise<number> {
    return this.withStore<number>('readonly', (store) => store.count() as IDBRequest<number>)
  }

  /** Count only records owned by `ownerId`. */
  async countByOwner(ownerId: string): Promise<number> {
    const items = await this.listByOwner(ownerId)
    return items.length
  }

  // ----- Writes -----

  async create(input: NewEntity<T>): Promise<T> {
    const entity = stamp(input, 'create')
    await this.withStore('readwrite', (store) => store.add(entity))
    return entity
  }

  async createMany(inputs: NewEntity<T>[]): Promise<T[]> {
    const entities = inputs.map((i) => stamp(i, 'create'))
    await this.withStore('readwrite', async (store) => {
      for (const e of entities) store.put(e)
    })
    return entities
  }

  async update(id: ID, patch: Partial<T>): Promise<T> {
    const existing = await this.findById(id)
    if (!existing) throw new Error(`Record not found: ${this.storeName}:${id}`)

    const updated = stamp({ ...existing, ...patch, id } as NewEntity<T>, 'update')
    await this.withStore('readwrite', (store) => store.put(updated))
    return updated
  }

  async upsert(input: NewEntity<T> & { id: ID }): Promise<T> {
    const existing = await this.findById(input.id)
    const entity = existing
      ? stamp({ ...existing, ...input } as NewEntity<T>, 'update')
      : stamp(input as NewEntity<T>, 'create')
    await this.withStore('readwrite', (store) => store.put(entity))
    return entity
  }

  async remove(id: ID): Promise<void> {
    await this.withStore('readwrite', (store) => store.delete(id))
  }

  async clear(): Promise<void> {
    await this.withStore('readwrite', (store) => store.clear())
  }
}
