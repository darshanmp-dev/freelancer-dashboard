'use client'

/**
 * Knowledge Base view — backed by IndexedDB with full CRUD.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { KbArticle } from '@/lib/types'
import {
  PageHeader, EmptyState,
} from '@/components/common'
import { KbArticleForm } from '@/components/common/forms-extra'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  BookOpen, Plus, Search, Clock, ArrowRight, FileText, UserPlus,
  DollarSign, Shield, Receipt, TrendingUp, Trash2, Pencil, Star,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const iconMap: Record<string, typeof FileText> = {
  FileText: FileText,
  UserPlus: UserPlus,
  DollarSign: DollarSign,
  Shield: Shield,
  Search: FileText,
  Receipt: Receipt,
  Clock: Clock,
  TrendingUp: TrendingUp,
}

const categories = ['All', 'Workflow', 'Sales', 'Pricing', 'Process', 'Finance', 'Productivity', 'Planning']

export function KnowledgeView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<KbArticle>(repos.kbArticles)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [search, setSearch] = React.useState('')
  const [category, setCategory] = React.useState('All')
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K)
  useCreateRequest('knowledge', () => { setEditingId(null); setFormOpen(true) })

  const filtered = items.filter((a) => {
    const matchesSearch = a.title.toLowerCase().includes(search.toLowerCase()) || a.excerpt.toLowerCase().includes(search.toLowerCase())
    const matchesCat = category === 'All' || a.category === category
    return matchesSearch && matchesCat
  })

  const selected = items.find((a) => a.id === selectedId)
  const editing = editingId ? items.find((a) => a.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<KbArticle>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Article updated', { description: payload.title })
    } else {
      await create(payload)
      toast.success('Article created', { description: payload.title })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleDelete = (article: KbArticle) => {
    confirm({
      title: 'Delete article?',
      description: `"${article.title}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(article.id)
        if (selectedId === article.id) setSelectedId(null)
        toast.success('Article deleted')
      },
    })
  }

  if (selected) {
    const Icon = iconMap[selected.icon] || FileText
    return (
      <div>
        <button onClick={() => setSelectedId(null)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4">
          ← Back to Knowledge Base
        </button>

        <Card className="p-8 shadow-soft max-w-3xl">
          <div className="flex items-start justify-between gap-4 mb-6 pb-6 border-b border-border">
            <div className="flex items-start gap-4 min-w-0">
              <div className="size-12 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
                <Icon className="size-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs text-muted-foreground mb-1">{selected.category}</div>
                <h1 className="text-2xl font-semibold tracking-tight mb-1">{selected.title}</h1>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="size-3" />{selected.readTime} min read</span>
                  <span>Updated {new Date(selected.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => { setEditingId(selected.id); setFormOpen(true) }} className="size-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground" aria-label="Edit"><Pencil className="size-4" /></button>
              <button onClick={() => handleDelete(selected)} className="size-8 rounded-md hover:bg-red-500/10 hover:text-red-600 flex items-center justify-center text-muted-foreground" aria-label="Delete"><Trash2 className="size-4" /></button>
            </div>
          </div>

          <div className="prose prose-sm max-w-none">
            <p className="text-base text-muted-foreground mb-6 leading-relaxed">{selected.excerpt}</p>
            <p className="text-sm leading-relaxed mb-4">{selected.content}</p>
            <h2 className="text-lg font-semibold mt-8 mb-3">Why this matters</h2>
            <p className="text-sm leading-relaxed mb-4">When you systematize your workflow, you free up mental bandwidth for the actual creative work.</p>
            <h2 className="text-lg font-semibold mt-8 mb-3">Step by step</h2>
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3"><span className="size-5 rounded-full bg-brand/10 text-brand text-xs font-semibold flex items-center justify-center shrink-0">1</span><div><strong>Prepare:</strong> Review all prior context and send the agenda 24 hours ahead.</div></li>
              <li className="flex gap-3"><span className="size-5 rounded-full bg-brand/10 text-brand text-xs font-semibold flex items-center justify-center shrink-0">2</span><div><strong>Execute:</strong> Lead with questions, take notes live, confirm decisions.</div></li>
              <li className="flex gap-3"><span className="size-5 rounded-full bg-brand/10 text-brand text-xs font-semibold flex items-center justify-center shrink-0">3</span><div><strong>Follow up:</strong> Send a recap within 2 hours and schedule next steps.</div></li>
            </ol>
          </div>
        </Card>

        <EntityDialog
          open={formOpen}
          onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
          title={editing ? 'Edit article' : 'New article'}
          description={editing ? 'Update the article.' : 'Write a new knowledge base article.'}
          className="max-w-2xl"
        >
          <KbArticleForm
            initial={editing}
            onSubmit={handleSubmit}
            onCancel={() => { setFormOpen(false); setEditingId(null) }}
            submitLabel={editing ? 'Save changes' : 'Create article'}
          />
        </EntityDialog>

        {confirmDialog}
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Knowledge Base"
        subtitle={loading ? 'Loading...' : `${items.length} articles`}
        icon={BookOpen}
        actions={
          <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">New article</span>
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-2 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search articles..." className="pl-9 h-9 bg-card" />
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-2 mb-5 -mx-1 px-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={cn(
              'px-3 h-8 rounded-full text-xs font-medium whitespace-nowrap transition-colors border',
              category === cat ? 'bg-foreground text-background border-foreground' : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-6"><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{[1, 2, 3].map((i) => <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />)}</div></Card>
      ) : filtered.length === 0 ? (
        <EmptyState icon={BookOpen} title={search ? 'No articles found' : 'No articles yet'} description={search ? 'Try a different search.' : 'Write your first knowledge base article.'} action={<Button size="sm" className="bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}><Plus className="size-4" /> New article</Button>} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 stagger">
          {filtered.map((article) => {
            const Icon = iconMap[article.icon] || FileText
            return (
              <Card key={article.id} onClick={() => setSelectedId(article.id)} className="p-4 shadow-soft hover:shadow-card transition-all cursor-pointer group">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="size-8 rounded-lg bg-muted text-muted-foreground group-hover:bg-brand/10 group-hover:text-brand flex items-center justify-center shrink-0 transition-colors">
                    <Icon className="size-4" />
                  </div>
                  <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); setEditingId(article.id); setFormOpen(true) }} className="size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-muted"><Pencil className="size-3" /></button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(article) }} className="size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600"><Trash2 className="size-3" /></button>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{article.category}</div>
                  <h3 className="text-sm font-medium leading-snug group-hover:text-brand transition-colors line-clamp-2">{article.title}</h3>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed my-3">{article.excerpt}</p>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="size-3" />{article.readTime} min</span>
                  <ArrowRight className="size-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit article' : 'New article'}
        description={editing ? 'Update the article.' : 'Write a new knowledge base article.'}
        className="max-w-2xl"
      >
        <KbArticleForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Create article'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
