'use client'

/**
 * Leads view — Pipeline + List, backed by IndexedDB.
 * CRUD: list, create, update (drag-drop stage changes), delete.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Lead, LeadStage } from '@/lib/types'
import {
  PageHeader, ColorAvatar, StatCard, EmptyState,
} from '@/components/common'
import { LeadForm } from '@/components/common/forms'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Trophy, Plus, Search, Target, TrendingUp, DollarSign,
  Trash2, Pencil, LayoutGrid, List,
} from 'lucide-react'
import { cn, formatCurrency, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const stages: { id: LeadStage; label: string; color: string }[] = [
  { id: 'new', label: 'New', color: 'bg-zinc-400' },
  { id: 'qualified', label: 'Qualified', color: 'bg-blue-400' },
  { id: 'proposal', label: 'Proposal', color: 'bg-violet-400' },
  { id: 'negotiation', label: 'Negotiation', color: 'bg-amber-400' },
  { id: 'won', label: 'Won', color: 'bg-emerald-400' },
  { id: 'lost', label: 'Lost', color: 'bg-red-400' },
]

export function LeadsView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Lead>(repos.leads)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [view, setView] = React.useState<'pipeline' | 'list'>('pipeline')
  const [draggedId, setDraggedId] = React.useState<string | null>(null)
  const [dragOverStage, setDragOverStage] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K, ⌥+L)
  useCreateRequest('leads', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items.filter(
    (l) => l.name.toLowerCase().includes(search.toLowerCase()) || l.company.toLowerCase().includes(search.toLowerCase())
  )

  const editing = editingId ? items.find((l) => l.id === editingId) : undefined

  const totalPipeline = items.filter((l) => !['won', 'lost'].includes(l.stage)).reduce((s, l) => s + l.value, 0)
  const wonValue = items.filter((l) => l.stage === 'won').reduce((s, l) => s + l.value, 0)
  const weightedPipeline = items
    .filter((l) => !['won', 'lost'].includes(l.stage))
    .reduce((s, l) => s + (l.value * l.probability) / 100, 0)

  const moveLead = async (leadId: string, newStage: LeadStage) => {
    await update(leadId, { stage: newStage })
    const lead = items.find((l) => l.id === leadId)
    toast.success('Lead moved', { description: `${lead?.name} → ${newStage}`, duration: 1500 })
  }

  const handleSubmit = async (payload: NewEntity<Lead>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Lead updated', { description: payload.name })
    } else {
      await create(payload)
      toast.success('Lead added', { description: payload.name })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleDelete = (lead: Lead) => {
    confirm({
      title: 'Delete lead?',
      description: `${lead.name} from ${lead.company} will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(lead.id)
        toast.success('Lead deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle={loading ? 'Loading...' : `${items.length} leads`}
        icon={Trophy}
        actions={
          <>
            <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
              <button onClick={() => setView('pipeline')} className={cn('size-7 flex items-center justify-center rounded-md transition-colors', view === 'pipeline' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="Pipeline view">
                <LayoutGrid className="size-4" />
              </button>
              <button onClick={() => setView('list')} className={cn('size-7 flex items-center justify-center rounded-md transition-colors', view === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="List view">
                <List className="size-4" />
              </button>
            </div>
            <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">Add lead</span>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 stagger">
        <StatCard label="Open pipeline" value={formatCurrency(totalPipeline)} delta={`${items.filter((l) => !['won', 'lost'].includes(l.stage)).length} leads`} deltaType="neutral" icon={Target} />
        <StatCard label="Weighted forecast" value={formatCurrency(weightedPipeline)} delta="Based on probability" deltaType="up" icon={TrendingUp} />
        <StatCard label="Won this quarter" value={formatCurrency(wonValue)} delta={`${items.filter((l) => l.stage === 'won').length} deals`} deltaType="up" icon={Trophy} />
        <StatCard label="Avg. deal size" value={formatCurrency(items.length ? totalPipeline / items.length : 0)} delta="Across open leads" deltaType="neutral" icon={DollarSign} />
      </div>

      <div className="flex items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads..." className="pl-9 h-9 bg-card" />
        </div>
      </div>

      {status !== 'ready' || loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-48 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : view === 'pipeline' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 overflow-x-auto">
          {stages.map((stage) => {
            const stageLeads = filtered.filter((l) => l.stage === stage.id)
            const stageValue = stageLeads.reduce((s, l) => s + l.value, 0)
            return (
              <div
                key={stage.id}
                onDragOver={(e) => { e.preventDefault(); setDragOverStage(stage.id) }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={() => {
                  setDragOverStage(null)
                  if (draggedId) moveLead(draggedId, stage.id)
                  setDraggedId(null)
                }}
                className={cn(
                  'flex flex-col rounded-xl bg-muted/40 border border-border min-h-[200px] transition-colors',
                  dragOverStage === stage.id && 'bg-brand/5 border-brand/40'
                )}
              >
                <div className="px-3 py-2.5 border-b border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={cn('size-2 rounded-full', stage.color)} />
                      <span className="text-xs font-semibold uppercase tracking-wide">{stage.label}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">({stageLeads.length})</span>
                    </div>
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-1 tabular-nums">{formatCurrency(stageValue)}</div>
                </div>

                <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[60vh]">
                  {stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={() => setDraggedId(lead.id)}
                      onDragEnd={() => setDraggedId(null)}
                      className={cn(
                        'group p-3 rounded-lg bg-card border border-border shadow-soft hover:shadow-card transition-all cursor-grab active:cursor-grabbing',
                        draggedId === lead.id && 'opacity-40 rotate-1'
                      )}
                    >
                      <div className="flex items-start justify-between gap-1 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ColorAvatar initials={lead.initials} color={lead.color} size="sm" />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{lead.name}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{lead.company}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditingId(lead.id); setFormOpen(true) }} className="size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-muted"><Pencil className="size-3" /></button>
                          <button onClick={() => handleDelete(lead)} className="size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600"><Trash2 className="size-3" /></button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-semibold tabular-nums">{formatCurrency(lead.value)}</span>
                        <span className="text-muted-foreground tabular-nums">{lead.probability}%</span>
                      </div>

                      <div className="h-1 rounded-full bg-muted overflow-hidden mb-2">
                        <div className="h-full rounded-full" style={{ width: `${lead.probability}%`, backgroundColor: lead.color }} />
                      </div>

                      <div className="text-[10px] text-muted-foreground">Next: <span className="text-foreground">{lead.nextStep}</span></div>
                      <div className="text-[10px] text-muted-foreground mt-1">{relativeDate(lead.lastContact)}</div>
                    </div>
                  ))}

                  {stageLeads.length === 0 && (
                    <button onClick={() => { setEditingId(null); setFormOpen(true) }} className="w-full p-3 text-xs text-muted-foreground/70 hover:text-muted-foreground hover:bg-card/50 rounded-lg border border-dashed border-border/60 transition-colors">
                      + Drop here
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <Card className="shadow-soft overflow-hidden">
          <div className="hidden md:grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
            <span>Lead</span>
            <span>Stage</span>
            <span className="text-right">Value</span>
            <span className="hidden md:block text-right">Probability</span>
            <span className="text-right">Next step</span>
          </div>
          {filtered.map((lead, i) => (
            <div key={lead.id} className={cn('px-4 md:px-5 py-3 hover:bg-accent transition-colors group border-b border-border last:border-0', i === filtered.length - 1 && 'last:border-0')}>
              {/* Row 1: name + actions (space-between) */}
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ColorAvatar initials={lead.initials} color={lead.color} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{lead.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{lead.company} · {lead.source}</div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                  <button onClick={() => { setEditingId(lead.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted"><Pencil className="size-3.5" /></button>
                  <button onClick={() => handleDelete(lead)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600"><Trash2 className="size-3.5" /></button>
                </div>
              </div>
              {/* Row 2: stage + value + next step (space-between, desktop: grid) */}
              <div className="flex md:grid md:grid-cols-[1fr_auto_auto_auto] items-center justify-between gap-2 md:gap-4 pl-9 md:pl-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-medium capitalize">{lead.stage}</span>
                  <span className="text-xs text-muted-foreground truncate">{lead.nextStep}</span>
                </div>
                <div className="text-sm font-semibold tabular-nums text-right shrink-0">{formatCurrency(lead.value)}</div>
                <div className="hidden md:flex items-center gap-1.5 shrink-0">
                  <span className="text-xs text-muted-foreground tabular-nums">{lead.probability}%</span>
                  <div className="inline-block w-12 h-1 rounded-full bg-muted overflow-hidden align-middle">
                    <div className="h-full rounded-full" style={{ width: `${lead.probability}%`, backgroundColor: lead.color }} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </Card>
      )}

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit lead' : 'New lead'}
        description={editing ? 'Update the lead details.' : 'Add a new lead to your pipeline.'}
      >
        <LeadForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Add lead'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
