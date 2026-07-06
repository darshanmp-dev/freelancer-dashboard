'use client'

/**
 * useNavBadges — computes live badge counts for sidebar nav items.
 *
 * SRP: this hook owns ONLY the derivation of "how many unread/pending
 * items does each view have". It reads from IndexedDB via the same
 * reactive `useCollection` cache the views use, so counts update
 * instantly when data changes anywhere in the app.
 *
 * Returns a map of `ViewId → number` (only for views that should show
 * a badge; absent = no badge).
 */

import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import type {
  NotificationItem, Task, Message, Invoice, ViewId,
} from '@/lib/types'

export function useNavBadges(): Partial<Record<ViewId, number>> {
  const { items: notifications } = useCollection<NotificationItem>(repos.notifications)
  const { items: tasks } = useCollection<Task>(repos.tasks)
  const { items: messages } = useCollection<Message>(repos.messages)
  const { items: invoices } = useCollection<Invoice>(repos.invoices)

  return {
    notifications: notifications.filter((n) => !n.read).length,
    tasks: tasks.filter((t) => t.status !== 'done' && t.status !== 'backlog').length,
    messages: messages.reduce((sum, m) => sum + m.unread, 0),
    invoices: invoices.filter((i) => i.status === 'overdue').length,
  }
}
