'use client'

/**
 * Payments view — backed by IndexedDB with full CRUD.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Payment, PaymentStatus } from '@/lib/types'
import {
  PageHeader, StatCard, StatusPill, EmptyState,
} from '@/components/common'
import { PaymentForm } from '@/components/common/forms-extra'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  CreditCard, Plus, Search, DollarSign, TrendingUp, Clock,
  Building, Wallet, ArrowDownRight, Trash2, Pencil,
} from 'lucide-react'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const methodIcons = {
  bank: Building, card: CreditCard, paypal: Wallet, stripe: CreditCard, wise: Wallet,
}
const methodColors = {
  bank: 'text-blue-600 bg-blue-500/10',
  card: 'text-violet-600 bg-violet-500/10',
  paypal: 'text-blue-600 bg-blue-500/10',
  stripe: 'text-violet-600 bg-violet-500/10',
  wise: 'text-emerald-600 bg-emerald-500/10',
}

export function PaymentsView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Payment>(repos.payments)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [filter, setFilter] = React.useState<'all' | 'completed' | 'pending' | 'failed'>('all')
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K)
  useCreateRequest('payments', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items
    .filter((p) => filter === 'all' || p.status === filter)
    .filter((p) => p.invoiceNumber.toLowerCase().includes(search.toLowerCase()) || p.clientName.toLowerCase().includes(search.toLowerCase()))

  const totalReceived = items.filter((p) => p.status === 'completed').reduce((s, p) => s + p.amount, 0)
  const totalFees = items.filter((p) => p.status === 'completed').reduce((s, p) => s + p.fee, 0)
  const pending = items.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0)

  const editing = editingId ? items.find((p) => p.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<Payment>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Payment updated')
    } else {
      await create(payload)
      toast.success('Payment recorded')
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleStatusChange = async (p: Payment, newStatus: PaymentStatus) => {
    await update(p.id, { status: newStatus })
    toast.success('Payment status updated', { description: `${p.invoiceNumber} → ${newStatus}` })
  }

  const handleDelete = (p: Payment) => {
    confirm({
      title: 'Delete payment?',
      description: `Payment for ${p.clientName} (${formatCurrency(p.amount)}) will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(p.id)
        toast.success('Payment deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle={loading ? 'Loading...' : `${items.length} payments`}
        icon={CreditCard}
        actions={
          <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">Record payment</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 stagger">
        <StatCard label="Total received" value={formatCurrency(totalReceived)} delta={`${items.filter((p) => p.status === 'completed').length} payments`} deltaType="up" icon={ArrowDownRight} />
        <StatCard label="Pending" value={formatCurrency(pending)} delta={`${items.filter((p) => p.status === 'pending').length} pending`} deltaType="neutral" icon={Clock} />
        <StatCard label="Processing fees" value={formatCurrency(totalFees)} delta="Cost of doing business" deltaType="down" icon={TrendingUp} />
        <StatCard label="Available balance" value={formatCurrency(Math.max(0, totalReceived - totalFees))} delta="Ready to withdraw" deltaType="up" icon={Wallet} />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search payments..." className="pl-9 h-9 bg-card" />
        </div>
        <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'completed', label: 'Completed' },
            { id: 'pending', label: 'Pending' },
            { id: 'failed', label: 'Failed' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id as typeof filter)}
              className={cn('px-3 h-7 text-xs rounded-md transition-colors', filter === t.id ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-4"><div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-12 rounded bg-muted animate-pulse" />)}</div></Card>
      ) : filtered.length === 0 ? (
        <EmptyState icon={CreditCard} title={search ? 'No payments found' : 'No payments yet'} description={search ? 'Try a different search.' : 'Record your first payment.'} action={<Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}><Plus className="size-4" /> Record payment</Button>} />
      ) : (
        <Card className="shadow-soft overflow-hidden">
          <div className="hidden md:grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
            <span>Payment</span>
            <span className="hidden md:block">Method</span>
            <span>Status</span>
            <span className="text-right">Amount</span>
            <span className="text-right">Date</span>
          </div>
          {filtered.map((p, i) => {
            const Icon = methodIcons[p.method]
            const colorClass = methodColors[p.method]
            return (
              <div key={p.id} className={cn('px-4 md:px-5 py-3 hover:bg-accent transition-colors group border-b border-border last:border-0', i === filtered.length - 1 && 'last:border-0')}>
                {/* Row 1: client + actions */}
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={cn('size-9 rounded-lg flex items-center justify-center shrink-0', colorClass)}><Icon className="size-4" /></div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{p.clientName}</div>
                      <div className="text-xs text-muted-foreground truncate">{p.invoiceNumber}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                    <button onClick={() => { setEditingId(p.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3.5" /></button>
                    <button onClick={() => handleDelete(p)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
                {/* Row 2: status + amount + date */}
                <div className="flex md:grid md:grid-cols-[1fr_auto_auto_auto] items-center justify-between gap-2 md:gap-4 pl-12 md:pl-0">
                  <button onClick={() => handleStatusChange(p, p.status === 'completed' ? 'pending' : 'completed')} title="Toggle status" className="shrink-0">
                    <StatusPill status={p.status} />
                  </button>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold tabular-nums">{formatCurrency(p.amount)}</div>
                    {p.fee > 0 && <div className="text-[10px] text-muted-foreground tabular-nums">-{formatCurrency(p.fee)} fee</div>}
                  </div>
                  <div className="text-xs text-muted-foreground text-right tabular-nums shrink-0">{formatDate(p.date)}</div>
                </div>
              </div>
            )
          })}
        </Card>
      )}

      <Card className="p-5 shadow-soft mt-6">
        <h3 className="text-sm font-medium mb-4">Connected accounts</h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { name: 'Stripe', desc: 'Card payments', color: 'text-violet-600 bg-violet-500/10' },
            { name: 'Wise', desc: 'International', color: 'text-emerald-600 bg-emerald-500/10' },
            { name: 'Bank (ACH)', desc: 'US bank transfers', color: 'text-blue-600 bg-blue-500/10' },
          ].map((acc) => (
            <div key={acc.name} className="flex items-center gap-3 p-3 rounded-lg border border-border">
              <div className={cn('size-9 rounded-lg flex items-center justify-center', acc.color)}><CreditCard className="size-4" /></div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{acc.name}</div>
                <div className="text-xs text-muted-foreground">{acc.desc}</div>
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600">Connected</span>
            </div>
          ))}
        </div>
      </Card>

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit payment' : 'Record payment'}
        description={editing ? 'Update the payment details.' : 'Record a new payment received.'}
      >
        <PaymentForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Record payment'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
