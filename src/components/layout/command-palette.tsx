'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { allNavItems } from '@/lib/nav'
import { clients, projects, tasks, invoices, notes } from '@/lib/mock-data'
import { cn } from '@/lib/utils'
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList, CommandSeparator, CommandShortcut,
} from '@/components/ui/command'
import {
  Search, Plus, FileText, Users, FolderKanban, ListChecks,
  Receipt, StickyNote, Settings, Sun, Moon, ArrowRight, Clock,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { ColorAvatar, ColorDot } from '@/components/common'
import { toast } from 'sonner'
import type { ViewId } from '@/lib/types'

const quickActions: { label: string; view: ViewId; shortcut: string; icon: typeof Plus }[] = [
  { label: 'New client', view: 'clients', shortcut: '⌥ C', icon: Users },
  { label: 'New project', view: 'projects', shortcut: '⌥ P', icon: FolderKanban },
  { label: 'New task', view: 'tasks', shortcut: '⌥ T', icon: ListChecks },
  { label: 'Start timer', view: 'time', shortcut: '⌥ S', icon: Clock },
  { label: 'New invoice', view: 'invoices', shortcut: '⌥ I', icon: Receipt },
  { label: 'New note', view: 'notes', shortcut: '⌥ N', icon: StickyNote },
]

export function CommandPalette() {
  const { commandOpen, setCommandOpen, setView, requestCreate } = useAppStore()
  const { setTheme } = useTheme()
  const [query, setQuery] = React.useState('')

  // Reset on close
  React.useEffect(() => {
    if (!commandOpen) setQuery('')
  }, [commandOpen])

  const goTo = (view: ViewId) => {
    setView(view)
    setCommandOpen(false)
  }

  /** Navigate to the view AND signal it to open its create dialog. */
  const createIn = (view: ViewId) => {
    setCommandOpen(false)
    requestCreate(view)
  }

  return (
    <CommandDialog
      open={commandOpen}
      onOpenChange={setCommandOpen}
      className="max-w-xl"
    >
      <CommandInput placeholder="Search or type a command..." value={query} onValueChange={setQuery} />
      <CommandList className="max-h-[480px]">
        <CommandEmpty>No results found.</CommandEmpty>

        {/* Quick actions */}
        <CommandGroup heading="Quick Actions">
          {quickActions.map((action) => (
            <CommandItem
              key={action.label}
              onSelect={() => {
                createIn(action.view)
              }}
              className="gap-2.5"
            >
              <div className="size-7 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
                <action.icon className="size-4" />
              </div>
              <span className="flex-1">{action.label}</span>
              <CommandShortcut>{action.shortcut}</CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        {/* Navigation */}
        <CommandGroup heading="Navigate">
          {allNavItems.map((item) => (
            <CommandItem
              key={item.id}
              onSelect={() => goTo(item.id)}
              className="gap-2.5"
            >
              <div className="size-7 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
                <item.icon className="size-4" />
              </div>
              <span className="flex-1">{item.label}</span>
              <ArrowRight className="size-3 text-muted-foreground/50" />
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Search results — only when there's a query */}
        {query.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Clients">
              {clients
                .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.company.toLowerCase().includes(query.toLowerCase()))
                .slice(0, 4)
                .map((c) => (
                  <CommandItem
                    key={c.id}
                    onSelect={() => goTo('clients')}
                    className="gap-2.5"
                  >
                    <ColorAvatar initials={c.initials} color={c.avatarColor} size="xs" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{c.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{c.company}</div>
                    </div>
                  </CommandItem>
                ))}
            </CommandGroup>

            <CommandGroup heading="Projects">
              {projects
                .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
                .slice(0, 4)
                .map((p) => (
                  <CommandItem
                    key={p.id}
                    onSelect={() => goTo('projects')}
                    className="gap-2.5"
                  >
                    <ColorDot color={p.color} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{p.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{p.clientName}</div>
                    </div>
                  </CommandItem>
                ))}
            </CommandGroup>

            <CommandGroup heading="Tasks">
              {tasks
                .filter((t) => t.title.toLowerCase().includes(query.toLowerCase()))
                .slice(0, 4)
                .map((t) => (
                  <CommandItem
                    key={t.id}
                    onSelect={() => goTo('tasks')}
                    className="gap-2.5"
                  >
                    <ListChecks className="size-4 text-muted-foreground" />
                    <span className="flex-1 text-sm truncate">{t.title}</span>
                    <span className="text-xs text-muted-foreground">{t.projectName}</span>
                  </CommandItem>
                ))}
            </CommandGroup>

            <CommandGroup heading="Invoices">
              {invoices
                .filter((i) => i.number.toLowerCase().includes(query.toLowerCase()) || i.clientName.toLowerCase().includes(query.toLowerCase()))
                .slice(0, 3)
                .map((inv) => (
                  <CommandItem
                    key={inv.id}
                    onSelect={() => goTo('invoices')}
                    className="gap-2.5"
                  >
                    <Receipt className="size-4 text-muted-foreground" />
                    <span className="flex-1 text-sm">{inv.number}</span>
                    <span className="text-xs text-muted-foreground">{inv.clientName}</span>
                  </CommandItem>
                ))}
            </CommandGroup>

            <CommandGroup heading="Notes">
              {notes
                .filter((n) => n.title.toLowerCase().includes(query.toLowerCase()))
                .slice(0, 3)
                .map((n) => (
                  <CommandItem
                    key={n.id}
                    onSelect={() => goTo('notes')}
                    className="gap-2.5"
                  >
                    <StickyNote className="size-4 text-muted-foreground" />
                    <span className="flex-1 text-sm truncate">{n.title}</span>
                  </CommandItem>
                ))}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />
        <CommandGroup heading="Theme">
          <CommandItem onSelect={() => { setTheme('light'); toast.success('Light mode') }} className="gap-2.5">
            <Sun className="size-4" /> Switch to light mode
          </CommandItem>
          <CommandItem onSelect={() => { setTheme('dark'); toast.success('Dark mode') }} className="gap-2.5">
            <Moon className="size-4" /> Switch to dark mode
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
