'use client'

/**
 * Authentication store — bridges the AuthService with React.
 *
 * SOLID — Single Responsibility:
 *   This store owns ONLY the React-facing auth state (current user,
 *   loading, error). It delegates all business logic to AuthService,
 *   which in turn delegates persistence to repositories.
 *
 * SOLID — Dependency Inversion:
 *   The store depends on AuthService (an abstraction), not on
 *   IndexedDB or repositories directly. In production, swap
 *   AuthService with an API-client wrapper — the store stays the same.
 *
 * Persistence: sessionStorage (per-tab login).
 *   The auth state is persisted to `window.sessionStorage` so each
 *   browser tab gets its own independent login. Opening a new tab (or
 *   duplicating the current one) starts a fresh unauthenticated
 *   session — the user must log in again. Closing the tab clears the
 *   session. This mirrors how a real multi-account workflow feels:
 *   one account per tab, no cross-tab leakage.
 */

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { repos } from '@/lib/db'
import { AuthService } from '@/lib/services/auth-service'
import type { User } from '@/lib/types'

// Singleton AuthService instance — created lazily
let _authService: AuthService | null = null
function getAuthService(): AuthService {
  if (!_authService) {
    _authService = new AuthService(repos.users, repos.sessions)
  }
  return _authService
}

/**
 * The user object exposed to the UI. This is the same as the User entity
 * but with convenience fields (initials, color, plan, name) that the
 * existing UI components expect.
 */
export interface AppUser {
  id: string
  name: string
  fullName: string
  username: string
  email: string
  role: string
  plan: 'Free' | 'Pro'
  initials: string
  color: string
  bio: string
  avatar: string
}

function toAppUser(u: User): AppUser {
  return {
    id: u.id,
    name: u.fullName,
    fullName: u.fullName,
    username: u.username,
    email: u.email,
    role: u.role,
    plan: 'Pro',
    initials: u.fullName.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase(),
    color: u.avatar,
    bio: u.bio,
    avatar: u.avatar,
  }
}

interface AuthState {
  user: AppUser | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<AppUser>
  register: (fullName: string, email: string, password: string) => Promise<AppUser>
  logout: () => Promise<void>
  restoreSession: () => Promise<AppUser | null>
  updateUser: (patch: Partial<AppUser>) => void
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null })
        try {
          const auth = getAuthService()
          const result = await auth.login(email, password)
          const appUser = toAppUser(result.user)
          set({ user: appUser, isAuthenticated: true, isLoading: false })
          return appUser
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Login failed'
          set({ isLoading: false, error: msg })
          throw err
        }
      },

      register: async (fullName: string, email: string, password: string) => {
        set({ isLoading: true, error: null })
        try {
          const auth = getAuthService()
          const result = await auth.register(fullName, email, password)
          const appUser = toAppUser(result.user)
          set({ user: appUser, isAuthenticated: true, isLoading: false })
          return appUser
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Registration failed'
          set({ isLoading: false, error: msg })
          throw err
        }
      },

      logout: async () => {
        const auth = getAuthService()
        await auth.logout()
        set({ user: null, isAuthenticated: false })
      },

      restoreSession: async () => {
        set({ isLoading: true })
        try {
          const auth = getAuthService()
          const user = await auth.restoreSession()
          if (user) {
            const appUser = toAppUser(user)
            set({ user: appUser, isAuthenticated: true, isLoading: false })
            return appUser
          }
          set({ user: null, isAuthenticated: false, isLoading: false })
          return null
        } catch {
          set({ user: null, isAuthenticated: false, isLoading: false })
          return null
        }
      },

      updateUser: (patch) =>
        set((s) => ({
          user: s.user
            ? {
                ...s.user,
                ...patch,
                initials: patch.name
                  ? patch.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
                  : s.user.initials,
              }
            : null,
        })),
    }),
    {
      name: 'solo-auth',
      // Per-tab login: sessionStorage is scoped to a single tab and is
      // wiped when the tab closes. Each new tab starts unauthenticated.
      storage: createJSONStorage(() =>
        typeof window !== 'undefined' ? window.sessionStorage : (undefined as unknown as Storage)
      ),
      partialize: (s) => ({
        user: s.user,
        isAuthenticated: s.isAuthenticated,
      }),
    }
  )
)
