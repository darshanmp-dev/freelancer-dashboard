'use client'

/**
 * Topbar — slim, single-purpose global header.
 *
 * Design principle: one entry point per action.
 *   - Search / create / jump  →  command palette (⌘K) — the universal launcher
 *   - Notifications           →  bell dropdown (reads live from IndexedDB)
 *   - Navigation              →  sidebar (left) + breadcrumb (here)
 *
 * What was removed (duplication):
 *   - The "New" dropdown button. It duplicated the command palette's
 *     "Quick Actions" section AND the ⌥+letter keyboard shortcuts.
 *     Three ways to do the same thing is two too many. The command
 *     palette is one keystroke away and strictly more powerful
 *     (search + navigate + create + theme switching).
 *   - The `quickAddOpen` store field that backed it.
 *
 * What stays:
 *   - Breadcrumb (context: where am I?)
 *   - Search trigger (opens command palette — discoverable ⌘K hint)
 *   - Notification bell (reads live unread count from IndexedDB)
 *   - Mobile menu (drawer) + account avatar popover (profile / logout)
 */

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { currentUser as defaultUser } from '@/lib/mock-data'
import { useAuth } from '@/lib/auth-store'
import { repos } from '@/lib/db'
import { useOwnedCollection } from '@/hooks/use-owned-collection'
import {
  Search, Bell, Menu, ChevronRight, User as UserIcon, LogOut,
  LayoutDashboard, Users, FolderKanban, ListChecks, Timer,
  Calendar as CalendarIcon, Video, MessageSquare, StickyNote,
  BookOpen, FileText, Receipt, Wallet, FileSignature, Target,
  CreditCard, Trophy, FolderOpen, BarChart3, Settings as SettingsIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Tooltip, TooltipContent, TooltipTrigger, TooltipProvider,
} from '@/components/ui/tooltip'
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuTrigger, DropdownMenuItem, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { ColorAvatar, Kbd } from '@/components/common'
import { toast } from 'sonner'
import type { ViewId, NotificationItem } from '@/lib/types'

const breadcrumbLabels: Record<ViewId, string> = {
  dashboard: 'Dashboard',
  clients: 'Clients',
  projects: 'Projects',
  tasks: 'Tasks',
  time: 'Time Tracking',
  calendar: 'Calendar',
  meetings: 'Meetings',
  messages: 'Messages',
  notes: 'Notes',
  knowledge: 'Knowledge Base',
  documents: 'Documents',
  invoices: 'Invoices',
  expenses: 'Expenses',
  contracts: 'Contracts',
  leads: 'Leads',
  payments: 'Payments',
  files: 'Files',
  notifications: 'Notifications',
  analytics: 'Analytics',
  goals: 'Goals',
  settings: 'Settings',
}

const viewIcons: Record<ViewId, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  clients: Users,
  projects: FolderKanban,
  tasks: ListChecks,
  time: Timer,
  calendar: CalendarIcon,
  meetings: Video,
  messages: MessageSquare,
  notes: StickyNote,
  knowledge: BookOpen,
  documents: FileText,
  invoices: Receipt,
  expenses: Wallet,
  contracts: FileSignature,
  leads: Trophy,
  payments: CreditCard,
  files: FolderOpen,
  notifications: Bell,
  analytics: BarChart3,
  goals: Target,
  settings: SettingsIcon,
}

