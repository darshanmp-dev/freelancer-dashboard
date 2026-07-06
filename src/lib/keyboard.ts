'use client'

import { useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import type { ViewId } from '@/lib/types'

const viewShortcuts: Record<string, ViewId> = {
  '1': 'dashboard',
  '2': 'clients',
  '3': 'projects',
  '4': 'tasks',
  '5': 'time',
  '6': 'invoices',
  '7': 'notes',
  '8': 'messages',
  '9': 'calendar',
}

const altShortcuts: Record<string, ViewId> = {
  c: 'clients',
  p: 'projects',
  t: 'tasks',
  s: 'time',
  i: 'invoices',
  n: 'notes',
  e: 'expenses',
  l: 'leads',
}

export function useKeyboardShortcuts() {
  const { toggleCommand, toggleSidebar, setView, requestCreate } = useAppStore()

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        target.getAttribute('role') === 'textbox'

      // ⌘K / Ctrl+K — Command palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        toggleCommand()
        return
      }

      // ⌘\ — Toggle sidebar
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        toggleSidebar()
        return
      }

      // If typing in an input, skip the rest
      if (isInput) return

      // ⌥ + letter — quick create: navigate to the view AND open its create dialog
      if (e.altKey && !e.metaKey && !e.ctrlKey) {
        const key = e.key.toLowerCase()
        if (altShortcuts[key]) {
          e.preventDefault()
          requestCreate(altShortcuts[key])
        }
      }

      // Plain number with no modifiers — navigate views
      if (!e.metaKey && !e.ctrlKey && !e.altKey && viewShortcuts[e.key]) {
        e.preventDefault()
        setView(viewShortcuts[e.key])
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [toggleCommand, toggleSidebar, setView, requestCreate])
}
