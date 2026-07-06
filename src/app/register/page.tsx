'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-store'
import { useTheme } from 'next-themes'
import { ArrowRight, Sun, Moon, Loader2, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

export default function RegisterPage() {
  const router = useRouter()
  const { register, isAuthenticated } = useAuth()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState<{ name?: string; email?: string; password?: string }>({})

  React.useEffect(() => setMounted(true), [])

  // If the user is already logged in, skip the register form and go straight to the app.
  React.useEffect(() => {
    if (mounted && isAuthenticated) {
      router.replace('/app')
    }
  }, [mounted, isAuthenticated, router])

  // Show a loading state until the client mounts and we've checked the
  // persisted auth state. This prevents the register form from flashing
  // for a split second before the redirect to /app fires.
  if (!mounted || isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="size-6 rounded-full border-2 border-brand border-t-transparent animate-spin" />
      </div>
    )
  }

  const validate = () => {
    const e: typeof errors = {}
    if (!name.trim()) e.name = 'Name is required'
    if (!email) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email'
    if (!password) e.password = 'Password is required'
    else if (password.length < 6) e.password = 'Password must be at least 6 characters'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const user = await register(name, email, password)
      toast.success(`Welcome, ${user.name.split(' ')[0]}!`, { description: 'Your workspace is ready.' })
      router.push('/app')
    } catch (err) {
      toast.error('Registration failed', { description: err instanceof Error ? err.message : 'Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <nav className="h-14 border-b border-border/60 flex items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="size-7 rounded-lg bg-brand text-brand-foreground flex items-center justify-center text-sm font-bold">S</div>
          <span className="font-semibold">Solo</span>
        </Link>
        {mounted && (
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="size-9 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground transition-colors"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        )}
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-semibold tracking-tight mb-1.5">Create your account</h1>
            <p className="text-sm text-muted-foreground">Start managing your freelance business</p>
          </div>

          <div className="flex items-center justify-center gap-4 mb-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Check className="size-3 text-brand" /> 14-day Pro trial</span>
            <span className="flex items-center gap-1"><Check className="size-3 text-brand" /> No card needed</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Full name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className={cn(
                  'w-full h-10 px-3 rounded-lg border bg-background text-sm outline-none transition-all',
                  'focus:ring-2 focus:ring-ring',
                  errors.name ? 'border-red-500' : 'border-input hover:border-foreground/20'
                )}
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={cn(
                  'w-full h-10 px-3 rounded-lg border bg-background text-sm outline-none transition-all',
                  'focus:ring-2 focus:ring-ring',
                  errors.email ? 'border-red-500' : 'border-input hover:border-foreground/20'
                )}
              />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className={cn(
                  'w-full h-10 px-3 rounded-lg border bg-background text-sm outline-none transition-all',
                  'focus:ring-2 focus:ring-ring',
                  errors.password ? 'border-red-500' : 'border-input hover:border-foreground/20'
                )}
              />
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-lg bg-brand text-brand-foreground text-sm font-medium hover:bg-brand/90 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <>Create account <ArrowRight className="size-4" /></>}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="text-brand hover:underline font-medium">Log in</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
