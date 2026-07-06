'use client'

/**
 * Reusable entity form components.
 *
 * SRP: each form owns validation + field layout for one entity type.
 * They emit a typed `onSubmit(payload)` and never touch the data layer
 * directly — the caller decides where the data goes (create vs update).
 *
 * DIP: forms depend on plain `NewEntity<T>` payloads, not on
 * repositories. That keeps them reusable in tests and wizards.
 */

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { ColorAvatar } from '@/components/common'
import { cn } from '@/lib/utils'
import type {
  Client, Project, Task, Note, Invoice, Expense, Lead,
  TaskStatus, TaskPriority, InvoiceStatus,
} from '@/lib/types'
import type { NewEntity } from '@/lib/db/repository'
import { Checkbox } from '@/components/ui/checkbox'

// ---------- Color palette shared across entity forms ----------
export const ENTITY_COLORS = [
  'oklch(0.55 0.12 145)',
  'oklch(0.65 0.13 25)',
  'oklch(0.55 0.1 230)',
  'oklch(0.6 0.11 70)',
  'oklch(0.5 0.08 300)',
  'oklch(0.55 0.1 150)',
  'oklch(0.6 0.1 200)',
  'oklch(0.65 0.14 340)',
] as const

// ---------- Color picker ----------
export function ColorPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (color: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {ENTITY_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            'size-8 rounded-full transition-transform hover:scale-110',
            value === c && 'ring-2 ring-offset-2 ring-offset-background ring-foreground'
          )}
          style={{ backgroundColor: c }}
          aria-label={`Pick color ${c}`}
        />
      ))}
    </div>
  )
}

