'use client'

/**
 * Authentication Service.
 *
 * SOLID — Single Responsibility:
 *   This module owns ONLY auth business logic (register, login, logout,
 *   session restore). It delegates persistence to UserRepository and
 *   SessionRepository (the abstractions), never to IndexedDB directly.
 *
 * SOLID — Dependency Inversion:
 *   Depends on Repository<User> and Repository<Session> interfaces,
 *   not concrete classes. In production, swap these for API-client
 *   wrappers without touching this service.
 *
 * Design notes:
 *   - Passwords are stored in plain text in IndexedDB for the demo.
 *     In production, hash them server-side and never store in IDB.
 *   - Sessions use a simple token + expiry. The token is stored in
 *     sessionStorage (per-tab login) for fast access, and the full
 *     session record is in IndexedDB for validation.
 *   - Replacing this with a real backend: swap the repository calls
 *     with fetch() calls to /api/auth/*. The function signatures stay
 *     the same.
 */

import type { User, Session } from '@/lib/types'
import type { Repository, NewEntity } from '@/lib/db/repository'

const SESSION_KEY = 'solo-session-token'
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export interface AuthResult {
  user: User
  session: Session
}

export class AuthService {
  constructor(
    private userRepo: Repository<User>,
    private sessionRepo: Repository<Session>,
  ) {}

  /** Register a new user. Throws if email or username is taken. */
  async register(fullName: string, email: string, password: string, username?: string): Promise<AuthResult> {
    // Validate
    if (!fullName.trim()) throw new Error('Name is required')
    if (!email.trim()) throw new Error('Email is required')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email format')
    if (password.length < 6) throw new Error('Password must be at least 6 characters')

    // Auto-generate username from email if not provided
    const finalUsername = (username || email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_]/g, '_')

    // Check uniqueness
    const allUsers = await this.userRepo.list()
    if (allUsers.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('Email already registered')
    }
    if (allUsers.some((u) => u.username.toLowerCase() === finalUsername.toLowerCase())) {
      throw new Error('Username already taken')
    }

    // Create user
    const colors = [
      'oklch(0.55 0.12 145)', 'oklch(0.65 0.13 25)', 'oklch(0.55 0.1 230)',
      'oklch(0.6 0.11 70)', 'oklch(0.5 0.08 300)', 'oklch(0.65 0.14 340)',
      'oklch(0.6 0.1 200)', 'oklch(0.55 0.1 150)',
    ]
    const userInput: NewEntity<User> = {
      username: finalUsername,
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      password,
      avatar: colors[Math.floor(Math.random() * colors.length)],
      role: 'Freelancer',
      bio: '',
    }
    const user = await this.userRepo.create(userInput)

    // Create session
    const session = await this.createSession(user.id)

    return { user, session }
  }

  /** Authenticate against the users store and create a session. */
  async login(email: string, password: string): Promise<AuthResult> {
    if (!email.trim()) throw new Error('Email is required')
    if (!password) throw new Error('Password is required')

    const allUsers = await this.userRepo.list()
    const user = allUsers.find((u) => u.email.toLowerCase() === email.toLowerCase().trim())

    if (!user) throw new Error('No account found with this email')
    if (user.password !== password) throw new Error('Incorrect password')

    const session = await this.createSession(user.id)
    return { user, session }
  }

  /** Clear the active session. */
  async logout(): Promise<void> {
    const token = this.getSessionToken()
    if (token) {
      const allSessions = await this.sessionRepo.list()
      const session = allSessions.find((s) => s.token === token)
      if (session) {
        await this.sessionRepo.remove(session.id)
      }
    }
    this.clearSessionToken()
  }

  /** Restore session from IndexedDB on app startup. Returns null if no valid session. */
  async restoreSession(): Promise<User | null> {
    const token = this.getSessionToken()
    if (!token) return null

    const allSessions = await this.sessionRepo.list()
    const session = allSessions.find((s) => s.token === token)

    if (!session) {
      this.clearSessionToken()
      return null
    }

    // Check expiry
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      await this.sessionRepo.remove(session.id)
      this.clearSessionToken()
      return null
    }

    const user = await this.userRepo.findById(session.userId)
    return user ?? null
  }

  /** Search users by username or full name (excluding self). */
  async searchUsers(query: string, excludeUserId?: string): Promise<User[]> {
    const allUsers = await this.userRepo.list()
    const q = query.toLowerCase().trim()
    return allUsers.filter(
      (u) =>
        u.id !== excludeUserId &&
        (u.username.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q))
    )
  }

  /** Get a user by ID. */
  async getUserById(id: string): Promise<User | undefined> {
    return this.userRepo.findById(id)
  }

  // ---------- Private helpers ----------

  private async createSession(userId: string): Promise<Session> {
    const token = `${userId}_${Date.now()}_${Math.random().toString(36).slice(2)}`
    const now = new Date()
    const sessionInput: NewEntity<Session> = {
      userId,
      token,
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
    }
    const session = await this.sessionRepo.create(sessionInput)
    this.setSessionToken(token)
    return session
  }

  private getSessionToken(): string | null {
    if (typeof window === 'undefined') return null
    return window.sessionStorage.getItem(SESSION_KEY)
  }

  private setSessionToken(token: string): void {
    if (typeof window === 'undefined') return
    window.sessionStorage.setItem(SESSION_KEY, token)
  }

  private clearSessionToken(): void {
    if (typeof window === 'undefined') return
    window.sessionStorage.removeItem(SESSION_KEY)
  }
}
