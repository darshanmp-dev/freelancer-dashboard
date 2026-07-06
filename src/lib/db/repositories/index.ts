/**
 * Concrete repositories.
 *
 * SOLID — Interface Segregation Principle:
 * Each repository exposes the same CRUD surface, but consumers that
 * only need reads depend on `Readable<T>` rather than the full
 * `Repository<T>`.
 *
 * SOLID — Liskov Substitution Principle:
 * Every subclass accepts the broader `Repository<T>` contract without
 * weakening preconditions or strengthening postconditions.
 */

import { BaseRepository } from '../repository'
import type {
  Client, Project, Task, TimeEntry, Invoice, Expense, Lead,
  Meeting, CalendarEvent, Message, Note, KbArticle, Goal,
  NotificationItem, FileItem, Payment, Contract, Setting,
  User, Session, Conversation, DirectMessage,
} from '@/lib/types'

// ---------- Users ----------
export class UserRepository extends BaseRepository<User> {
  readonly storeName = 'users' as const
  constructor() {
    super({ idPrefix: 'usr' })
  }
}

// ---------- Sessions ----------
export class SessionRepository extends BaseRepository<Session> {
  readonly storeName = 'sessions' as const
  constructor() {
    super({ idPrefix: 'ses' })
  }
}

// ---------- Conversations ----------
export class ConversationRepository extends BaseRepository<Conversation> {
  readonly storeName = 'conversations' as const
  constructor() {
    super({
      idPrefix: 'conv',
      defaultSort: (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    })
  }
}

// ---------- Direct Messages ----------
export class DirectMessageRepository extends BaseRepository<DirectMessage> {
  readonly storeName = 'directMessages' as const
  constructor() {
    super({
      idPrefix: 'dm',
      defaultSort: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    })
  }
}

// ---------- Clients ----------
export class ClientRepository extends BaseRepository<Client> {
  readonly storeName = 'clients' as const
  constructor() {
    super({
      idPrefix: 'cli',
      defaultSort: (a, b) => a.name.localeCompare(b.name),
    })
  }
}

// ---------- Projects ----------
export class ProjectRepository extends BaseRepository<Project> {
  readonly storeName = 'projects' as const
  constructor() {
    super({
      idPrefix: 'prj',
      defaultSort: (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    })
  }
}

// ---------- Tasks ----------
export class TaskRepository extends BaseRepository<Task> {
  readonly storeName = 'tasks' as const
  constructor() {
    super({
      idPrefix: 'tsk',
      defaultSort: (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
    })
  }
}

// ---------- Time Entries ----------
export class TimeEntryRepository extends BaseRepository<TimeEntry> {
  readonly storeName = 'timeEntries' as const
  constructor() {
    super({
      idPrefix: 'te',
      defaultSort: (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    })
  }
}

// ---------- Invoices ----------
export class InvoiceRepository extends BaseRepository<Invoice> {
  readonly storeName = 'invoices' as const
  constructor() {
    super({
      idPrefix: 'inv',
      defaultSort: (a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime(),
    })
  }
}

// ---------- Expenses ----------
export class ExpenseRepository extends BaseRepository<Expense> {
  readonly storeName = 'expenses' as const
  constructor() {
    super({
      idPrefix: 'exp',
      defaultSort: (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    })
  }
}

// ---------- Leads ----------
export class LeadRepository extends BaseRepository<Lead> {
  readonly storeName = 'leads' as const
  constructor() {
    super({
      idPrefix: 'lead',
      defaultSort: (a, b) => b.value - a.value,
    })
  }
}

// ---------- Meetings ----------
export class MeetingRepository extends BaseRepository<Meeting> {
  readonly storeName = 'meetings' as const
  constructor() {
    super({
      idPrefix: 'mtg',
      defaultSort: (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    })
  }
}

// ---------- Calendar Events ----------
export class CalendarEventRepository extends BaseRepository<CalendarEvent> {
  readonly storeName = 'calendarEvents' as const
  constructor() {
    super({
      idPrefix: 'evt',
      defaultSort: (a, b) => a.startTime.localeCompare(b.startTime),
    })
  }
}

// ---------- Messages ----------
export class MessageRepository extends BaseRepository<Message> {
  readonly storeName = 'messages' as const
  constructor() {
    super({ idPrefix: 'msg' })
  }
}

// ---------- Notes ----------
export class NoteRepository extends BaseRepository<Note> {
  readonly storeName = 'notes' as const
  constructor() {
    super({
      idPrefix: 'note',
      defaultSort: (a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      },
    })
  }
}

// ---------- Knowledge Base ----------
export class KbArticleRepository extends BaseRepository<KbArticle> {
  readonly storeName = 'kbArticles' as const
  constructor() {
    super({
      idPrefix: 'kb',
      defaultSort: (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    })
  }
}

// ---------- Goals ----------
export class GoalRepository extends BaseRepository<Goal> {
  readonly storeName = 'goals' as const
  constructor() {
    super({ idPrefix: 'goal' })
  }
}

// ---------- Notifications ----------
export class NotificationRepository extends BaseRepository<NotificationItem> {
  readonly storeName = 'notifications' as const
  constructor() {
    super({
      idPrefix: 'ntf',
      defaultSort: (a, b) => b.time.localeCompare(a.time),
    })
  }
}

// ---------- Files ----------
export class FileRepository extends BaseRepository<FileItem> {
  readonly storeName = 'files' as const
  constructor() {
    super({
      idPrefix: 'file',
      defaultSort: (a, b) => {
        const aTime = new Date(a.modified ?? a.updatedAt).getTime()
        const bTime = new Date(b.modified ?? b.updatedAt).getTime()
        return bTime - aTime
      },
    })
  }
}

// ---------- Payments ----------
export class PaymentRepository extends BaseRepository<Payment> {
  readonly storeName = 'payments' as const
  constructor() {
    super({
      idPrefix: 'pay',
      defaultSort: (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    })
  }
}

// ---------- Contracts ----------
export class ContractRepository extends BaseRepository<Contract> {
  readonly storeName = 'contracts' as const
  constructor() {
    super({
      idPrefix: 'ct',
      defaultSort: (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
    })
  }
}

// ---------- Settings (key/value document store) ----------
export class SettingRepository extends BaseRepository<Setting> {
  readonly storeName = 'settings' as const
  constructor() {
    super({ idPrefix: 'set' })
  }
}
