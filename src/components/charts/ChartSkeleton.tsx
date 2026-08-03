'use client'

import { Skeleton } from '@/components/ui/skeleton'

interface ChartSkeletonProps {
  /** Accessible label announced while the chart is loading. */
  label?: string
}

/**
 * Placeholder that mirrors the chart area footprint (h-[400px]) while data
 * is being computed, so the layout does not shift when the chart appears.
 */
export function ChartSkeleton({ label = 'Loading chart' }: ChartSkeletonProps) {
  const barHeights = ['40%', '65%', '50%', '80%', '60%', '90%', '72%']

  return (
    <div
      className="h-[400px] w-full"
      role="status"
      aria-label={label}
      aria-busy="true"
    >
      <div className="flex h-full flex-col gap-4 p-2">
        <div className="flex items-center gap-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="flex flex-1 items-end gap-3">
          {barHeights.map((h, i) => (
            <Skeleton key={i} className="flex-1" style={{ height: h }} />
          ))}
        </div>
        <Skeleton className="h-3 w-full" />
      </div>
      <span className="sr-only">{label}…</span>
    </div>
  )
}
