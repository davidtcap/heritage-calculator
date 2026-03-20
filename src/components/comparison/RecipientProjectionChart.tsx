'use client'

import { useMemo } from 'react'
import { ResponsiveLine } from '@nivo/line'
import type { ProjectionYearData } from '@/lib/engine/types'
import {
  getChartTheme,
  formatDollarScale,
  formatDollarFull,
  CHART_COLORS,
} from '@/components/charts/chart-utils'

interface RecipientProjectionChartProps {
  projection: ProjectionYearData[]
  startYear: number
  isDark: boolean
  recipientName: string
}

export function RecipientProjectionChart({
  projection,
  startYear,
  isDark,
  recipientName,
}: RecipientProjectionChartProps) {
  const chartData = useMemo(() => {
    if (!projection || projection.length === 0) return null

    return [
      {
        id: recipientName,
        color: CHART_COLORS.giftStrategy,
        data: projection.map((d) => ({
          x: startYear + d.year,
          y: Math.round(d.nominalValue),
        })),
      },
    ]
  }, [projection, startYear, recipientName])

  if (!chartData) return null

  const theme = getChartTheme(isDark)

  return (
    <div className="h-[200px] w-full">
      <ResponsiveLine
        data={chartData}
        theme={theme}
        colors={[CHART_COLORS.giftStrategy]}
        margin={{ top: 10, right: 10, bottom: 40, left: 60 }}
        xScale={{ type: 'point' }}
        yScale={{
          type: 'linear',
          min: 0,
          max: 'auto',
          stacked: false,
        }}
        axisBottom={{
          tickSize: 3,
          tickPadding: 3,
          tickRotation: -45,
          tickValues: chartData[0].data
            .filter(
              (_, i) =>
                i % Math.max(1, Math.floor(chartData[0].data.length / 5)) === 0
            )
            .map((d) => d.x),
        }}
        axisLeft={{
          tickSize: 3,
          tickPadding: 3,
          tickRotation: 0,
          format: (value) => formatDollarScale(value as number),
        }}
        pointSize={4}
        pointColor={{ theme: 'background' }}
        pointBorderWidth={1}
        pointBorderColor={{ from: 'serieColor' }}
        useMesh={true}
        enableSlices={false}
        enableArea={true}
        areaOpacity={0.1}
        tooltip={({ point }) => (
          <div
            className="rounded-md px-2 py-1 text-xs shadow-md"
            style={{
              background: isDark ? '#1f2937' : '#ffffff',
              color: isDark ? '#e5e7eb' : '#374151',
              border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
            }}
          >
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
        animate={true}
      />
    </div>
  )
}