export function Topbar() {
  const { setCommandOpen, setMobileNavOpen, setView, currentView } = useAppStore()
  // Owner-filtered notifications so the bell only reflects the
  // current user's notifications — matches the Notifications page.
  const { items: allNotifications, loading: notifLoading, update } = useOwnedCollection<NotificationItem>(repos.notifications)
  const [notifOpen, setNotifOpen] = React.useState(false)
  const [userMenuOpen, setUserMenuOpen] = React.useState(false)

  // Resolve the real logged-in user, falling back to the mock user only if auth
  // hasn't resolved yet (e.g. during the initial DB-restore tick in /app).
  const authUser = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const currentUser = authUser ?? defaultUser

  // Filter to notifications for the current user (owner-filtered) and
  // sort by recency — newest first — so the bell shows the freshest
  // items at the top.
  const notifications = React.useMemo(
    () => [...allNotifications].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    [allNotifications]
  )
  const unread = notifications.filter((n) => !n.read)
  const recent = notifications.slice(0, 5)

  const markAllRead = async () => {
    await Promise.all(unread.map((n) => update(n.id, { read: true })))
    toast.success('All caught up', { description: `${unread.length} marked as read` })
    setNotifOpen(false)
  }

  // Real-time MESSAGE toast — the only toast the app fires.
  //
  // Design decisions:
  //   - We ONLY toast `type === 'message'` notifications. Other types
  //     (invoice, task, payment, …) are visible in the bell dropdown
  //     but don't interrupt the user. The user explicitly asked for
  //     "notifications only on new messages".
  //   - We wait for the initial data load to COMPLETE before we start
  //     watching. This prevents the seeded notification history from
  //     flooding the page with toasts on first visit.
  //   - We track seen ids so each notification is toasted at most once.
  //   - We SUPPRESS toasts when the user is already on the Messages
  //     page — they can see new messages arrive directly in the
  //     thread, so a toast would be redundant noise.
  //   - The topbar is always mounted when authenticated, so this works
  //     on every page — the user doesn't need to be on the Messages
  //     view to get notified.
  const seenNotifIds = React.useRef<Set<string>>(new Set())
  const notifInitializedRef = React.useRef(false)
  const currentUserId = authUser?.id
  const onMessagesPage = currentView === 'messages'
  React.useEffect(() => {
    if (!currentUserId) return

    // Wait for the first load to finish before initializing.
    // If we seed the "seen" set while still loading, the 80-odd
    // seeded notifications arrive a moment later and are all
    // treated as "new" — flooding the page.
    if (!notifInitializedRef.current) {
      if (notifLoading) return
      for (const n of allNotifications) seenNotifIds.current.add(n.id)
      notifInitializedRef.current = true
      return
    }

    // After initialization, toast ONLY new message-type notifications.
    // Skip entirely when the user is already viewing the Messages page
    // — they can see new messages arrive in real-time in the thread.
    if (onMessagesPage) return

    for (const n of allNotifications) {
      if (seenNotifIds.current.has(n.id)) continue
      seenNotifIds.current.add(n.id)
      if (n.type !== 'message') continue
      if (n.read) continue
      toast(n.title, {
        description: n.description,
        duration: 5000,
        action: {
          label: 'Reply',
          onClick: () => setView('messages'),
        },
      })
    }
  }, [allNotifications, currentUserId, notifLoading, onMessagesPage, setView])

  const handleLogout = async () => {
    setUserMenuOpen(false)
    await logout()
    window.location.href = '/'
  }

  const goToProfile = () => {
    setUserMenuOpen(false)
    setView('settings')
  }

  return (
    <TooltipProvider delayDuration={300}>
      <header className="h-14 shrink-0 border-b border-border bg-background/80 backdrop-blur-xl flex items-center gap-2 px-3 sm:px-4 sticky top-0 z-30">
        {/* Mobile menu */}
        <button
          onClick={() => setMobileNavOpen(true)}
          className="md:hidden size-9 flex items-center justify-center rounded-lg hover:bg-muted transition-colors"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>

        {/* Breadcrumb */}
        <div className="hidden sm:flex items-center gap-1.5 text-sm min-w-0">
          <button
            onClick={() => setView('dashboard')}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Workspace
          </button>
          <ChevronRight className="size-3.5 text-muted-foreground/50 shrink-0" />
          <span className="font-medium truncate">{breadcrumbLabels[currentView]}</span>
        </div>

        {/* Center: Search trigger (desktop only). Mobile shows page icon + name, centered */}
        <div className="flex-1 flex items-center justify-center px-2 min-w-0">
          {/* Mobile: page icon + name, centered, with thin border */}
          <div className="md:hidden flex items-center gap-2 px-3 h-8 rounded-lg border border-border bg-card/50 min-w-0">
            {(() => {
              const Icon = viewIcons[currentView] || LayoutDashboard
              return <Icon className="size-4 text-brand shrink-0" />
            })()}
            <span className="text-sm font-semibold truncate">{breadcrumbLabels[currentView]}</span>
          </div>
          {/* Desktop: search bar */}
          <button
            onClick={() => setCommandOpen(true)}
            className="hidden md:flex items-center gap-2 w-full max-w-md h-9 px-3 rounded-lg bg-muted/60 hover:bg-muted text-sm text-muted-foreground border border-transparent hover:border-border transition-all"
          >
            <Search className="size-4" />
            <span className="flex-1 text-left">Search, create, or jump to...</span>
            <Kbd>⌘K</Kbd>
          </button>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1">
          {/* Notifications — live unread count from IndexedDB */}
          <DropdownMenu open={notifOpen} onOpenChange={setNotifOpen}>
            <DropdownMenuTrigger asChild>
              <button
                className="relative size-9 flex items-center justify-center rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                aria-label={`Notifications${unread.length > 0 ? ` (${unread.length} unread)` : ''}`}
              >
                <Bell className="size-[18px]" />
                {unread.length > 0 && (
                  <>
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-red-500" />
                    <span
                      className="absolute top-1.5 right-1.5 size-2 rounded-full bg-red-500"
                      style={{ animation: 'ping-ring 1.6s ease-out infinite' }}
                    />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="font-medium text-sm">
                  Notifications
                  {unread.length > 0 && (
                    <span className="ml-1.5 text-xs text-muted-foreground">{unread.length} unread</span>
                  )}
                </div>
                {unread.length > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs text-brand hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto py-1">
                {recent.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                    You&apos;re all caught up.
                  </div>
                ) : (
                  recent.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => { setView('notifications'); setNotifOpen(false) }}
                      className="w-full text-left px-4 py-2.5 hover:bg-accent transition-colors flex gap-3 group"
                    >
                      <div className="mt-0.5">
                        {!n.read && <span className="block size-2 rounded-full bg-brand" />}
                        {n.read && <span className="block size-2 rounded-full bg-transparent" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium leading-snug">{n.title}</div>
                        <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                          {n.description}
                        </div>
                        <div className="text-[10px] text-muted-foreground/70 mt-1">{n.time} ago</div>
                      </div>
                    </button>
                  ))
                )}
              </div>
              <div className="border-t border-border p-1">
                <button
                  onClick={() => { setView('notifications'); setNotifOpen(false) }}
                  className="w-full text-center text-xs text-muted-foreground hover:text-foreground hover:bg-accent py-2 rounded-md transition-colors"
                >
                  View all notifications →
                </button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User avatar — opens a small account menu (mobile only).
              Desktop shows the user card in the sidebar footer instead. */}
          <DropdownMenu open={userMenuOpen} onOpenChange={setUserMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                className="md:hidden size-9 flex items-center justify-center rounded-full transition-transform hover:scale-105"
                aria-label="Account menu"
              >
                <ColorAvatar initials={currentUser.initials} color={currentUser.color} size="sm" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-0 overflow-hidden">
              {/* Header: big avatar circle + full name */}
              <div className="flex flex-col items-center gap-1.5 px-4 pt-5 pb-4 bg-gradient-to-b from-brand/5 to-transparent">
                <ColorAvatar
                  initials={currentUser.initials}
                  color={currentUser.color}
                  size="xl"
                  className="ring-4 ring-background shadow-soft"
                />
                <div className="text-sm font-semibold mt-1.5 text-center leading-tight">
                  {currentUser.name}
                </div>
                {currentUser.email && (
                  <div className="text-xs text-muted-foreground text-center truncate max-w-full">
                    {currentUser.email}
                  </div>
                )}
              </div>
              <DropdownMenuSeparator className="my-0" />
              {/* Actions: profile + logout */}
              <div className="p-1">
                <DropdownMenuItem
                  className="gap-2.5 cursor-pointer rounded-md py-2"
                  onClick={goToProfile}
                >
                  <UserIcon className="size-4" />
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2.5 cursor-pointer rounded-md py-2 text-red-600 dark:text-red-500 focus:text-red-600 focus:bg-red-500/10 dark:focus:bg-red-500/10"
                  onClick={handleLogout}
                >
                  <LogOut className="size-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
    </TooltipProvider>
  )
}
