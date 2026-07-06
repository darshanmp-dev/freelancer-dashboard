'use client'

/**
 * Projects view — backed by IndexedDB.
 * CRUD: list, create, update, delete. Status filter tabs + grid/list.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Project, Client, Task } from '@/lib/types'
import {
  PageHeader, StatusPill, EmptyState, MiniProgress,
} from '@/components/common'
import { ProjectForm } from '@/components/common/forms'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  FolderKanban, Plus, Search, LayoutGrid, List, Trash2, Pencil,
} from 'lucide-react'
import { cn, formatCurrency, relativeDate, formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

type StatusFilter = 'all' | 'active' | 'planning' | 'on-hold' | 'completed'

export function ProjectsView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Project>(repos.projects)
  const { items: clients } = useCollection<Client>(repos.clients)
  const { items: tasks } = useCollection<Task>(repos.tasks)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all')
  const [view, setView] = React.useState<'grid' | 'list'>('grid')
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K, ⌥+P)
  useCreateRequest('projects', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.clientName.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const editing = editingId ? items.find((p) => p.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<Project>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Project updated', { description: payload.name })
    } else {
      await create(payload)
      toast.success('Project created', { description: payload.name })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleDelete = (project: Project) => {
    confirm({
      title: `Delete ${project.name}?`,
      description: 'This will permanently remove the project. Tasks and invoices will keep their data but lose the link.',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(project.id)
        toast.success('Project deleted', { description: project.name })
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={loading ? 'Loading...' : `${items.filter((p) => p.status === 'active').length} active · ${items.length} total`}
        icon={FolderKanban}
        actions={
          <>
            <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
              <button onClick={() => setView('grid')} className={cn('size-7 flex items-center justify-center rounded-md', view === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="Grid view">
                <LayoutGrid className="size-4" />
              </button>
              <button onClick={() => setView('list')} className={cn('size-7 flex items-center justify-center rounded-md', view === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="List view">
                <List className="size-4" />
              </button>
            </div>
            <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">New project</span>
            </Button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects..." className="pl-9 h-9 bg-card" />
        </div>
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <TabsList className="h-9 bg-card border border-border">
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            <TabsTrigger value="active" className="text-xs">Active</TabsTrigger>
            <TabsTrigger value="planning" className="text-xs">Planning</TabsTrigger>
            <TabsTrigger value="on-hold" className="text-xs">On hold</TabsTrigger>
            <TabsTrigger value="completed" className="text-xs">Completed</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-48 rounded-xl bg-muted animate-pulse" />)}
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={search ? 'No projects found' : 'No projects yet'}
          description={search ? 'Try a different search or filter.' : 'Create your first project to start tracking work.'}
          action={<Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}><Plus className="size-4" /> New project</Button>}
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
          {filtered.map((project) => {
            const projectTasks = tasks.filter((t) => t.projectId === project.id)
            return (
              <Card key={project.id} className="p-5 shadow-soft hover:shadow-card hover:-translate-y-px transition-all group">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-1 h-10 rounded-full shrink-0" style={{ backgroundColor: project.color }} />
                    <div className="min-w-0">
                      <div className="font-semibold text-base leading-tight truncate group-hover:text-brand transition-colors">{project.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{project.clientName}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button onClick={() => { setEditingId(project.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3.5" /></button>
                    <button onClick={() => handleDelete(project)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></button>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2 mb-4 min-h-[2rem]">{project.description}</p>

                <div className="mb-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium tabular-nums">{project.progress}%</span>
                  </div>
                  <MiniProgress value={project.progress} color={project.color} />
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-1">
                    <span>{project.tasksDone} of {project.tasksTotal} tasks</span>
                    <span>Due {relativeDate(project.dueDate)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Budget</div>
                    <div className="text-xs font-semibold tabular-nums">{formatCurrency(project.budget)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Spent</div>
                    <div className="text-xs font-semibold tabular-nums">{formatCurrency(project.spent)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Tasks</div>
                    <div className="text-xs font-semibold tabular-nums">{projectTasks.length}</div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="shadow-soft overflow-hidden">
          <div className="hidden md:grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
            <span>Project</span>
            <span>Status</span>
            <span className="text-right">Progress</span>
            <span className="text-right hidden md:block">Budget</span>
            <span className="text-right">Due</span>
          </div>
          {filtered.map((p) => (
            <div key={p.id} className="px-4 md:px-5 py-3 border-b border-border last:border-0 hover:bg-accent transition-colors group">
              {/* Row 1: name + actions */}
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-1 h-8 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{p.clientName}</div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                  <button onClick={() => { setEditingId(p.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted"><Pencil className="size-3.5" /></button>
                  <button onClick={() => handleDelete(p)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600"><Trash2 className="size-3.5" /></button>
                </div>
              </div>
              {/* Row 2: status + progress + budget + due */}
              <div className="flex md:grid md:grid-cols-[1fr_auto_auto_auto] items-center justify-between gap-2 md:gap-4 pl-4 md:pl-0">
                <div className="flex items-center gap-2 min-w-0">
                  <StatusPill status={p.status} />
                  <div className="flex items-center gap-1.5">
                    <div className="w-12 md:w-16"><MiniProgress value={p.progress} color={p.color} /></div>
                    <span className="text-xs font-medium tabular-nums">{p.progress}%</span>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground tabular-nums shrink-0">{formatDate(p.dueDate)}</div>
              </div>
            </div>
          ))}
        </Card>
      )}

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit project' : 'New project'}
        description={editing ? 'Update the project details.' : 'Add a new project to track work.'}
      >
        <ProjectForm
          clients={clients}
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Create project'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
