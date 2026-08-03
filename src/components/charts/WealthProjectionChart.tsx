'use client'

import { useMemo } from 'react'
import { ResponsiveLine } from '@nivo/line'
import type { ProjectionYearData } from '@/lib/engine/types'
import {
  getChartTheme,
  formatDollarScale,
  formatDollarFull,
  CHART_COLORS,
} from './chart-utils'
import { ChartEmptyState } from './ChartEmptyState'

interface WealthProjectionChartProps {
  giftProjection: ProjectionYearData[] | null
  noGiftProjection: ProjectionYearData[] | null
  startYear: number
  isDark: boolean
}

export function WealthProjectionChart({
  giftProjection,
  noGiftProjection,
  startYear,
  isDark,
}: WealthProjectionChartProps) {
  const chartData = useMemo(() => {
    if (!giftProjection || !noGiftProjection) return null

    return [
      {
        id: 'No-Gift Strategy',
        color: CHART_COLORS.noGiftStrategy,
        data: noGiftProjection.map((d) => ({
          x: startYear + d.year,
          y: Math.round(d.nominalValue),
        })),
      },
      {
        id: 'Gift Strategy',
        color: CHART_COLORS.giftStrategy,
        data: giftProjection.map((d) => ({
          x: startYear + d.year,
          y: Math.round(d.nominalValue),
        })),
      },
    ]
  }, [giftProjection, noGiftProjection, startYear])

  if (!chartData) {
    return <ChartEmptyState message="Configure your scenario to see projections" />
  }

  const theme = getChartTheme(isDark)

  return (
    <div
      className="h-[400px] w-full"
      role="img"
      aria-label="Line chart comparing projected estate value over time under the gift strategy versus the no-gift strategy"
    >
      <ResponsiveLine
        data={chartData}
        theme={theme}
        colors={[CHART_COLORS.noGiftStrategy, CHART_COLORS.giftStrategy]}
        margin={{ top: 20, right: 20, bottom: 60, left: 80 }}
        xScale={{ type: 'point' }}
        yScale={{
          type: 'linear',
          min: 0,
          max: 'auto',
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
            .filter((_, i) => i % Math.max(1, Math.floor(chartData[0].data.length / 10)) === 0)
            .map((d) => d.x),
        }}
        axisLeft={{
          tickSize: 5,
          tickPadding: 5,
          tickRotation: 0,
          legend: 'Estate Value',
          legendOffset: -70,
          legendPosition: 'middle',
          format: (value) => formatDollarScale(value as number),
        }}
        pointSize={6}
        pointColor={{ theme: 'background' }}
        pointBorderWidth={2}
        pointBorderColor={{ from: 'serieColor' }}
        useMesh={true}
        enableSlices={false}
        tooltip={({ point }) => (
          <div
            className="rounded-md px-3 py-2 text-xs shadow-md"
            style={{
              background: isDark ? '#1f2937' : '#ffffff',
              color: isDark ? '#e5e7eb' : '#374151',
              border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
            }}
          >
            <div className="font-semibold">{point.seriesId}</div>
            <div>
              Year: <span className="font-medium">{String(point.data.x)}</span>
            </div>
            <div>
              Value:{' '}
              <span className="font-medium">
                {formatDollarFull(point.data.y as number)}
              </span>
            </div>
          </div>
        )}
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
