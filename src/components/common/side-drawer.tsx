'use client'

/**
 * Side drawer — right-side slide-in panel, rendered via React Portal.
 *
 * Same containing-block rationale as EntityDialog: we portal to
 * document.body so the drawer overlays the full viewport regardless
 * of ancestor transforms.
 *
 * SRP: owns the drawer chrome (backdrop, slide animation, close
 * button, ESC handler, body-scroll lock). Content is passed as children.
 */

import * as React from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SideDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
  /** Drawer width — Tailwind class, defaults to max-w-md. */
  widthClassName?: string
}

export function SideDrawer({
  open, onOpenChange, children, widthClassName = 'w-full max-w-md',
}: SideDrawerProps) {
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  React.useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
      onClick={() => onOpenChange(false)}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          'absolute right-0 top-0 bottom-0 bg-card shadow-float border-l border-border overflow-y-auto',
          widthClassName
        )}
        style={{ animation: 'slideInRight 0.3s cubic-bezier(0.16,1,0.3,1)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(20px); opacity: 0 }
          to { transform: none; opacity: 1 }
        }
      `}</style>
    </div>,
    document.body
  )
}

/** Close button for use inside drawer headers. */
export function DrawerCloseButton({ onClose, label = 'Close' }: { onClose: () => void; label?: string }) {
  return (
    <button
      onClick={onClose}
      className="size-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground"
      aria-label={label}
    >
      <X className="size-4" />
    </button>
  )
}
