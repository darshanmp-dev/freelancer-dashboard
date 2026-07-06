'use client'

/**
 * Documents view — backed by IndexedDB.
 * Aggregates contracts, invoices, and files from their respective
 * repositories into a unified, searchable list.
 *
 * CRUD: each underlying entity (contract/invoice/file) has its own
 * dedicated CRUD view. This view is read-only aggregation + search.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useDatabase } from '@/components/providers/database-provider'
import type { Contract, Invoice, FileItem } from '@/lib/types'
import {
  PageHeader, ColorAvatar, EmptyState,
} from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  FileText, Plus, Search, Upload, FileSignature, Receipt,
  Download, MoreHorizontal, Clock,
} from 'lucide-react'
import { cn, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'

type DocType = 'contract' | 'invoice' | 'file'

interface UnifiedDoc {
  id: string
  name: string
  type: DocType
  clientName: string
  clientColor: string
  date: string
  size?: string
  status?: string
}

export function DocumentsView() {
  const { status } = useDatabase()
  const { items: contracts, loading: contractsLoading } = useCollection<Contract>(repos.contracts)
  const { items: invoices, loading: invoicesLoading } = useCollection<Invoice>(repos.invoices)
  const { items: files, loading: filesLoading } = useCollection<FileItem>(repos.files)

  const [search, setSearch] = React.useState('')
  const [tab, setTab] = React.useState<'all' | 'contracts' | 'invoices' | 'files'>('all')

  const loading = contractsLoading || invoicesLoading || filesLoading

  const allDocs: UnifiedDoc[] = React.useMemo(() => [
    ...contracts.map((c) => ({
      id: c.id, name: c.title, type: 'contract' as DocType,
      clientName: c.clientName, clientColor: c.clientColor,
      date: c.signedDate || c.startDate, status: c.status,
    })),
    ...invoices.map((i) => ({
      id: i.id, name: `${i.number} — ${i.clientName}`, type: 'invoice' as DocType,
      clientName: i.clientName, clientColor: i.clientColor,
      date: i.issueDate, status: i.status,
    })),
    ...files.map((f) => ({
      id: f.id, name: f.name, type: 'file' as DocType,
      clientName: f.projectName || 'Unfiled', clientColor: 'oklch(0.5 0.005 90)',
      date: f.updatedAt, size: f.size,
    })),
  ], [contracts, invoices, files])

  const filtered = allDocs
    .filter((d) => tab === 'all' || d.type === tab)
    .filter((d) => d.name.toLowerCase().includes(search.toLowerCase()) || d.clientName.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle={loading ? 'Loading...' : `${allDocs.length} documents`}
        icon={FileText}
        actions={
          <>
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => toast.success('Upload', { description: 'Drag files here or browse' })}>
              <Upload className="size-4" />
              <span className="hidden sm:inline">Upload</span>
            </Button>
            <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => toast.success('New document')}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">New</span>
            </Button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search documents..." className="pl-9 h-9 bg-card" />
        </div>
        <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'contracts', label: 'Contracts' },
            { id: 'invoices', label: 'Invoices' },
            { id: 'files', label: 'Files' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={cn('px-3 h-7 text-xs rounded-md transition-colors', tab === t.id ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-4"><div className="space-y-2">{[1, 2, 3, 4].map((i) => <div key={i} className="h-12 rounded bg-muted animate-pulse" />)}</div></Card>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title={search ? 'No documents found' : 'No documents yet'} description={search ? 'Try a different search.' : 'Documents from contracts, invoices, and files will appear here.'} />
      ) : (
        <Card className="shadow-soft overflow-hidden">
          {filtered.map((doc, i) => {
            const Icon = doc.type === 'contract' ? FileSignature : doc.type === 'invoice' ? Receipt : FileText
            const colorClass = doc.type === 'contract' ? 'text-red-600 bg-red-500/10' : doc.type === 'invoice' ? 'text-emerald-600 bg-emerald-500/10' : 'text-blue-600 bg-blue-500/10'
            return (
              <div
                key={`${doc.type}-${doc.id}`}
                className={cn('px-4 py-3 hover:bg-accent transition-colors group cursor-pointer border-b border-border last:border-0')}
                onClick={() => toast(`Opening ${doc.name}...`)}
              >
                {/* Row 1: name + actions */}
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={cn('size-8 rounded-lg flex items-center justify-center shrink-0', colorClass)}>
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{doc.name}</div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="truncate">{doc.clientName}</span>
                        <span>·</span>
                        <span className="capitalize">{doc.type}</span>
                        {doc.size && <><span>·</span><span>{doc.size}</span></>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                    <button onClick={(e) => { e.stopPropagation(); toast.success('Downloading...') }} className="size-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground" aria-label="Download">
                      <Download className="size-4" />
                    </button>
                    <button onClick={(e) => e.stopPropagation()} className="size-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground" aria-label="More">
                      <MoreHorizontal className="size-4" />
                    </button>
                  </div>
                </div>
                {/* Row 2: status + date */}
                <div className="flex items-center justify-between gap-2 pl-10">
                  {doc.status ? (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground capitalize">{doc.status}</span>
                  ) : <span />}
                  <div className="text-xs text-muted-foreground tabular-nums shrink-0 flex items-center gap-1">
                    <Clock className="size-3" />
                    {relativeDate(doc.date)}
                  </div>
                </div>
              </div>
            )
          })}
        </Card>
      )}
    </div>
  )
}
