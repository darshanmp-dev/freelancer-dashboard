'use client'

/**
 * Files view — backed by IndexedDB with full CRUD + star toggle.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { FileItem, FileType } from '@/lib/types'
import {
  PageHeader, EmptyState,
} from '@/components/common'
import { FileForm } from '@/components/common/forms-extra'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  FolderOpen, Plus, Search, Upload, Star, Grid3x3, List,
  Image, FileText, FileArchive, FileSpreadsheet, FileSignature,
  File as FileIcon, Trash2, Pencil, Download,
} from 'lucide-react'
import { cn, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const fileTypeIcons: Record<FileType, typeof FileText> = {
  image: Image, document: FileText, pdf: FileSignature, spreadsheet: FileSpreadsheet,
  design: Image, archive: FileArchive, video: FileIcon, audio: FileIcon,
}
const fileTypeColors: Record<FileType, string> = {
  image: 'text-violet-600 bg-violet-500/10',
  document: 'text-blue-600 bg-blue-500/10',
  pdf: 'text-red-600 bg-red-500/10',
  spreadsheet: 'text-emerald-600 bg-emerald-500/10',
  design: 'text-pink-600 bg-pink-500/10',
  archive: 'text-amber-600 bg-amber-500/10',
  video: 'text-purple-600 bg-purple-500/10',
  audio: 'text-zinc-600 bg-zinc-500/10',
}

export function FilesView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<FileItem>(repos.files)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [view, setView] = React.useState<'grid' | 'list'>('grid')
  const [filter, setFilter] = React.useState<'all' | 'starred'>('all')
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K)
  useCreateRequest('files', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items
    .filter((f) => filter === 'all' || (filter === 'starred' && f.starred))
    .filter((f) => f.name.toLowerCase().includes(search.toLowerCase()) || (f.projectName || '').toLowerCase().includes(search.toLowerCase()))

  const editing = editingId ? items.find((f) => f.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<FileItem>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('File updated', { description: payload.name })
    } else {
      await create(payload)
      toast.success('File added', { description: payload.name })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const toggleStar = async (f: FileItem) => {
    await update(f.id, { starred: !f.starred })
  }

  const handleDelete = (f: FileItem) => {
    confirm({
      title: 'Delete file?',
      description: `"${f.name}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(f.id)
        toast.success('File deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Files"
        subtitle={loading ? 'Loading...' : `${items.length} files`}
        icon={FolderOpen}
        actions={
          <>
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => { setEditingId(null); setFormOpen(true) }}>
              <Upload className="size-4" />
              <span className="hidden sm:inline">Upload</span>
            </Button>
            <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">New file</span>
            </Button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search files..." className="pl-9 h-9 bg-card" />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
            <button onClick={() => setFilter('all')} className={cn('px-3 h-7 text-xs rounded-md', filter === 'all' ? 'bg-muted text-foreground' : 'text-muted-foreground')}>All</button>
            <button onClick={() => setFilter('starred')} className={cn('px-3 h-7 text-xs rounded-md', filter === 'starred' ? 'bg-muted text-foreground' : 'text-muted-foreground')}>Starred</button>
          </div>
          <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
            <button onClick={() => setView('grid')} className={cn('size-7 flex items-center justify-center rounded-md', view === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="Grid view"><Grid3x3 className="size-4" /></button>
            <button onClick={() => setView('list')} className={cn('size-7 flex items-center justify-center rounded-md', view === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground')} aria-label="List view"><List className="size-4" /></button>
          </div>
        </div>
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-6"><div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />)}</div></Card>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FolderOpen} title={search ? 'No files found' : 'No files yet'} description={search ? 'Try a different search.' : 'Upload your first file.'} action={<Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}><Plus className="size-4" /> New file</Button>} />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 stagger">
          {filtered.map((file) => {
            const Icon = fileTypeIcons[file.type]
            const colorClass = fileTypeColors[file.type]
            return (
              <Card key={file.id} className="p-4 shadow-soft hover:shadow-card hover:-translate-y-px transition-all group">
                <div className="flex items-start justify-between mb-3">
                  <div className={cn('size-12 rounded-xl flex items-center justify-center', colorClass)}><Icon className="size-6" /></div>
                  <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button onClick={() => toggleStar(file)} className={cn('size-7 rounded-md flex items-center justify-center transition-all', file.starred ? 'text-amber-500 opacity-100' : 'text-muted-foreground hover:bg-muted')} aria-label="Toggle star">
                      <Star className="size-4" fill={file.starred ? 'currentColor' : 'none'} />
                    </button>
                    <button onClick={() => { setEditingId(file.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3.5" /></button>
                    <button onClick={() => handleDelete(file)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
                <div className="text-sm font-medium truncate mb-1 group-hover:text-brand transition-colors">{file.name}</div>
                <div className="text-[10px] text-muted-foreground">{file.size} · {relativeDate(file.updatedAt)}</div>
                {file.projectName && <div className="text-[10px] text-muted-foreground truncate mt-1">{file.projectName}</div>}
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="shadow-soft overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
            <span>Name</span>
            <span className="hidden md:block">Project</span>
            <span className="text-right">Size</span>
            <span className="text-right">Modified</span>
          </div>
          {filtered.map((file, i) => {
            const Icon = fileTypeIcons[file.type]
            const colorClass = fileTypeColors[file.type]
            return (
              <div key={file.id} className={cn('grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-3 hover:bg-accent transition-colors items-center group', i !== filtered.length - 1 && 'border-b border-border')}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className={cn('size-8 rounded-lg flex items-center justify-center shrink-0', colorClass)}><Icon className="size-4" /></div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{file.name}</div>
                    <div className="text-xs text-muted-foreground capitalize">{file.type}</div>
                  </div>
                  <button onClick={() => toggleStar(file)} className={cn('size-6 rounded flex items-center justify-center', file.starred ? 'text-amber-500' : 'text-muted-foreground/40 hover:text-muted-foreground')} aria-label="Toggle star">
                    <Star className="size-3.5" fill={file.starred ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className="hidden md:block text-xs text-muted-foreground truncate max-w-[200px]">{file.projectName || '—'}</div>
                <div className="text-xs text-muted-foreground tabular-nums text-right">{file.size}</div>
                <div className="text-xs text-muted-foreground text-right">{relativeDate(file.updatedAt)}</div>
                <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <button onClick={() => toast.success('Downloading...')} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Download"><Download className="size-3.5" /></button>
                  <button onClick={() => { setEditingId(file.id); setFormOpen(true) }} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted" aria-label="Edit"><Pencil className="size-3.5" /></button>
                  <button onClick={() => handleDelete(file)} className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></button>
                </div>
              </div>
            )
          })}
        </Card>
      )}

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit file' : 'New file'}
        description={editing ? 'Update the file details.' : 'Add a file reference.'}
      >
        <FileForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Add file'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
