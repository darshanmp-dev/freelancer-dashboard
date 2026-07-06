'use client'

/**
 * Database bootstrap provider.
 *
 * SRP: This component owns ONE job — make sure IndexedDB is open and
 * seeded before the rest of the app renders data-dependent UI.
 *
 * It exposes a tiny context so any descendant can render a loading
 * state or trigger a re-seed without prop-drilling.
 */

import * as React from 'react'
import { ensureSeeded, isSeeded, wipeAllData } from '@/lib/db'

type Status = 'idle' | 'seeding' | 'ready' | 'error'

interface DatabaseContextValue {
  status: Status
  error: Error | null
  /** Re-run seeding (idempotent — only seeds empty stores). */
  reseed: () => Promise<void>
  /** Drop all data and reseed (Settings → Reset workspace). */
  reset: () => Promise<void>
}

const DatabaseContext = React.createContext<DatabaseContextValue | null>(null)

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = React.useState<Status>(() =>
    typeof window !== 'undefined' && isSeeded() ? 'ready' : 'idle'
  )
  const [error, setError] = React.useState<Error | null>(null)

  const seedOnce = React.useCallback(async () => {
    setStatus('seeding')
    setError(null)
    try {
      await ensureSeeded()
      setStatus('ready')
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)))
      setStatus('error')
    }
  }, [])

  React.useEffect(() => {
    if (status === 'idle' || status === 'error') seedOnce()
  }, [status, seedOnce])

  const reseed = React.useCallback(() => seedOnce(), [seedOnce])

  const reset = React.useCallback(async () => {
    setStatus('seeding')
    try {
      await wipeAllData()
      await ensureSeeded()
      setStatus('ready')
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)))
      setStatus('error')
    }
  }, [])

  const value = React.useMemo<DatabaseContextValue>(
    () => ({ status, error, reseed, reset }),
    [status, error, reseed, reset]
  )

  return <DatabaseContext.Provider value={value}>{children}</DatabaseContext.Provider>
}

export function useDatabase() {
  const ctx = React.useContext(DatabaseContext)
  if (!ctx) throw new Error('useDatabase must be used inside <DatabaseProvider>')
  return ctx
}
