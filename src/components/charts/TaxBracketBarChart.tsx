'use client'

import { useMemo } from 'react'
import { ResponsiveBar } from '@nivo/bar'
import {
  getChartTheme,
  formatPercent,
  CHART_COLORS,
} from './chart-utils'
import { ChartEmptyState } from './ChartEmptyState'

export interface TaxBracketData {
  recipient: string
  donorEstateRate: number
  recipientIncomeRate: number
}

interface TaxBracketBarChartProps {
  data: TaxBracketData[] | null
  isDark: boolean
}

export function TaxBracketBarChart({ data, isDark }: TaxBracketBarChartProps) {
  const chartData = useMemo(() => {
    if (!data) return null
    if (data.length === 0) return []

    return data.map((d) => ({
      recipient: d.recipient,
      'Donor Estate Tax Rate': parseFloat((d.donorEstateRate * 100).toFixed(1)),
      'Income Tax Rate': parseFloat((d.recipientIncomeRate * 100).toFixed(1)),
    }))
  }, [data])

  if (chartData === null) {
    return <ChartEmptyState message="Configure your scenario to see tax bracket comparison" />
  }

  if (chartData.length === 0) {
    return <ChartEmptyState message="Add recipients to see tax bracket comparison" />
  }

  const theme = getChartTheme(isDark)

  return (
    <div className="h-[400px] w-full">
      <ResponsiveBar
        data={chartData}
        theme={theme}
        keys={['Donor Estate Tax Rate', 'Income Tax Rate']}
        indexBy="recipient"
        groupMode="grouped"
        margin={{ top: 20, right: 20, bottom: 60, left: 60 }}
        padding={0.3}
        innerPadding={4}
        valueScale={{ type: 'linear' }}
        indexScale={{ type: 'band', round: true }}
        colors={[CHART_COLORS.donorEstateTax, CHART_COLORS.recipientIncomeTax]}
        axisBottom={{
          tickSize: 5,
          tickPadding: 5,
          tickRotation: 0,
          legend: 'Recipient',
          legendPosition: 'middle',
          legendOffset: 45,
        }}
        axisLeft={{
          tickSize: 5,
          tickPadding: 5,
          tickRotation: 0,
          legend: 'Tax Rate (%)',
          legendPosition: 'middle',
          legendOffset: -50,
          format: (value) => `${value}%`,
        }}
        labelSkipWidth={12}
        labelSkipHeight={12}
        label={(d) => `${d.value}%`}
        labelTextColor={isDark
          ? { from: 'color', modifiers: [['brighter', 1.6]] }
          : { from: 'color', modifiers: [['darker', 1.6]] }
        }
        tooltip={({ id, value, indexValue }) => (
          <div
            className="rounded-md px-3 py-2 text-xs shadow-md"
            style={{
              background: isDark ? '#1f2937' : '#ffffff',
              color: isDark ? '#e5e7eb' : '#374151',
              border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
            }}
          >
            <div className="font-semibold">{String(indexValue)}</div>
            <div>
              {String(id)}: <span className="font-medium">{formatPercent(Number(value) / 100)}</span>
            </div>
          </div>
        )}
        legends={[
          {
            dataFrom: 'keys',
            anchor: 'top',
            direction: 'row',
            justify: false,
            translateX: 0,
            translateY: -15,
            itemsSpacing: 20,
            itemWidth: 160,
            itemHeight: 16,
            symbolSize: 10,
            symbolShape: 'circle',
          },
        ]}
        animate={true}
        role="application"
        ariaLabel="Tax bracket comparison chart"
      />
    </div>
  )
}
