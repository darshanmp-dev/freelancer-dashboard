'use client'

/**
 * Expenses view — backed by IndexedDB.
 * CRUD: list, create, update, delete. Category breakdown + tax summary.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Expense, ExpenseCategory } from '@/lib/types'
import {
  PageHeader, StatCard, EmptyState,
} from '@/components/common'
import { ExpenseForm } from '@/components/common/forms'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Wallet, Plus, Search, Trash2, Pencil, Download, TrendingDown,
  ShoppingCart, Monitor, Plane, Briefcase, Megaphone, Package,
  Building2, Sparkles,
} from 'lucide-react'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const categoryIcons: Record<ExpenseCategory, typeof Wallet> = {
  software: Monitor,
  hardware: Package,
  travel: Plane,
  office: Building2,
  marketing: Megaphone,
  professional: Briefcase,
  other: ShoppingCart,
}

const categoryColors: Record<ExpenseCategory, string> = {
  software: 'text-blue-600 bg-blue-500/10',
  hardware: 'text-violet-600 bg-violet-500/10',
  travel: 'text-amber-600 bg-amber-500/10',
  office: 'text-zinc-600 bg-zinc-500/10',
  marketing: 'text-pink-600 bg-pink-500/10',
  professional: 'text-emerald-600 bg-emerald-500/10',
  other: 'text-zinc-600 bg-zinc-500/10',
}

export function ExpensesView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Expense>(repos.expenses)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K, ⌥+E)
  useCreateRequest('expenses', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items.filter(
    (e) => e.description.toLowerCase().includes(search.toLowerCase()) || e.vendor.toLowerCase().includes(search.toLowerCase())
  )

  const total = items.reduce((s, e) => s + e.amount, 0)
  const deductible = items.filter((e) => e.deductible).reduce((s, e) => s + e.amount, 0)
  const reimbursable = items.filter((e) => e.reimbursable).reduce((s, e) => s + e.amount, 0)

  const byCategory = items.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount
    return acc
  }, {} as Record<string, number>)

  const editing = editingId ? items.find((e) => e.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<Expense>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Expense updated', { description: payload.description })
    } else {
      await create(payload)
      toast.success('Expense logged', { description: payload.description })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleDelete = (expense: Expense) => {
    confirm({
      title: 'Delete expense?',
      description: `"${expense.description}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(expense.id)
        toast.success('Expense deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Expenses"
        subtitle={loading ? 'Loading...' : `${items.length} entries`}
        icon={Wallet}
        actions={
          <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">Add expense</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 stagger">
        <StatCard label="This month" value={formatCurrency(total)} delta={`${items.length} expenses`} deltaType="neutral" icon={Wallet} />
        <StatCard label="Deductible" value={formatCurrency(deductible)} delta="Tax-deductible" deltaType="up" icon={TrendingDown} />
        <StatCard label="Reimbursable" value={formatCurrency(reimbursable)} delta="From client work" deltaType="neutral" icon={Sparkles} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
        <div>
          <div className="relative max-w-sm mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search expenses..." className="pl-9 h-9 bg-card" />
          </div>

          {status !== 'ready' || loading ? (
            <Card className="shadow-soft p-4"><div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-12 rounded bg-muted animate-pulse" />)}</div></Card>
          ) : filtered.length === 0 ? (
            <EmptyState icon={Wallet} title={search ? 'No expenses found' : 'No expenses yet'} description={search ? 'Try a different search.' : 'Log your first business expense.'} action={<Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}><Plus className="size-4" /> Add expense</Button>} />
          ) : (
            <Card className="shadow-soft overflow-hidden">
              {filtered.map((exp, i) => {
                const Icon = categoryIcons[exp.category]
                const colorClass = categoryColors[exp.category]
                return (
                  <div key={exp.id} className={cn('px-4 py-3 hover:bg-accent transition-colors group border-b border-border last:border-0')}>
                    {/* Row 1: description + actions */}
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={cn('size-8 rounded-lg flex items-center justify-center shrink-0', colorClass)}><Icon className="size-4" /></div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{exp.description}</div>
                          <div className="text-xs text-muted-foreground truncate">{exp.vendor} · <span className="capitalize">{exp.category}</span></div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => { setEditingId(exp.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3.5" /></button>
                        <button onClick={() => handleDelete(exp)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></button>
                      </div>
                    </div>
                    {/* Row 2: tags + amount + date */}
                    <div className="flex items-center justify-between gap-2 pl-10">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {exp.deductible && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 shrink-0">Deductible</span>}
                        {exp.reimbursable && <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 shrink-0">Reimbursable</span>}
                        <span className="text-xs text-muted-foreground tabular-nums">{formatDate(exp.date)}</span>
                      </div>
                      <div className="text-sm font-semibold tabular-nums shrink-0">{formatCurrency(exp.amount)}</div>
                    </div>
                  </div>
                )
              })}
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-5 shadow-soft">
            <h3 className="text-sm font-medium mb-4">By category</h3>
            <div className="space-y-3">
              {Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([cat, amount]) => {
                const Icon = categoryIcons[cat as ExpenseCategory]
                const colorClass = categoryColors[cat as ExpenseCategory]
                const pct = (amount / total) * 100
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="flex items-center gap-1.5 capitalize">
                        <span className={cn('size-5 rounded flex items-center justify-center', colorClass)}><Icon className="size-3" /></span>
                        {cat}
                      </span>
                      <span className="font-medium tabular-nums">{formatCurrency(amount)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-foreground/70 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          <Card className="p-5 shadow-soft">
            <h3 className="text-sm font-medium mb-3">Tax summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total deductible</span>
                <span className="font-semibold tabular-nums">{formatCurrency(deductible)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Est. tax savings</span>
                <span className="font-semibold tabular-nums text-emerald-600">{formatCurrency(deductible * 0.28)}</span>
              </div>
            </div>
            <Button size="sm" variant="outline" className="w-full mt-4 gap-1.5" onClick={() => toast.success('Exporting...', { description: 'Q2 expense report' })}>
              <Download className="size-3.5" /> Export Q2 report
            </Button>
          </Card>
        </div>
      </div>

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit expense' : 'New expense'}
        description={editing ? 'Update the expense.' : 'Log a new business expense.'}
      >
        <ExpenseForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Add expense'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
