'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { navGroups, settingsItem } from '@/lib/nav'
import { cn } from '@/lib/utils'
import { useTheme } from 'next-themes'
import { useNavBadges } from '@/hooks/use-nav-badges'
import {
  PanelLeftClose, PanelLeftOpen, Search, Plus, Settings,
  Sun, Moon, Monitor, ChevronDown, Home, FolderKanban, ListChecks,
} from 'lucide-react'
import { currentUser as defaultUser } from '@/lib/mock-data'
import { useAuth } from '@/lib/auth-store'

import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { ColorAvatar, Kbd } from '@/components/common'
import { toast } from 'sonner'

export function Sidebar() {
  const { currentView, setView, sidebarCollapsed, toggleSidebar } = useAppStore()
  const collapsed = sidebarCollapsed
  const badges = useNavBadges()
  const authUser = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const currentUser = authUser ?? defaultUser

  return (
    <aside
      className={cn(
        'hidden md:flex flex-col shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
        collapsed ? 'w-[60px]' : 'w-[240px]'
      )}
    >
      {/* Workspace header */}
      <div className="h-14 flex items-center px-3 border-b border-sidebar-border shrink-0">
        <button
          onClick={() => setView('dashboard')}
          className={cn(
            'flex items-center gap-2 rounded-lg hover:bg-sidebar-accent transition-colors',
            collapsed ? 'size-9 justify-center mx-auto' : 'px-2 h-9 w-full'
          )}
        >
          <div className="size-6 rounded-md bg-brand text-brand-foreground flex items-center justify-center text-xs font-bold shrink-0">
            S
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 text-left min-w-0">
                <div className="text-sm font-semibold leading-tight truncate">Solo</div>
                <div className="text-[10px] text-muted-foreground leading-tight truncate">
                  {currentUser.name}'s workspace
                </div>
              </div>
              <ChevronDown className="size-3.5 text-muted-foreground shrink-0" />
            </>
          )}
        </button>
      </div>

      {/* Quick action: search */}
      <div className="px-3 pt-3 pb-2">
        <button
          onClick={() => useAppStore.getState().setCommandOpen(true)}
          className={cn(
            'flex items-center gap-2 rounded-lg text-sm text-muted-foreground bg-sidebar-accent/60 hover:bg-sidebar-accent transition-colors',
            collapsed ? 'size-9 justify-center' : 'h-9 w-full px-2.5'
          )}
        >
          <Search className="size-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Search...</span>
              <Kbd>⌘K</Kbd>
            </>
          )}
        </button>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto px-2 pb-3 pt-1 space-y-4">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = currentView === item.id
                const Icon = item.icon
                return (
                  <Tooltip key={item.id} delayDuration={collapsed ? 100 : 1000}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => setView(item.id)}
                        className={cn(
                          'group relative flex items-center gap-2.5 rounded-md text-sm font-medium transition-all',
                          collapsed ? 'size-9 justify-center mx-auto' : 'h-8 w-full px-2',
                          active
                            ? 'bg-sidebar-accent text-sidebar-foreground'
                            : 'text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/60'
                        )}
                      >
                        <Icon
                          className={cn(
                            'size-[17px] shrink-0 transition-transform group-hover:scale-105',
                            active && 'text-brand'
                          )}
                          strokeWidth={active ? 2.25 : 1.75}
                        />
                        {!collapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
                        {!collapsed && badges[item.id] !== undefined && badges[item.id]! > 0 && (
                          <span
                            className={cn(
                              'text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full min-w-[18px] text-center',
                              active
                                ? 'bg-brand text-brand-foreground'
                                : 'bg-sidebar-accent text-muted-foreground'
                            )}
                          >
                            {badges[item.id]}
                          </span>
                        )}
                        {active && !collapsed && (
                          <span className="absolute -left-2 top-1/2 -translate-y-1/2 h-4 w-0.5 rounded-r-full bg-brand" />
                        )}
                      </button>
                    </TooltipTrigger>
                    {collapsed && (
                      <TooltipContent side="right" className="font-medium">
                        {item.label}
                        {badges[item.id] !== undefined && badges[item.id]! > 0 && (
                          <span className="ml-1.5 text-brand">({badges[item.id]})</span>
                        )}
                      </TooltipContent>
                    )}
                  </Tooltip>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer: settings + theme + user */}
      <div className="border-t border-sidebar-border p-2 space-y-1">
        <ThemeToggle collapsed={collapsed} />
        <button
          onClick={() => setView('settings')}
          className={cn(
            'flex items-center gap-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/60 transition-colors',
            collapsed ? 'size-9 justify-center mx-auto' : 'h-8 w-full px-2'
          )}
        >
          <Settings className="size-[17px] shrink-0" />
          {!collapsed && <span>Settings</span>}
        </button>
        <button
          onClick={() => { logout(); window.location.href = '/' }}
          className={cn(
            'flex items-center gap-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors',
            collapsed ? 'size-9 justify-center mx-auto' : 'h-8 w-full px-2'
          )}
          aria-label="Log out"
        >
          <svg className="size-[17px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          {!collapsed && <span>Log out</span>}
        </button>
        <button
          onClick={() => setView('settings')}
          className={cn(
            'flex items-center gap-2.5 rounded-md hover:bg-sidebar-accent transition-colors',
            collapsed ? 'size-9 justify-center mx-auto' : 'h-9 w-full px-1.5'
          )}
        >
          <ColorAvatar
            initials={currentUser.initials}
            color={currentUser.color}
            size={collapsed ? 'sm' : 'sm'}
          />
          {!collapsed && (
            <div className="flex-1 text-left min-w-0">
              <div className="text-xs font-medium leading-tight truncate">{currentUser.name}</div>
              <div className="text-[10px] text-muted-foreground leading-tight truncate">
                {currentUser.plan} plan
              </div>
            </div>
          )}
        </button>
      </div>

      {/* Collapse toggle - floating */}
      <button
        onClick={toggleSidebar}
        className="absolute top-[60px] -right-3 z-10 size-6 rounded-full bg-card border border-border shadow-pop flex items-center justify-center text-muted-foreground hover:text-foreground hover:scale-110 transition-all overflow-hidden"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <PanelLeftOpen className="size-3.5" /> : <PanelLeftClose className="size-3.5" />}
      </button>
    </aside>
  )
}

