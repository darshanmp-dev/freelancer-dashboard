'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useAuth } from '@/lib/auth-store'
import {
  PageHeader, ColorAvatar,
} from '@/components/common'
import { Toggle } from '@/components/common/toggle'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useTheme } from 'next-themes'
import {
  Settings as Cog, User, Bell, CreditCard, Palette, Keyboard,
  Globe, Shield, Check, Sun, Moon, Monitor, Mail, Phone,
  Calendar, DollarSign, ChevronRight, Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { repos } from '@/lib/db'
import { useDatabase } from '@/components/providers/database-provider'

export function SettingsView() {
  const [tab, setTab] = React.useState('profile')
  const { theme, setTheme } = useTheme()
  const { reset } = useDatabase()
  const authUser = useAuth((s) => s.user)
  const updateUser = useAuth((s) => s.updateUser)
  const currentUser = authUser ?? { name: '', email: '', role: '', initials: '', color: '', plan: 'Free' }
  const [twoFactorEnabled, setTwoFactorEnabled] = React.useState(false)
  const [notifPrefs, setNotifPrefs] = React.useState({
    email: true,
    desktop: true,
    mobile: false,
    weekly: true,
    invoices: true,
    messages: true,
    meetings: true,
    marketing: false,
  })

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Manage your account, preferences, and integrations."
        icon={Cog}
      />

      <Tabs value={tab} onValueChange={setTab} className="grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-6">
        <TabsList className="flex flex-col h-auto bg-transparent border-0 p-0 gap-0.5 sticky top-4 self-start">
          {[
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'appearance', label: 'Appearance', icon: Palette },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'billing', label: 'Billing', icon: CreditCard },
            { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
            { id: 'integrations', label: 'Integrations', icon: Zap },
            { id: 'security', label: 'Security', icon: Shield },
          ].map((t) => {
            const Icon = t.icon
            return (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className={cn(
                  'justify-start gap-2.5 h-9 px-3 text-sm data-[state=active]:bg-accent data-[state=active]:shadow-none border border-transparent data-[state=active]:border-border rounded-md',
                  tab === t.id ? 'text-foreground' : 'text-muted-foreground'
                )}
              >
                <Icon className="size-4" />
                {t.label}
              </TabsTrigger>
            )
          })}
        </TabsList>

        <div className="space-y-6">
          {/* Profile */}
          <TabsContent value="profile" className="mt-0 space-y-6">
            <Card className="p-6 shadow-soft">
              <div className="flex items-center gap-4 mb-6">
                <ColorAvatar initials={currentUser.initials} color={currentUser.color} size="xl" />
                <div>
                  <Button size="sm" variant="outline">Change avatar</Button>
                  <p className="text-xs text-muted-foreground mt-2">JPG, PNG or GIF. 1MB max.</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Full name</Label>
                  <Input defaultValue={currentUser.name} className="mt-1.5" />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input defaultValue={currentUser.email} className="mt-1.5" />
                </div>
                <div>
                  <Label className="text-xs">Role / Title</Label>
                  <Input defaultValue={currentUser.role} className="mt-1.5" />
                </div>
                <div>
                  <Label className="text-xs">Timezone</Label>
                  <Input defaultValue="GMT+0:00" className="mt-1.5" />
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-border">
                <h3 className="text-sm font-medium mb-4">Business profile</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs">Business name</Label>
                    <Input defaultValue="Studio Mira" className="mt-1.5" />
                  </div>
                  <div>
                    <Label className="text-xs">Default currency</Label>
                    <Input defaultValue="USD ($)" className="mt-1.5" />
                  </div>
                  <div>
                    <Label className="text-xs">Hourly rate</Label>
                    <Input defaultValue="$95/hr" className="mt-1.5" />
                  </div>
                  <div>
                    <Label className="text-xs">Invoice prefix</Label>
                    <Input defaultValue="INV-2025-" className="mt-1.5" />
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-border flex justify-end gap-2">
                <Button variant="outline">Cancel</Button>
                <Button className="bg-brand text-brand-foreground" onClick={() => toast.success('Profile saved')}>Save changes</Button>
              </div>
            </Card>
          </TabsContent>

          {/* Appearance */}
          <TabsContent value="appearance" className="mt-0 space-y-6">
            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-1">Theme</h2>
              <p className="text-xs text-muted-foreground mb-5">Choose how Solo looks to you.</p>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ].map((opt) => {
                  const Icon = opt.icon
                  const active = theme === opt.id
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setTheme(opt.id)}
                      className={cn(
                        'relative rounded-xl border-2 p-4 transition-all text-left',
                        active ? 'border-brand bg-brand/5' : 'border-border hover:border-foreground/20'
                      )}
                    >
                      <Icon className={cn('size-5 mb-2', active ? 'text-brand' : 'text-muted-foreground')} />
                      <div className="text-sm font-medium">{opt.label}</div>
                      {active && (
                        <div className="absolute top-2 right-2 size-4 rounded-full bg-brand text-brand-foreground flex items-center justify-center">
                          <Check className="size-3" />
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </Card>

            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-1">Accent color</h2>
              <p className="text-xs text-muted-foreground mb-5">Used for highlights, buttons, and brand elements.</p>
              <div className="flex gap-2 flex-wrap">
                {[
                  { color: 'oklch(0.45 0.05 145)', name: 'Sage' },
                  { color: 'oklch(0.55 0.2 25)', name: 'Terracotta' },
                  { color: 'oklch(0.5 0.15 230)', name: 'Ocean' },
                  { color: 'oklch(0.5 0.18 300)', name: 'Plum' },
                  { color: 'oklch(0.55 0.18 340)', name: 'Rose' },
                  { color: 'oklch(0.6 0.13 70)', name: 'Honey' },
                ].map((c, i) => (
                  <button
                    key={c.name}
                    className="size-10 rounded-full ring-2 ring-offset-2 ring-offset-background transition-transform hover:scale-110"
                    style={{ backgroundColor: c.color, '--tw-ring-color': i === 0 ? c.color : 'transparent' }}
                    title={c.name}
                  />
                ))}
              </div>
            </Card>

            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-1">Density</h2>
              <p className="text-xs text-muted-foreground mb-5">Adjust spacing between elements.</p>
              <div className="grid grid-cols-3 gap-3">
                {['Comfortable', 'Cozy', 'Compact'].map((d, i) => (
                  <button
                    key={d}
                    className={cn(
                      'rounded-xl border-2 p-4 text-sm font-medium transition-all',
                      i === 0 ? 'border-brand bg-brand/5' : 'border-border hover:border-foreground/20'
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Notifications */}
          <TabsContent value="notifications" className="mt-0 space-y-6">
            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-1">Delivery channels</h2>
              <p className="text-xs text-muted-foreground mb-5">Where should we send notifications?</p>
              <div className="space-y-4">
                {[
                  { id: 'email', label: 'Email', desc: 'mira@studiomira.co' },
                  { id: 'desktop', label: 'Desktop', desc: 'Browser push notifications' },
                  { id: 'mobile', label: 'Mobile push', desc: 'Coming soon — iOS & Android' },
                ].map((ch) => (
                  <div key={ch.id} className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">{ch.label}</div>
                      <div className="text-xs text-muted-foreground">{ch.desc}</div>
                    </div>
                    <Toggle
                      checked={notifPrefs[ch.id as keyof typeof notifPrefs] as boolean}
                      onCheckedChange={(v) => setNotifPrefs((p) => ({ ...p, [ch.id]: v }))}
                      aria-label={ch.label}
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-1">Notification types</h2>
              <p className="text-xs text-muted-foreground mb-5">Choose what you want to be notified about.</p>
              <div className="space-y-4">
                {[
                  { id: 'invoices', label: 'Invoices & payments', desc: 'When invoices are sent, paid, or overdue' },
                  { id: 'messages', label: 'Client messages', desc: 'When you receive a new message' },
                  { id: 'meetings', label: 'Meetings & events', desc: 'Reminders before scheduled meetings' },
                  { id: 'weekly', label: 'Weekly digest', desc: 'A summary every Monday morning' },
                  { id: 'marketing', label: 'Product updates', desc: 'New features and tips' },
                ].map((t) => (
                  <div key={t.id} className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">{t.label}</div>
                      <div className="text-xs text-muted-foreground">{t.desc}</div>
                    </div>
                    <Toggle
                      checked={notifPrefs[t.id as keyof typeof notifPrefs] as boolean}
                      onCheckedChange={(v) => setNotifPrefs((p) => ({ ...p, [t.id]: v }))}
                      aria-label={t.label}
                    />
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Billing */}
          <TabsContent value="billing" className="mt-0 space-y-6">
            <Card className="p-6 shadow-soft bg-gradient-to-br from-brand/5 to-card">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="text-xs text-brand font-medium uppercase tracking-wide mb-1">Current plan</div>
                  <div className="text-2xl font-semibold">{currentUser.plan}</div>
                  <div className="text-sm text-muted-foreground mt-1">$16/month · billed annually</div>
                </div>
                <Button variant="outline">Manage plan</Button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-border">
                {['Unlimited clients & projects', 'Time tracking', 'Invoicing & payments', 'Calendar & meetings', 'Analytics & reports', 'Priority support'].map((f) => (
                  <div key={f} className="flex items-center gap-2 text-sm">
                    <Check className="size-4 text-brand" />
                    {f}
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-4">Payment method</h2>
              <div className="flex items-center gap-3 p-3 rounded-lg border border-border">
                <div className="size-10 rounded-md bg-violet-500/10 text-violet-600 flex items-center justify-center">
                  <CreditCard className="size-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">Visa ending in 4242</div>
                  <div className="text-xs text-muted-foreground">Expires 09/27</div>
                </div>
                <Button variant="ghost" size="sm">Edit</Button>
              </div>
            </Card>

            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-4">Billing history</h2>
              <div className="space-y-2">
                {['Jun 1, 2025', 'May 1, 2025', 'Apr 1, 2025'].map((date) => (
                  <div key={date} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="text-sm">{date}</div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm tabular-nums">$16.00</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600">Paid</span>
                      <Button variant="ghost" size="sm">Receipt</Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Shortcuts */}
          <TabsContent value="shortcuts" className="mt-0 space-y-6">
            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-1">Keyboard shortcuts</h2>
              <p className="text-xs text-muted-foreground mb-5">Work faster without lifting your hands off the keyboard.</p>
              <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
                {[
                  { keys: ['⌘', 'K'], label: 'Open command palette' },
                  { keys: ['⌘', '\\'], label: 'Toggle sidebar' },
                  { keys: ['1'], label: 'Go to Dashboard' },
                  { keys: ['2'], label: 'Go to Clients' },
                  { keys: ['3'], label: 'Go to Projects' },
                  { keys: ['4'], label: 'Go to Tasks' },
                  { keys: ['5'], label: 'Go to Time Tracking' },
                  { keys: ['6'], label: 'Go to Invoices' },
                  { keys: ['7'], label: 'Go to Notes' },
                  { keys: ['8'], label: 'Go to Messages' },
                  { keys: ['9'], label: 'Go to Calendar' },
                  { keys: ['⌥', 'C'], label: 'New client' },
                  { keys: ['⌥', 'P'], label: 'New project' },
                  { keys: ['⌥', 'T'], label: 'New task' },
                  { keys: ['⌥', 'S'], label: 'Start timer' },
                  { keys: ['⌥', 'I'], label: 'New invoice' },
                  { keys: ['⌥', 'N'], label: 'New note' },
                ].map((s) => (
                  <div key={s.label} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                    <span className="text-sm">{s.label}</span>
                    <div className="flex gap-1">
                      {s.keys.map((k, i) => (
                        <kbd key={i} className="inline-flex items-center justify-center min-w-[1.4rem] h-5 px-1.5 rounded border border-border bg-muted text-[10px] font-medium text-muted-foreground font-mono">
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Integrations */}
          <TabsContent value="integrations" className="mt-0 space-y-6">
            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-1">Integrations</h2>
              <p className="text-xs text-muted-foreground mb-5">Connect your favorite tools to extend Solo.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { name: 'Stripe', desc: 'Accept card payments', connected: true, color: 'bg-violet-500/10 text-violet-600' },
                  { name: 'Wise', desc: 'International transfers', connected: true, color: 'bg-emerald-500/10 text-emerald-600' },
                  { name: 'Google Calendar', desc: 'Sync meetings & events', connected: true, color: 'bg-blue-500/10 text-blue-600' },
                  { name: 'Slack', desc: 'Get notifications in Slack', connected: false, color: 'bg-purple-500/10 text-purple-600' },
                  { name: 'Notion', desc: 'Sync notes & docs', connected: false, color: 'bg-zinc-500/10 text-zinc-600' },
                  { name: 'QuickBooks', desc: 'Sync accounting', connected: false, color: 'bg-emerald-500/10 text-emerald-600' },
                ].map((int) => (
                  <div key={int.name} className="rounded-lg border border-border p-4 flex items-center gap-3">
                    <div className={cn('size-10 rounded-lg flex items-center justify-center', int.color)}>
                      <Zap className="size-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">{int.name}</div>
                      <div className="text-xs text-muted-foreground">{int.desc}</div>
                    </div>
                    <Button size="sm" variant={int.connected ? 'outline' : 'default'} className={int.connected ? '' : 'bg-brand text-brand-foreground'}>
                      {int.connected ? 'Connected' : 'Connect'}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Security */}
          <TabsContent value="security" className="mt-0 space-y-6">
            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-1">Password</h2>
              <p className="text-xs text-muted-foreground mb-5">Last changed 3 months ago.</p>
              <div className="space-y-3 max-w-sm">
                <Input type="password" placeholder="Current password" />
                <Input type="password" placeholder="New password" />
                <Input type="password" placeholder="Confirm new password" />
                <Button className="bg-brand text-brand-foreground" onClick={() => toast.success('Password updated')}>Update password</Button>
              </div>
            </Card>

            <Card className="p-6 shadow-soft">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold mb-1">Two-factor authentication</h2>
                  <p className="text-xs text-muted-foreground">Add an extra layer of security to your account.</p>
                </div>
                <Toggle
                  checked={twoFactorEnabled}
                  onCheckedChange={(v) => {
                    setTwoFactorEnabled(v)
                    toast.success(v ? '2FA enabled' : '2FA disabled')
                  }}
                  aria-label="Two-factor authentication"
                />
              </div>
            </Card>

            <Card className="p-6 shadow-soft">
              <h2 className="text-base font-semibold mb-4">Active sessions</h2>
              <div className="space-y-3">
                {[
                  { device: 'MacBook Pro · Chrome', location: 'Mumbai, IN', current: true, last: 'Active now' },
                  { device: 'iPhone 15 · Safari', location: 'Mumbai, IN', current: false, last: '2 hours ago' },
                ].map((s) => (
                  <div key={s.device} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <div className="text-sm font-medium flex items-center gap-2">
                        {s.device}
                        {s.current && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600">Current</span>}
                      </div>
                      <div className="text-xs text-muted-foreground">{s.location} · {s.last}</div>
                    </div>
                    {!s.current && <Button variant="ghost" size="sm">Revoke</Button>}
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6 shadow-soft border-red-500/30">
              <h2 className="text-base font-semibold mb-1 text-red-600">Danger zone</h2>
              <p className="text-xs text-muted-foreground mb-5">
                Reset all local data and restore the original sample dataset. This cannot be undone.
              </p>
              <Button
                variant="outline"
                className="border-red-500/40 text-red-600 hover:bg-red-500/10 hover:text-red-600"
                onClick={async () => {
                  if (!window.confirm('Reset all data? This will erase your changes and restore the sample dataset.')) return
                  await reset()
                  toast.success('Workspace reset', { description: 'Sample data restored' })
                }}
              >
                Reset workspace
              </Button>
            </Card>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
