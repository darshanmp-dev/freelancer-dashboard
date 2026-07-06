'use client'

/**
 * Reusable entity dialog — rendered via React Portal.
 *
 * WHY PORTAL: `position: fixed` elements are positioned relative to
 * their nearest ancestor with a non-`none` transform/filter/perspective
 * (per CSS spec). Our app wraps each view in `<div className="animate-in-fade">`
 * for the page-transition animation. Even though the keyframe ends at
 * `transform: none`, DURING the 0.32s animation the wrapper has an
 * active transform, which becomes a containing block. That traps any
 * `fixed` dialog inside the view container instead of the viewport.
 *
 * Rendering via `createPortal(..., document.body)` escapes ALL ancestor
 * transforms permanently, so the dialog always overlays the full
 * viewport regardless of where it sits in the React tree.
 *
 * SRP: this component owns the modal chrome (header, close button,
 * backdrop, animations). It does NOT own form state.
 *
 * OCP: new entity types are supported by passing a different child —
 * the dialog itself never needs to change.
 */

import * as React from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface EntityDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}

export function EntityDialog({
  open, onOpenChange, title, description, children, className,
}: EntityDialogProps) {
  // Close on Escape
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  // Lock body scroll while open
  React.useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in-fade"
      onClick={() => onOpenChange(false)}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          'w-full max-w-lg max-h-[90vh] overflow-y-auto bg-card border border-border rounded-xl shadow-float animate-in-scale',
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="size-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground shrink-0"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>,
    document.body
  )
}

/** Confirmation dialog for destructive actions (delete, reset, etc). */
export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel = 'Confirm',
  destructive = false, onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void | Promise<void>
}) {
  return (
    <EntityDialog open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <div className="flex justify-end gap-2">
        <button
          onClick={() => onOpenChange(false)}
          className="h-9 px-4 rounded-md text-sm font-medium border border-border hover:bg-muted transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={async () => {
            await onConfirm()
            onOpenChange(false)
          }}
          className={cn(
            'h-9 px-4 rounded-md text-sm font-medium text-white transition-colors',
            destructive ? 'bg-red-600 hover:bg-red-700' : 'bg-brand hover:bg-brand/90'
          )}
        >
          {confirmLabel}
        </button>
      </div>
    </EntityDialog>
  )
}
