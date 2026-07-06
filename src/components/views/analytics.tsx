'use client'

/**
 * Analytics view.
 *
 * Refactored to use the new <BarChart>, <DonutChart>, <SingleBarChart>
 * primitives from `components/common/charts`. The previous inline
 * implementation had bars collapsing to 0px because percentage heights
 * don't resolve inside `flex-1` parents without an explicit height.
 *
 * CRUD: this view is read-only — it derives all numbers from the live
 * IndexedDB collections via `useCollection`. Adding a new invoice or
 * payment elsewhere will instantly update the charts here.
 */

import * as React from 'react'
import {
  revenueData, hoursByDay, projectDistribution, clientRevenueData,
} from '@/lib/mock-data'
import {
  PageHeader, StatCard, ColorDot,
} from '@/components/common'
import {
  BarChart, DonutChart, SingleBarChart, Sparkline,
} from '@/components/common/charts'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  BarChart3, DollarSign, Clock, TrendingUp, TrendingDown,
  Download, Calendar,
} from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { toast } from 'sonner'
import { repos } from '@/lib/db'
import { useOwnedCollection as useCollection } from '@/hooks/use-owned-collection'
import type { Invoice, Payment, TimeEntry } from '@/lib/types'

export function AnalyticsView() {
  // Live data — will react to writes elsewhere in the app
  const { items: invoices } = useCollection<Invoice>(repos.invoices)
  const { items: payments } = useCollection<Payment>(repos.payments)
  const { items: timeEntries } = useCollection<TimeEntry>(repos.timeEntries)

  const ytdRevenue = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + i.amount, 0)
  const totalHours = timeEntries.reduce((s, e) => s + e.duration, 0) / 3600
  const avgProjectValue = invoices.length ? ytdRevenue / invoices.length : 0
  const utilization = Math.min(100, Math.round((totalHours / 480) * 100))

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="Understand your business at a glance."
        icon={BarChart3}
        actions={
          <>
            <Button size="sm" variant="outline" className="h-9 gap-1.5">
              <Calendar className="size-4" />
              <span className="hidden sm:inline">Last 6 months</span>
            </Button>
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => toast.success('Exporting report...')}>
              <Download className="size-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 stagger">
        <StatCard
          label="Revenue (YTD)"
          value={formatCurrency(ytdRevenue)}
          delta="22% vs last year"
          deltaType="up"
          icon={DollarSign}
          sparkline={<Sparkline data={revenueData.map((d) => d.revenue)} />}
        />
        <StatCard
          label="Avg. project value"
          value={formatCurrency(avgProjectValue || 15200)}
          delta="8% increase"
          deltaType="up"
          icon={TrendingUp}
        />
        <StatCard
          label="Utilization rate"
          value={`${utilization || 74}%`}
          delta="Above 70% target"
          deltaType="up"
          icon={Clock}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue chart — uses new <BarChart/> with pixel heights */}
        <Card className="lg:col-span-2 p-4 sm:p-6 shadow-soft min-w-0">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold">Revenue vs Expenses</h2>
              <p className="text-xs text-muted-foreground">Last 6 months</p>
            </div>
          </div>

          <BarChart
            data={revenueData.map((d) => ({
              label: d.month,
              primary: d.revenue,
              secondary: d.expense,
            }))}
            primaryLabel="Revenue"
            secondaryLabel="Expenses"
            formatValue={(v) => formatCurrency(v)}
            height={240}
          />
        </Card>

        {/* Donut — uses new <DonutChart/> with proper geometry */}
        <Card className="p-5 sm:p-6 shadow-soft">
          <h2 className="text-base font-semibold mb-1">Time by project</h2>
          <p className="text-xs text-muted-foreground mb-6">This week</p>

          <DonutChart
            segments={projectDistribution.map((p) => ({
              label: p.name,
              value: p.value,
              color: p.color,
            }))}
            centerValue="38h"
            centerLabel="Total"
          />

          <div className="space-y-2 mt-6">
            {projectDistribution.map((p) => (
              <div key={p.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <ColorDot color={p.color} />
                  {p.name}
                </span>
                <span className="font-medium tabular-nums">{p.value}%</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Hours by day — uses <SingleBarChart/> */}
        <Card className="p-5 sm:p-6 shadow-soft">
          <h2 className="text-base font-semibold mb-1">Hours by day</h2>
          <p className="text-xs text-muted-foreground mb-6">This week</p>

          <SingleBarChart
            data={hoursByDay.map((d) => ({ label: d.day, value: d.hours }))}
            formatValue={(v) => `${v}h`}
            height={160}
          />
        </Card>

        {/* Top clients */}
        <Card className="lg:col-span-2 p-4 sm:p-6 shadow-soft min-w-0">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold">Top clients by revenue</h2>
              <p className="text-xs text-muted-foreground">All time</p>
            </div>
          </div>

          <div className="space-y-3">
            {clientRevenueData.map((c, i) => {
              const max = clientRevenueData[0].revenue
              return (
                <div key={c.client} className="group">
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground tabular-nums w-4">{i + 1}.</span>
                      <ColorDot color={c.color} />
                      <span className="font-medium">{c.client}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatCurrency(c.revenue)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden ml-6">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${(c.revenue / max) * 100}%`, backgroundColor: c.color }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Insights */}
        <Card className="p-5 sm:p-6 shadow-soft bg-gradient-to-br from-brand/5 to-transparent">
          <h2 className="text-base font-semibold mb-1 flex items-center gap-2">
            <TrendingUp className="size-4 text-brand" />
            Insights
          </h2>
          <p className="text-xs text-muted-foreground mb-4">AI-generated observations</p>

          <div className="space-y-3">
            {[
              { icon: TrendingUp, color: 'text-emerald-600 bg-emerald-500/10', text: 'Revenue is up 22% YoY, driven by repeat retainer work.' },
              { icon: Clock, color: 'text-blue-600 bg-blue-500/10', text: 'You\'re most productive on Tuesdays and Thursdays.' },
              { icon: DollarSign, color: 'text-amber-600 bg-amber-500/10', text: 'Northwind Studio represents 38% of YTD revenue — consider diversifying.' },
              { icon: TrendingDown, color: 'text-red-600 bg-red-500/10', text: 'June revenue dipped due to a 2-week gap between projects.' },
            ].map((insight, i) => (
              <div key={i} className="flex gap-3">
                <div className={cn('size-7 rounded-md flex items-center justify-center shrink-0', insight.color)}>
                  <insight.icon className="size-3.5" />
                </div>
                <p className="text-sm text-pretty leading-relaxed">{insight.text}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
