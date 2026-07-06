'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

// ============ Status Pill ============
const statusColors: Record<string, string> = {
  active: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  planning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  'on-hold': 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 ring-zinc-500/20',
  completed: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20',
  archived: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-500 ring-zinc-500/20',
  draft: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 ring-zinc-500/20',
  sent: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20',
  paid: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  overdue: 'bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20',
  cancelled: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-500 ring-zinc-500/20',
  signed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  expired: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-500 ring-zinc-500/20',
  terminated: 'bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20',
  new: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 ring-zinc-500/20',
  qualified: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20',
  proposal: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20',
  negotiation: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  won: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  lost: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-500 ring-zinc-500/20',
  prospect: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  inactive: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-500 ring-zinc-500/20',
  backlog: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-500 ring-zinc-500/20',
  todo: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 ring-zinc-500/20',
  'in-progress': 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20',
  review: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  done: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  urgent: 'bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 ring-orange-500/20',
  medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  low: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-500 ring-zinc-500/20',
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  failed: 'bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20',
}

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const colorClass = statusColors[status] || statusColors['draft']
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset capitalize',
        colorClass,
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {status.replace('-', ' ')}
    </span>
  )
}

// ============ Color Avatar ============
export function ColorAvatar({
  initials,
  color,
  size = 'md',
  className,
}: {
  initials: string
  color: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}) {
  const sizes = {
    xs: 'size-6 text-[10px]',
    sm: 'size-7 text-xs',
    md: 'size-9 text-sm',
    lg: 'size-11 text-base',
    xl: 'size-14 text-lg',
  }
  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-full font-medium text-white shrink-0 ring-2 ring-card',
        sizes[size],
        className
      )}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  )
}

// ============ Color Dot ============
export function ColorDot({ color, className }: { color: string; className?: string }) {
  return (
    <span
      className={cn('inline-block size-2.5 rounded-full shrink-0', className)}
      style={{ backgroundColor: color }}
    />
  )
}

// ============ Page Header ============
export function PageHeader({
  title,
  subtitle,
  actions,
  icon: Icon,
}: {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="flex flex-row items-center justify-between gap-3 mb-6 animate-in-fade">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {Icon && (
          <div className="hidden sm:flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0">
            <Icon className="size-5" />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl font-semibold tracking-tight text-balance truncate">{title}</h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 text-pretty truncate">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

// ============ Empty State ============
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-16 px-6 rounded-xl border border-dashed border-border',
        className
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground mb-4">
        <Icon className="size-6" />
      </div>
      <h3 className="text-base font-medium">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground mt-1 max-w-sm text-pretty">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ============ Section Heading ============
export function SectionHeading({
  title,
  action,
  className,
}: {
  title: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-center justify-between mb-3', className)}>
      <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
        {title}
      </h2>
      {action}
    </div>
  )
}

// ============ KPI / Stat Card ============
export function StatCard({
  label,
  value,
  delta,
  deltaType = 'neutral',
  icon: Icon,
  sparkline,
  className,
}: {
  label: string
  value: string
  delta?: string
  deltaType?: 'up' | 'down' | 'neutral'
  icon?: React.ComponentType<{ className?: string }>
  sparkline?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative rounded-xl border border-border bg-card p-5 shadow-soft transition-all hover:shadow-card hover:-translate-y-px',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tracking-tight mt-1 tabular-nums">{value}</p>
        </div>
        {Icon && (
          <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0">
            <Icon className="size-[18px]" />
          </div>
        )}
      </div>
      {(delta || sparkline) && (
        <div className="flex items-center justify-between mt-3">
          {delta && (
            <span
              className={cn(
                'text-xs font-medium tabular-nums',
                deltaType === 'up' && 'text-emerald-600 dark:text-emerald-400',
                deltaType === 'down' && 'text-red-600 dark:text-red-400',
                deltaType === 'neutral' && 'text-muted-foreground'
              )}
            >
              {deltaType === 'up' && '↑ '}
              {deltaType === 'down' && '↓ '}
              {delta}
            </span>
          )}
          {sparkline && <div className="h-8">{sparkline}</div>}
        </div>
      )}
    </div>
  )
}

// ============ Inline Editable Text ============
export function InlineEdit({
  value,
  onSave,
  className,
  as: As = 'div',
}: {
  value: string
  onSave?: (v: string) => void
  className?: string
  as?: React.ElementType
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(value)
  const ref = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (editing) ref.current?.focus()
  }, [editing])

  if (editing) {
    return (
      <input
        ref={ref}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setEditing(false)
          onSave?.(draft)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            setEditing(false)
            onSave?.(draft)
          }
          if (e.key === 'Escape') {
            setDraft(value)
            setEditing(false)
          }
        }}
        className={cn(
          'bg-transparent border-b border-ring outline-none px-0.5 -mx-0.5 rounded-none',
          className
        )}
      />
    )
  }
  return (
    <As
      className={cn('cursor-text rounded px-0.5 -mx-0.5 hover:bg-muted/60 transition-colors', className)}
      onClick={() => setEditing(true)}
    >
      {value}
    </As>
  )
}

// ============ Keyboard shortcut chip ============
export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[1.4rem] h-5 px-1.5 rounded border border-border bg-muted text-[10px] font-medium text-muted-foreground font-mono">
      {children}
    </kbd>
  )
}

// ============ Progress Bar ============
export function MiniProgress({ value, color, className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cn('h-1.5 w-full rounded-full bg-muted overflow-hidden', className)}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${value}%`, backgroundColor: color || 'var(--brand)' }}
      />
    </div>
  )
}
