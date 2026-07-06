'use client'

/**
 * Reusable, accessible chart primitives.
 *
 * SOLID — Single Responsibility:
 *   - <BarChart/>  : renders N vertical bars given a dataset
 *   - <DonutChart/>: renders a donut given segments + total
 *   - <Sparkline/> : tiny inline trend line
 *
 * Each component is purely presentational — it takes data and renders
 * pixels. No state, no side effects, no data fetching. That makes them
 * trivially reusable across Analytics, Dashboard, and Goal cards.
 *
 * Previous bug fixed:
 *   The old inline implementation used `style={{ height: 'X%' }}` inside
 *   a `flex-1` parent. CSS percentage heights resolve against the
 *   parent's *explicit* height — `flex-1` does NOT establish one, so
 *   the bars collapsed to 0. We now compute pixel heights in JS and
 *   apply them as inline `height: Npx` for guaranteed rendering.
 */

import * as React from 'react'
import { cn } from '@/lib/utils'

// ---------- Sparkline ----------
export function Sparkline({
  data,
  color = 'var(--brand)',
  width = 80,
  height = 32,
  className,
}: {
  data: number[]
  color?: string
  width?: number
  height?: number
  className?: string
}) {
  if (!data.length) return null
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const step = data.length > 1 ? width / (data.length - 1) : width
  const points = data
    .map((d, i) => `${i * step},${height - ((d - min) / range) * (height - 4) - 2}`)
    .join(' ')
  const areaPoints = `0,${height} ${points} ${width},${height}`
  return (
    <svg
      width={width}
      height={height}
      className={cn('overflow-visible', className)}
      role="img"
      aria-label="Trend line"
    >
      <polygon points={areaPoints} fill={color} opacity={0.08} />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

// ---------- Bar Chart (paired bars: e.g. revenue vs expenses) ----------
export interface BarPair {
  label: string
  primary: number
  secondary?: number
}

export function BarChart({
  data,
  primaryColor = 'var(--brand)',
  secondaryColor = 'color-mix(in oklab, var(--muted-foreground) 35%, transparent)',
  primaryLabel = 'Primary',
  secondaryLabel = 'Secondary',
  formatValue = (v: number) => String(v),
  height = 240,
  className,
}: {
  data: BarPair[]
  primaryColor?: string
  secondaryColor?: string
  primaryLabel?: string
  secondaryLabel?: string
  formatValue?: (v: number) => string
  height?: number
  className?: string
}) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.primary, d.secondary ?? 0)))
  const hasSecondary = data.some((d) => d.secondary !== undefined)
  const [hoveredCol, setHoveredCol] = React.useState<number | null>(null)

  return (
    <div className={cn('flex flex-col', className)}>
      {/* Legend */}
      {hasSecondary && (
        <div className="flex items-center gap-4 mb-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: primaryColor }} />
            {primaryLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: secondaryColor }} />
            {secondaryLabel}
          </span>
        </div>
      )}

      {/* Chart body — fixed pixel height so bars resolve correctly */}
      <div className="flex items-end gap-2 sm:gap-4" style={{ height }}>
        {data.map((d) => {
          // Reserve 20px for the label at bottom; rest is bar area
          const barAreaHeight = height - 20
          const primaryPx = (d.primary / max) * barAreaHeight
          const secondaryPx = d.secondary !== undefined ? (d.secondary / max) * barAreaHeight : 0
          const tallestBarPx = Math.max(primaryPx, secondaryPx)
          const tooltipBottom = tallestBarPx + 6
          return (
            <div
              key={d.label}
              className="group relative flex-1 flex flex-col h-full"
              onMouseEnter={() => setHoveredCol(data.indexOf(d))}
              onMouseLeave={() => setHoveredCol(null)}
            >
              {/* Tooltip — absolutely positioned, never affects bar baseline */}
              <div
                className={cn(
                  'pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 transition-opacity duration-150 whitespace-nowrap rounded-lg border border-border bg-popover px-3 py-2 shadow-pop',
                  hoveredCol === data.indexOf(d) ? 'opacity-100' : 'opacity-0'
                )}
                style={{ bottom: tooltipBottom }}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium tabular-nums">
                  <span className="size-1.5 rounded-full" style={{ background: primaryColor }} />
                  <span className="text-muted-foreground">{primaryLabel}:</span>
                  <span>{formatValue(d.primary)}</span>
                </div>
                {hasSecondary && d.secondary !== undefined && (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium tabular-nums mt-0.5">
                    <span className="size-1.5 rounded-full" style={{ background: secondaryColor }} />
                    <span className="text-muted-foreground">{secondaryLabel}:</span>
                    <span>{formatValue(d.secondary)}</span>
                  </div>
                )}
              </div>

              {/* Bars container — flex-1, bars sit at bottom via items-end */}
              <div className="relative w-full flex-1 flex items-end justify-center gap-1" style={{ minHeight: 0 }}>
                <div
                  className="w-full max-w-[28px] rounded-t-md transition-all duration-300"
                  style={{ height: primaryPx, backgroundColor: primaryColor, opacity: hoveredCol === data.indexOf(d) ? 0.9 : 1 }}
                />
                {hasSecondary && (
                  <div
                    className="w-full max-w-[28px] rounded-t-md transition-all duration-300"
                    style={{ height: secondaryPx, backgroundColor: secondaryColor, opacity: hoveredCol === data.indexOf(d) ? 0.9 : 1 }}
                  />
                )}
              </div>

              <div className="text-xs text-muted-foreground text-center mt-1.5 shrink-0">{d.label}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ---------- Single-series Bar Chart ----------
export function SingleBarChart({
  data,
  color = 'var(--foreground)',
  activeColor = 'var(--brand)',
  formatValue = (v: number) => String(v),
  height = 160,
  className,
}: {
  data: { label: string; value: number }[]
  color?: string
  activeColor?: string
  formatValue?: (v: number) => string
  height?: number
  className?: string
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  const [hoveredCol, setHoveredCol] = React.useState<number | null>(null)
  return (
    <div className={cn('flex items-end justify-between gap-2', className)} style={{ height }}>
      {data.map((d, idx) => {
        const barAreaHeight = height - 20
        const px = (d.value / max) * barAreaHeight
        const isHovered = hoveredCol === idx
        return (
          <div
            key={d.label}
            className="group relative flex-1 flex flex-col h-full"
            onMouseEnter={() => setHoveredCol(idx)}
            onMouseLeave={() => setHoveredCol(null)}
          >
            {/* Tooltip — absolutely positioned */}
            <div
              className={cn(
                'pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 transition-opacity duration-150 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-[10px] font-semibold tabular-nums shadow-pop',
                isHovered ? 'opacity-100' : 'opacity-0'
              )}
              style={{ bottom: px + 6 }}
            >
              {formatValue(d.value)}
            </div>
            {/* Bar area */}
            <div className="flex-1 flex items-end" style={{ minHeight: 0 }}>
              <div
                className="w-full rounded-t-md transition-all duration-300 origin-bottom"
                style={{
                  height: px,
                  backgroundColor: isHovered ? activeColor : 'color-mix(in oklab, var(--muted-foreground) 18%, transparent)',
                  transform: isHovered ? 'scaleY(1.02)' : 'scaleY(1)',
                }}
              />
            </div>
            <div className="text-[10px] text-muted-foreground text-center mt-1.5 shrink-0">{d.label}</div>
          </div>
        )
      })}
    </div>
  )
}

// ---------- Donut Chart ----------
export interface DonutSegment {
  label: string
  value: number
  color: string
}

/**
 * Pure helper — compute stroke-dasharray segments.
 * Exposed for unit testing.
 */
export function computeDonutSegments(
  segments: DonutSegment[],
  circumference = 251.2 // 2 * π * 40
): { segment: DonutSegment; dash: number; offset: number }[] {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1
  let cumulative = 0
  return segments.map((segment) => {
    const dash = (segment.value / total) * circumference
    const offset = cumulative
    cumulative += dash
    return { segment, dash, offset }
  })
}

export function DonutChart({
  segments,
  size = 192,
  thickness = 12,
  centerLabel,
  centerValue,
  className,
}: {
  segments: DonutSegment[]
  size?: number
  thickness?: number
  centerLabel?: string
  centerValue?: string
  className?: string
}) {
  const computed = computeDonutSegments(segments)
  const radius = (size - thickness) / 2
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * radius

  return (
    <div className={cn('relative', className)} style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label="Donut chart"
      >
        {/* Track */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="color-mix(in oklab, var(--muted-foreground) 12%, transparent)"
          strokeWidth={thickness}
        />
        {computed.map(({ segment, dash, offset }, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth={thickness}
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={-offset}
            strokeLinecap="butt"
            style={{ transition: 'stroke-dasharray 0.6s ease, stroke-dashoffset 0.6s ease' }}
          />
        ))}
      </svg>
      {(centerLabel || centerValue) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && <div className="text-2xl font-semibold tabular-nums">{centerValue}</div>}
          {centerLabel && <div className="text-[10px] text-muted-foreground">{centerLabel}</div>}
        </div>
      )}
    </div>
  )
}

// ---------- Progress Bar (data-driven) ----------
export function ProgressBar({
  segments,
  height = 8,
  className,
}: {
  segments: { value: number; color: string; label?: string }[]
  height?: number
  className?: string
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1
  return (
    <div
      className={cn('w-full rounded-full overflow-hidden bg-muted flex', className)}
      style={{ height }}
      role="progressbar"
      aria-valuemax={total}
      aria-valuemin={0}
      aria-valuenow={total}
    >
      {segments.map((s, i) => (
        <div
          key={i}
          style={{ width: `${(s.value / total) * 100}%`, backgroundColor: s.color }}
          className="h-full transition-all duration-500"
          aria-label={s.label}
        />
      ))}
    </div>
  )
}