function ThemeToggle({ collapsed }: { collapsed: boolean }) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  if (!mounted) return null

  const options = [
    { value: 'light' as const, label: 'Light', icon: Sun },
    { value: 'dark' as const, label: 'Dark', icon: Moon },
    { value: 'system' as const, label: 'System', icon: Monitor },
  ]
  const current = options.find((o) => o.value === theme) || options[2]
  const CurrentIcon = current.icon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            'flex items-center gap-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/60 transition-colors w-full',
            collapsed ? 'size-9 justify-center mx-auto' : 'h-8 px-2'
          )}
        >
          <CurrentIcon className="size-[17px] shrink-0" />
          {!collapsed && <span className="capitalize">{current.label}</span>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={collapsed ? 'right' : 'top'} align="start" className="min-w-[140px]">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Appearance</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {options.map((opt) => {
          const Icon = opt.icon
          return (
            <DropdownMenuItem
              key={opt.value}
              onClick={() => setTheme(opt.value)}
              className={cn('gap-2 cursor-pointer', theme === opt.value && 'bg-accent')}
            >
              <Icon className="size-4" />
              <span>{opt.label}</span>
              {theme === opt.value && <span className="ml-auto text-brand">●</span>}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// ============ Mobile sidebar (drawer) ============
export function MobileNav() {
  const { mobileNavOpen, setMobileNavOpen, currentView, setView } = useAppStore()
  const badges = useNavBadges()

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          'md:hidden fixed inset-0 bg-black/30 z-40 transition-opacity duration-200',
          mobileNavOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={() => setMobileNavOpen(false)}
      />
      {/* Drawer */}
      <aside
        className={cn(
          'md:hidden fixed top-0 left-0 bottom-0 w-[280px] z-50 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-14 flex items-center px-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="size-6 rounded-md bg-brand text-brand-foreground flex items-center justify-center text-xs font-bold">
              S
            </div>
            <span className="text-sm font-semibold">Solo</span>
          </div>
        </div>

        {/* Search is intentionally NOT here — it already has a dedicated slot
            in the mobile bottom bar (MobileBottomBar) for quick one-tap access. */}

        <nav className="flex-1 overflow-y-auto px-2 pb-3 pt-3 space-y-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = currentView === item.id
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      onClick={() => setView(item.id)}
                      className={cn(
                        'group flex items-center gap-2.5 rounded-md text-sm font-medium h-9 w-full px-2 transition-colors',
                        active
                          ? 'bg-sidebar-accent text-sidebar-foreground'
                          : 'text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/60'
                      )}
                    >
                      <Icon className={cn('size-[17px] shrink-0', active && 'text-brand')} />
                      <span className="flex-1 text-left truncate">{item.label}</span>
                      {badges[item.id] !== undefined && badges[item.id]! > 0 && (
                        <span className="text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full min-w-[18px] text-center bg-sidebar-accent text-muted-foreground">
                          {badges[item.id]}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-sidebar-border p-2">
          <button
            onClick={() => setView('settings')}
            className="flex items-center gap-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/60 h-9 w-full px-2 transition-colors"
          >
            <Settings className="size-[17px]" />
            <span>Settings</span>
          </button>
        </div>
      </aside>
    </>
  )
}

// ============ Mobile Bottom Bar ============
export function MobileBottomBar() {
  const { currentView, setView, setCommandOpen } = useAppStore()
  const items = [
    { id: 'dashboard' as const, label: 'Home', icon: Home },
    { id: 'projects' as const, label: 'Projects', icon: FolderKanban },
    { id: 'tasks' as const, label: 'Tasks', icon: ListChecks },
    { id: 'time' as const, label: 'Time', icon: Settings },
  ]
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur-md border-t border-border">
      <div className="flex items-stretch h-14 px-2">
        <button
          onClick={() => useAppStore.getState().setMobileNavOpen(true)}
          className="flex-1 flex flex-col items-center justify-center gap-0.5 text-muted-foreground"
          aria-label="More navigation"
        >
          <PanelLeftOpen className="size-5" />
          <span className="text-[10px] font-medium">More</span>
        </button>
        {items.slice(0, 1).map((item) => {
          const Icon = item.icon
          const active = currentView === item.id
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={cn(
                'flex-1 flex flex-col items-center justify-center gap-0.5',
                active ? 'text-brand' : 'text-muted-foreground'
              )}
              aria-label={item.label}
            >
              <Icon className="size-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          )
        })}
        <button
          onClick={() => setCommandOpen(true)}
          className="flex-1 flex flex-col items-center justify-center gap-0.5 text-muted-foreground"
          aria-label="Search and create"
        >
          <Search className="size-5" />
          <span className="text-[10px] font-medium">Search</span>
        </button>
        {/* Single create FAB — opens the command palette (the universal launcher) */}
        <button
          onClick={() => setCommandOpen(true)}
          className="flex-1 flex flex-col items-center justify-center gap-0.5 text-brand"
          aria-label="Create"
        >
          <div className="size-8 rounded-full bg-brand text-brand-foreground flex items-center justify-center">
            <Plus className="size-5" />
          </div>
        </button>
      </div>
    </nav>
  )
}
