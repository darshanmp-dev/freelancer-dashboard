'use client'

/**
 * Invoices view — backed by IndexedDB.
 * CRUD: list, create, update (status changes), delete.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Invoice, Client, InvoiceStatus } from '@/lib/types'
import {
  PageHeader, ColorAvatar, StatusPill, StatCard, EmptyState,
} from '@/components/common'
import { InvoiceForm } from '@/components/common/forms'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Receipt, Plus, Search, DollarSign, Clock, AlertCircle,
  CheckCircle2, FileText, Trash2, Pencil, Send, Download,
} from 'lucide-react'
import { cn, formatCurrency, formatCurrencyDetailed, formatDate, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'
import { useAuth } from '@/lib/auth-store'
import type { NewEntity } from '@/lib/db/repository'

type StatusFilter = 'all' | 'draft' | 'sent' | 'paid' | 'overdue'

export function InvoicesView() {
  const { status } = useDatabase()
  const authUser = useAuth((s) => s.user)
  const { items, loading, create, update, remove } = useCollection<Invoice>(repos.invoices)
  const { items: clients } = useCollection<Client>(repos.clients)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all')
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K, ⌥+I)
  useCreateRequest('invoices', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items
    .filter((i) => statusFilter === 'all' || i.status === statusFilter)
    .filter((i) => i.number.toLowerCase().includes(search.toLowerCase()) || i.clientName.toLowerCase().includes(search.toLowerCase()))

  const totalPaid = items.filter((i) => i.status === 'paid').reduce((s, i) => s + i.amount, 0)
  const totalOutstanding = items.filter((i) => i.status === 'sent' || i.status === 'overdue').reduce((s, i) => s + i.amount, 0)
  const totalOverdue = items.filter((i) => i.status === 'overdue').reduce((s, i) => s + i.amount, 0)

  const selected = items.find((i) => i.id === selectedId)
  const editing = editingId ? items.find((i) => i.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<Invoice>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Invoice updated', { description: payload.number })
    } else {
      await create(payload)
      toast.success('Invoice created', { description: payload.number })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleStatusChange = async (invoice: Invoice, newStatus: InvoiceStatus) => {
    const patch: Partial<Invoice> = { status: newStatus }
    if (newStatus === 'paid' && !invoice.paidDate) {
      patch.paidDate = new Date().toISOString().split('T')[0]
    }
    await update(invoice.id, patch)
    toast.success('Invoice updated', { description: `${invoice.number} → ${newStatus}` })
  }

  const handleDelete = (invoice: Invoice) => {
    confirm({
      title: `Delete ${invoice.number}?`,
      description: 'This will permanently remove the invoice.',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(invoice.id)
        if (selectedId === invoice.id) setSelectedId(null)
        toast.success('Invoice deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle={loading ? 'Loading...' : `${items.length} total`}
        icon={Receipt}
        actions={
          <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">New invoice</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 stagger">
        <StatCard label="Total paid (YTD)" value={formatCurrency(totalPaid)} delta={`${items.filter((i) => i.status === 'paid').length} invoices`} deltaType="up" icon={CheckCircle2} />
        <StatCard label="Outstanding" value={formatCurrency(totalOutstanding)} delta={`${items.filter((i) => i.status === 'sent' || i.status === 'overdue').length} pending`} deltaType="neutral" icon={Clock} />
        <StatCard label="Overdue" value={formatCurrency(totalOverdue)} delta="Needs attention" deltaType="down" icon={AlertCircle} />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoices..." className="pl-9 h-9 bg-card" />
        </div>
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <TabsList className="h-9 bg-card border border-border">
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            <TabsTrigger value="draft" className="text-xs">Draft</TabsTrigger>
            <TabsTrigger value="sent" className="text-xs">Sent</TabsTrigger>
            <TabsTrigger value="paid" className="text-xs">Paid</TabsTrigger>
            <TabsTrigger value="overdue" className="text-xs">Overdue</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-6"><div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-12 rounded bg-muted animate-pulse" />)}</div></Card>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Receipt} title={search ? 'No invoices found' : 'No invoices yet'} description={search ? 'Try a different search.' : 'Create your first invoice.'} action={<Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}><Plus className="size-4" /> New invoice</Button>} />
      ) : (
        <Card className="shadow-soft overflow-hidden">
          <div className="hidden md:grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
            <span>Invoice</span>
            <span>Status</span>
            <span className="text-right">Amount</span>
            <span className="text-right">Due</span>
            <span className="w-16" />
          </div>
          {filtered.map((inv) => (
            <div
              key={inv.id}
              className={cn(
                'px-4 md:px-5 py-3 hover:bg-accent transition-colors group cursor-pointer border-b border-border last:border-0',
                inv.status === 'overdue' && 'bg-red-500/5'
              )}
              onClick={() => setSelectedId(inv.id)}
            >
              {/* Row 1: invoice number + actions */}
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-3 min-w-0">
                  <ColorAvatar initials={inv.clientInitials} color={inv.clientColor} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{inv.number}</div>
                    <div className="text-xs text-muted-foreground truncate">{inv.clientName}</div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                  <button onClick={(e) => { e.stopPropagation(); setEditingId(inv.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3.5" /></button>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(inv) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></button>
                </div>
              </div>
              {/* Row 2: status + amount + due date (space-between on mobile, grid on desktop) */}
              <div className="flex md:grid md:grid-cols-[1fr_auto_auto_auto] items-center justify-between gap-2 md:gap-4 pl-9 md:pl-0">
                <StatusPill status={inv.status} />
                <div className="text-sm font-semibold tabular-nums text-right shrink-0">{formatCurrency(inv.amount)}</div>
                <div className={cn('text-xs text-right tabular-nums shrink-0', inv.status === 'overdue' ? 'text-red-600 font-medium' : 'text-muted-foreground')}>{formatDate(inv.dueDate)}</div>
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Invoice detail modal — portaled to document.body */}
      <EntityDialog
        open={!!selected}
        onOpenChange={(v) => { if (!v) setSelectedId(null) }}
        title={selected?.number ?? ''}
        description={selected ? `${selected.clientName} · ${formatCurrencyDetailed(selected.amount)}` : ''}
        className="max-w-2xl"
      >
        {selected && (
          <>
            <div className="mb-4"><StatusPill status={selected.status} /></div>

            <div className="grid grid-cols-2 gap-6 pb-6 border-b border-border">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-2">From</div>
                <div className="text-sm font-medium">{authUser?.name || 'Your Name'}</div>
                <div className="text-xs text-muted-foreground">{authUser?.role || 'Freelancer'}</div>
                <div className="text-xs text-muted-foreground">{authUser?.email || 'you@example.com'}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-2">Bill to</div>
                <div className="flex items-center gap-2 mb-1">
                  <ColorAvatar initials={selected.clientInitials} color={selected.clientColor} size="xs" />
                  <div className="text-sm font-medium">{selected.clientName}</div>
                </div>
              </div>
            </div>

            <div className="py-6 border-b border-border">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-3">Items</div>
              {selected.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2">
                  <div className="text-sm">{item.description}</div>
                  <div className="text-sm font-medium tabular-nums">{formatCurrencyDetailed(item.amount)}</div>
                </div>
              ))}
              <div className="flex items-center justify-between pt-3 mt-2 border-t border-border">
                <div className="text-sm font-semibold">Total</div>
                <div className="text-lg font-semibold tabular-nums">{formatCurrencyDetailed(selected.amount)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 py-6 border-b border-border">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Issue date</div>
                <div className="text-sm">{formatDate(selected.issueDate)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Due date</div>
                <div className={cn('text-sm', selected.status === 'overdue' && 'text-red-600 font-medium')}>{formatDate(selected.dueDate)} · {relativeDate(selected.dueDate)}</div>
              </div>
            </div>

            <div className="pt-6 flex flex-wrap gap-2">
              {selected.status === 'draft' && (
                <Button size="sm" className="bg-brand text-brand-foreground gap-1.5" onClick={() => handleStatusChange(selected, 'sent')}>
                  <Send className="size-3.5" /> Send invoice
                </Button>
              )}
              {selected.status === 'overdue' && (
                <Button size="sm" className="bg-brand text-brand-foreground gap-1.5" onClick={() => toast.success('Reminder sent', { description: `Sent to ${selected.clientName}` })}>
                  <Send className="size-3.5" /> Send reminder
                </Button>
              )}
              {selected.status === 'sent' && (
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => handleStatusChange(selected, 'paid')}>
                  <CheckCircle2 className="size-3.5" /> Mark as paid
                </Button>
              )}
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => toast.success('Downloading PDF...')}>
                <Download className="size-3.5" /> Download PDF
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setSelectedId(null); setEditingId(selected.id); setFormOpen(true) }}>
                <Pencil className="size-3.5" /> Edit
              </Button>
            </div>
          </>
        )}
      </EntityDialog>

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit invoice' : 'New invoice'}
        description={editing ? 'Update the invoice.' : 'Create a new invoice for a client.'}
      >
        <InvoiceForm
          clients={clients}
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Create invoice'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
