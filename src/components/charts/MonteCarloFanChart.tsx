'use client'

import { useMemo, useCallback } from 'react'
import { ResponsiveLine } from '@nivo/line'
import type { LineCustomSvgLayerProps } from '@nivo/line'
import { area, curveMonotoneX } from 'd3-shape'
import type { YearPercentiles } from '@/lib/engine/types'
import {
  getChartTheme,
  formatDollarScale,
  formatDollarFull,
} from './chart-utils'
import { ChartEmptyState } from './ChartEmptyState'
import { Loader2 } from 'lucide-react'

/** The series shape used by this chart (x is a string for point scale) */
type McSeries = {
  id: string
  data: readonly { x: string; y: number }[]
}

/** Colors for the Monte Carlo chart */
const MC_COLORS = {
  median: '#8b5cf6', // violet-500
  innerBand: 'rgba(139, 92, 246, 0.25)', // violet-500 at 25% (p25-p75)
  outerBand: 'rgba(139, 92, 246, 0.10)', // violet-500 at 10% (p10-p90)
  innerBandDark: 'rgba(167, 139, 250, 0.30)', // violet-400 at 30%
  outerBandDark: 'rgba(167, 139, 250, 0.12)', // violet-400 at 12%
} as const

interface MonteCarloFanChartProps {
  percentiles: YearPercentiles[] | null
  startYear: number
  isDark: boolean
  isLoading: boolean
}

/**
 * Create a custom Nivo SVG layer that renders a confidence band (filled area)
 * between two percentile series using d3-shape's area generator.
 */
function createBandLayer(
  bandDataMap: Map<number, YearPercentiles>,
  lowerKey: 'p10' | 'p25',
  upperKey: 'p75' | 'p90',
  fill: string,
  testId: string
) {
  return function BandLayer(props: LineCustomSvgLayerProps<McSeries>) {
    const { xScale, yScale, innerWidth } = props
    const xFn = xScale as unknown as (v: string) => number
    const yFn = yScale as unknown as (v: number) => number

    const points = Array.from(bandDataMap.entries()).sort(
      ([a], [b]) => a - b
    )

    const areaGenerator = area<[number, YearPercentiles]>()
      .x(([yearVal]) => {
        const scaled = xFn(String(yearVal))
        return Math.max(0, Math.min(innerWidth, scaled))
      })
      .y0(([, p]) => yFn(p[lowerKey]))
      .y1(([, p]) => yFn(p[upperKey]))
      .curve(curveMonotoneX)

    const pathData = areaGenerator(points)
    if (!pathData) return null

    return <path d={pathData} fill={fill} data-testid={testId} />
  }
}

