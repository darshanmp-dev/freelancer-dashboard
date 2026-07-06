'use client'

/**
 * Calendar view — backed by IndexedDB with full CRUD.
 *
 * CRUD:
 *   - READ   : useCollection(repos.calendarEvents)
 *   - CREATE : click any empty day cell to open the form pre-filled
 *              with that date, or use the "New event" button
 *   - UPDATE : click an event chip → edit form
 *   - DELETE : delete button in edit dialog
 *
 * SRP: the calendar grid only owns date math + event placement; the
 * form + dialog components own field editing. They communicate via
 * `selectedDate` and `editingId` state.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { CalendarEvent } from '@/lib/types'
import {
  PageHeader, ColorDot,
} from '@/components/common'
import { CalendarEventForm } from '@/components/common/forms-extra'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Calendar as CalendarIcon, Plus, ChevronLeft, ChevronRight,
  Trash2, Pencil,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const eventTypeColors: Record<string, string> = {
  meeting: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
  deadline: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
  focus: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
  personal: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  reminder: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
}

export function CalendarView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<CalendarEvent>(repos.calendarEvents)
  const { confirm, dialog: confirmDialog } = useConfirm()

  // Use June 2025 as the "current" month to align with seed data
  const [currentDate, setCurrentDate] = React.useState(new Date(2025, 5, 27))
  const [view, setView] = React.useState<'month' | 'week'>('month')
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [preselectedDate, setPreselectedDate] = React.useState<string | undefined>(undefined)

  // React to global "quick action" signals (topbar New menu, ⌘K)
  useCreateRequest('calendar', () => { setEditingId(null); setPreselectedDate(undefined); setFormOpen(true) })

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()
  const startWeekday = firstDay.getDay()

  const days: (Date | null)[] = []
  for (let i = 0; i < startWeekday; i++) days.push(null)
  for (let d = 1; d <= daysInMonth; d++) days.push(new Date(year, month, d))
  while (days.length % 7 !== 0) days.push(null)

  const dateStr = (d: Date) => d.toISOString().split('T')[0]
  const eventsForDay = (d: Date) =>
    items
      .filter((e) => e.date === dateStr(d))
      .sort((a, b) => a.startTime.localeCompare(b.startTime))

  const today = new Date(2025, 5, 27)
  const isToday = (d: Date) =>
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()

  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  // Week view: get the Sunday of the current week
  const weekStart = React.useMemo(() => {
    const d = new Date(currentDate)
    d.setDate(d.getDate() - d.getDay())
    d.setHours(0, 0, 0, 0)
    return d
  }, [currentDate])

  const weekDays = React.useMemo(
    () => Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart)
      d.setDate(d.getDate() + i)
      return d
    }),
    [weekStart]
  )

  const weekRangeLabel = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date(weekStart.getTime() + 6 * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

  const editing = editingId ? items.find((e) => e.id === editingId) : undefined

  const openNewOnDate = (date?: Date) => {
    setEditingId(null)
    setPreselectedDate(date ? dateStr(date) : undefined)
    setFormOpen(true)
  }

  const openEdit = (event: CalendarEvent) => {
    setEditingId(event.id)
    setPreselectedDate(undefined)
    setFormOpen(true)
  }

  const handleSubmit = async (payload: NewEntity<CalendarEvent>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Event updated', { description: payload.title })
    } else {
      await create(payload)
      toast.success('Event created', { description: payload.title })
    }
    setFormOpen(false)
    setEditingId(null)
    setPreselectedDate(undefined)
  }

  const handleDelete = (event: CalendarEvent) => {
    confirm({
      title: 'Delete event?',
      description: `"${event.title}" on ${event.date} will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(event.id)
        toast.success('Event deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle={loading ? 'Loading...' : `${items.length} events`}
        icon={CalendarIcon}
        actions={
          <>
            <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
              <button onClick={() => setView('month')} className={cn('px-3 h-7 text-xs rounded-md', view === 'month' ? 'bg-muted text-foreground' : 'text-muted-foreground')}>Month</button>
              <button onClick={() => setView('week')} className={cn('px-3 h-7 text-xs rounded-md', view === 'week' ? 'bg-muted text-foreground' : 'text-muted-foreground')}>Week</button>
            </div>
            <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => openNewOnDate()}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">New event</span>
            </Button>
          </>
        }
      />

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => {
            if (view === 'month') setCurrentDate(new Date(year, month - 1, 1))
            else { const d = new Date(currentDate); d.setDate(d.getDate() - 7); setCurrentDate(d) }
          }} aria-label={view === 'month' ? 'Previous month' : 'Previous week'}>
            <ChevronLeft className="size-4" />
          </Button>
          <h2 className="text-base font-semibold px-2 min-w-[140px] text-center">
            {view === 'month' ? monthName : weekRangeLabel}
          </h2>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => {
            if (view === 'month') setCurrentDate(new Date(year, month + 1, 1))
            else { const d = new Date(currentDate); d.setDate(d.getDate() + 7); setCurrentDate(d) }
          }} aria-label={view === 'month' ? 'Next month' : 'Next week'}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setCurrentDate(new Date(2025, 5, 27))}>
          Today
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        {/* Calendar grid */}
        <Card className="p-3 shadow-soft overflow-hidden">
          {view === 'week' ? (
            /* Week view: 7 day columns with events listed vertically */
            <div>
              <div className="grid grid-cols-7 gap-1 mb-1">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => {
                  const day = weekDays[i]
                  const isTodayCell = isToday(day)
                  return (
                    <div key={d} className="text-center py-2">
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">{d}</div>
                      <div className={cn(
                        'inline-flex items-center justify-center size-6 rounded-full text-xs font-semibold mt-0.5',
                        isTodayCell ? 'bg-brand text-brand-foreground' : 'text-foreground'
                      )}>
                        {day.getDate()}
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="grid grid-cols-7 gap-1 min-h-[300px]">
                {weekDays.map((d, i) => {
                  const dayEvents = eventsForDay(d)
                  return (
                    <div key={i} className="border-l border-border/40 min-h-[300px] p-1 space-y-1">
                      {dayEvents.map((e) => (
                        <button
                          key={e.id}
                          onClick={() => openEdit(e)}
                          className={cn(
                            'w-full text-left text-[10px] px-1.5 py-1 rounded border truncate hover:scale-[1.02] transition-transform',
                            eventTypeColors[e.type]
                          )}
                        >
                          {e.startTime !== '00:00' && <span className="font-medium">{e.startTime} </span>}
                          {e.title}
                        </button>
                      ))}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
          /* Month view */
          <>
          <div className="grid grid-cols-7 gap-1 mb-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium text-center py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {status !== 'ready' || loading ? (
              Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="aspect-square sm:min-h-[80px] sm:aspect-auto rounded-lg bg-muted/30 animate-pulse" />
              ))
            ) : (
              days.map((d, i) => {
                if (!d) return <div key={i} className="aspect-square sm:aspect-auto sm:min-h-[80px] rounded-lg bg-muted/20" />
                const dayEvents = eventsForDay(d)
                const isTodayCell = isToday(d)
                return (
                  <div
                    key={i}
                    onClick={() => openNewOnDate(d)}
                    className={cn(
                      'aspect-square sm:aspect-auto sm:min-h-[80px] rounded-lg p-1.5 border transition-colors cursor-pointer group',
                      isTodayCell ? 'border-brand bg-brand/5' : 'border-transparent hover:border-border hover:bg-accent/50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className={cn('text-xs font-medium', isTodayCell ? 'text-brand' : 'text-muted-foreground')}>
                        {isTodayCell ? (
                          <span className="inline-flex items-center justify-center size-5 rounded-full bg-brand text-brand-foreground text-[10px]">
                            {d.getDate()}
                          </span>
                        ) : d.getDate()}
                      </div>
                      <Plus className="size-3 text-muted-foreground/0 group-hover:text-muted-foreground/60 transition-colors" />
                    </div>
                    <div className="space-y-0.5 hidden sm:block">
                      {dayEvents.slice(0, 3).map((e) => (
                        <button
                          key={e.id}
                          onClick={(ev) => { ev.stopPropagation(); openEdit(e) }}
                          className={cn(
                            'w-full text-left text-[10px] px-1.5 py-0.5 rounded border truncate hover:scale-[1.02] transition-transform',
                            eventTypeColors[e.type]
                          )}
                        >
                          {e.startTime !== '00:00' && <span className="font-medium">{e.startTime} </span>}
                          {e.title}
                        </button>
                      ))}
                      {dayEvents.length > 3 && (
                        <button
                          onClick={(ev) => ev.stopPropagation()}
                          className="text-[10px] text-muted-foreground px-1.5 hover:text-foreground"
                        >
                          +{dayEvents.length - 3} more
                        </button>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
          </>
          )}
        </Card>

        {/* Side panel: today's schedule */}
        <div className="space-y-4">
          <Card className="p-4 shadow-soft">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-xs text-muted-foreground">Today</div>
                <div className="text-base font-semibold">Friday, June 27</div>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => openNewOnDate(new Date(2025, 5, 27))}>
                <Plus className="size-3" /> Add
              </Button>
            </div>
            <div className="space-y-2">
              {items
                .filter((e) => e.date === '2025-06-27')
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map((e) => (
                  <div
                    key={e.id}
                    onClick={() => openEdit(e)}
                    className="flex gap-3 p-2 -mx-2 rounded-lg hover:bg-accent transition-colors cursor-pointer group"
                  >
                    <div className="text-[10px] text-muted-foreground tabular-nums w-10 pt-1 text-right">
                      {e.startTime}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <ColorDot color={e.color} />
                        <span className="text-sm font-medium truncate">{e.title}</span>
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        {e.startTime} – {e.endTime} · {e.type}
                      </div>
                    </div>
                    <button
                      onClick={(ev) => { ev.stopPropagation(); handleDelete(e) }}
                      className="opacity-0 group-hover:opacity-100 size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600 transition-all"
                      aria-label="Delete event"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
              {items.filter((e) => e.date === '2025-06-27').length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-4">
                  No events today. Click any day to add one.
                </div>
              )}
            </div>
          </Card>

          {/* Upcoming */}
          <Card className="p-4 shadow-soft">
            <h3 className="text-sm font-medium mb-3">Upcoming events</h3>
            <div className="space-y-2">
              {items
                .filter((e) => e.date > '2025-06-27')
                .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
                .slice(0, 5)
                .map((e) => (
                  <div
                    key={e.id}
                    onClick={() => openEdit(e)}
                    className="flex gap-2 p-2 -mx-2 rounded-lg hover:bg-accent transition-colors cursor-pointer group"
                  >
                    <ColorDot color={e.color} className="mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{e.title}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {new Date(e.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · {e.startTime}
                      </div>
                    </div>
                    <button
                      onClick={(ev) => { ev.stopPropagation(); handleDelete(e) }}
                      className="opacity-0 group-hover:opacity-100 size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600"
                      aria-label="Delete event"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
              {items.filter((e) => e.date > '2025-06-27').length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-4">No upcoming events.</div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Create / Edit dialog */}
      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) { setEditingId(null); setPreselectedDate(undefined) } }}
        title={editing ? 'Edit event' : 'New event'}
        description={editing ? 'Update the event details.' : 'Add a new event to your calendar.'}
      >
        <CalendarEventForm
          initial={editing}
          defaultDate={preselectedDate}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null); setPreselectedDate(undefined) }}
          submitLabel={editing ? 'Save changes' : 'Create event'}
        />
        {editing && (
          <div className="mt-4 pt-4 border-t border-border">
            <Button
              variant="outline"
              size="sm"
              className="text-red-600 hover:bg-red-500/10 gap-1.5"
              onClick={() => { setFormOpen(false); handleDelete(editing) }}
            >
              <Trash2 className="size-3.5" /> Delete event
            </Button>
          </div>
        )}
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
