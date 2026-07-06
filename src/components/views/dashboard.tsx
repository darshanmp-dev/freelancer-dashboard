'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useAuth } from '@/lib/auth-store'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useDatabase } from '@/components/providers/database-provider'
import type { Client, Project, Task, Invoice, NotificationItem, Goal, Meeting, CalendarEvent, TimeEntry } from '@/lib/types'
import {
  PageHeader, StatCard, ColorAvatar, ColorDot, StatusPill,
  SectionHeading, MiniProgress, EmptyState,
} from '@/components/common'
import { Sparkline } from '@/components/common/charts'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Plus, DollarSign, Clock, Users, TrendingUp, ArrowUpRight,
  Calendar, Play, CheckCircle2, AlertCircle, MessageSquare,
  ChevronRight, Sparkles, Target, Zap, Activity,
} from 'lucide-react'
import { cn, formatCurrency, formatDuration, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'

export function DashboardView() {
  const { setView, setCommandOpen } = useAppStore()
  const authUser = useAuth((s) => s.user)
  const { status: dbStatus } = useDatabase()
  const { items: clients } = useCollection<Client>(repos.clients)
  const { items: projects } = useCollection<Project>(repos.projects)
  const { items: tasks } = useCollection<Task>(repos.tasks)
  const { items: invoices } = useCollection<Invoice>(repos.invoices)
  const { items: notifications } = useCollection<NotificationItem>(repos.notifications)
  const { items: goals } = useCollection<Goal>(repos.goals)
  const { items: meetings } = useCollection<Meeting>(repos.meetings)
  const { items: calendarEvents } = useCollection<CalendarEvent>(repos.calendarEvents)
  const { items: timeEntries } = useCollection<TimeEntry>(repos.timeEntries)
  const [timerRunning, setTimerRunning] = React.useState(false)
  const [elapsed, setElapsed] = React.useState(0)

  React.useEffect(() => {
    if (!timerRunning) return
    const id = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(id)
  }, [timerRunning])

  const activeProjects = projects.filter((p) => p.status === 'active')
  const todayTasks = tasks.filter((t) => t.status !== 'done' && t.status !== 'backlog').slice(0, 5)
  const upcomingMeetings = meetings.filter((m) => new Date(m.date) >= new Date()).slice(0, 3)
  const overdueInvoices = invoices.filter((i) => i.status === 'overdue')
  const sentInvoices = invoices.filter((i) => i.status === 'sent')
  const today = new Date().toISOString().split('T')[0]
  const todayEvents = calendarEvents.filter((e) => e.date === today)
  const monthRevenue = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + i.amount, 0)
  const weekHours = timeEntries.reduce((s, e) => s + e.duration, 0) / 3600
  const unreadNotifs = notifications.filter((n) => !n.read).length

  const revenueGoal = goals.find((g) => g.type === 'revenue' && g.period === 'monthly')
  const hoursGoal = goals.find((g) => g.type === 'hours' && g.period === 'monthly')

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good morning, ${authUser?.name?.split(' ')[0] || 'there'}`}
        subtitle="Here's what's happening across your freelance business today."
      />

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 stagger">
        <StatCard
          label="Revenue this month"
          value={formatCurrency(monthRevenue)}
          delta="12.4% vs last month"
          deltaType="up"
          icon={DollarSign}
          sparkline={<Sparkline data={[11, 15, 13, 18, 21, 14]} width={80} height={32} />}
        />
        <StatCard
          label="Hours this week"
          value={weekHours.toFixed(1) + 'h'}
          delta={`${Math.round((weekHours / 40) * 100)}% of 40h target`}
          deltaType={weekHours >= 32 ? 'up' : 'neutral'}
          icon={Clock}
          sparkline={<Sparkline data={[5.2, 6.8, 7.1, 4.9, 8.2, 3.1, 0.5]} color="var(--chart-2)" />}
        />
        <StatCard
          label="Active clients"
          value={String(clients.filter((c) => c.status === 'active').length)}
          delta="1 new this month"
          deltaType="up"
          icon={Users}
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(sentInvoices.reduce((s, i) => s + i.amount, 0) + overdueInvoices.reduce((s, i) => s + i.amount, 0))}
          delta="2 invoices pending"
          deltaType="down"
          icon={TrendingUp}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column (2/3): today's focus, tasks, projects */}
        <div className="lg:col-span-2 space-y-6 min-w-0">
          {/* Today's focus — timer + next meeting */}
          <Card className="p-3 sm:p-6 shadow-soft animate-in-fade">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-md bg-brand/10 text-brand flex items-center justify-center">
                  <Zap className="size-4" />
                </div>
                <h2 className="text-base font-semibold">Today's focus</h2>
              </div>
              <button
                onClick={() => setView('calendar')}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                View calendar →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Timer card */}
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {activeProjects[0] ? (
                      <>
                        <ColorDot color={activeProjects[0].color} />
                        <span className="text-sm font-medium truncate">{activeProjects[0].name}</span>
                      </>
                    ) : (
                      <span className="text-sm font-medium text-muted-foreground">No active projects</span>
                    )}
                  </div>
                  <button
                    onClick={() => setTimerRunning(!timerRunning)}
                    className={cn(
                      'size-9 rounded-full flex items-center justify-center transition-all',
                      timerRunning
                        ? 'bg-red-500 text-white'
                        : 'bg-brand text-brand-foreground hover:scale-105'
                    )}
                  >
                    {timerRunning ? (
                      <span className="block size-3 rounded-sm bg-current" />
                    ) : (
                      <Play className="size-4 ml-0.5" fill="currentColor" />
                    )}
                  </button>
                </div>
                <div className="font-mono text-2xl tabular-nums tracking-tight">
                  {formatDuration(elapsed || 5400)}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {timerRunning ? 'Tracking time...' : 'Paused — 1h 30m logged today'}
                </div>
              </div>

              {/* Next meeting */}
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="size-7 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center">
                    <Calendar className="size-4" />
                  </div>
                  <div className="text-xs text-muted-foreground">Next meeting</div>
                </div>
                {upcomingMeetings[0] ? (
                  <>
                    <div className="text-sm font-medium leading-snug truncate">
                      {upcomingMeetings[0].title}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {new Date(upcomingMeetings[0].date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at {upcomingMeetings[0].time} · {upcomingMeetings[0].duration} min
                    </div>
                    <button className="mt-2 text-xs text-brand hover:underline">
                      Join meeting →
                    </button>
                  </>
                ) : (
                  <div className="text-sm text-muted-foreground">No upcoming meetings</div>
                )}
              </div>
            </div>
          </Card>

          {/* Tasks due */}
          <Card className="p-5 sm:p-6 shadow-soft animate-in-fade">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-md bg-muted text-muted-foreground flex items-center justify-center">
                  <CheckCircle2 className="size-4" />
                </div>
                <h2 className="text-base font-semibold">In progress</h2>
                <span className="text-xs text-muted-foreground">({todayTasks.length})</span>
              </div>
              <button
                onClick={() => setView('tasks')}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                View all →
              </button>
            </div>

            <div className="space-y-1">
              {todayTasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => setView('tasks')}
                  className="w-full flex items-center gap-3 px-2 py-2 -mx-2 rounded-lg hover:bg-accent transition-colors text-left group"
                >
                  <div className="size-4 rounded-full border-2 border-muted-foreground/40 hover:border-brand transition-colors shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{task.title}</div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <ColorDot color={task.projectColor} />
                      <span className="truncate">{task.projectName}</span>
                    </div>
                  </div>
                  <StatusPill status={task.priority} />
                  <div className="text-xs text-muted-foreground tabular-nums shrink-0">
                    {relativeDate(task.dueDate)}
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* Active projects */}
          <Card className="p-5 sm:p-6 shadow-soft animate-in-fade">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-md bg-muted text-muted-foreground flex items-center justify-center">
                  <Activity className="size-4" />
                </div>
                <h2 className="text-base font-semibold">Active projects</h2>
              </div>
              <button
                onClick={() => setView('projects')}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                View all →
              </button>
            </div>

            <div className="space-y-3">
              {activeProjects.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  onClick={() => setView('projects')}
                  className="w-full text-left group"
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <ColorDot color={p.color} />
                      <span className="text-sm font-medium truncate group-hover:text-brand transition-colors">
                        {p.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                      <span className="tabular-nums">{p.tasksDone}/{p.tasksTotal}</span>
                      <span className="tabular-nums font-medium text-foreground">{p.progress}%</span>
                    </div>
                  </div>
                  <MiniProgress value={p.progress} color={p.color} />
                  <div className="flex items-center justify-between mt-1.5 text-[11px] text-muted-foreground">
                    <span>{p.clientName}</span>
                    <span>Due {relativeDate(p.dueDate)}</span>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Right column: goals, alerts, activity */}
        <div className="space-y-6 min-w-0">
          {/* Goals */}
          <Card className="p-5 shadow-soft animate-in-fade">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Target className="size-4" />
                </div>
                <h2 className="text-base font-semibold">Goals</h2>
              </div>
              <button
                onClick={() => setView('goals')}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Edit →
              </button>
            </div>

            <div className="space-y-4">
              {[
                revenueGoal && { goal: revenueGoal, label: 'Revenue', current: monthRevenue, target: revenueGoal.target, format: (v: number) => formatCurrency(v) },
                hoursGoal && { goal: hoursGoal, label: 'Billable hours', current: hoursGoal.current, target: hoursGoal.target, format: (v: number) => `${v}h` },
              ].filter(Boolean).map(({ goal, label, current, target, format }) => {
                const pct = Math.min(100, Math.round((current / target) * 100))
                return (
                  <div key={goal.id}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="font-medium tabular-nums">
                        {format(current)} <span className="text-muted-foreground">/ {format(target)}</span>
                      </span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {pct}% of {goal.period} goal
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Alerts */}
          {(overdueInvoices.length > 0 || sentInvoices.length > 0) && (
            <Card className="p-5 shadow-soft animate-in-fade">
              <div className="flex items-center gap-2 mb-3">
                <div className="size-7 rounded-md bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <AlertCircle className="size-4" />
                </div>
                <h2 className="text-base font-semibold">Needs attention</h2>
              </div>
              <div className="space-y-2">
                {overdueInvoices.map((inv) => (
                  <button
                    key={inv.id}
                    onClick={() => setView('invoices')}
                    className="w-full flex items-center gap-3 p-2 -mx-2 rounded-lg hover:bg-accent transition-colors text-left"
                  >
                    <div className="size-8 rounded-lg bg-red-500/10 text-red-600 flex items-center justify-center shrink-0">
                      <DollarSign className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{inv.number} overdue</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {inv.clientName} · {formatCurrency(inv.amount)}
                      </div>
                    </div>
                  </button>
                ))}
                {sentInvoices.map((inv) => (
                  <button
                    key={inv.id}
                    onClick={() => setView('invoices')}
                    className="w-full flex items-center gap-3 p-2 -mx-2 rounded-lg hover:bg-accent transition-colors text-left"
                  >
                    <div className="size-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                      <DollarSign className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{inv.number} awaiting payment</div>
                      <div className="text-xs text-muted-foreground truncate">
                        Due {relativeDate(inv.dueDate)} · {formatCurrency(inv.amount)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* Recent activity */}
          <Card className="p-5 shadow-soft animate-in-fade">
            <div className="flex items-center gap-2 mb-3">
              <div className="size-7 rounded-md bg-muted text-muted-foreground flex items-center justify-center">
                <Activity className="size-4" />
              </div>
              <h2 className="text-base font-semibold">Recent activity</h2>
            </div>
            <div className="space-y-3">
              {[
                { icon: DollarSign, color: 'bg-emerald-500/10 text-emerald-600', text: 'Payment received from Saffron Health', sub: formatCurrency(6800), time: '1h ago' },
                { icon: MessageSquare, color: 'bg-blue-500/10 text-blue-600', text: 'Daniel sent a new message', sub: '"Can we apply the same easing..."', time: '2m ago' },
                { icon: CheckCircle2, color: 'bg-emerald-500/10 text-emerald-600', text: 'Completed patient onboarding flow', sub: 'Saffron Telemedicine UI', time: '3h ago' },
                { icon: Calendar, color: 'bg-violet-500/10 text-violet-600', text: 'Scheduled discovery call', sub: 'Holloway & Sons', time: '5h ago' },
              ].map((a, i) => (
                <div key={i} className="flex gap-3">
                  <div className={cn('size-7 rounded-md flex items-center justify-center shrink-0', a.color)}>
                    <a.icon className="size-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm leading-snug">{a.text}</div>
                    <div className="text-xs text-muted-foreground truncate">{a.sub}</div>
                  </div>
                  <div className="text-[10px] text-muted-foreground/70 shrink-0">{a.time}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
