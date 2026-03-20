/**
 * Shared chart utilities: themes, formatters, and helper functions.
 *
 * Pure TypeScript — provides consistent styling and formatting across all Nivo charts.
 */

import type { PartialTheme } from '@nivo/theming'

/**
 * Format a dollar value with scale suffixes for Y-axis labels.
 * e.g., 1500000 → "$1.5M", 500000 → "$500K", 1200 → "$1,200"
 */
export function formatDollarScale(value: number): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''

  if (abs >= 1_000_000_000) {
    const formatted = (abs / 1_000_000_000).toFixed(abs % 1_000_000_000 === 0 ? 0 : 1)
    return `${sign}$${formatted}B`
  }
  if (abs >= 1_000_000) {
    const formatted = (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1)
    return `${sign}$${formatted}M`
  }
  if (abs >= 1_000) {
    const formatted = (abs / 1_000).toFixed(abs % 1_000 === 0 ? 0 : 1)
    return `${sign}$${formatted}K`
  }
  return `${sign}$${abs.toLocaleString('en-US')}`
}

/**
 * Format a dollar value for tooltips (full precision).
 * e.g., 1234567 → "$1,234,567"
 */
export function formatDollarFull(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

/**
 * Format a percentage value for display.
 * e.g., 0.375 → "37.5%"
 */
export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`
}

/**
 * Nivo theme for light mode.
 */
export const lightTheme: PartialTheme = {
  background: 'transparent',
  text: {
    fontSize: 12,
    fill: '#374151', // gray-700
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  axis: {
    domain: {
      line: {
        stroke: '#d1d5db', // gray-300
        strokeWidth: 1,
      },
    },
    ticks: {
      line: {
        stroke: '#d1d5db',
        strokeWidth: 1,
      },
      text: {
        fontSize: 11,
        fill: '#6b7280', // gray-500
        outlineWidth: 0,
        outlineColor: 'transparent',
      },
    },
    legend: {
      text: {
        fontSize: 12,
        fill: '#374151',
        outlineWidth: 0,
        outlineColor: 'transparent',
      },
    },
  },
  grid: {
    line: {
      stroke: '#e5e7eb', // gray-200
      strokeWidth: 1,
    },
  },
  legends: {
    title: {
      text: {
        fontSize: 12,
        fill: '#374151',
        outlineWidth: 0,
        outlineColor: 'transparent',
      },
    },
    text: {
      fontSize: 12,
      fill: '#374151',
      outlineWidth: 0,
      outlineColor: 'transparent',
    },
    ticks: {
      line: {},
      text: {
        fontSize: 10,
        fill: '#374151',
        outlineWidth: 0,
        outlineColor: 'transparent',
      },
    },
  },
  tooltip: {
    container: {
      background: '#ffffff',
      color: '#374151',
      fontSize: 12,
      borderRadius: '6px',
      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
    },
  },
  crosshair: {
    line: {
      stroke: '#9ca3af',
      strokeWidth: 1,
      strokeOpacity: 0.5,
    },
  },
}

/**
 * Nivo theme for dark mode.
 */
export const darkTheme: PartialTheme = {
  background: 'transparent',
  text: {
    fontSize: 12,
    fill: '#e5e7eb', // gray-200
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  axis: {
    domain: {
      line: {
        stroke: '#4b5563', // gray-600
        strokeWidth: 1,
      },
    },
    ticks: {
      line: {
        stroke: '#4b5563',
        strokeWidth: 1,
      },
      text: {
        fontSize: 11,
        fill: '#9ca3af', // gray-400
        outlineWidth: 0,
        outlineColor: 'transparent',
      },
    },
    legend: {
      text: {
        fontSize: 12,
        fill: '#e5e7eb',
        outlineWidth: 0,
        outlineColor: 'transparent',
      },
    },
  },
  grid: {
    line: {
      stroke: '#374151', // gray-700
      strokeWidth: 1,
    },
  },
  legends: {
    title: {
      text: {
        fontSize: 12,
        fill: '#e5e7eb',
        outlineWidth: 0,
        outlineColor: 'transparent',
      },
    },
    text: {
      fontSize: 12,
      fill: '#e5e7eb',
      outlineWidth: 0,
      outlineColor: 'transparent',
    },
    ticks: {
      line: {},
      text: {
        fontSize: 10,
        fill: '#e5e7eb',
        outlineWidth: 0,
        outlineColor: 'transparent',
      },
    },
  },
  tooltip: {
    container: {
      background: '#1f2937', // gray-800
      color: '#e5e7eb',
      fontSize: 12,
      borderRadius: '6px',
      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.4)',
    },
  },
  crosshair: {
    line: {
      stroke: '#6b7280',
      strokeWidth: 1,
      strokeOpacity: 0.5,
    },
  },
}

/**
 * Get the Nivo theme based on resolved dark/light mode.
 */
export function getChartTheme(isDark: boolean): PartialTheme {
  return isDark ? darkTheme : lightTheme
}

/**
 * Chart color palette for strategies.
 */
export const CHART_COLORS = {
  giftStrategy: '#3b82f6', // blue-500
  noGiftStrategy: '#10b981', // emerald-500
  giftStrategyArea: 'rgba(59,130,246,0.15)',
  noGiftStrategyArea: 'rgba(16,185,129,0.15)',
  donorEstateTax: '#8b5cf6', // violet-500
  recipientIncomeTax: '#f59e0b', // amber-500
} as const
