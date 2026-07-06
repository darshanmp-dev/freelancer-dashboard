'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useKeyboardShortcuts } from '@/lib/keyboard'
import { useAuth } from '@/lib/auth-store'
import { Sidebar, MobileNav, MobileBottomBar } from './sidebar'
import { Topbar } from './topbar'
import { CommandPalette } from './command-palette'

export function AppShell({ children }: { children: React.ReactNode }) {
  useKeyboardShortcuts()
  const router = useRouter()
  const logout = useAuth((s) => s.logout)

  // Guard: detect if the user's session has been cleared from
  // sessionStorage while the app is running (e.g. the user opened
  // DevTools and cleared storage, or the browser purged it). The
  // zustand `persist` middleware only reads from storage on initial
  // mount — it does NOT detect external mutations, and there's no
  // native event for same-tab sessionStorage changes. So we poll.
  //
  // We check on mount, on every visibility change (tab switch back),
  // and on a 2-second interval. If the auth data is gone, we log out
  // and redirect to /login immediately.
  const loggingOutRef = React.useRef(false)
  React.useEffect(() => {
    const checkSession = () => {
      // If we've already initiated a logout, don't fire again.
      if (loggingOutRef.current) return
      // If the in-memory state already says unauthenticated, the
      // /app page guard will handle the redirect — nothing to do here.
      if (!useAuth.getState().isAuthenticated) return

      try {
        const authData = window.sessionStorage.getItem('solo-auth')
        const token = window.sessionStorage.getItem('solo-session-token')
        // If either the persisted auth store OR the session token is
        // missing, the user is no longer authenticated. Log them out.
        if (!authData || !token) {
          loggingOutRef.current = true
          void logout()
          router.replace('/login')
        }
      } catch {
        // sessionStorage might be unavailable — treat as logged out
        loggingOutRef.current = true
        void logout()
        router.replace('/login')
      }
    }

    // Check immediately on mount.
    checkSession()

    // Check when the tab becomes visible again (user switched away
    // and came back — they might have cleared storage in another tab
    // or in DevTools while away).
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkSession()
    }
    document.addEventListener('visibilitychange', onVisibility)

    // Poll every 2 seconds as a safety net. sessionStorage changes in
    // the same tab don't fire any event, so this is the only way to
    // catch a manual clear via DevTools. 2s is frequent enough to feel
    // instant but cheap enough to have no performance impact.
    const interval = setInterval(checkSession, 2000)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      clearInterval(interval)
    }
  }, [logout, router])

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <MobileNav />

      <div className="flex-1 flex flex-col min-w-0 relative">
        <Topbar />
        <main className="flex-1 overflow-y-auto overflow-x-hidden pb-16 md:pb-0">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>

      <MobileBottomBar />
      <CommandPalette />
    </div>
  )
}
