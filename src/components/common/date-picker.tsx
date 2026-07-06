'use client'

/**
 * DatePicker — a popover-based date picker that matches the app's design.
 *
 * Replaces the basic `<input type="date">` with:
 *   - A styled trigger button showing the selected date (or placeholder)
 *   - A popover containing the shadcn Calendar component
 *   - Calendar icon + clean typography
 *
 * SRP: owns date selection UI only. The parent owns the value + onChange.
 */

import * as React from 'react'
import { CalendarIcon } from 'lucide-react'
import { format, parseISO, isValid } from 'date-fns'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export interface DatePickerProps {
  value: string // ISO date string (YYYY-MM-DD)
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  id?: string
  'aria-label'?: string
}

export function DatePicker({
  value, onChange, placeholder = 'Pick a date', className, id, ...rest
}: DatePickerProps) {
  // Parse the ISO string into a Date for the calendar
  const selectedDate = React.useMemo(() => {
    if (!value) return undefined
    const d = parseISO(value)
    return isValid(d) ? d : undefined
  }, [value])

  const [open, setOpen] = React.useState(false)

  const handleSelect = (d: Date | undefined) => {
    if (d) {
      onChange(format(d, 'yyyy-MM-dd'))
      setOpen(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          className={cn(
            'flex h-9 w-full items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-left',
            'hover:border-foreground/20 transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-ring',
            !value && 'text-muted-foreground',
            className
          )}
          aria-label={rest['aria-label'] || 'Pick a date'}
        >
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
          {value ? (
            <span className="truncate">
              {format(parseISO(value), 'MMM d, yyyy')}
            </span>
          ) : (
            <span className="truncate">{placeholder}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={handleSelect}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  )
}
