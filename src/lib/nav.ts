import type { ViewId } from './types'
import {
  LayoutDashboard, Users, FolderKanban, ListChecks, Timer, Calendar,
  Video, MessageSquare, StickyNote, BookOpen, FileText, Receipt, Wallet,
  FileSignature, Target, CreditCard, FolderOpen, BarChart3, Trophy,
  Settings, Bell,
} from 'lucide-react'

/**
 * Static navigation configuration.
 *
 * Badges are NOT hardcoded here — they're computed live in the Sidebar
 * component from IndexedDB counts. This avoids stale numbers and the
 * duplication of "unread count" logic that used to live in both the
 * nav config AND the topbar notification bell.
 */
export type NavGroup = {
  label: string
  items: { id: ViewId; label: string; icon: typeof LayoutDashboard }[]
}

export const navGroups: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'goals', label: 'Goals', icon: Target },
    ],
  },
  {
    label: 'Work',
    items: [
      { id: 'clients', label: 'Clients', icon: Users },
      { id: 'projects', label: 'Projects', icon: FolderKanban },
      { id: 'tasks', label: 'Tasks', icon: ListChecks },
      { id: 'time', label: 'Time Tracking', icon: Timer },
      { id: 'calendar', label: 'Calendar', icon: Calendar },
      { id: 'meetings', label: 'Meetings', icon: Video },
    ],
  },
  {
    label: 'Communication',
    items: [
      { id: 'messages', label: 'Messages', icon: MessageSquare },
      { id: 'notes', label: 'Notes', icon: StickyNote },
      { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
      { id: 'documents', label: 'Documents', icon: FileText },
    ],
  },
  {
    label: 'Business',
    items: [
      { id: 'invoices', label: 'Invoices', icon: Receipt },
      { id: 'expenses', label: 'Expenses', icon: Wallet },
      { id: 'contracts', label: 'Contracts', icon: FileSignature },
      { id: 'payments', label: 'Payments', icon: CreditCard },
      { id: 'leads', label: 'Leads', icon: Trophy },
      { id: 'files', label: 'Files', icon: FolderOpen },
    ],
  },
]

export const allNavItems: { id: ViewId; label: string; icon: typeof LayoutDashboard }[] =
  navGroups.flatMap((g) => g.items)

export const settingsItem = { id: 'settings' as ViewId, label: 'Settings', icon: Settings }
