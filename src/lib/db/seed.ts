/**
 * Initial data seeding for IndexedDB.
 *
 * SRP: This module knows how to detect whether seeding is needed and
 * orchestrate the seeding by calling createMany on each repository.
 * It delegates data generation to seed-generator.ts.
 *
 * DIP: `seedAll` accepts a map of repositories as its dependency, so it
 * can be unit-tested with fakes.
 *
 * Idempotent: only seeds when the users store is empty. Never creates
 * duplicates on subsequent application launches.
 */

import type { Repository, NewEntity } from './repository'
import type {
  Client, Project, Task, TimeEntry, Invoice, Expense, Lead,
  Meeting, CalendarEvent, Note, KbArticle, Goal,
  NotificationItem, FileItem, Payment, Contract,
  User, Session, Conversation, DirectMessage, Message,
} from '@/lib/types'
import { generateAllSeedData } from './seed-generator'

const SEED_FLAG_KEY = 'solo:seeded'
const SEED_FLAG_VERSION = 'v3'

/** Map of store name → repository, used by `seedAll`. */
export interface RepositoryMap {
  users: Repository<User>
  sessions: Repository<Session>
  conversations: Repository<Conversation>
  directMessages: Repository<DirectMessage>
  clients: Repository<Client>
  projects: Repository<Project>
  tasks: Repository<Task>
  timeEntries: Repository<TimeEntry>
  invoices: Repository<Invoice>
  expenses: Repository<Expense>
  leads: Repository<Lead>
  meetings: Repository<Meeting>
  calendarEvents: Repository<CalendarEvent>
  notes: Repository<Note>
  kbArticles: Repository<KbArticle>
  goals: Repository<Goal>
  notifications: Repository<NotificationItem>
  files: Repository<FileItem>
  payments: Repository<Payment>
  contracts: Repository<Contract>
  messages: Repository<Message>
}

/**
 * Returns `true` if the database has already been seeded in this browser.
 * Uses localStorage as a cheap flag — the source of truth is the
 * `count()` of users, but the flag avoids an IDB round-trip on every boot.
 */
export function isSeeded(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(SEED_FLAG_KEY) === SEED_FLAG_VERSION
}

function markSeeded(): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(SEED_FLAG_KEY, SEED_FLAG_VERSION)
}

/**
 * Idempotently seed all repositories. If the users store already contains
 * records AND the seed flag matches the current version, seeding is
 * skipped entirely. If the seed flag is stale (e.g. the schema changed),
 * we wipe all stores and re-seed from scratch.
 */
export async function seedAll(repos: RepositoryMap): Promise<void> {
  // The users store is the source of truth — if it has data, we've seeded.
  const userCount = await repos.users.count()
  const flagVersion = typeof window !== 'undefined' ? window.localStorage.getItem(SEED_FLAG_KEY) : null

  if (userCount > 0 && flagVersion === SEED_FLAG_VERSION) {
    // Already seeded at the current version — nothing to do.
    markSeeded()
    return
  }

  if (userCount > 0 && flagVersion !== SEED_FLAG_VERSION) {
    // Schema changed since last seed — wipe everything and re-seed.
    // This is the migration path for v2 → v3 (Conversation schema
    // changed: unreadCount:number → unreadCounts:Record).
    await Promise.all([
      repos.users.clear(),
      repos.sessions.clear(),
      repos.conversations.clear(),
      repos.directMessages.clear(),
      repos.clients.clear(),
      repos.projects.clear(),
      repos.tasks.clear(),
      repos.timeEntries.clear(),
      repos.invoices.clear(),
      repos.expenses.clear(),
      repos.leads.clear(),
      repos.meetings.clear(),
      repos.calendarEvents.clear(),
      repos.notes.clear(),
      repos.kbArticles.clear(),
      repos.goals.clear(),
      repos.notifications.clear(),
      repos.files.clear(),
      repos.payments.clear(),
      repos.contracts.clear(),
      repos.messages.clear(),
    ])
    // Fall through to the seeding block below.
  } else if (userCount === 0) {
    // Fresh install, but other stores might have stale v1/v2 data.
    // Clear everything to start clean.
    const clientCount = await repos.clients.count()
    if (clientCount > 0) {
      await Promise.all([
        repos.clients.clear(),
        repos.projects.clear(),
        repos.tasks.clear(),
        repos.timeEntries.clear(),
        repos.invoices.clear(),
        repos.expenses.clear(),
        repos.leads.clear(),
        repos.meetings.clear(),
        repos.calendarEvents.clear(),
        repos.notes.clear(),
        repos.kbArticles.clear(),
        repos.goals.clear(),
        repos.notifications.clear(),
        repos.files.clear(),
        repos.payments.clear(),
        repos.contracts.clear(),
        repos.messages.clear(),
        repos.conversations.clear(),
        repos.directMessages.clear(),
      ])
    }
  }

  // Generate all data for 12 users
  const data = generateAllSeedData()

  // Persist everything. Use createMany with the pre-generated IDs so
  // cross-references (clientId, projectId, etc.) stay valid.
  const ops: Promise<unknown>[] = []

  // Users first (other entities reference them)
  ops.push(repos.users.createMany(data.users as NewEntity<User>[]))

  // Business data — each record already has ownerId and id set
  ops.push(repos.clients.createMany(data.clients))
  ops.push(repos.projects.createMany(data.projects))
  ops.push(repos.tasks.createMany(data.tasks))
  ops.push(repos.timeEntries.createMany(data.timeEntries))
  ops.push(repos.invoices.createMany(data.invoices))
  ops.push(repos.expenses.createMany(data.expenses))
  ops.push(repos.leads.createMany(data.leads))
  ops.push(repos.meetings.createMany(data.meetings))
  ops.push(repos.calendarEvents.createMany(data.calendarEvents))
  ops.push(repos.notes.createMany(data.notes))
  ops.push(repos.kbArticles.createMany(data.kbArticles))
  ops.push(repos.goals.createMany(data.goals))
  ops.push(repos.notifications.createMany(data.notifications))
  ops.push(repos.files.createMany(data.files))
  ops.push(repos.payments.createMany(data.payments))
  ops.push(repos.contracts.createMany(data.contracts))

  // Conversations and messages
  ops.push(repos.conversations.createMany(data.conversations))
  ops.push(repos.directMessages.createMany(data.directMessages))

  await Promise.all(ops)
  markSeeded()
}
