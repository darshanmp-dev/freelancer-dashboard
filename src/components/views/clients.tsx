'use client'

/**
 * Clients view — fully wired to IndexedDB.
 *
 * CRUD coverage:
 *   - READ   : useCollection(repos.clients)
 *   - CREATE : ClientForm in EntityDialog
 *   - UPDATE : ClientForm pre-populated
 *   - DELETE : ConfirmDialog → repo.remove
 *
 * SOLID:
 *   - The view depends on `Repository<Client>` (abstraction) via the
 *     `repos.clients` accessor, never on `ClientRepository` directly.
 *   - Form + dialog + table are independent components — the view
 *     orchestrates them but doesn't own their internals.
 */

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Client, Project, Invoice } from '@/lib/types'
import {
  PageHeader, ColorAvatar, StatusPill, EmptyState,
} from '@/components/common'
import { ClientForm } from '@/components/common/forms'
import { EntityDialog } from '@/components/common/entity-dialog'
import { SideDrawer, DrawerCloseButton } from '@/components/common/side-drawer'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Users, Plus, Search, MoreHorizontal, LayoutGrid, List,
  Trash2, Pencil,
} from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

export function ClientsView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Client>(repos.clients)
  const { items: projects } = useCollection<Project>(repos.projects)
  const { items: invoices } = useCollection<Invoice>(repos.invoices)

  const [search, setSearch] = React.useState('')
  const [view, setView] = React.useState<'grid' | 'list'>('grid')
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const { confirm, dialog: confirmDialog } = useConfirm()

  // React to global "quick action" signals (topbar New menu, ⌘K, ⌥+C)
  useCreateRequest('clients', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.company.toLowerCase().includes(search.toLowerCase())
  )

  const editing = editingId ? items.find((c) => c.id === editingId) : undefined
  const selected = selectedId ? items.find((c) => c.id === selectedId) : undefined

  const handleCreate = async (payload: NewEntity<Client>) => {
    await create(payload)
    setFormOpen(false)
    toast.success('Client created', { description: payload.name })
  }

  const handleUpdate = async (payload: NewEntity<Client>) => {
    if (!editingId) return
    await update(editingId, payload)
    setFormOpen(false)
    setEditingId(null)
    toast.success('Client updated', { description: payload.name })
  }

  const handleDelete = (client: Client) => {
    confirm({
      title: `Delete ${client.name}?`,
      description: 'This will permanently remove the client record. Their projects and invoices will remain.',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(client.id)
        if (selectedId === client.id) setSelectedId(null)
        toast.success('Client deleted', { description: client.name })
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle={loading ? 'Loading...' : `${items.length} total · ${items.filter((c) => c.status === 'active').length} active`}
        icon={Users}
        actions={
          <>
            <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
              <button onClick={() => setView('grid')} className={cn('size-7 flex items-center justify-center rounded-md transition-colors', view === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="Grid view">
                <LayoutGrid className="size-4" />
              </button>
              <button onClick={() => setView('list')} className={cn('size-7 flex items-center justify-center rounded-md transition-colors', view === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="List view">
                <List className="size-4" />
              </button>
            </div>
            <Button
              size="sm"
              className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground"
              onClick={() => { setEditingId(null); setFormOpen(true) }}
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Add client</span>
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clients..." className="pl-9 h-9 bg-card" />
        </div>
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search ? 'No clients found' : 'No clients yet'}
          description={search ? 'Try a different search.' : 'Add your first client to start tracking projects and invoices.'}
          action={
            <Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
              <Plus className="size-4" /> Add client
            </Button>
          }
        />
      ) : view === 'grid' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
          {filtered.map((client) => {
            const clientProjects = projects.filter((p) => p.clientId === client.id)
            return (
              <Card
                key={client.id}
                className="p-5 shadow-soft hover:shadow-card hover:-translate-y-px transition-all cursor-pointer group relative"
                onClick={() => setSelectedId(client.id)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <ColorAvatar initials={client.initials} color={client.avatarColor} size="lg" />
                    <div className="min-w-0">
                      <div className="font-semibold text-base truncate group-hover:text-brand transition-colors">{client.name}</div>
                      <div className="text-sm text-muted-foreground truncate">{client.company}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditingId(client.id); setFormOpen(true) }}
                      className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted"
                      aria-label={`Edit ${client.name}`}
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(client) }}
                      className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600"
                      aria-label={`Delete ${client.name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-4">
                  <StatusPill status={client.status} />
                  <div className="flex flex-wrap gap-1">
                    {client.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{tag}</span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-border">
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Total billed</div>
                    <div className="text-sm font-semibold tabular-nums">{formatCurrency(client.totalBilled)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Outstanding</div>
                    <div className={cn('text-sm font-semibold tabular-nums', client.outstanding > 0 && 'text-amber-600')}>{formatCurrency(client.outstanding)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Projects</div>
                    <div className="text-sm font-semibold tabular-nums">{clientProjects.length}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Location</div>
                    <div className="text-sm font-medium truncate">{client.location.split(',')[0]}</div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="shadow-soft overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
            <span>Client</span>
            <span className="hidden md:block">Status</span>
            <span className="text-right">Total billed</span>
            <span className="text-right">Outstanding</span>
            <span className="w-16" />
          </div>
          {filtered.map((client) => (
            <div
              key={client.id}
              className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-border last:border-0 hover:bg-accent transition-colors items-center group cursor-pointer"
              onClick={() => setSelectedId(client.id)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <ColorAvatar initials={client.initials} color={client.avatarColor} size="sm" />
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{client.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{client.company}</div>
                </div>
              </div>
              <div className="hidden md:block"><StatusPill status={client.status} /></div>
              <div className="text-sm font-medium tabular-nums text-right">{formatCurrency(client.totalBilled)}</div>
              <div className={cn('text-sm font-medium tabular-nums text-right', client.outstanding > 0 && 'text-amber-600')}>{formatCurrency(client.outstanding)}</div>
              <div className="flex items-center gap-0.5 w-16 justify-end opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => { e.stopPropagation(); setEditingId(client.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label={`Edit ${client.name}`}>
                  <Pencil className="size-3.5" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); handleDelete(client) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label={`Delete ${client.name}`}>
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Detail drawer — portaled to document.body so it overlays the full viewport */}
      <SideDrawer open={!!selected} onOpenChange={(v) => { if (!v) setSelectedId(null) }}>
        {selected && (
          <ClientDetail
            client={selected}
            clientProjects={projects.filter((p) => p.clientId === selected.id)}
            clientInvoices={invoices.filter((i) => i.clientId === selected.id)}
            onClose={() => setSelectedId(null)}
            onEdit={() => { setEditingId(selected.id); setFormOpen(true); setSelectedId(null) }}
            onDelete={() => handleDelete(selected)}
          />
        )}
      </SideDrawer>

      {/* Create / Edit dialog */}
      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit client' : 'New client'}
        description={editing ? 'Update the client details below.' : 'Add a new client to your workspace.'}
      >
        <ClientForm
          initial={editing}
          onSubmit={editing ? handleUpdate : handleCreate}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Create client'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}

function ClientDetail({
  client, clientProjects, clientInvoices, onClose, onEdit, onDelete,
}: {
  client: Client
  clientProjects: Project[]
  clientInvoices: Invoice[]
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div>
      <div className="p-6 border-b border-border sticky top-0 bg-card z-10">
        <div className="flex items-start justify-between mb-4">
          <ColorAvatar initials={client.initials} color={client.avatarColor} size="xl" />
          <DrawerCloseButton onClose={onClose} />
        </div>
        <h2 className="text-xl font-semibold">{client.name}</h2>
        <p className="text-sm text-muted-foreground">{client.company}</p>
        <div className="mt-3 flex items-center gap-2">
          <StatusPill status={client.status} />
          {client.tags.map((tag) => (
            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{tag}</span>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div>
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-3">Contact</h3>
          <div className="space-y-2">
            <a href={`mailto:${client.email}`} className="flex items-center gap-3 text-sm hover:text-brand transition-colors">
              <span>✉</span>{client.email}
            </a>
            {client.phone && <div className="flex items-center gap-3 text-sm"><span>☎</span>{client.phone}</div>}
            <div className="flex items-center gap-3 text-sm"><span>⌖</span>{client.location}</div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-3">Summary</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border p-3">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Total billed</div>
              <div className="text-lg font-semibold tabular-nums">{formatCurrency(client.totalBilled)}</div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Projects</div>
              <div className="text-lg font-semibold tabular-nums">{clientProjects.length}</div>
            </div>
          </div>
        </div>

        {client.note && (
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-3">Note</h3>
            <p className="text-sm text-pretty rounded-lg bg-muted/50 p-3">{client.note}</p>
          </div>
        )}

        {clientProjects.length > 0 && (
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-3">Projects</h3>
            <div className="space-y-2">
              {clientProjects.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-accent transition-colors">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                    <span className="text-sm truncate">{p.name}</span>
                  </div>
                  <StatusPill status={p.status} />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-border flex gap-2">
          <Button size="sm" variant="outline" className="flex-1" onClick={onEdit}>Edit</Button>
          <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-500/10" onClick={onDelete}>Delete</Button>
        </div>
      </div>
    </div>
  )
}
