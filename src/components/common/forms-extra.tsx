'use client'

/**
 * Additional entity forms — Calendar events, Meetings, Goals, Contracts,
 * Payments, Files, KB articles, Time entries.
 *
 * Same SOLID principles as forms.tsx: each form owns only validation +
 * field layout, emits a typed `onSubmit(payload)`, and never touches
 * the data layer directly.
 */

import * as React from 'react'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { DatePicker } from '@/components/common/date-picker'
import { ColorDot } from '@/components/common'
import { ColorPicker } from './forms'
import { cn } from '@/lib/utils'
import type {
  CalendarEvent, CalendarEventType, Meeting, MeetingType, MeetingLocation,
  Goal, GoalType, GoalPeriod, Contract, ContractType, ContractStatus,
  Payment, PaymentMethod, PaymentStatus, FileItem, FileType,
  KbArticle, TimeEntry, Client,
} from '@/lib/types'
import type { NewEntity } from '@/lib/db/repository'
import { Checkbox } from '@/components/ui/checkbox'

// ---------- Calendar Event form ----------
export interface CalendarEventFormProps {
  initial?: Partial<CalendarEvent>
  defaultDate?: string
  onSubmit: (payload: NewEntity<CalendarEvent>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function CalendarEventForm({ initial, defaultDate, onSubmit, onCancel, submitLabel = 'Save' }: CalendarEventFormProps) {
  const today = new Date().toISOString().split('T')[0]
  const [title, setTitle] = React.useState(initial?.title ?? '')
  const [date, setDate] = React.useState(initial?.date ?? defaultDate ?? today)
  const [startTime, setStartTime] = React.useState(initial?.startTime ?? '09:00')
  const [endTime, setEndTime] = React.useState(initial?.endTime ?? '10:00')
  const [type, setType] = React.useState<CalendarEventType>(initial?.type ?? 'focus')
  const [color, setColor] = React.useState(initial?.color ?? 'oklch(0.5 0.005 90)')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({ title, date, startTime, endTime, type, color })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="evt-title" className="text-xs">Title *</Label>
        <Input id="evt-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" placeholder="Focus block" />
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <Label htmlFor="evt-date" className="text-xs">Date *</Label>
          <Input id="evt-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="evt-start" className="text-xs">Start</Label>
          <Input id="evt-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="evt-end" className="text-xs">End</Label>
          <Input id="evt-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1.5" />
        </div>
      </div>
      <div>
        <Label className="text-xs">Type</Label>
        <Select value={type} onValueChange={(v) => setType(v as CalendarEventType)}>
          <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="meeting">Meeting</SelectItem>
            <SelectItem value="deadline">Deadline</SelectItem>
            <SelectItem value="focus">Focus</SelectItem>
            <SelectItem value="personal">Personal</SelectItem>
            <SelectItem value="reminder">Reminder</SelectItem>
          </SelectContent>
        </Select>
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

// ---------- Meeting form ----------
export interface MeetingFormProps {
  clients: Client[]
  initial?: Partial<Meeting>
  onSubmit: (payload: NewEntity<Meeting>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function MeetingForm({ clients, initial, onSubmit, onCancel, submitLabel = 'Save' }: MeetingFormProps) {
  const [title, setTitle] = React.useState(initial?.title ?? '')
  const [clientId, setClientId] = React.useState(initial?.clientId ?? clients[0]?.id ?? '')
  const [date, setDate] = React.useState(initial?.date ?? new Date().toISOString().split('T')[0])
  const [time, setTime] = React.useState(initial?.time ?? '10:00')
  const [duration, setDuration] = React.useState(String(initial?.duration ?? 30))
  const [type, setType] = React.useState<MeetingType>(initial?.type ?? 'check-in')
  const [location, setLocation] = React.useState<MeetingLocation>(initial?.location ?? 'video')
  const [agendaText, setAgendaText] = React.useState((initial?.agenda ?? []).join('\n'))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const client = clients.find((c) => c.id === clientId)
    onSubmit({
      title,
      clientId,
      clientName: client?.name ?? 'Unknown',
      clientColor: client?.avatarColor ?? 'oklch(0.5 0.005 90)',
      date,
      time,
      duration: Number(duration) || 30,
      type,
      location,
      agenda: agendaText.split('\n').map((s) => s.trim()).filter(Boolean),
      attendees: [client?.name ?? '', 'Mira Shah'].filter(Boolean),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="mtg-title" className="text-xs">Title *</Label>
        <Input id="mtg-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" placeholder="Weekly sync" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Client</Label>
          <Select value={clientId} onValueChange={setClientId}>
            <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select client" /></SelectTrigger>
            <SelectContent>
              {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Type</Label>
          <Select value={type} onValueChange={(v) => setType(v as MeetingType)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="discovery">Discovery</SelectItem>
              <SelectItem value="check-in">Check-in</SelectItem>
              <SelectItem value="review">Review</SelectItem>
              <SelectItem value="demo">Demo</SelectItem>
              <SelectItem value="standup">Standup</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="mtg-date" className="text-xs">Date</Label>
          <Input id="mtg-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="mtg-time" className="text-xs">Time</Label>
          <Input id="mtg-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="mtg-dur" className="text-xs">Duration (min)</Label>
          <Input id="mtg-dur" type="number" value={duration} onChange={(e) => setDuration(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">Location</Label>
          <Select value={location} onValueChange={(v) => setLocation(v as MeetingLocation)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="video">Video</SelectItem>
              <SelectItem value="in-person">In person</SelectItem>
              <SelectItem value="phone">Phone</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="mtg-agenda" className="text-xs">Agenda (one item per line)</Label>
        <Textarea id="mtg-agenda" value={agendaText} onChange={(e) => setAgendaText(e.target.value)} className="mt-1.5" rows={4} placeholder={'Review progress\nDiscuss next steps'} />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- Goal form ----------
export interface GoalFormProps {
  initial?: Partial<Goal>
  onSubmit: (payload: NewEntity<Goal>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function GoalForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }: GoalFormProps) {
  const [title, setTitle] = React.useState(initial?.title ?? '')
  const [type, setType] = React.useState<GoalType>(initial?.type ?? 'revenue')
  const [target, setTarget] = React.useState(String(initial?.target ?? 10000))
  const [current, setCurrent] = React.useState(String(initial?.current ?? 0))
  const [unit, setUnit] = React.useState(initial?.unit ?? '$')
  const [period, setPeriod] = React.useState<GoalPeriod>(initial?.period ?? 'monthly')
  const [deadline, setDeadline] = React.useState(initial?.deadline ?? new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0])
  const [color, setColor] = React.useState(initial?.color ?? 'oklch(0.55 0.12 145)')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      title, type, target: Number(target) || 0, current: Number(current) || 0,
      unit, period, deadline, color,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="goal-title" className="text-xs">Title *</Label>
        <Input id="goal-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" placeholder="Monthly revenue" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Type</Label>
          <Select value={type} onValueChange={(v) => setType(v as GoalType)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="revenue">Revenue</SelectItem>
              <SelectItem value="hours">Hours</SelectItem>
              <SelectItem value="clients">Clients</SelectItem>
              <SelectItem value="projects">Projects</SelectItem>
              <SelectItem value="personal">Personal</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Period</Label>
          <Select value={period} onValueChange={(v) => setPeriod(v as GoalPeriod)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="goal-target" className="text-xs">Target</Label>
          <Input id="goal-target" type="number" value={target} onChange={(e) => setTarget(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="goal-current" className="text-xs">Current</Label>
          <Input id="goal-current" type="number" value={current} onChange={(e) => setCurrent(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="goal-unit" className="text-xs">Unit</Label>
          <Input id="goal-unit" value={unit} onChange={(e) => setUnit(e.target.value)} className="mt-1.5" placeholder="$, h, d" />
        </div>
        <div>
          <Label htmlFor="goal-deadline" className="text-xs">Deadline</Label>
          <Input id="goal-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="mt-1.5" />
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

// ---------- Contract form ----------
export interface ContractFormProps {
  clients: Client[]
  initial?: Partial<Contract>
  onSubmit: (payload: NewEntity<Contract>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function ContractForm({ clients, initial, onSubmit, onCancel, submitLabel = 'Save' }: ContractFormProps) {
  const [title, setTitle] = React.useState(initial?.title ?? '')
  const [clientId, setClientId] = React.useState(initial?.clientId ?? clients[0]?.id ?? '')
  const [type, setType] = React.useState<ContractType>(initial?.type ?? 'fixed')
  const [status, setStatus] = React.useState<ContractStatus>(initial?.status ?? 'draft')
  const [value, setValue] = React.useState(String(initial?.value ?? 0))
  const [startDate, setStartDate] = React.useState(initial?.startDate ?? new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = React.useState(initial?.endDate ?? new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const client = clients.find((c) => c.id === clientId)
    onSubmit({
      title, clientId,
      clientName: client?.name ?? 'Unknown',
      clientColor: client?.avatarColor ?? 'oklch(0.5 0.005 90)',
      type, status, value: Number(value) || 0,
      startDate, endDate,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="ct-title" className="text-xs">Title *</Label>
        <Input id="ct-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" placeholder="Brand retainer" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Client</Label>
          <Select value={clientId} onValueChange={setClientId}>
            <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select client" /></SelectTrigger>
            <SelectContent>
              {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Type</Label>
          <Select value={type} onValueChange={(v) => setType(v as ContractType)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="retainer">Retainer</SelectItem>
              <SelectItem value="fixed">Fixed</SelectItem>
              <SelectItem value="hourly">Hourly</SelectItem>
              <SelectItem value="nda">NDA</SelectItem>
              <SelectItem value="msa">MSA</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as ContractStatus)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="signed">Signed</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="terminated">Terminated</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="ct-value" className="text-xs">Value ($)</Label>
          <Input id="ct-value" type="number" value={value} onChange={(e) => setValue(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="ct-start" className="text-xs">Start date</Label>
          <Input id="ct-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="ct-end" className="text-xs">End date</Label>
          <Input id="ct-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1.5" />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- Payment form ----------
export interface PaymentFormProps {
  initial?: Partial<Payment>
  onSubmit: (payload: NewEntity<Payment>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function PaymentForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }: PaymentFormProps) {
  const [invoiceNumber, setInvoiceNumber] = React.useState(initial?.invoiceNumber ?? '')
  const [clientName, setClientName] = React.useState(initial?.clientName ?? '')
  const [amount, setAmount] = React.useState(String(initial?.amount ?? ''))
  const [method, setMethod] = React.useState<PaymentMethod>(initial?.method ?? 'bank')
  const [date, setDate] = React.useState(initial?.date ?? new Date().toISOString().split('T')[0])
  const [status, setStatus] = React.useState<PaymentStatus>(initial?.status ?? 'completed')
  const [fee, setFee] = React.useState(String(initial?.fee ?? 0))
  const [color, setColor] = React.useState(initial?.clientColor ?? 'oklch(0.55 0.12 145)')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      invoiceNumber, clientName,
      amount: Number(amount) || 0,
      method, date, status,
      fee: Number(fee) || 0,
      clientColor: color,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="pay-inv" className="text-xs">Invoice #</Label>
          <Input id="pay-inv" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="mt-1.5" placeholder="INV-2025-001" />
        </div>
        <div>
          <Label htmlFor="pay-client" className="text-xs">Client name *</Label>
          <Input id="pay-client" required value={clientName} onChange={(e) => setClientName(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="pay-amount" className="text-xs">Amount ($) *</Label>
          <Input id="pay-amount" type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="pay-fee" className="text-xs">Processing fee ($)</Label>
          <Input id="pay-fee" type="number" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label className="text-xs">Method</Label>
          <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="bank">Bank transfer</SelectItem>
              <SelectItem value="card">Card</SelectItem>
              <SelectItem value="paypal">PayPal</SelectItem>
              <SelectItem value="stripe">Stripe</SelectItem>
              <SelectItem value="wise">Wise</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as PaymentStatus)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="pay-date" className="text-xs">Date</Label>
          <Input id="pay-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5" />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- File form ----------
export interface FileFormProps {
  projects?: Project[]
  initial?: Partial<FileItem>
  onSubmit: (payload: NewEntity<FileItem>) => void
  onCancel?: () => void
  submitLabel?: string
}

/** Detect file type from extension. */
function detectFileType(filename: string): FileType {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'image'
  if (['pdf'].includes(ext)) return 'pdf'
  if (['xls', 'xlsx', 'csv', 'numbers'].includes(ext)) return 'spreadsheet'
  if (['fig', 'sketch', 'xd', 'ai', 'psd'].includes(ext)) return 'design'
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'archive'
  if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)) return 'video'
  if (['mp3', 'wav', 'flac', 'aac', 'ogg'].includes(ext)) return 'audio'
  return 'document'
}

/** Format bytes into human-readable size. */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

export function FileForm({ projects = [], initial, onSubmit, onCancel, submitLabel = 'Save' }: FileFormProps) {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null)
  const [projectId, setProjectId] = React.useState<string>(initial?.clientId ?? '_general')
  const [starred, setStarred] = React.useState(initial?.starred ?? false)
  const [dragOver, setDragOver] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile && !initial?.name) return

    const name = selectedFile?.name ?? initial?.name ?? ''
    const type = selectedFile ? detectFileType(selectedFile.name) : (initial?.type ?? 'document')
    const size = selectedFile ? formatFileSize(selectedFile.size) : (initial?.size ?? '—')
    const actualProjectId = projectId === '_general' ? undefined : projectId
    const project = actualProjectId ? projects.find((p) => p.id === actualProjectId) : undefined

    onSubmit({
      name,
      type,
      size,
      clientId: project?.id,
      projectName: project?.name,
      starred,
    })
  }

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }

  const isEditing = !!initial?.name

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* File upload dropzone (only for new files, not editing) */}
      {!isEditing && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
            dragOver ? 'border-brand bg-brand/5' : 'border-border hover:border-foreground/30 hover:bg-accent/30'
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleFileSelect(file)
            }}
          />
          {selectedFile ? (
            <div className="flex flex-col items-center gap-2">
              <div className="size-10 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
                <Upload className="size-5" />
              </div>
              <div className="text-sm font-medium">{selectedFile.name}</div>
              <div className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)} · {detectFileType(selectedFile.name)}</div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setSelectedFile(null) }}
                className="text-xs text-muted-foreground hover:text-foreground mt-1"
              >
                Remove file
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="size-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
                <Upload className="size-5" />
              </div>
              <div className="text-sm font-medium">Drop a file here or click to browse</div>
              <div className="text-xs text-muted-foreground">Any file type supported</div>
            </div>
          )}
        </div>
      )}

      {/* For editing: show the filename (read-only) */}
      {isEditing && (
        <div>
          <Label className="text-xs">File name</Label>
          <div className="mt-1.5 px-3 h-9 flex items-center rounded-md border border-input bg-muted/30 text-sm text-muted-foreground">
            {initial?.name}
          </div>
        </div>
      )}

      {/* Project dropdown */}
      <div>
        <Label className="text-xs">Project (optional)</Label>
        <Select value={projectId} onValueChange={setProjectId}>
          <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select project" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_general">General (no project)</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                <span className="flex items-center gap-2">
                  <ColorDot color={p.color} />
                  {p.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Star toggle */}
      <label className="flex items-center gap-2 text-sm cursor-pointer">
        <Checkbox checked={starred} onCheckedChange={(v) => setStarred(v === true)} />
        <span>Star this file</span>
      </label>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground" disabled={!selectedFile && !isEditing}>{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- KB Article form ----------
export interface KbArticleFormProps {
  initial?: Partial<KbArticle>
  onSubmit: (payload: NewEntity<KbArticle>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function KbArticleForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }: KbArticleFormProps) {
  const [title, setTitle] = React.useState(initial?.title ?? '')
  const [category, setCategory] = React.useState(initial?.category ?? 'Workflow')
  const [excerpt, setExcerpt] = React.useState(initial?.excerpt ?? '')
  const [content, setContent] = React.useState(initial?.content ?? '')
  const [icon, setIcon] = React.useState(initial?.icon ?? 'FileText')
  const [readTime, setReadTime] = React.useState(String(initial?.readTime ?? 3))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({ title, category, excerpt, content, icon, readTime: Number(readTime) || 3 })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="kb-title" className="text-xs">Title *</Label>
        <Input id="kb-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" placeholder="Onboarding a new client" />
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <Label htmlFor="kb-cat" className="text-xs">Category</Label>
          <Input id="kb-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1.5" placeholder="Workflow" />
        </div>
        <div>
          <Label htmlFor="kb-icon" className="text-xs">Icon (lucide name)</Label>
          <Input id="kb-icon" value={icon} onChange={(e) => setIcon(e.target.value)} className="mt-1.5" placeholder="FileText" />
        </div>
        <div>
          <Label htmlFor="kb-read" className="text-xs">Read time (min)</Label>
          <Input id="kb-read" type="number" value={readTime} onChange={(e) => setReadTime(e.target.value)} className="mt-1.5" />
        </div>
      </div>
      <div>
        <Label htmlFor="kb-excerpt" className="text-xs">Excerpt</Label>
        <Textarea id="kb-excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="mt-1.5" rows={2} placeholder="A short summary..." />
      </div>
      <div>
        <Label htmlFor="kb-content" className="text-xs">Content</Label>
        <Textarea id="kb-content" value={content} onChange={(e) => setContent(e.target.value)} className="mt-1.5 min-h-[200px]" placeholder="Write the article..." />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}

// ---------- Time Entry form (manual) ----------
export interface TimeEntryFormProps {
  projects: Array<{ id: string; name: string; color: string }>
  initial?: Partial<TimeEntry>
  onSubmit: (payload: NewEntity<TimeEntry>) => void
  onCancel?: () => void
  submitLabel?: string
}

export function TimeEntryForm({ projects, initial, onSubmit, onCancel, submitLabel = 'Save' }: TimeEntryFormProps) {
  const [description, setDescription] = React.useState(initial?.description ?? '')
  const [projectId, setProjectId] = React.useState(initial?.clientId ?? projects[0]?.id ?? '')
  const [hours, setHours] = React.useState('1')
  const [minutes, setMinutes] = React.useState('0')
  const [billable, setBillable] = React.useState(initial?.billable ?? true)
  const [startedAt, setStartedAt] = React.useState(initial?.startedAt ?? new Date().toISOString())

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const project = projects.find((p) => p.id === projectId)
    const duration = (Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60
    onSubmit({
      description,
      projectName: project?.name ?? 'Admin',
      projectColor: project?.color ?? 'oklch(0.5 0.005 90)',
      clientId: project?.id ?? '',
      duration,
      startedAt,
      billable,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label className="text-xs">Project</Label>
        <Select value={projectId} onValueChange={setProjectId}>
          <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select project" /></SelectTrigger>
          <SelectContent>
            {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="te-desc" className="text-xs">Description</Label>
        <Input id="te-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1.5" placeholder="What did you work on?" />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="te-h" className="text-xs">Hours</Label>
          <Input id="te-h" type="number" min="0" value={hours} onChange={(e) => setHours(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="te-m" className="text-xs">Minutes</Label>
          <Input id="te-m" type="number" min="0" max="59" value={minutes} onChange={(e) => setMinutes(e.target.value)} className="mt-1.5" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm cursor-pointer">
        <Checkbox checked={billable} onCheckedChange={(v) => setBillable(v === true)} />
        Billable
      </label>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="bg-brand text-brand-foreground">{submitLabel}</Button>
      </div>
    </form>
  )
}
