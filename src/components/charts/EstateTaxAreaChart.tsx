'use client'

import { useMemo } from 'react'
import { ResponsiveLine } from '@nivo/line'
import {
  getChartTheme,
  formatDollarScale,
  formatDollarFull,
  CHART_COLORS,
} from './chart-utils'
import { ChartEmptyState } from './ChartEmptyState'

export interface EstateTaxYearData {
  year: number
  giftStrategyTax: number
  noGiftStrategyTax: number
}

interface EstateTaxAreaChartProps {
  data: EstateTaxYearData[] | null
  isDark: boolean
}

export function EstateTaxAreaChart({ data, isDark }: EstateTaxAreaChartProps) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return null

    return [
      {
        id: 'No-Gift Strategy',
        color: CHART_COLORS.noGiftStrategy,
        data: data.map((d) => ({
          x: d.year,
          y: Math.round(d.noGiftStrategyTax),
        })),
      },
      {
        id: 'Gift Strategy',
        color: CHART_COLORS.giftStrategy,
        data: data.map((d) => ({
          x: d.year,
          y: Math.round(d.giftStrategyTax),
        })),
      },
    ]
  }, [data])

  if (!chartData) {
    return <ChartEmptyState message="Configure your scenario to see estate tax projections" />
  }

  const theme = getChartTheme(isDark)

  return (
    <div
      className="h-[400px] w-full"
      role="img"
      aria-label="Area chart comparing cumulative estate tax over time under the gift strategy versus the no-gift strategy"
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
        enableArea={true}
        areaOpacity={0.15}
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
          legend: 'Cumulative Estate Tax',
          legendOffset: -70,
          legendPosition: 'middle',
          format: (value) => formatDollarScale(value as number),
        }}
        pointSize={4}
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
              Estate Tax:{' '}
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
