/**
 * Data Access Facade.
 *
 * SOLID — Dependency Inversion Principle:
 * The exports below are typed against the abstract `Repository<T>`
 * interface, not against the concrete classes. That means any consumer
 * (React hook, server action, test) can swap in a fake repository
 * without touching its own code.
 *
 * SOLID — Single Responsibility Principle:
 * This file owns ONLY the wiring: instantiate one repository per
 * store, expose them as a typed map, and seed the database on first use.
 */

import { openDatabase, resetDatabase, type StoreName } from './database'
import type { Repository } from './repository'
import type {
  Client, Project, Task, TimeEntry, Invoice, Expense, Lead,
  Meeting, CalendarEvent, Message, Note, KbArticle, Goal,
  NotificationItem, FileItem, Payment, Contract, Setting,
  User, Session, Conversation, DirectMessage,
} from '@/lib/types'

import {
  UserRepository, SessionRepository, ConversationRepository, DirectMessageRepository,
  ClientRepository, ProjectRepository, TaskRepository,
  TimeEntryRepository, InvoiceRepository, ExpenseRepository,
  LeadRepository, MeetingRepository, CalendarEventRepository,
  MessageRepository, NoteRepository, KbArticleRepository,
  GoalRepository, NotificationRepository, FileRepository,
  PaymentRepository, ContractRepository, SettingRepository,
} from './repositories'
import { seedAll, isSeeded, type RepositoryMap } from './seed'

// Re-export the public surface
export { openDatabase, resetDatabase, type StoreName }
export type { Repository, Readable, Writable, Entity, NewEntity, ID } from './repository'
export { isSeeded, seedAll, type RepositoryMap } from './seed'

/**
 * Lazy singleton container.
 *
 * Repositories are instantiated on first access. This keeps cold-start
 * fast (we don't open IDB until something actually reads) and lets us
 * reset cleanly between tests via `resetRepositories()`.
 */
const instances = new Map<StoreName, Repository<unknown>>()

function getOrCreate<T extends { id: string; createdAt: string; updatedAt: string }>(
  store: StoreName,
  factory: () => Repository<T>
): Repository<T> {
  if (!instances.has(store)) {
    instances.set(store, factory() as Repository<unknown>)
  }
  return instances.get(store) as Repository<T>
}

/** Public repository accessors — typed per-entity. */
export const repos = {
  get users() { return getOrCreate('users', () => new UserRepository()) },
  get sessions() { return getOrCreate('sessions', () => new SessionRepository()) },
  get conversations() { return getOrCreate('conversations', () => new ConversationRepository()) },
  get directMessages() { return getOrCreate('directMessages', () => new DirectMessageRepository()) as Repository<DirectMessage> },
  get clients() { return getOrCreate('clients', () => new ClientRepository()) },
  get projects() { return getOrCreate('projects', () => new ProjectRepository()) },
  get tasks() { return getOrCreate('tasks', () => new TaskRepository()) },
  get timeEntries() { return getOrCreate('timeEntries', () => new TimeEntryRepository()) },
  get invoices() { return getOrCreate('invoices', () => new InvoiceRepository()) },
  get expenses() { return getOrCreate('expenses', () => new ExpenseRepository()) },
  get leads() { return getOrCreate('leads', () => new LeadRepository()) },
  get meetings() { return getOrCreate('meetings', () => new MeetingRepository()) },
  get calendarEvents() { return getOrCreate('calendarEvents', () => new CalendarEventRepository()) },
  get messages() { return getOrCreate('messages', () => new MessageRepository()) },
  get notes() { return getOrCreate('notes', () => new NoteRepository()) },
  get kbArticles() { return getOrCreate('kbArticles', () => new KbArticleRepository()) },
  get goals() { return getOrCreate('goals', () => new GoalRepository()) },
  get notifications() { return getOrCreate('notifications', () => new NotificationRepository()) },
  get files() { return getOrCreate('files', () => new FileRepository()) },
  get payments() { return getOrCreate('payments', () => new PaymentRepository()) },
  get contracts() { return getOrCreate('contracts', () => new ContractRepository()) },
  get settings() { return getOrCreate('settings', () => new SettingRepository()) },
} as const

/** Typed map — convenient when iterating over all repositories (e.g. seeding). */
export function getAllRepositories(): RepositoryMap {
  return {
    users: repos.users as Repository<User>,
    sessions: repos.sessions as Repository<Session>,
    conversations: repos.conversations as Repository<Conversation>,
    directMessages: repos.directMessages as Repository<DirectMessage>,
    clients: repos.clients as Repository<Client>,
    projects: repos.projects as Repository<Project>,
    tasks: repos.tasks as Repository<Task>,
    timeEntries: repos.timeEntries as Repository<TimeEntry>,
    invoices: repos.invoices as Repository<Invoice>,
    expenses: repos.expenses as Repository<Expense>,
    leads: repos.leads as Repository<Lead>,
    meetings: repos.meetings as Repository<Meeting>,
    calendarEvents: repos.calendarEvents as Repository<CalendarEvent>,
    notes: repos.notes as Repository<Note>,
    kbArticles: repos.kbArticles as Repository<KbArticle>,
    goals: repos.goals as Repository<Goal>,
    notifications: repos.notifications as Repository<NotificationItem>,
    files: repos.files as Repository<FileItem>,
    payments: repos.payments as Repository<Payment>,
    contracts: repos.contracts as Repository<Contract>,
    messages: repos.messages as Repository<Message>,
  }
}

/** Force the database to seed on next available tick. Idempotent. */
export async function ensureSeeded(): Promise<void> {
  await seedAll(getAllRepositories())
}

/**
 * Tear down everything: close the connection, drop the DB, clear
 * the in-memory repository singletons, and clear the seeded flag.
 * Useful for a "Reset workspace" action in Settings.
 */
export async function wipeAllData(): Promise<void> {
  instances.clear()
  await resetDatabase()
  if (typeof window !== 'undefined') {
    // Seeded flag lives in localStorage (shared across tabs).
    window.localStorage.removeItem('solo:seeded')
    // Auth + session token live in sessionStorage (per-tab login).
    // Clear both layers so a reset from any tab fully signs the
    // current tab out.
    window.sessionStorage.removeItem('solo-session-token')
    window.sessionStorage.removeItem('solo-auth')
    // Also clear any stale localStorage copies from older versions
    // of the app that persisted auth there.
    window.localStorage.removeItem('solo-session-token')
    window.localStorage.removeItem('solo-auth')
  }
}