export function MonteCarloFanChart({
  percentiles,
  startYear,
  isDark,
  isLoading,
}: MonteCarloFanChartProps) {
  // Pre-compute band data keyed by year for custom layers
  const bandDataMap = useMemo(() => {
    if (!percentiles) return null
    const map = new Map<number, YearPercentiles>()
    for (const p of percentiles) {
      map.set(startYear + p.year, p)
    }
    return map
  }, [percentiles, startYear])

  // Build Nivo line data for the median (p50) line (x as string for point scale)
  const chartData = useMemo(() => {
    if (!percentiles) return null

    return [
      {
        id: 'Median (p50)',
        data: percentiles.map((p) => ({
          x: String(startYear + p.year),
          y: Math.round(p.p50),
        })),
      },
    ]
  }, [percentiles, startYear])

  // Create band layers
  const outerBandLayer = useCallback(
    (props: LineCustomSvgLayerProps<McSeries>) => {
      if (!bandDataMap) return null
      const Layer = createBandLayer(
        bandDataMap,
        'p10',
        'p90',
        isDark ? MC_COLORS.outerBandDark : MC_COLORS.outerBand,
        'outer-band'
      )
      return <Layer {...props} />
    },
    [bandDataMap, isDark]
  )

  const innerBandLayer = useCallback(
    (props: LineCustomSvgLayerProps<McSeries>) => {
      if (!bandDataMap) return null
      const Layer = createBandLayer(
        bandDataMap,
        'p25',
        'p75',
        isDark ? MC_COLORS.innerBandDark : MC_COLORS.innerBand,
        'inner-band'
      )
      return <Layer {...props} />
    },
    [bandDataMap, isDark]
  )

  // Show loading spinner
  if (isLoading) {
    return (
      <div className="flex h-[400px] w-full flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 animate-spin text-violet-500" />
        <p className="text-sm text-muted-foreground">
          Running Monte Carlo simulation…
        </p>
      </div>
    )
  }

  // Show empty state
  if (!chartData) {
    return (
      <ChartEmptyState message="Configure your scenario to see Monte Carlo projections" />
    )
  }

  const theme = getChartTheme(isDark)

  // Compute y-axis max from p90 data to ensure bands fit
  const yMax = percentiles
    ? Math.max(...percentiles.map((p) => p.p90)) * 1.1
    : 'auto'

  return (
    <div className="h-[400px] w-full">
      <ResponsiveLine<McSeries>
        data={chartData}
        theme={theme}
        colors={[MC_COLORS.median]}
        margin={{ top: 20, right: 20, bottom: 60, left: 80 }}
        xScale={{ type: 'point' }}
        yScale={{
          type: 'linear',
          min: 0,
          max: yMax,
          stacked: false,
        }}
        axisBottom={{
          tickSize: 5,
          tickPadding: 5,
          tickRotation: -45,
          legend: 'Year',
          legendOffset: 50,
          legendPosition: 'middle',
          tickValues: chartData[0].data
            .filter(
              (_, i) =>
                i %
                  Math.max(
                    1,
                    Math.floor(chartData[0].data.length / 10)
                  ) ===
                0
            )
            .map((d) => d.x),
        }}
        axisLeft={{
          tickSize: 5,
          tickPadding: 5,
          tickRotation: 0,
          legend: 'Portfolio Value',
          legendOffset: -70,
          legendPosition: 'middle',
          format: (value) => formatDollarScale(value as number),
        }}
        lineWidth={3}
        pointSize={0}
        useMesh={true}
        enableSlices={false}
        layers={[
          'grid',
          'markers',
          'axes',
          outerBandLayer,
          innerBandLayer,
          'lines',
          'crosshair',
          'slices',
          'mesh',
          'legends',
        ]}
        tooltip={({ point }) => {
          const yearStr = String(point.data.x)
          const year = Number(yearStr)
          const pData = bandDataMap?.get(year)
          return (
            <div
              className="rounded-md px-3 py-2 text-xs shadow-md"
              style={{
                background: isDark ? '#1f2937' : '#ffffff',
                color: isDark ? '#e5e7eb' : '#374151',
                border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
              }}
            >
              <div className="mb-1 font-semibold">Year: {yearStr}</div>
              {pData && (
                <div className="space-y-0.5">
                  <div>
                    p90:{' '}
                    <span className="font-medium">
                      {formatDollarFull(Math.round(pData.p90))}
                    </span>
                  </div>
                  <div>
                    p75:{' '}
                    <span className="font-medium">
                      {formatDollarFull(Math.round(pData.p75))}
                    </span>
                  </div>
                  <div className="font-semibold text-violet-500">
                    p50 (Median):{' '}
                    <span>{formatDollarFull(point.data.y as number)}</span>
                  </div>
                  <div>
                    p25:{' '}
                    <span className="font-medium">
                      {formatDollarFull(Math.round(pData.p25))}
                    </span>
                  </div>
                  <div>
                    p10:{' '}
                    <span className="font-medium">
                      {formatDollarFull(Math.round(pData.p10))}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )
        }}
        legends={[
          {
            anchor: 'top',
            direction: 'row',
            justify: false,
            translateX: 0,
            translateY: -15,
            itemsSpacing: 20,
            itemDirection: 'left-to-right',
            itemWidth: 130,
            itemHeight: 16,
            symbolSize: 10,
            symbolShape: 'circle',
          },
        ]}
        animate={true}
      />
    </div>
  )
}
