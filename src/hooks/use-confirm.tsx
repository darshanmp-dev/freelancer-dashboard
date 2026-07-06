'use client'

/**
 * Confirmation hook for destructive actions.
 *
 * SRP: encapsulates the "are you sure?" flow so views don't have to
 * reimplement open/close state and a ConfirmDialog each time.
 *
 * Usage:
 *   const { confirm, dialog } = useConfirm()
 *   <button onClick={() => confirm({ title: 'Delete?', description: '...', onConfirm: async () => await del(id) })}>Delete</button>
 *   {dialog}
 */

import * as React from 'react'
import { ConfirmDialog } from '@/components/common/entity-dialog'

interface ConfirmOptions {
  title: string
  description: string
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void | Promise<void>
}

export function useConfirm() {
  const [state, setState] = React.useState<{
    open: boolean
    opts: ConfirmOptions | null
  }>({ open: false, opts: null })

  const confirm = React.useCallback((opts: ConfirmOptions) => {
    setState({ open: true, opts })
  }, [])

  const dialog = (
    <ConfirmDialog
      open={state.open}
      onOpenChange={(open) => setState((s) => ({ ...s, open }))}
      title={state.opts?.title ?? ''}
      description={state.opts?.description ?? ''}
      confirmLabel={state.opts?.confirmLabel}
      destructive={state.opts?.destructive}
      onConfirm={async () => {
        if (state.opts) await state.opts.onConfirm()
      }}
    />
  )

  return { confirm, dialog }
}
