/**
 * Domain entity types for the Freelance OS.
 *
 * Every entity extends `Entity` so the generic Repository<T> can stamp
 * and query `createdAt` / `updatedAt` uniformly. This is the
 * Liskov Substitution Principle in action: any entity IS-A Entity,
 * so it can be substituted wherever an Entity is expected.
 */

import type { Entity } from '@/lib/db/repository'

export type ViewId =
  | 'dashboard'
  | 'clients'
  | 'projects'
  | 'tasks'
  | 'time'
  | 'calendar'
  | 'meetings'
  | 'messages'
  | 'notes'
  | 'knowledge'
  | 'documents'
  | 'invoices'
  | 'expenses'
  | 'contracts'
  | 'leads'
  | 'payments'
  | 'files'
  | 'notifications'
  | 'analytics'
  | 'goals'
  | 'settings'

export interface Client extends Entity {
  name: string
  company: string
  email: string
  phone?: string
  avatarColor: string
  initials: string
  status: 'active' | 'inactive' | 'prospect'
  totalBilled: number
  outstanding: number
  projectsCount: number
  location: string
  tags: string[]
  note?: string
}

export interface Project extends Entity {
  name: string
  clientId: string
  clientName: string
  clientInitials: string
  clientColor: string
  status: 'planning' | 'active' | 'on-hold' | 'completed' | 'archived'
  progress: number
  budget: number
  spent: number
  rate: number
  rateType: 'hourly' | 'fixed'
  startDate: string
  dueDate: string
  tasksTotal: number
  tasksDone: number
  color: string
  description: string
}

export type TaskStatus = 'backlog' | 'todo' | 'in-progress' | 'review' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface Task extends Entity {
  title: string
  projectId: string
  projectName: string
  projectColor: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
  estimate: number
  assignee: string
  tags: string[]
}

export interface TimeEntry extends Entity {
  projectName: string
  projectColor: string
  clientId: string
  description: string
  duration: number
  startedAt: string
  billable: boolean
}

export interface InvoiceItem {
  description: string
  qty: number
  rate: number
  amount: number
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'

export interface Invoice extends Entity {
  number: string
  clientId: string
  clientName: string
  clientInitials: string
  clientColor: string
  amount: number
  status: InvoiceStatus
  issueDate: string
  dueDate: string
  paidDate?: string
  items: InvoiceItem[]
}

export type ExpenseCategory =
  | 'software' | 'hardware' | 'travel' | 'office'
  | 'marketing' | 'professional' | 'other'

export interface Expense extends Entity {
  description: string
  category: ExpenseCategory
  amount: number
  date: string
  vendor: string
  deductible: boolean
  reimbursable: boolean
}

export type LeadStage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'

export interface Lead extends Entity {
  name: string
  company: string
  email: string
  stage: LeadStage
  value: number
  source: string
  probability: number
  lastContact: string
  nextStep: string
  initials: string
  color: string
}

export type MeetingType = 'discovery' | 'check-in' | 'review' | 'demo' | 'standup'
export type MeetingLocation = 'video' | 'in-person' | 'phone'

export interface Meeting extends Entity {
  title: string
  clientId: string
  clientName: string
  clientColor: string
  date: string
  time: string
  duration: number
  type: MeetingType
  location: MeetingLocation
  agenda: string[]
  attendees: string[]
}

export type CalendarEventType = 'meeting' | 'deadline' | 'focus' | 'personal' | 'reminder'

export interface CalendarEvent extends Entity {
  title: string
  date: string
  startTime: string
  endTime: string
  type: CalendarEventType
  color: string
  clientId?: string
}

export interface ChatMessage {
  id: string
  from: 'me' | 'them'
  text: string
  time: string
}

export interface Message extends Entity {
  clientId: string
  clientName: string
  clientColor: string
  clientInitials: string
  preview: string
  time: string
  unread: number
  messages: ChatMessage[]
}

export interface Note extends Entity {
  title: string
  content: string
  tags: string[]
  color: string
  pinned: boolean
  projectId?: string
  projectName?: string
}

export interface KbArticle extends Entity {
  title: string
  category: string
  excerpt: string
  content: string
  icon: string
  readTime: number
}

export type GoalType = 'revenue' | 'hours' | 'clients' | 'projects' | 'personal'
export type GoalPeriod = 'monthly' | 'quarterly' | 'yearly'

export interface Goal extends Entity {
  title: string
  type: GoalType
  target: number
  current: number
  unit: string
  period: GoalPeriod
  deadline: string
  color: string
}

export type NotificationType =
  | 'invoice' | 'message' | 'task' | 'meeting'
  | 'payment' | 'system' | 'lead'

export interface NotificationItem extends Entity {
  type: NotificationType
  title: string
  description: string
  time: string
  read: boolean
  action?: string
}

export type FileType =
  | 'image' | 'document' | 'pdf' | 'spreadsheet'
  | 'design' | 'archive' | 'video' | 'audio'

export interface FileItem extends Entity {
  name: string
  type: FileType
  size: string
  /** ISO date when the underlying file was last modified. */
  modified?: string
  clientId?: string
  projectName?: string
  starred: boolean
}

export type PaymentMethod = 'bank' | 'card' | 'paypal' | 'stripe' | 'wise'
export type PaymentStatus = 'completed' | 'pending' | 'failed'

export interface Payment extends Entity {
  invoiceNumber: string
  clientName: string
  clientColor: string
  amount: number
  method: PaymentMethod
  date: string
  status: PaymentStatus
  fee: number
}

export type ContractType = 'retainer' | 'fixed' | 'hourly' | 'nda' | 'msa'
export type ContractStatus = 'draft' | 'sent' | 'signed' | 'active' | 'expired' | 'terminated'

export interface Contract extends Entity {
  title: string
  clientId: string
  clientName: string
  clientColor: string
  type: ContractType
  status: ContractStatus
  value: number
  startDate: string
  endDate: string
  signedDate?: string
}

/**
 * A single settings document — keyed by `id` (e.g. 'profile', 'appearance').
 * Allows per-section settings without schema migrations.
 */
export interface Setting extends Entity {
  key: string
  value: Record<string, unknown>
}

// ============ AUTH ENTITIES ============

export interface User extends Entity {
  username: string
  fullName: string
  email: string
  password: string
  avatar: string // color string for avatar background
  role: string
  bio: string
}

export interface Session extends Entity {
  userId: string
  token: string
  expiresAt: string
}

// ============ MESSAGING ENTITIES ============

/**
 * A conversation is a SHARED resource between its participants.
 *
 * There is exactly ONE Conversation row per participant-pair, with a
 * deterministic id derived from the sorted participant ids
 * (`conv_<a>_<b>`). Both participants read and write the same row.
 *
 * `unreadCounts` is a per-participant map so each user sees their own
 * unread count. When A sends a message, A's count stays at 0 (they
 * authored it) and B's count is incremented. When B opens the
 * conversation, B's count is reset to 0.
 */
export interface Conversation extends Entity {
  participantIds: string[]
  participantNames: string[]
  participantAvatars: string[]
  lastMessage: string
  lastMessageTime: string
  /** Per-participant unread counts: { [userId]: number }. */
  unreadCounts: Record<string, number>
}

/**
 * A direct message is a SHARED resource — there is exactly one row
 * per message, owned by no one. `senderId` tells you who wrote it.
 * Both participants read the same rows.
 */
export interface DirectMessage extends Entity {
  conversationId: string
  senderId: string
  senderName: string
  text: string
  read: boolean
}
