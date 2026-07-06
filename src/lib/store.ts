'use client'

import { create } from 'zustand'
import type { ViewId } from './types'

interface AppState {
  // Navigation
  currentView: ViewId
  setView: (view: ViewId) => void

  /**
   * When set, the target view should open its "create" dialog on mount.
   * The signal is consumed (cleared) by the view's effect once it has
   * acted on it. This lets quick-action entry points (topbar "New"
   * dropdown, command palette, dashboard buttons, keyboard shortcuts)
   * navigate AND open the form in one user action.
   */
  pendingCreateFor: ViewId | null
  requestCreate: (view: ViewId) => void
  consumeCreateRequest: () => void

  // Sidebar
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void

  // Command palette
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  toggleCommand: () => void

  // Notifications panel
  notifOpen: boolean
  setNotifOpen: (open: boolean) => void

  // Selected entities (for detail panels)
  selectedClientId: string | null
  selectedProjectId: string | null
  selectedTaskId: string | null
  setSelectedClient: (id: string | null) => void
  setSelectedProject: (id: string | null) => void
  setSelectedTaskId: (id: string | null) => void

  // Mobile sidebar
  mobileNavOpen: boolean
  setMobileNavOpen: (open: boolean) => void

  // Theme
  theme: 'light' | 'dark' | 'system'
  setTheme: (theme: 'light' | 'dark' | 'system') => void
}

// Persist the current view to sessionStorage so a page reload restores
// the user to the same view they were on (Messages, Tasks, etc.)
// instead of always falling back to the Dashboard. sessionStorage is
// per-tab, which matches the per-tab auth model.
const VIEW_STORAGE_KEY = 'solo-current-view'

function getInitialView(): ViewId {
  if (typeof window === 'undefined') return 'dashboard'
  try {
    const stored = window.sessionStorage.getItem(VIEW_STORAGE_KEY)
    if (stored) return stored as ViewId
  } catch {
    // sessionStorage might be unavailable (private mode, etc.) — fall through
  }
  return 'dashboard'
}

export const useAppStore = create<AppState>((set) => ({
  currentView: getInitialView(),
  setView: (view) => {
    set({ currentView: view, mobileNavOpen: false })
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(VIEW_STORAGE_KEY, view)
      } catch {
        // ignore — non-critical
      }
    }
  },

  pendingCreateFor: null,
  /** Navigate to `view` AND signal it to open its create dialog. */
  requestCreate: (view) => {
    set({ currentView: view, pendingCreateFor: view, mobileNavOpen: false })
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(VIEW_STORAGE_KEY, view)
      } catch {
        // ignore — non-critical
      }
    }
  },
  /** Called by the target view after it has opened its dialog. */
  consumeCreateRequest: () => set({ pendingCreateFor: null }),

  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open }),
  toggleCommand: () => set((s) => ({ commandOpen: !s.commandOpen })),

  notifOpen: false,
  setNotifOpen: (open) => set({ notifOpen: open }),

  selectedClientId: null,
  selectedProjectId: null,
  selectedTaskId: null,
  setSelectedClient: (id) => set({ selectedClientId: id }),
  setSelectedProject: (id) => set({ selectedProjectId: id }),
  setSelectedTaskId: (id) => set({ selectedTaskId: id }),

  mobileNavOpen: false,
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),

  theme: 'system',
  setTheme: (theme) => set({ theme }),
}))
