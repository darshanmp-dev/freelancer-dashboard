'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-store'
import { useTheme } from 'next-themes'
import {
  ArrowRight, Check, Clock, Users, FolderKanban, Receipt, Timer,
  Calendar, BarChart3, StickyNote, Zap, Sun, Moon, Star,
  LayoutDashboard, Shield, Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export default function LandingPage() {
  const router = useRouter()
  const isAuthenticated = useAuth((s) => s.isAuthenticated)
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => setMounted(true), [])

  // If the user is already logged in, skip the landing page and go straight to the app.
  React.useEffect(() => {
    if (mounted && isAuthenticated) {
      router.replace('/app')
    }
  }, [mounted, isAuthenticated, router])

  // Once a user has seen the landing page, we mark it in localStorage.
  // On future visits (in any tab, since this is a "have they ever seen
  // the marketing" flag, not per-tab auth state), unauthenticated users
  // go straight to /login instead of seeing the landing page again.
  React.useEffect(() => {
    if (!mounted) return
    try {
      const seen = window.localStorage.getItem('solo:landing-seen')
      if (!seen) {
        window.localStorage.setItem('solo:landing-seen', '1')
      } else if (!isAuthenticated) {
        // Returning visitor who isn't logged in — skip the marketing.
        router.replace('/login')
      }
    } catch {
      // localStorage might be unavailable — ignore
    }
  }, [mounted, isAuthenticated, router])

  // Show a loading state until the client mounts and we've checked the
  // persisted auth state AND the landing-seen flag. This prevents the
  // marketing content from flashing for a split second before any
  // redirect fires.
  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="size-6 rounded-full border-2 border-brand border-t-transparent animate-spin" />
      </div>
    )
  }

  // After mount, if authenticated, show the spinner while the redirect to /app fires.
  if (isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="size-6 rounded-full border-2 border-brand border-t-transparent animate-spin" />
      </div>
    )
  }

  // Not authenticated, but we might still redirect to /login if the
  // landing has been seen before. Show the spinner until that effect
  // has had a chance to run.
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem('solo:landing-seen')) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="size-6 rounded-full border-2 border-brand border-t-transparent animate-spin" />
        </div>
      )
    }
  } catch {
    // localStorage unavailable — render the landing page
  }

  const features = [
    { icon: LayoutDashboard, title: 'Dashboard', desc: 'A calm morning brief — revenue, hours, tasks, and alerts at a glance.' },
    { icon: Users, title: 'Clients', desc: 'Every client relationship in one place — projects, invoices, notes, and history.' },
    { icon: FolderKanban, title: 'Projects', desc: 'Track scope, budget, progress, and deadlines across all active engagements.' },
    { icon: Timer, title: 'Time Tracking', desc: 'One-click timer with live breathing animation. Billable hours logged automatically.' },
    { icon: Calendar, title: 'Calendar', desc: 'Month and week views with events positioned by time. Click to add.' },
    { icon: Receipt, title: 'Invoices', desc: 'Create, send, and track invoices. Get paid faster with status workflows.' },
    { icon: StickyNote, title: 'Markdown Notes', desc: 'Rich markdown editor with formatting toolbar, preview, and project linking.' },
    { icon: BarChart3, title: 'Analytics', desc: 'Revenue vs expenses, utilization rate, top clients — understand your business.' },
  ]

  const pricing = [
    {
      name: 'Free',
      price: '$0',
      period: 'forever',
      features: ['Up to 3 clients', 'Time tracking', 'Basic invoices', 'Calendar'],
      cta: 'Get started',
      highlighted: false,
    },
    {
      name: 'Pro',
      price: '$16',
      period: 'per month',
      features: ['Unlimited clients & projects', 'Time tracking + analytics', 'Invoicing & payments', 'Contracts & CRM', 'Markdown notes', 'Priority support'],
      cta: 'Start free trial',
      highlighted: true,
    },
  ]

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-7 rounded-lg bg-brand text-brand-foreground flex items-center justify-center text-sm font-bold">S</div>
            <span className="font-semibold text-base">Solo</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-2">
            {mounted && (
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="size-9 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
            )}
            {isAuthenticated ? (
              <Link
                href="/app"
                className="h-9 px-4 rounded-lg bg-brand text-brand-foreground text-sm font-medium hover:bg-brand/90 transition-colors flex items-center gap-1.5"
              >
                Open app <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="h-9 px-4 rounded-lg text-sm font-medium hover:bg-muted transition-colors flex items-center"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="h-9 px-4 rounded-lg bg-brand text-brand-foreground text-sm font-medium hover:bg-brand/90 transition-colors flex items-center gap-1.5"
                >
                  Get started <ArrowRight className="size-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-brand/5 via-transparent to-transparent pointer-events-none" />
        <div className="relative mx-auto max-w-4xl px-4 sm:px-6 pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground mb-6 animate-in-fade">
            <Sparkles className="size-3 text-brand" />
            The all-in-one workspace for freelancers
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-balance mb-5 animate-in-fade">
            Run your entire freelance
            <br />
            <span className="text-brand">business from one place.</span>
          </h1>
          <p className="text-lg text-muted-foreground text-pretty max-w-2xl mx-auto mb-8 animate-in-fade">
            Clients, projects, time tracking, invoices, contracts, and analytics — all in a calm,
            focused workspace designed for the way you actually work.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 animate-in-fade">
            <Link
              href="/register"
              className="h-11 px-6 rounded-lg bg-brand text-brand-foreground text-sm font-medium hover:bg-brand/90 transition-colors flex items-center gap-2 shadow-pop"
            >
              Start free — no card required <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/login"
              className="h-11 px-6 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted transition-colors flex items-center"
            >
              I already have an account
            </Link>
          </div>
          <div className="mt-10 flex items-center justify-center gap-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><Check className="size-3.5 text-brand" /> 14-day Pro trial</span>
            <span className="flex items-center gap-1.5"><Check className="size-3.5 text-brand" /> No credit card</span>
            <span className="flex items-center gap-1.5"><Check className="size-3.5 text-brand" /> Cancel anytime</span>
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-semibold tracking-tight mb-3">Everything you need. Nothing you don't.</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            21 views covering your entire workflow — from the first lead to the final invoice.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => (
            <div
              key={f.title}
              className="rounded-xl border border-border bg-card p-5 hover:shadow-card hover:-translate-y-px transition-all animate-in-fade"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div className="size-10 rounded-lg bg-brand/10 text-brand flex items-center justify-center mb-3">
                <f.icon className="size-5" />
              </div>
              <h3 className="font-medium text-sm mb-1">{f.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Split highlight */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-xs text-brand font-medium mb-3">
              <Zap className="size-3.5" /> Built for speed
            </div>
            <h2 className="text-3xl font-semibold tracking-tight mb-4">
              Command palette, keyboard shortcuts, drag-and-drop.
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Press ⌘K to search, navigate, or create anything. Drag tasks across your Kanban board.
              Toggle the sidebar with ⌘\. Every action is one keystroke away.
            </p>
            <ul className="space-y-2.5">
              {[
                '⌘K command palette — search, navigate, create',
                '⌥+letter shortcuts for instant creation',
                'Drag-and-drop tasks and leads',
                'Inline markdown editor with preview',
                'Full IndexedDB persistence — works offline',
                'Light, dark, and system themes',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm">
                  <Check className="size-4 text-brand shrink-0" /> {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <div className="rounded-lg bg-muted/50 p-4 font-mono text-xs space-y-1">
              <div className="text-muted-foreground">⌘K</div>
              <div className="flex items-center gap-2 text-foreground"><ArrowRight className="size-3 text-brand" /> Quick Actions</div>
              <div className="pl-4 text-muted-foreground">New client ⌥C</div>
              <div className="pl-4 text-muted-foreground">New project ⌥P</div>
              <div className="pl-4 text-muted-foreground">New task ⌥T</div>
              <div className="pl-4 text-muted-foreground">Start timer ⌥S</div>
              <div className="pl-4 text-muted-foreground">New invoice ⌥I</div>
              <div className="pl-4 text-muted-foreground">New note ⌥N</div>
              <div className="mt-2 pt-2 border-t border-border text-muted-foreground">Navigate</div>
              <div className="pl-4 text-muted-foreground">Dashboard, Clients, Projects...</div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-semibold tracking-tight mb-3">Simple pricing</h2>
          <p className="text-muted-foreground">Start free. Upgrade when you're ready.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {pricing.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                'rounded-2xl border p-6 transition-all',
                plan.highlighted
                  ? 'border-brand bg-brand/5 shadow-card'
                  : 'border-border bg-card hover:shadow-card'
              )}
            >
              {plan.highlighted && (
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand mb-3">
                  <Star className="size-3 fill-current" /> Most popular
                </div>
              )}
              <h3 className="font-semibold text-lg mb-1">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-3xl font-semibold tabular-nums">{plan.price}</span>
                <span className="text-sm text-muted-foreground">{plan.period}</span>
              </div>
              <ul className="space-y-2 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check className="size-4 text-brand shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/register"
                className={cn(
                  'h-10 w-full rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5',
                  plan.highlighted
                    ? 'bg-brand text-brand-foreground hover:bg-brand/90'
                    : 'border border-border hover:bg-muted'
                )}
              >
                {plan.cta} <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 sm:px-6 py-16">
        <h2 className="text-3xl font-semibold tracking-tight text-center mb-10">Frequently asked</h2>
        <div className="space-y-4">
          {[
            { q: 'Do I need a credit card to sign up?', a: 'No. You can start on the Free plan immediately, and the 14-day Pro trial requires no card.' },
            { q: 'Is my data stored locally?', a: 'Yes. All data is stored in your browser\'s IndexedDB, so it works offline and never leaves your device.' },
            { q: 'Can I switch between light and dark mode?', a: 'Yes — light, dark, and system themes are all supported, with a toggle in the sidebar and settings.' },
            { q: 'Does it work on mobile?', a: 'Yes. The app is fully responsive with a mobile bottom bar and drawer navigation.' },
          ].map((faq) => (
            <div key={faq.q} className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-medium text-sm mb-1.5">{faq.q}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <div className="rounded-2xl bg-brand text-brand-foreground p-10 text-center">
          <Shield className="size-8 mx-auto mb-4 opacity-80" />
          <h2 className="text-2xl font-semibold mb-2">Ready to take control of your freelance business?</h2>
          <p className="opacity-80 mb-6 max-w-md mx-auto">Join thousands of freelancers who run their entire operation from one calm workspace.</p>
          <Link
            href="/register"
            className="inline-flex h-11 px-6 rounded-lg bg-brand-foreground text-brand text-sm font-medium hover:opacity-90 transition-opacity items-center gap-2"
          >
            Get started free <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="size-5 rounded bg-brand text-brand-foreground flex items-center justify-center text-[10px] font-bold">S</div>
            <span>Solo — The Freelance OS</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <Link href="/login" className="hover:text-foreground transition-colors">Log in</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
