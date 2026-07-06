'use client'

/**
 * Contracts view — backed by IndexedDB with full CRUD.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Contract, Client, ContractStatus } from '@/lib/types'
import {
  PageHeader, ColorAvatar, StatusPill, StatCard, EmptyState,
} from '@/components/common'
import { ContractForm } from '@/components/common/forms-extra'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  FileSignature, Plus, Search, DollarSign, Calendar, Clock,
  FileText, Eye, Send, Trash2, Pencil, Download,
} from 'lucide-react'
import { cn, formatCurrency, formatDate, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

type StatusFilter = 'all' | 'draft' | 'sent' | 'active' | 'expired'

const typeColors: Record<string, string> = {
  retainer: 'bg-brand/10 text-brand',
  fixed: 'bg-blue-500/10 text-blue-600',
  hourly: 'bg-emerald-500/10 text-emerald-600',
  nda: 'bg-amber-500/10 text-amber-600',
  msa: 'bg-violet-500/10 text-violet-600',
}

export function ContractsView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Contract>(repos.contracts)
  const { items: clients } = useCollection<Client>(repos.clients)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K)
  useCreateRequest('contracts', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items
    .filter((c) => statusFilter === 'all' || c.status === statusFilter)
    .filter((c) => c.title.toLowerCase().includes(search.toLowerCase()) || c.clientName.toLowerCase().includes(search.toLowerCase()))

  const totalValue = items.filter((c) => c.status === 'active').reduce((s, c) => s + c.value, 0)
  const activeCount = items.filter((c) => c.status === 'active').length
  const pendingSignature = items.filter((c) => c.status === 'sent').length

  const editing = editingId ? items.find((c) => c.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<Contract>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Contract updated', { description: payload.title })
    } else {
      await create(payload)
      toast.success('Contract created', { description: payload.title })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleStatusChange = async (c: Contract, newStatus: ContractStatus) => {
    const patch: Partial<Contract> = { status: newStatus }
    if (newStatus === 'signed' || newStatus === 'active') {
      patch.signedDate = new Date().toISOString().split('T')[0]
    }
    await update(c.id, patch)
    toast.success('Contract updated', { description: `${c.title} → ${newStatus}` })
  }

  const handleDelete = (c: Contract) => {
    confirm({
      title: 'Delete contract?',
      description: `"${c.title}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(c.id)
        toast.success('Contract deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Contracts"
        subtitle={loading ? 'Loading...' : `${items.length} total`}
        icon={FileSignature}
        actions={
          <>
            <Button size="sm" variant="outline" className="h-9 gap-1.5">
              <FileText className="size-4" />
              <span className="hidden sm:inline">Templates</span>
            </Button>
            <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">New contract</span>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 stagger">
        <StatCard label="Active contracts" value={String(activeCount)} delta="Across clients" deltaType="neutral" icon={FileSignature} />
        <StatCard label="Total value" value={formatCurrency(totalValue)} delta="Active contracts" deltaType="up" icon={DollarSign} />
        <StatCard label="Pending signature" value={String(pendingSignature)} delta="Awaiting client" deltaType="neutral" icon={Clock} />
        <StatCard label="Expiring soon" value={String(items.filter((c) => c.status === 'active' && new Date(c.endDate) < new Date(Date.now() + 60 * 86400000)).length)} delta="Within 60 days" deltaType="down" icon={Calendar} />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search contracts..." className="pl-9 h-9 bg-card" />
        </div>
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <TabsList className="h-9 bg-card border border-border">
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            <TabsTrigger value="draft" className="text-xs">Draft</TabsTrigger>
            <TabsTrigger value="sent" className="text-xs">Sent</TabsTrigger>
            <TabsTrigger value="active" className="text-xs">Active</TabsTrigger>
            <TabsTrigger value="expired" className="text-xs">Expired</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-6"><div className="grid sm:grid-cols-2 gap-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-40 rounded-xl bg-muted animate-pulse" />)}</div></Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileSignature}
          title={search ? 'No contracts found' : 'No contracts yet'}
          description={search ? 'Try a different search.' : 'Create your first contract.'}
          action={<Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}><Plus className="size-4" /> New contract</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger">
          {filtered.map((c) => (
            <Card key={c.id} className="p-5 shadow-soft hover:shadow-card hover:-translate-y-px transition-all group">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ColorAvatar initials={c.clientName.split(' ').map((n) => n[0]).join('')} color={c.clientColor} size="md" />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm leading-tight truncate group-hover:text-brand transition-colors">{c.title}</div>
                    <div className="text-xs text-muted-foreground truncate">{c.clientName}</div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <button onClick={() => { setEditingId(c.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3.5" /></button>
                  <button onClick={() => handleDelete(c)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></button>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <span className={cn('text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wide font-medium', typeColors[c.type])}>{c.type}</span>
                {c.value > 0 && <span className="text-xs text-muted-foreground tabular-nums">{formatCurrency(c.value)}</span>}
                <StatusPill status={c.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Start</div>
                  <div className="font-medium">{formatDate(c.startDate)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">End</div>
                  <div className="font-medium">{formatDate(c.endDate)}</div>
                </div>
                {c.signedDate && (
                  <div className="col-span-2">
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Signed</div>
                    <div className="font-medium">{formatDate(c.signedDate)}</div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border">
                {c.status === 'draft' && (
                  <Button size="sm" className="h-7 text-xs bg-brand text-brand-foreground gap-1" onClick={() => handleStatusChange(c, 'sent')}>
                    <Send className="size-3" /> Send
                  </Button>
                )}
                {c.status === 'sent' && (
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => handleStatusChange(c, 'active')}>
                    <Send className="size-3" /> Mark signed
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => toast.success('Downloading PDF...')}>
                  <Download className="size-3" /> PDF
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit contract' : 'New contract'}
        description={editing ? 'Update the contract.' : 'Create a new contract.'}
      >
        <ContractForm
          clients={clients}
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Create contract'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
