'use client'

/**
 * Accessible Toggle Switch.
 *
 * This fixes the previous implementation, which rendered a <button>
 * without `role="switch"`, `aria-checked`, or keyboard semantics. That
 * made it invisible to assistive tech and to automation.
 *
 * Now: proper WAI-ARIA switch with role + aria-checked, full keyboard
 * support (Space / Enter to toggle), and focus-visible ring.
 *
 * SRP: this component owns presentation + accessibility of a boolean
 * toggle. It does NOT own the persistence of the value — that's the
 * caller's responsibility via `checked` / `onCheckedChange`.
 */

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ToggleProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  'aria-label'?: string
  className?: string
  id?: string
}

export const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(
  function Toggle(
    { checked, onCheckedChange, disabled, className, id, ...rest },
    ref
  ) {
    const handleKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (!disabled) onCheckedChange(!checked)
      }
    }

    return (
      <button
        ref={ref}
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onCheckedChange(!checked)}
        onKeyDown={handleKey}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-brand' : 'bg-muted',
          className
        )}
        {...rest}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none block size-4 rounded-full bg-white shadow-soft transition-transform',
            checked ? 'translate-x-4' : 'translate-x-0.5'
          )}
        />
      </button>
    )
  }
)
