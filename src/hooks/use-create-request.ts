'use client'

/**
 * useCreateRequest — bridge between global "quick action" entry points
 * and a view's local create-dialog state.
 *
 * Problem: The topbar "New" dropdown, command palette, and dashboard
 * buttons call `requestCreate(viewId)` which navigates + sets a
 * `pendingCreateFor` signal. But the target view's dialog state is
 * local. We need a clean way for each view to react to its own signal.
 *
 * Solution: This hook subscribes to `pendingCreateFor`. When it
 * matches the `view` argument, it calls `onOpen()` (which the view
 * uses to set its `formOpen = true`) and then consumes the signal
 * so it doesn't re-fire on every render.
 *
 * SRP: the hook owns ONLY the signal subscription + consumption.
 * The view owns its dialog state. The entry point owns triggering.
 *
 * Usage in a view:
 *   const [formOpen, setFormOpen] = React.useState(false)
 *   useCreateRequest('clients', () => setFormOpen(true))
 */

import { useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import type { ViewId } from '@/lib/types'

export function useCreateRequest(view: ViewId, onOpen: () => void) {
  const pendingCreateFor = useAppStore((s) => s.pendingCreateFor)
  const consumeCreateRequest = useAppStore((s) => s.consumeCreateRequest)

  useEffect(() => {
    if (pendingCreateFor === view) {
      // Defer the open call to the next tick so the view has finished
      // mounting after the navigation. This avoids React state-batching
      // issues where setView + setFormOpen in the same commit could
      // get dropped.
      const id = requestAnimationFrame(() => {
        onOpen()
        consumeCreateRequest()
      })
      return () => cancelAnimationFrame(id)
    }
  }, [pendingCreateFor, view, onOpen, consumeCreateRequest])
}