// ---------- Client form ----------
export interface ClientFormProps {
  initial?: Partial<Client>
  onSubmit: (payload: NewEntity<Client>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function ClientForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }: ClientFormProps) {
  const [name, setName] = React.useState(initial?.name ?? '')
  const [company, setCompany] = React.useState(initial?.company ?? '')
  const [email, setEmail] = React.useState(initial?.email ?? '')
  const [phone, setPhone] = React.useState(initial?.phone ?? '')
  const [location, setLocation] = React.useState(initial?.location ?? '')
  const [status, setStatus] = React.useState<Client['status']>(initial?.status ?? 'active')
  const [note, setNote] = React.useState(initial?.note ?? '')
  const [color, setColor] = React.useState(initial?.avatarColor ?? ENTITY_COLORS[0])
  const [tags, setTags] = React.useState((initial?.tags ?? []).join(', '))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const initials = name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    onSubmit({
      name,
      company,
      email,
      phone: phone || undefined,
      location,
      status,
      note: note || undefined,
      avatarColor: color,
      initials,
      totalBilled: initial?.totalBilled ?? 0,
      outstanding: initial?.outstanding ?? 0,
      projectsCount: initial?.projectsCount ?? 0,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="client-name" className="text-xs">Full name *</Label>
          <Input id="client-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5" placeholder="Jane Doe" />
        </div>
        <div>
          <Label htmlFor="client-company" className="text-xs">Company</Label>
          <Input id="client-company" value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1.5" placeholder="Acme Inc." />
        </div>
        <div>
          <Label htmlFor="client-email" className="text-xs">Email *</Label>
          <Input id="client-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5" placeholder="jane@acme.com" />
        </div>
        <div>
          <Label htmlFor="client-phone" className="text-xs">Phone</Label>
          <Input id="client-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5" placeholder="+1 555 0100" />
        </div>
        <div>
          <Label htmlFor="client-location" className="text-xs">Location</Label>
          <Input id="client-location" value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1.5" placeholder="San Francisco, US" />
        </div>
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as Client['status'])}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="prospect">Prospect</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="client-tags" className="text-xs">Tags (comma-separated)</Label>
        <Input id="client-tags" value={tags} onChange={(e) => setTags(e.target.value)} className="mt-1.5" placeholder="design, retainer" />
      </div>

      <div>
        <Label className="text-xs">Avatar color</Label>
        <div className="mt-1.5 flex items-center gap-3">
          <ColorAvatar initials={name ? name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase() : '?'} color={color} size="md" />
          <ColorPicker value={color} onChange={setColor} />
        </div>
      </div>

      <div>
        <Label htmlFor="client-note" className="text-xs">Note</Label>
        <Textarea id="client-note" value={note} onChange={(e) => setNote(e.target.value)} className="mt-1.5" rows={3} placeholder="Context, preferences, etc." />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- Project form ----------
export interface ProjectFormProps {
  clients: Client[]
  initial?: Partial<Project>
  onSubmit: (payload: NewEntity<Project>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function ProjectForm({ clients, initial, onSubmit, onCancel, submitLabel = 'Save' }: ProjectFormProps) {
  const [name, setName] = React.useState(initial?.name ?? '')
  const [clientId, setClientId] = React.useState(initial?.clientId ?? clients[0]?.id ?? '')
  const [status, setStatus] = React.useState<Project['status']>(initial?.status ?? 'planning')
  const [budget, setBudget] = React.useState(String(initial?.budget ?? 10000))
  const [rate, setRate] = React.useState(String(initial?.rate ?? 95))
  const [rateType, setRateType] = React.useState<Project['rateType']>(initial?.rateType ?? 'hourly')
  const [dueDate, setDueDate] = React.useState(initial?.dueDate ?? new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0])
  const [description, setDescription] = React.useState(initial?.description ?? '')
  const [color, setColor] = React.useState(initial?.color ?? ENTITY_COLORS[0])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const client = clients.find((c) => c.id === clientId)
    if (!client) return
    onSubmit({
      name,
      clientId,
      clientName: client.name,
      clientInitials: client.initials,
      clientColor: client.avatarColor,
      status,
      progress: initial?.progress ?? 0,
      budget: Number(budget) || 0,
      spent: initial?.spent ?? 0,
      rate: Number(rate) || 0,
      rateType,
      startDate: initial?.startDate ?? new Date().toISOString().split('T')[0],
      dueDate,
      tasksTotal: initial?.tasksTotal ?? 0,
      tasksDone: initial?.tasksDone ?? 0,
      color,
      description,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="project-name" className="text-xs">Project name *</Label>
        <Input id="project-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5" placeholder="Brand refresh" />
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Client *</Label>
          <Select value={clientId} onValueChange={setClientId} required>
            <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select client" /></SelectTrigger>
            <SelectContent>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as Project['status'])}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="planning">Planning</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="on-hold">On hold</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="project-budget" className="text-xs">Budget ($)</Label>
          <Input id="project-budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="project-rate" className="text-xs">Rate ($/hr)</Label>
          <Input id="project-rate" type="number" value={rate} onChange={(e) => setRate(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">Rate type</Label>
          <Select value={rateType} onValueChange={(v) => setRateType(v as Project['rateType'])}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="hourly">Hourly</SelectItem>
              <SelectItem value="fixed">Fixed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="project-due" className="text-xs">Due date</Label>
          <Input id="project-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1.5" />
        </div>
      </div>

      <div>
        <Label htmlFor="project-desc" className="text-xs">Description</Label>
        <Textarea id="project-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1.5" rows={3} placeholder="What's the scope?" />
      </div>

      <div>
        <Label className="text-xs">Project color</Label>
        <div className="mt-1.5"><ColorPicker value={color} onChange={setColor} /></div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- Task form ----------
export interface TaskFormProps {
  projects: Project[]
  initial?: Partial<Task>
  onSubmit: (payload: NewEntity<Task>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function TaskForm({ projects, initial, onSubmit, onCancel, submitLabel = 'Save' }: TaskFormProps) {
  const [title, setTitle] = React.useState(initial?.title ?? '')
  const [projectId, setProjectId] = React.useState(initial?.projectId ?? projects[0]?.id ?? '')
  const [status, setStatus] = React.useState<TaskStatus>(initial?.status ?? 'todo')
  const [priority, setPriority] = React.useState<TaskPriority>(initial?.priority ?? 'medium')
  const [dueDate, setDueDate] = React.useState(initial?.dueDate ?? new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0])
  const [estimate, setEstimate] = React.useState(String(initial?.estimate ?? 2))
  const [tags, setTags] = React.useState((initial?.tags ?? []).join(', '))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const project = projects.find((p) => p.id === projectId)
    if (!project) return
    onSubmit({
      title,
      projectId,
      projectName: project.name,
      projectColor: project.color,
      status,
      priority,
      dueDate,
      estimate: Number(estimate) || 0,
      assignee: initial?.assignee ?? 'MS',
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="task-title" className="text-xs">Task title *</Label>
        <Input id="task-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" placeholder="Define motion principles" />
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Project *</Label>
          <Select value={projectId} onValueChange={setClientId(setProjectId)} required>
            <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select project" /></SelectTrigger>
            <SelectContent>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Priority</Label>
          <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="backlog">Backlog</SelectItem>
              <SelectItem value="todo">To do</SelectItem>
              <SelectItem value="in-progress">In progress</SelectItem>
              <SelectItem value="review">In review</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="task-estimate" className="text-xs">Estimate (hours)</Label>
          <Input id="task-estimate" type="number" step="0.5" value={estimate} onChange={(e) => setEstimate(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="task-due" className="text-xs">Due date</Label>
          <Input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="task-tags" className="text-xs">Tags</Label>
          <Input id="task-tags" value={tags} onChange={(e) => setTags(e.target.value)} className="mt-1.5" placeholder="design, motion" />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

/** Tiny helper to satisfy the `onValueChange` signature without inline arrows. */
function setClientId<T extends (v: string) => void>(fn: T): (v: string) => void {
  return fn
}

// ---------- Note form ----------
export interface NoteFormProps {
  initial?: Partial<Note>
  onSubmit: (payload: NewEntity<Note>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function NoteForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }: NoteFormProps) {
  const [title, setTitle] = React.useState(initial?.title ?? '')
  const [content, setContent] = React.useState(initial?.content ?? '')
  const [tags, setTags] = React.useState((initial?.tags ?? []).join(', '))
  const [color, setColor] = React.useState(initial?.color ?? ENTITY_COLORS[0])
  const [pinned, setPinned] = React.useState(initial?.pinned ?? false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      title,
      content,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      color,
      pinned,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="note-title" className="text-xs">Title *</Label>
        <Input id="note-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" placeholder="Discovery notes" />
      </div>
      <div>
        <Label htmlFor="note-content" className="text-xs">Content</Label>
        <Textarea id="note-content" value={content} onChange={(e) => setContent(e.target.value)} className="mt-1.5 min-h-[160px]" placeholder="Write freely..." />
      </div>
      <div>
        <Label htmlFor="note-tags" className="text-xs">Tags</Label>
        <Input id="note-tags" value={tags} onChange={(e) => setTags(e.target.value)} className="mt-1.5" placeholder="discovery, lead" />
      </div>
      <div>
        <Label className="text-xs">Color</Label>
        <div className="mt-1.5"><ColorPicker value={color} onChange={setColor} /></div>
      </div>
      <label className="flex items-center gap-2 text-sm cursor-pointer">
        <Checkbox checked={pinned} onCheckedChange={(v) => setPinned(v === true)} />
        Pin to top
      </label>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- Expense form ----------
export interface ExpenseFormProps {
  initial?: Partial<Expense>
  onSubmit: (payload: NewEntity<Expense>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function ExpenseForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }: ExpenseFormProps) {
  const [description, setDescription] = React.useState(initial?.description ?? '')
  const [vendor, setVendor] = React.useState(initial?.vendor ?? '')
  const [amount, setAmount] = React.useState(String(initial?.amount ?? ''))
  const [category, setCategory] = React.useState<Expense['category']>(initial?.category ?? 'software')
  const [date, setDate] = React.useState(initial?.date ?? new Date().toISOString().split('T')[0])
  const [deductible, setDeductible] = React.useState(initial?.deductible ?? true)
  const [reimbursable, setReimbursable] = React.useState(initial?.reimbursable ?? false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      description,
      vendor,
      amount: Number(amount) || 0,
      category,
      date,
      deductible,
      reimbursable,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="exp-desc" className="text-xs">Description *</Label>
        <Input id="exp-desc" required value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1.5" placeholder="Figma subscription" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="exp-vendor" className="text-xs">Vendor</Label>
          <Input id="exp-vendor" value={vendor} onChange={(e) => setVendor(e.target.value)} className="mt-1.5" placeholder="Figma" />
        </div>
        <div>
          <Label htmlFor="exp-amount" className="text-xs">Amount ($) *</Label>
          <Input id="exp-amount" type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">Category</Label>
          <Select value={category} onValueChange={(v) => setCategory(v as Expense['category'])}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="software">Software</SelectItem>
              <SelectItem value="hardware">Hardware</SelectItem>
              <SelectItem value="travel">Travel</SelectItem>
              <SelectItem value="office">Office</SelectItem>
              <SelectItem value="marketing">Marketing</SelectItem>
              <SelectItem value="professional">Professional</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="exp-date" className="text-xs">Date</Label>
          <Input id="exp-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5" />
        </div>
      </div>
      <div className="flex gap-4">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={deductible} onCheckedChange={(v) => setDeductible(v === true)} />
          Tax-deductible
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={reimbursable} onCheckedChange={(v) => setReimbursable(v === true)} />
          Reimbursable
        </label>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- Lead form ----------
export interface LeadFormProps {
  initial?: Partial<Lead>
  onSubmit: (payload: NewEntity<Lead>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function LeadForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }: LeadFormProps) {
  const [name, setName] = React.useState(initial?.name ?? '')
  const [company, setCompany] = React.useState(initial?.company ?? '')
  const [email, setEmail] = React.useState(initial?.email ?? '')
  const [value, setValue] = React.useState(String(initial?.value ?? '5000'))
  const [stage, setStage] = React.useState<Lead['stage']>(initial?.stage ?? 'new')
  const [source, setSource] = React.useState(initial?.source ?? 'Referral')
  const [probability, setProbability] = React.useState(String(initial?.probability ?? 20))
  const [nextStep, setNextStep] = React.useState(initial?.nextStep ?? 'Qualify needs')
  const [color, setColor] = React.useState(initial?.color ?? ENTITY_COLORS[0])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const initials = name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    onSubmit({
      name,
      company,
      email,
      stage,
      value: Number(value) || 0,
      source,
      probability: Number(probability) || 0,
      lastContact: new Date().toISOString().split('T')[0],
      nextStep,
      initials,
      color,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="lead-name" className="text-xs">Name *</Label>
          <Input id="lead-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="lead-company" className="text-xs">Company</Label>
          <Input id="lead-company" value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="lead-email" className="text-xs">Email</Label>
          <Input id="lead-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="lead-value" className="text-xs">Deal value ($)</Label>
          <Input id="lead-value" type="number" value={value} onChange={(e) => setValue(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">Stage</Label>
          <Select value={stage} onValueChange={(v) => setStage(v as Lead['stage'])}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="qualified">Qualified</SelectItem>
              <SelectItem value="proposal">Proposal</SelectItem>
              <SelectItem value="negotiation">Negotiation</SelectItem>
              <SelectItem value="won">Won</SelectItem>
              <SelectItem value="lost">Lost</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="lead-source" className="text-xs">Source</Label>
          <Input id="lead-source" value={source} onChange={(e) => setSource(e.target.value)} className="mt-1.5" placeholder="Referral, LinkedIn, ..." />
        </div>
        <div>
          <Label htmlFor="lead-prob" className="text-xs">Probability (%)</Label>
          <Input id="lead-prob" type="number" min="0" max="100" value={probability} onChange={(e) => setProbability(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="lead-next" className="text-xs">Next step</Label>
          <Input id="lead-next" value={nextStep} onChange={(e) => setNextStep(e.target.value)} className="mt-1.5" />
        </div>
      </div>
      <div>
        <Label className="text-xs">Color</Label>
        <div className="mt-1.5"><ColorPicker value={color} onChange={setColor} /></div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- Invoice form (simplified — single-line item) ----------
export interface InvoiceFormProps {
  clients: Client[]
  initial?: Partial<Invoice>
  onSubmit: (payload: NewEntity<Invoice>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function InvoiceForm({ clients, initial, onSubmit, onCancel, submitLabel = 'Save' }: InvoiceFormProps) {
  const [clientId, setClientId] = React.useState(initial?.clientId ?? clients[0]?.id ?? '')
  const [description, setDescription] = React.useState('')
  const [amount, setAmount] = React.useState(String(initial?.amount ?? ''))
  const [dueDate, setDueDate] = React.useState(initial?.dueDate ?? new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0])
  const [status, setStatus] = React.useState<InvoiceStatus>(initial?.status ?? 'draft')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const client = clients.find((c) => c.id === clientId)
    if (!client) return
    const amt = Number(amount) || 0
    const num = initial?.number ?? `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999)).padStart(4, '0')}`
    onSubmit({
      number: num,
      clientId,
      clientName: client.name,
      clientInitials: client.initials,
      clientColor: client.avatarColor,
      amount: amt,
      status,
      issueDate: initial?.issueDate ?? new Date().toISOString().split('T')[0],
      dueDate,
      items: initial?.items ?? [
        { description: description || 'Services rendered', qty: 1, rate: amt, amount: amt },
      ],
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Client *</Label>
          <Select value={clientId} onValueChange={setClientId} required>
            <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select client" /></SelectTrigger>
            <SelectContent>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as InvoiceStatus)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="inv-desc" className="text-xs">Description</Label>
          <Input id="inv-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1.5" placeholder="Brand retainer — June" />
        </div>
        <div>
          <Label htmlFor="inv-amount" className="text-xs">Amount ($) *</Label>
          <Input id="inv-amount" type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="inv-due" className="text-xs">Due date</Label>
          <Input id="inv-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1.5" />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}
