'use client'

/**
 * Meetings view — backed by IndexedDB with full CRUD.
 */

import * as React from 'react'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import { useConfirm } from '@/hooks/use-confirm'
import { useCreateRequest } from '@/hooks/use-create-request'
import { useDatabase } from '@/components/providers/database-provider'
import type { Meeting, Client } from '@/lib/types'
import {
  PageHeader, ColorAvatar,
} from '@/components/common'
import { MeetingForm } from '@/components/common/forms-extra'
import { EntityDialog } from '@/components/common/entity-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Video, Plus, Clock, MapPin, Phone, MoreHorizontal,
  Trash2, Pencil,
} from 'lucide-react'
import { cn, formatDateLong } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

const typeColors: Record<string, string> = {
  discovery: 'bg-violet-500/10 text-violet-600',
  'check-in': 'bg-blue-500/10 text-blue-600',
  review: 'bg-amber-500/10 text-amber-600',
  demo: 'bg-emerald-500/10 text-emerald-600',
  standup: 'bg-zinc-500/10 text-zinc-600',
}

export function MeetingsView() {
  const { status } = useDatabase()
  const { items, loading, create, update, remove } = useCollection<Meeting>(repos.meetings)
  const { items: clients } = useCollection<Client>(repos.clients)
  const { confirm, dialog: confirmDialog } = useConfirm()

  const [tab, setTab] = React.useState<'upcoming' | 'past'>('upcoming')
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)

  // React to global "quick action" signals (topbar New menu, ⌘K)
  useCreateRequest('meetings', () => { setEditingId(null); setFormOpen(true) })

  const today = '2025-06-27'
  const upcoming = items.filter((m) => m.date >= today).sort((a, b) => a.date.localeCompare(b.date))
  const past = items.filter((m) => m.date < today).sort((a, b) => b.date.localeCompare(a.date))
  const shown = tab === 'upcoming' ? upcoming : past
  const editing = editingId ? items.find((m) => m.id === editingId) : undefined

  const handleSubmit = async (payload: NewEntity<Meeting>) => {
    if (editingId) {
      await update(editingId, payload)
      toast.success('Meeting updated', { description: payload.title })
    } else {
      await create(payload)
      toast.success('Meeting scheduled', { description: payload.title })
    }
    setFormOpen(false)
    setEditingId(null)
  }

  const handleDelete = (m: Meeting) => {
    confirm({
      title: 'Delete meeting?',
      description: `"${m.title}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await remove(m.id)
        toast.success('Meeting deleted')
      },
    })
  }

  return (
    <div>
      <PageHeader
        title="Meetings"
        subtitle={loading ? 'Loading...' : `${upcoming.length} upcoming · ${past.length} past`}
        icon={Video}
        actions={
          <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">Schedule</span>
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'upcoming' | 'past')} className="mb-5">
        <TabsList className="h-9 bg-card border border-border">
          <TabsTrigger value="upcoming" className="text-xs">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="past" className="text-xs">Past ({past.length})</TabsTrigger>
        </TabsList>
      </Tabs>

      {status !== 'ready' || loading ? (
        <Card className="shadow-soft p-6"><div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}</div></Card>
      ) : shown.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <Video className="size-8 mx-auto text-muted-foreground mb-3" />
          <h3 className="text-base font-medium">{tab === 'upcoming' ? 'No upcoming meetings' : 'No past meetings'}</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {tab === 'upcoming' ? 'Schedule a meeting to see it here.' : 'Past meetings will appear here.'}
          </p>
          {tab === 'upcoming' && (
            <Button size="sm" className="mt-4 bg-brand text-brand-foreground" onClick={() => { setEditingId(null); setFormOpen(true) }}>
              <Plus className="size-4" /> Schedule meeting
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-3 stagger">
          {shown.map((m) => (
            <Card key={m.id} className="p-5 shadow-soft hover:shadow-card transition-all group">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-center bg-muted rounded-lg p-2.5 w-14">
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
                      {new Date(m.date).toLocaleDateString('en-US', { weekday: 'short' })}
                    </div>
                    <div className="text-xl font-semibold leading-tight">{new Date(m.date).getDate()}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {new Date(m.date).toLocaleDateString('en-US', { month: 'short' })}
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground tabular-nums">{m.time}</div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <ColorAvatar initials={m.clientName.split(' ').map((n) => n[0]).join('')} color={m.clientColor} size="xs" />
                    <span className="text-xs text-muted-foreground">{m.clientName}</span>
                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded capitalize', typeColors[m.type])}>
                      {m.type.replace('-', ' ')}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base mb-2 group-hover:text-brand transition-colors">{m.title}</h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="size-3" />{m.duration} min</span>
                    <span className="flex items-center gap-1 capitalize">
                      {m.location === 'video' ? <Video className="size-3" /> : m.location === 'phone' ? <Phone className="size-3" /> : <MapPin className="size-3" />}
                      {m.location}
                    </span>
                    <span>{formatDateLong(m.date)}</span>
                  </div>

                  {m.agenda.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5">Agenda</div>
                      <ul className="space-y-1">
                        {m.agenda.map((item, i) => (
                          <li key={i} className="text-xs flex items-start gap-2">
                            <span className="text-muted-foreground/60 mt-1.5">•</span>{item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="flex sm:flex-col gap-2 shrink-0">
                  {tab === 'upcoming' && m.location === 'video' && (
                    <Button size="sm" className="bg-brand text-brand-foreground gap-1.5" onClick={() => toast.success('Joining meeting...', { description: 'Opening video call' })}>
                      <Video className="size-3.5" /> Join
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setEditingId(m.id); setFormOpen(true) }}>
                    <Pencil className="size-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-500/10 gap-1.5" onClick={() => handleDelete(m)}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <EntityDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditingId(null) }}
        title={editing ? 'Edit meeting' : 'Schedule meeting'}
        description={editing ? 'Update the meeting details.' : 'Add a new meeting to your calendar.'}
      >
        <MeetingForm
          clients={clients}
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => { setFormOpen(false); setEditingId(null) }}
          submitLabel={editing ? 'Save changes' : 'Schedule'}
        />
      </EntityDialog>

      {confirmDialog}
    </div>
  )
}
