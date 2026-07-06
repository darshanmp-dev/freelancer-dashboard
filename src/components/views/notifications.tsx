'use client'

/**
 * Notifications view — backed by IndexedDB.
 *
 * CRUD coverage:
 *   - READ   : useCollection(repos.notifications)
 *   - UPDATE : mark as read (single + bulk)
 *   - DELETE : dismiss
 *   - CREATE : (future) in-app generated events
 *
 * Toggle switches use the new accessible <Toggle> component.
 */

import * as React from 'react'
import {
  PageHeader, EmptyState,
} from '@/components/common'
import { Toggle } from '@/components/common/toggle'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Bell, CheckCheck, MoreHorizontal, DollarSign, MessageSquare,
  Calendar, AlertCircle, CheckCircle2, Trophy, Settings as Cog,
  Check,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useDatabase } from '@/components/providers/database-provider'
import type { NotificationItem, NotificationType } from '@/lib/types'

const typeIcons: Record<NotificationType, typeof Bell> = {
  invoice: DollarSign,
  message: MessageSquare,
  task: CheckCircle2,
  meeting: Calendar,
  payment: DollarSign,
  system: AlertCircle,
  lead: Trophy,
}

const typeColors: Record<NotificationType, string> = {
  invoice: 'text-amber-600 bg-amber-500/10',
  message: 'text-blue-600 bg-blue-500/10',
  task: 'text-violet-600 bg-violet-500/10',
  meeting: 'text-emerald-600 bg-emerald-500/10',
  payment: 'text-emerald-600 bg-emerald-500/10',
  system: 'text-zinc-600 bg-zinc-500/10',
  lead: 'text-pink-600 bg-pink-500/10',
}

interface NotificationPrefs {
  email: boolean
  desktop: boolean
  mobile: boolean
  weekly: boolean
  invoices: boolean
  messages: boolean
  meetings: boolean
  marketing: boolean
}

const DEFAULT_PREFS: NotificationPrefs = {
  email: true,
  desktop: true,
  mobile: false,
  weekly: true,
  invoices: true,
  messages: true,
  meetings: true,
  marketing: false,
}

const PREFS_KEY = 'solo:notification-prefs'

function loadPrefs(): NotificationPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS
  } catch {
    return DEFAULT_PREFS
  }
}

function savePrefs(prefs: NotificationPrefs) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
}

export function NotificationsView() {
  const { status } = useDatabase()
  const { items, loading, update, remove } = useCollection<NotificationItem>(repos.notifications)
  const [filter, setFilter] = React.useState<'all' | 'unread'>('all')
  const [prefs, setPrefs] = React.useState<NotificationPrefs>(DEFAULT_PREFS)

  // Load persisted prefs on mount
  React.useEffect(() => {
    setPrefs(loadPrefs())
  }, [])

  const filtered = items.filter((n) => filter === 'all' || !n.read)
  const unreadCount = items.filter((n) => !n.read).length

  const handleMarkAllRead = React.useCallback(async () => {
    const unread = items.filter((n) => !n.read)
    await Promise.all(unread.map((n) => update(n.id, { read: true })))
    toast.success('All caught up', { description: `${unread.length} notifications marked as read` })
  }, [items, update])

  const handleMarkRead = React.useCallback(async (id: string) => {
    await update(id, { read: true })
  }, [update])

  const handleDismiss = React.useCallback(async (id: string) => {
    await remove(id)
    toast.success('Notification dismissed')
  }, [remove])

  const handlePrefChange = React.useCallback((key: keyof NotificationPrefs, value: boolean) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value }
      savePrefs(next)
      return next
    })
  }, [])

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={loading ? 'Loading...' : `${unreadCount} unread of ${items.length} total`}
        icon={Bell}
        actions={
          <>
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
              <CheckCheck className="size-4" />
              <span className="hidden sm:inline">Mark all read</span>
            </Button>
            <Button size="sm" variant="outline" className="h-9 gap-1.5">
              <Cog className="size-4" />
              <span className="hidden sm:inline">Preferences</span>
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-2 mb-5">
        <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'unread', label: `Unread${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id as typeof filter)}
              className={cn(
                'px-3 h-7 text-xs rounded-md transition-colors',
                filter === t.id ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-8">
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="size-9 rounded-lg bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 rounded bg-muted" />
                  <div className="h-2 w-2/3 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="No unread notifications. We'll let you know when something needs your attention."
          action={filter === 'unread' ? <Button size="sm" variant="outline" onClick={() => setFilter('all')}>View all notifications</Button> : undefined}
        />
      ) : (
        <Card className="shadow-soft overflow-hidden">
          {filtered.map((n, i) => {
            const Icon = typeIcons[n.type]
            const colorClass = typeColors[n.type]
            return (
              <div
                key={n.id}
                className={cn(
                  'flex items-start gap-3 px-5 py-4 hover:bg-accent transition-colors group cursor-pointer',
                  i !== filtered.length - 1 && 'border-b border-border',
                  !n.read && 'bg-brand/5'
                )}
                onClick={() => handleMarkRead(n.id)}
              >
                <div className={cn('size-9 rounded-lg flex items-center justify-center shrink-0', colorClass)}>
                  <Icon className="size-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    {!n.read && <span className="size-2 rounded-full bg-brand shrink-0" />}
                    <span className="text-sm font-medium">{n.title}</span>
                  </div>
                  <div className="text-xs text-muted-foreground text-pretty">{n.description}</div>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-[10px] text-muted-foreground">{n.time} ago</span>
                    {n.action && (
                      <button
                        onClick={(e) => { e.stopPropagation(); toast.success(n.action) }}
                        className="text-[10px] text-brand hover:underline font-medium"
                      >
                        {n.action} →
                      </button>
                    )}
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleMarkRead(n.id) }}
                  disabled={n.read}
                  className="opacity-0 group-hover:opacity-100 disabled:opacity-30 size-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground transition-opacity"
                  title="Mark as read"
                  aria-label="Mark as read"
                >
                  <Check className="size-4" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDismiss(n.id) }}
                  className="opacity-0 group-hover:opacity-100 size-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground transition-opacity"
                  title="Dismiss"
                  aria-label="Dismiss notification"
                >
                  ×
                </button>
              </div>
            )
          })}
        </Card>
      )}

      {/* Preferences */}
      <Card className="p-5 shadow-soft mt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium">Notification preferences</h3>
          <Button size="sm" variant="ghost" className="h-7 text-xs">Manage all →</Button>
        </div>
        <div className="space-y-3">
          {([
            { id: 'invoices', label: 'New invoices & payments', desc: 'When invoices are sent, paid, or overdue' },
            { id: 'messages', label: 'Client messages', desc: 'When you receive a new message' },
            { id: 'meetings', label: 'Upcoming meetings', desc: 'Reminders before scheduled meetings' },
            { id: 'weekly', label: 'Weekly digest', desc: 'A summary every Monday morning' },
            { id: 'marketing', label: 'Product updates', desc: 'New features and tips' },
          ] as { id: keyof NotificationPrefs; label: string; desc: string }[]).map((pref) => (
            <div key={pref.id} className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">{pref.label}</div>
                <div className="text-xs text-muted-foreground">{pref.desc}</div>
              </div>
              <Toggle
                checked={prefs[pref.id]}
                onCheckedChange={(v) => handlePrefChange(pref.id, v)}
                aria-label={pref.label}
              />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
