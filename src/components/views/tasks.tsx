'use client'

/**
 * Tasks view — Kanban + list, backed by IndexedDB.
 *
 * CRUD:
 *   - READ   : useCollection(repos.tasks)
 *   - CREATE : TaskForm
 *   - UPDATE : drag-drop moves (status update), TaskForm for full edits
 *   - DELETE : ConfirmDialog
 *
 * Drag-and-drop uses native HTML5 DnD — no extra dependency. Each
 * card is `draggable`; each column is a drop target that calls
 * `update(taskId, { status })`.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Task, Project, TaskStatus } from '@/lib/types'
import {
  PageHeader, ColorDot, StatusPill, EmptyState,
} from '@/components/common'
import { TaskForm } from '@/components/common/forms'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  ListChecks, Plus, Search, Calendar, Clock, GripVertical,
  LayoutGrid, List, Trash2, Pencil,
} from 'lucide-react'
import { cn, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const columns: { id: TaskStatus; label: string; color: string }[] = [
  { id: 'backlog', label: 'Backlog', color: 'bg-zinc-400' },
  { id: 'todo', label: 'To do', color: 'bg-blue-400' },
  { id: 'in-progress', label: 'In progress', color: 'bg-amber-400' },
  { id: 'review', label: 'In review', color: 'bg-violet-400' },
  { id: 'done', label: 'Done', color: 'bg-emerald-400' },
]

export function TasksView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Task>(repos.tasks)
  const { items: projects } = useCollection<Project>(repos.projects)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [view, setView] = React.useState<'board' | 'list'>('board')
  const [draggedId, setDraggedId] = React.useState<string | null>(null)
  const [dragOverCol, setDragOverCol] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K, ⌥+T)
  useCreateRequest('tasks', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()))
  const editing = editingId ? items.find((t) => t.id === editingId) : undefined

  const moveTask = async (taskId: string, newStatus: TaskStatus) => {
    await update(taskId, { status: newStatus })
    const task = items.find((t) => t.id === taskId)
    toast.success('Task moved', { description: `${task?.title} → ${newStatus.replace('-', ' ')}`, duration: 1500 })
  }

  const handleSubmit = async (payload: NewEntity<Task>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Task updated', { description: payload.title })
    } else {
      await create(payload)
      toast.success('Task created', { description: payload.title })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleDelete = (task: Task) => {
    confirm({
      title: 'Delete task?',
      description: `"${task.title}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(task.id)
        toast.success('Task deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle={loading ? 'Loading...' : `${items.filter((t) => t.status !== 'done' && t.status !== 'backlog').length} to do · ${items.filter((t) => t.status === 'done').length} completed`}
        icon={ListChecks}
        actions={
          <>
            <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
              <button onClick={() => setView('board')} className={cn('size-7 flex items-center justify-center rounded-md', view === 'board' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="Board view">
                <LayoutGrid className="size-4" />
              </button>
              <button onClick={() => setView('list')} className={cn('size-7 flex items-center justify-center rounded-md', view === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="List view">
                <List className="size-4" />
              </button>
            </div>
            <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">New task</span>
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..." className="pl-9 h-9 bg-card" />
        </div>
      </div>

      {status !== 'ready' || loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-64 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : view === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3 overflow-x-auto">
          {columns.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col.id)
            return (
              <div
                key={col.id}
                onDragOver={(e) => { e.preventDefault(); setDragOverCol(col.id) }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={() => {
                  setDragOverCol(null)
                  if (draggedId) moveTask(draggedId, col.id)
                  setDraggedId(null)
                }}
                className={cn(
                  'flex flex-col rounded-xl bg-muted/40 border border-border transition-colors min-h-[200px]',
                  dragOverCol === col.id && 'bg-brand/5 border-brand/40'
                )}
              >
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
                  <div className="flex items-center gap-2">
                    <span className={cn('size-2 rounded-full', col.color)} />
                    <span className="text-xs font-semibold uppercase tracking-wide">{col.label}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">({colTasks.length})</span>
                  </div>
                  <button onClick={() => { setEditingId(null); setFormOpen(true) }} className="size-6 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground" aria-label="Add task">
                    <Plus className="size-3.5" />
                  </button>
                </div>

                <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[60vh]">
                  {colTasks.map((task) => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={() => setDraggedId(task.id)}
                      onDragEnd={() => setDraggedId(null)}
                      className={cn(
                        'group p-3 rounded-lg bg-card border border-border shadow-soft hover:shadow-card transition-all cursor-grab active:cursor-grabbing',
                        draggedId === task.id && 'opacity-40 rotate-1'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 min-w-0 text-[10px] text-muted-foreground">
                          <ColorDot color={task.projectColor} />
                          <span className="truncate">{task.projectName}</span>
                        </div>
                        <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditingId(task.id); setFormOpen(true) }} className="size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3" /></button>
                          <button onClick={() => handleDelete(task)} className="size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3" /></button>
                          <span className="text-muted-foreground/60"><GripVertical className="size-3" /></span>
                        </div>
                      </div>

                      <div className="text-sm font-medium leading-snug mb-2">{task.title}</div>

                      <div className="flex items-center justify-between">
                        <StatusPill status={task.priority} />
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                          {task.estimate > 0 && <span className="flex items-center gap-0.5"><Clock className="size-3" />{task.estimate}h</span>}
                          <span className="flex items-center gap-0.5"><Calendar className="size-3" />{relativeDate(task.dueDate)}</span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {colTasks.length === 0 && (
                    <button onClick={() => { setEditingId(null); setFormOpen(true) }} className="w-full p-3 text-xs text-muted-foreground/70 hover:text-muted-foreground hover:bg-card/50 rounded-lg border border-dashed border-border/60 transition-colors">
                      + Add task
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <Card className="shadow-soft overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
            <span>Task</span>
            <span>Priority</span>
            <span className="hidden md:block">Status</span>
            <span className="hidden md:block text-right">Estimate</span>
            <span className="text-right">Due</span>
          </div>
          {filtered.map((task) => (
            <div key={task.id} className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-border last:border-0 hover:bg-accent transition-colors items-center group">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-4 rounded-full border-2 border-muted-foreground/40 hover:border-brand transition-colors shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{task.title}</div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ColorDot color={task.projectColor} />
                    <span className="truncate">{task.projectName}</span>
                  </div>
                </div>
              </div>
              <StatusPill status={task.priority} />
              <div className="hidden md:block"><StatusPill status={task.status} /></div>
              <div className="hidden md:block text-xs text-muted-foreground tabular-nums text-right">{task.estimate}h</div>
              <div className="text-xs text-muted-foreground text-right">{relativeDate(task.dueDate)}</div>
              <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                <button onClick={() => { setEditingId(task.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted"><Pencil className="size-3.5" /></button>
                <button onClick={() => handleDelete(task)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600"><Trash2 className="size-3.5" /></button>
              </div>
            </div>
          ))}
        </Card>
      )}

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit task' : 'New task'}
        description={editing ? 'Update the task details.' : 'Add a new task to a project.'}
      >
        <TaskForm
          projects={projects}
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Create task'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
