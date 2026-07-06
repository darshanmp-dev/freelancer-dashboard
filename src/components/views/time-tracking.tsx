'use client'

/**
 * Time Tracking view — backed by IndexedDB.
 *
 * CRUD:
 *   - READ   : useCollection(repos.timeEntries)
 *   - CREATE : live timer (start/stop creates an entry) + manual entry form
 *   - UPDATE : edit entry description
 *   - DELETE : remove entry
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { TimeEntry, Project } from '@/lib/types'
import {
  PageHeader, ColorDot, StatCard, EmptyState,
} from '@/components/common'
import { Sparkline } from '@/components/common/charts'
import { TimeEntryForm } from '@/components/common/forms-extra'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Timer, Play, Pause, Square, Plus, Clock, DollarSign,
  TrendingUp, Calendar, Trash2, Pencil, BarChart3,
} from 'lucide-react'
import { cn, formatCurrency, formatDuration, formatTimer } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'
import { Checkbox } from '@/components/ui/checkbox'

export function TimeTrackingView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<TimeEntry>(repos.timeEntries)
  const { items: projects } = useCollection<Project>(repos.projects)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const activeProjects = React.useMemo(
    () => projects.filter((p) => p.status === 'active'),
    [projects]
  )

  const [timerRunning, setTimerRunning] = React.useState(false)
  const [elapsed, setElapsed] = React.useState(0)
  /**
   * User-chosen project for the next/active timer.
   * `null` means "use the first active project" — resolved via
   * `currentProjectId` below. This avoids the stale-initialization
   * race where `projects` is empty on first render.
   */
  const [userSelectedProject, setUserSelectedProject] = React.useState<string | null>(null)
  const [description, setDescription] = React.useState('')
  const [billable, setBillable] = React.useState(true)
  const [formOpen, setFormOpen] = React.useState(false)

  /** The effective project: user's pick, or the first active project. */
  const currentProjectId = userSelectedProject ?? activeProjects[0]?.id ?? ''
  const currentProject = activeProjects.find((p) => p.id === currentProjectId)

  // React to global "quick action" signals (topbar New menu, ⌘K, ⌥+S)
  // For Time Tracking, the "quick action" should open the manual entry form.
  useCreateRequest('time', () => setFormOpen(true))

  React.useEffect(() => {
    if (!timerRunning) return
    const id = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(id)
  }, [timerRunning])

  const todayStr = '2025-06-27'
  const todayEntries = items.filter((e) => e.startedAt.startsWith(todayStr))
  const totalToday = todayEntries.reduce((s, e) => s + e.duration, 0) + elapsed
  const totalWeek = items.reduce((s, e) => s + e.duration, 0) + elapsed
  const billableToday = todayEntries.filter((e) => e.billable).reduce((s, e) => s + e.duration, 0)
  const todayEarnings = (billableToday / 3600) * 95

  const handleStop = async () => {
    if (elapsed > 0) {
      const entry: NewEntity<TimeEntry> = {
        projectName: currentProject?.name ?? 'Admin',
        projectColor: currentProject?.color ?? 'oklch(0.5 0.005 90)',
        clientId: currentProject?.clientId ?? '',
        description: description || 'Work session',
        duration: elapsed,
        startedAt: new Date(Date.now() - elapsed * 1000).toISOString(),
        billable,
      }
      await create(entry)
      toast.success('Time entry saved', {
        description: `${formatDuration(elapsed)} logged to ${currentProject?.name ?? 'Admin'}`,
      })
    }
    setTimerRunning(false)
    setElapsed(0)
    setDescription('')
  }

  const handleManualSubmit = async (payload: NewEntity<TimeEntry>) => {
    await create(payload)
    setFormOpen(false)
    toast.success('Time entry added', { description: payload.description })
  }

  const handleDelete = (entry: TimeEntry) => {
    confirm({
      title: 'Delete time entry?',
      description: `${formatDuration(entry.duration)} for ${entry.projectName} will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(entry.id)
        toast.success('Time entry deleted')
      },
    })
  }

  // Group entries by day
  const entriesByDay = items.reduce((acc, e) => {
    const day = e.startedAt.split('T')[0]
    if (!acc[day]) acc[day] = []
    acc[day].push(e)
    return acc
  }, {} as Record<string, TimeEntry[]>)

  return (
    <div>
      <PageHeader
        title="Time Tracking"
        subtitle={loading ? 'Loading...' : `${items.length} entries`}
        icon={Timer}
        actions={
          <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => setFormOpen(true)}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">Manual entry</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          {/* Live timer */}
          <Card className={cn('p-6 shadow-soft transition-colors', timerRunning && 'bg-brand/[0.02]')}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  {timerRunning && (
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 dot-pulse" />
                      <span className="relative inline-flex size-2 rounded-full bg-red-500" />
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground uppercase tracking-wide">
                    {timerRunning ? 'Currently tracking' : 'Ready to track'}
                  </span>
                </div>
                {/* Timer display — breathing glow ring when running */}
                <div
                  className={cn(
                    'inline-block font-mono text-5xl font-semibold tabular-nums tracking-tight rounded-lg transition-colors',
                    timerRunning
                      ? 'text-brand px-3 py-1 -mx-3 timer-breathe'
                      : 'px-3 py-1 -mx-3'
                  )}
                >
                  {formatTimer(elapsed)}
                </div>
                <div className="text-xs text-muted-foreground mt-1.5">
                  {timerRunning
                    ? `${currentProject?.name ?? 'Admin'} · ${billable ? 'Billable' : 'Non-billable'}`
                    : 'Press play to start a new session'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!timerRunning ? (
                  <Button
                    size="lg"
                    className="size-14 p-0 rounded-full bg-brand hover:bg-brand/90 text-brand-foreground shadow-pop"
                    onClick={() => setTimerRunning(true)}
                    disabled={!currentProjectId}
                    aria-label="Start timer"
                  >
                    <Play className="size-5 ml-0.5" fill="currentColor" />
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    variant="outline"
                    className="size-14 p-0 rounded-full"
                    onClick={() => setTimerRunning(false)}
                    aria-label="Pause timer"
                  >
                    <Pause className="size-5" />
                  </Button>
                )}
                <Button
                  size="lg"
                  className="size-14 p-0 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-pop disabled:opacity-40 disabled:cursor-not-allowed"
                  onClick={handleStop}
                  disabled={elapsed === 0 && !timerRunning}
                  aria-label="Stop and save"
                >
                  <Square className="size-4" fill="currentColor" />
                </Button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mt-6 pt-6 border-t border-border">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Project</label>
                <Select value={currentProjectId} onValueChange={setUserSelectedProject} disabled={timerRunning}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent>
                    {activeProjects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        <span className="flex items-center gap-2">
                          <ColorDot color={p.color} />
                          {p.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Description</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What are you working on?"
                  className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer sm:col-span-2">
                <Checkbox checked={billable} onCheckedChange={(v) => setBillable(v === true)} />
                <span>Billable at $95/hour</span>
                {billable && elapsed > 0 && (
                  <span className="text-xs text-brand font-medium ml-auto tabular-nums">
                    = {formatCurrency((elapsed / 3600) * 95)}
                  </span>
                )}
              </label>
            </div>
          </Card>

          {/* Today's entries */}
          <Card className="p-5 shadow-soft">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Today's entries</h2>
              <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => setFormOpen(true)}>
                <Plus className="size-3.5" /> Add
              </Button>
            </div>
            {status !== 'ready' || loading ? (
              <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-10 rounded bg-muted animate-pulse" />)}</div>
            ) : todayEntries.length === 0 ? (
              <div className="text-xs text-muted-foreground text-center py-6">No entries yet today. Start the timer or add one manually.</div>
            ) : (
              <>
                <div className="space-y-1">
                  {todayEntries.map((entry) => {
                    const start = new Date(entry.startedAt)
                    return (
                      <div key={entry.id} className="flex items-center gap-3 p-2 -mx-2 rounded-lg hover:bg-accent transition-colors group">
                        <ColorDot color={entry.projectColor} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{entry.description}</div>
                          <div className="text-xs text-muted-foreground">
                            {entry.projectName} · {start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                          </div>
                        </div>
                        {entry.billable && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 hidden sm:inline">Billable</span>}
                        <div className="text-sm font-semibold tabular-nums">{formatDuration(entry.duration)}</div>
                        <button onClick={() => handleDelete(entry)} className="opacity-0 group-hover:opacity-100 size-7 rounded hover:bg-red-500/10 hover:text-red-600 flex items-center justify-center text-muted-foreground" aria-label="Delete entry">
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total today</span>
                  <span className="font-semibold tabular-nums">{formatDuration(totalToday)}</span>
                </div>
              </>
            )}
          </Card>

          {/* History */}
          <Card className="p-5 shadow-soft">
            <h2 className="text-base font-semibold mb-4">Recent history</h2>
            {Object.entries(entriesByDay).slice(0, 3).map(([day, dayEntries]) => {
              const total = dayEntries.reduce((s, e) => s + e.duration, 0)
              return (
                <div key={day} className="mb-4 last:mb-0">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                    <span className="font-medium">{new Date(day).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
                    <span className="tabular-nums">{formatDuration(total)}</span>
                  </div>
                  <div className="space-y-1">
                    {dayEntries.map((entry) => (
                      <div key={entry.id} className="flex items-center gap-3 p-2 -mx-2 rounded-lg hover:bg-accent transition-colors group">
                        <ColorDot color={entry.projectColor} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm truncate">{entry.description}</div>
                          <div className="text-xs text-muted-foreground">{entry.projectName}</div>
                        </div>
                        <div className="text-sm font-medium tabular-nums">{formatDuration(entry.duration)}</div>
                        <button onClick={() => handleDelete(entry)} className="opacity-0 group-hover:opacity-100 size-7 rounded hover:bg-red-500/10 hover:text-red-600 flex items-center justify-center text-muted-foreground" aria-label="Delete entry">
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <StatCard label="Today" value={formatDuration(totalToday)} delta={`${(billableToday / 3600).toFixed(1)}h billable`} deltaType="up" icon={Clock} sparkline={<Sparkline data={[2.1, 4.5, 6.2, 5.8, 7.1, 8.4, 5.2]} color="var(--brand)" />} />
          <StatCard label="This week" value={formatDuration(totalWeek)} delta="Across all projects" deltaType="neutral" icon={Calendar} />
          <StatCard label="Earned today" value={formatCurrency(todayEarnings)} delta="At $95/h rate" deltaType="neutral" icon={DollarSign} />

          <Card className="p-5 shadow-soft">
            <h3 className="text-sm font-medium mb-3">By project (this week)</h3>
            <div className="space-y-3">
              {(() => {
                const byProject = items.reduce((acc, e) => {
                  acc[e.projectName] = (acc[e.projectName] || 0) + e.duration
                  return acc
                }, {} as Record<string, number>)
                const sorted = Object.entries(byProject).sort((a, b) => b[1] - a[1]).slice(0, 5)
                if (sorted.length === 0) return <div className="text-xs text-muted-foreground text-center py-4">No data yet.</div>
                const max = sorted[0][1]
                return sorted.map(([name, dur]) => {
                  const entry = items.find((e) => e.projectName === name)
                  const color = entry?.projectColor ?? 'oklch(0.5 0.005 90)'
                  const hours = dur / 3600
                  return (
                    <div key={name}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="flex items-center gap-1.5"><ColorDot color={color} />{name}</span>
                        <span className="font-medium tabular-nums">{hours.toFixed(1)}h</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${(dur / max) * 100}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  )
                })
              })()}
            </div>
          </Card>
        </div>
      </div>

      <EntityDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Manual time entry"
        description="Log time for work you didn't track live."
      >
        <TimeEntryForm
          projects={projects}
          onSubmit={handleManualSubmit}
          onCancel={() => setFormOpen(false)}
          submitLabel="Add entry"
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
