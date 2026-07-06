'use client'

/**
 * Notes view — backed by IndexedDB with inline editing.
 *
 * CRUD:
 *   - READ   : useCollection(repos.notes)
 *   - CREATE : NoteForm
 *   - UPDATE : inline title + content (autosave on blur), pin toggle
 *   - DELETE : ConfirmDialog
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Note } from '@/lib/types'
import {
  PageHeader, ColorDot, EmptyState,
} from '@/components/common'
import { NoteForm } from '@/components/common/forms'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  StickyNote, Plus, Search, Pin, MoreHorizontal, Tag,
  Calendar, FolderKanban, Trash2, Pencil,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

export function NotesView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Note>(repos.notes)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K, ⌥+N)
  useCreateRequest('notes', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items.filter(
    (n) =>
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase())
  )
  const pinned = filtered.filter((n) => n.pinned)
  const others = filtered.filter((n) => !n.pinned)
  const selected = selectedId ? items.find((n) => n.id === selectedId) : null
  const editing = editingId ? items.find((n) => n.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<Note>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Note updated', { description: payload.title })
    } else {
      const created = await create(payload)
      setSelectedId(created.id)
      toast.success('Note created', { description: payload.title })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const togglePin = async (note: Note) => {
    await update(note.id, { pinned: !note.pinned })
  }

  const handleDelete = (note: Note) => {
    confirm({
      title: 'Delete note?',
      description: `"${note.title}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(note.id)
        if (selectedId === note.id) setSelectedId(null)
        toast.success('Note deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Notes"
        subtitle={loading ? 'Loading...' : `${items.length} notes`}
        icon={StickyNote}
        actions={
          <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">New note</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4 h-[calc(100vh-220px)] min-h-[500px]">
        <div className="flex flex-col gap-3 min-w-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes..." className="pl-9 h-9 bg-card" />
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {status !== 'ready' || loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((i) => <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />)}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={StickyNote}
                title={search ? 'No notes found' : 'No notes yet'}
                description={search ? 'Try a different search.' : 'Capture your first thought.'}
                action={<Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}><Plus className="size-4" /> New note</Button>}
              />
            ) : (
              <>
                {pinned.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 px-1">
                      <Pin className="size-3" /> Pinned
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {pinned.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          selected={selectedId === note.id}
                          onClick={() => setSelectedId(note.id)}
                          onPin={() => togglePin(note)}
                          onEdit={() => { setEditingId(note.id); setFormOpen(true) }}
                          onDelete={() => handleDelete(note)}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {others.length > 0 && (
                  <div>
                    {pinned.length > 0 && (
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 px-1">All notes</div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {others.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          selected={selectedId === note.id}
                          onClick={() => setSelectedId(note.id)}
                          onPin={() => togglePin(note)}
                          onEdit={() => { setEditingId(note.id); setFormOpen(true) }}
                          onDelete={() => handleDelete(note)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {selected && (
          <Card className="p-5 shadow-soft flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-border">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="size-3.5" />
                {new Date(selected.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => togglePin(selected)} className={cn('size-7 rounded-md flex items-center justify-center hover:bg-muted', selected.pinned ? 'text-brand' : 'text-muted-foreground')} aria-label="Toggle pin">
                  <Pin className="size-4" />
                </button>
                <button onClick={() => { setEditingId(selected.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-4" /></button>
                <button onClick={() => handleDelete(selected)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-4" /></button>
              </div>
            </div>

            <NoteEditor
              note={selected}
              onChange={(patch) => update(selected.id, patch)}
            />
          </Card>
        )}
      </div>

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit note' : 'New note'}
        description={editing ? 'Update the note.' : 'Capture a thought.'}
      >
        <NoteForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Create note'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}

function NoteCard({
  note, selected, onClick, onPin, onEdit, onDelete,
}: {
  note: Note
  selected: boolean
  onClick: () => void
  onPin: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <Card
      onClick={onClick}
      className={cn(
        'p-4 shadow-soft hover:shadow-card transition-all cursor-pointer group relative',
        selected ? 'ring-2 ring-brand' : 'hover:-translate-y-px'
      )}
    >
      <div className="absolute left-0 top-4 bottom-4 w-0.5 rounded-r-full" style={{ backgroundColor: note.color }} />
      <div className="flex items-start justify-between gap-2 mb-2 pl-2">
        <h3 className="font-semibold text-sm leading-tight truncate flex-1">{note.title}</h3>
        <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
          <button onClick={(e) => { e.stopPropagation(); onEdit() }} className="size-6 rounded hover:bg-muted flex items-center justify-center text-muted-foreground"><Pencil className="size-3" /></button>
          <button onClick={(e) => { e.stopPropagation(); onPin() }} className={cn('size-6 rounded hover:bg-muted flex items-center justify-center', note.pinned ? 'text-brand' : 'text-muted-foreground opacity-0 group-hover:opacity-100')}><Pin className="size-3" /></button>
          <button onClick={(e) => { e.stopPropagation(); onDelete() }} className="size-6 rounded hover:bg-red-500/10 hover:text-red-600 flex items-center justify-center text-muted-foreground"><Trash2 className="size-3" /></button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed pl-2">{note.content}</p>
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-border pl-2">
        <div className="flex gap-1">
          {note.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{tag}</span>
          ))}
        </div>
        <span className="text-[10px] text-muted-foreground">{new Date(note.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
      </div>
    </Card>
  )
}

/**
 * Inline editor with autosave.
 * Local state syncs to repository on blur — never on every keystroke
 * (which would be wasteful and could cause flicker).
 */
function NoteEditor({
  note, onChange,
}: {
  note: Note
  onChange: (patch: Partial<Note>) => void
}) {
  const [title, setTitle] = React.useState(note.title)
  const [content, setContent] = React.useState(note.content)

  // Re-sync when switching notes
  React.useEffect(() => {
    setTitle(note.title)
    setContent(note.content)
  }, [note.id])

  const commit = () => {
    if (title !== note.title || content !== note.content) {
      onChange({ title, content })
      toast.success('Note saved', { duration: 1000 })
    }
  }

  return (
    <>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur() } }}
        className="text-lg font-semibold bg-transparent outline-none mb-3"
        placeholder="Untitled"
      />

      {note.projectName && (
        <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
          <FolderKanban className="size-3" />
          <ColorDot color={note.color} />
          {note.projectName}
        </div>
      )}

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onBlur={commit}
        className="flex-1 w-full bg-transparent text-sm outline-none resize-none leading-relaxed text-pretty"
        placeholder="Start writing..."
      />

      {note.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-3 border-t border-border mt-3">
          {note.tags.map((tag) => (
            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground flex items-center gap-1">
              <Tag className="size-2.5" />{tag}
            </span>
          ))}
        </div>
      )}
    </>
  )
}
