'use client'

/**
 * Goals view — backed by IndexedDB with full CRUD + progress updates.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Goal } from '@/lib/types'
import {
  PageHeader,
} from '@/components/common'
import { GoalForm } from '@/components/common/forms-extra'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Target, Plus, TrendingUp, Calendar, MoreHorizontal, Minus,
  DollarSign, Clock, Users, FolderKanban, Sparkles, Trophy, Trash2, Pencil,
} from 'lucide-react'
import { cn, formatCurrency, percent, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const typeIcons = {
  revenue: DollarSign,
  hours: Clock,
  clients: Users,
  projects: FolderKanban,
  personal: Sparkles,
}

export function GoalsView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Goal>(repos.goals)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K)
  useCreateRequest('goals', () => { setEditingId(null); setFormOpen(true) })

  const editing = editingId ? items.find((g) => g.id === editingId) : undefined

  const monthly = items.filter((g) => g.period === 'monthly')
  const quarterly = items.filter((g) => g.period === 'quarterly')
  const yearly = items.filter((g) => g.period === 'yearly')

  const handleSubmit = async (payload: NewEntity<Goal>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Goal updated', { description: payload.title })
    } else {
      await create(payload)
      toast.success('Goal created', { description: payload.title })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleDelete = (g: Goal) => {
    confirm({
      title: 'Delete goal?',
      description: `"${g.title}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(g.id)
        toast.success('Goal deleted')
      },
    })
  }

  const adjustProgress = async (g: Goal, delta: number) => {
    const next = Math.max(0, g.current + delta)
    await update(g.id, { current: next })
  }

  return (
    <div>
      <PageHeader
        title="Goals"
        subtitle={loading ? 'Loading...' : `${items.length} goals`}
        icon={Target}
        actions={
          <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">New goal</span>
          </Button>
        }
      />

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-6"><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1, 2, 3].map((i) => <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />)}</div></Card>
      ) : (
        <>
          {/* Monthly */}
          {monthly.length > 0 && (
            <section className="mb-6">
              <h2 className="text-base font-semibold mb-3">Monthly goals</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
                {monthly.map((g) => (
                  <GoalCard
                    key={g.id}
                    goal={g}
                    onEdit={() => { setEditingId(g.id); setFormOpen(true) }}
                    onDelete={() => handleDelete(g)}
                    onAdjust={(delta) => adjustProgress(g, delta)}
                  />
                ))}
              </div>
            </section>
          )}

          {quarterly.length > 0 && (
            <section className="mb-6">
              <h2 className="text-base font-semibold mb-3">Quarterly goals</h2>
              <div className="grid sm:grid-cols-2 gap-4 stagger">
                {quarterly.map((g) => (
                  <GoalCard
                    key={g.id}
                    goal={g}
                    onEdit={() => { setEditingId(g.id); setFormOpen(true) }}
                    onDelete={() => handleDelete(g)}
                    onAdjust={(delta) => adjustProgress(g, delta)}
                  />
                ))}
              </div>
            </section>
          )}

          {yearly.length > 0 && (
            <section className="mb-6">
              <h2 className="text-base font-semibold mb-3">Yearly goals</h2>
              <div className="grid sm:grid-cols-2 gap-4 stagger">
                {yearly.map((g) => (
                  <GoalCard
                    key={g.id}
                    goal={g}
                    onEdit={() => { setEditingId(g.id); setFormOpen(true) }}
                    onDelete={() => handleDelete(g)}
                    onAdjust={(delta) => adjustProgress(g, delta)}
                  />
                ))}
              </div>
            </section>
          )}

          {items.length === 0 && (
            <Card className="p-12 text-center border-dashed">
              <Target className="size-8 mx-auto text-muted-foreground mb-3" />
              <h3 className="text-base font-medium">No goals yet</h3>
              <p className="text-sm text-muted-foreground mt-1">Set your first goal to start tracking progress.</p>
              <Button size="sm" className="mt-4 bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
                <Plus className="size-4" /> New goal
              </Button>
            </Card>
          )}
        </>
      )}

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit goal' : 'New goal'}
        description={editing ? 'Update the goal details.' : 'Set a new target to track.'}
      >
        <GoalForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Create goal'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}

function GoalCard({
  goal, onEdit, onDelete, onAdjust,
}: {
  goal: Goal
  onEdit: () => void
  onDelete: () => void
  onAdjust: (delta: number) => void
}) {
  const Icon = typeIcons[goal.type]
  const pct = percent(goal.current, goal.target)
  const onTrack = pct >= 80
  const formatVal = (v: number) => (goal.unit === '$' ? formatCurrency(v) : `${v}${goal.unit}`)

  return (
    <Card className="p-5 shadow-soft hover:shadow-card transition-all group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${goal.color}15`, color: goal.color }}>
            <Icon className="size-5" />
          </div>
          <div>
            <div className="font-semibold text-sm">{goal.title}</div>
            <div className="text-xs text-muted-foreground capitalize">{goal.period} · due {relativeDate(goal.deadline)}</div>
          </div>
        </div>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3.5" /></button>
          <button onClick={onDelete} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></button>
        </div>
      </div>

      <div className="flex items-baseline justify-between mb-2">
        <span className="text-xl font-semibold tabular-nums">{formatVal(goal.current)}</span>
        <span className="text-sm text-muted-foreground tabular-nums">/ {formatVal(goal.target)}</span>
      </div>

      <Progress value={pct} className="h-2 mb-2" />

      <div className="flex items-center justify-between text-xs">
        <span className={cn('font-medium', onTrack ? 'text-emerald-600' : 'text-amber-600')}>
          {onTrack ? 'On track' : 'Behind'} · {pct}%
        </span>
        <div className="flex items-center gap-1">
          <button onClick={() => onAdjust(-Math.max(1, Math.round(goal.target * 0.05)))} className="size-6 rounded hover:bg-muted flex items-center justify-center text-muted-foreground" aria-label="Decrease progress">
            <Minus className="size-3" />
          </button>
          <button onClick={() => onAdjust(Math.max(1, Math.round(goal.target * 0.05)))} className="size-6 rounded hover:bg-muted flex items-center justify-center text-muted-foreground" aria-label="Increase progress">
            <Plus className="size-3" />
          </button>
        </div>
      </div>
    </Card>
  )
}
