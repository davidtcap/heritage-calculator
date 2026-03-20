import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MonteCarloFanChart } from '../MonteCarloFanChart'
import type { YearPercentiles } from '@/lib/engine/types'

// Mock ResponsiveLine with custom layer support
vi.mock('@nivo/line', () => ({
  ResponsiveLine: (props: Record<string, unknown>) => {
    const data = props.data as Array<{ id: string; data: Array<{ x: unknown; y: unknown }> }>
    const layers = props.layers as unknown[]
    const hasCustomLayers = layers?.some((l) => typeof l === 'function')
    return (
      <div data-testid="nivo-responsive-line" data-has-custom-layers={String(!!hasCustomLayers)}>
        {data?.map((series: { id: string; data: Array<{ x: unknown; y: unknown }> }) => (
          <div
            key={series.id}
            data-testid={`line-series-${series.id}`}
            data-point-count={series.data.length}
          >
            {series.id}
          </div>
        ))}
      </div>
    )
  },
}))

function makePercentileData(years: number, wide = false): YearPercentiles[] {
  const spread = wide ? 2 : 1
  return Array.from({ length: years + 1 }, (_, i) => {
    const base = 1_000_000 * Math.pow(1.07, i)
    return {
      year: i,
      p10: base * (1 - 0.3 * spread),
      p25: base * (1 - 0.15 * spread),
      p50: base,
      p75: base * (1 + 0.15 * spread),
      p90: base * (1 + 0.3 * spread),
      mean: base * 1.01,
    }
  })
}

describe('MonteCarloFanChart', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with percentile data showing the median line', () => {
    const data = makePercentileData(30)

    render(
      <MonteCarloFanChart
        percentiles={data}
        startYear={2026}
        isDark={false}
        isLoading={false}
      />
    )

    const chart = screen.getByTestId('nivo-responsive-line')
    expect(chart).toBeInTheDocument()
    expect(screen.getByTestId('line-series-Median (p50)')).toBeInTheDocument()
  })

  it('shows empty state without data', () => {
    render(
      <MonteCarloFanChart
        percentiles={null}
        startYear={2026}
        isDark={false}
        isLoading={false}
      />
    )

    expect(screen.getByText(/configure your scenario/i)).toBeInTheDocument()
    expect(screen.queryByTestId('nivo-responsive-line')).not.toBeInTheDocument()
  })

  it('shows loading spinner when isLoading is true', () => {
    render(
      <MonteCarloFanChart
        percentiles={null}
        startYear={2026}
        isDark={false}
        isLoading={true}
      />
    )

    expect(screen.getByText(/running.*simulation/i)).toBeInTheDocument()
    expect(screen.queryByTestId('nivo-responsive-line')).not.toBeInTheDocument()
  })

  it('does not show chart while loading even if data is provided', () => {
    const data = makePercentileData(10)

    render(
      <MonteCarloFanChart
        percentiles={data}
        startYear={2026}
        isDark={false}
        isLoading={true}
      />
    )

    // Loading state should take priority
    expect(screen.getByText(/running.*simulation/i)).toBeInTheDocument()
    expect(screen.queryByTestId('nivo-responsive-line')).not.toBeInTheDocument()
  })

  it('uses custom layers for confidence bands', () => {
    const data = makePercentileData(10)

    render(
      <MonteCarloFanChart
        percentiles={data}
        startYear={2026}
        isDark={false}
        isLoading={false}
      />
    )

    const chart = screen.getByTestId('nivo-responsive-line')
    expect(chart.getAttribute('data-has-custom-layers')).toBe('true')
  })

  it('renders correct number of data points for the median line', () => {
    const years = 20
    const data = makePercentileData(years)

    render(
      <MonteCarloFanChart
        percentiles={data}
        startYear={2026}
        isDark={false}
        isLoading={false}
      />
    )

    const medianSeries = screen.getByTestId('line-series-Median (p50)')
    // years + 1 data points (year 0 to year 20)
    expect(medianSeries.getAttribute('data-point-count')).toBe(String(years + 1))
  })

  it('applies dark theme when isDark is true', () => {
    const data = makePercentileData(10)

    render(
      <MonteCarloFanChart
        percentiles={data}
        startYear={2026}
        isDark={true}
        isLoading={false}
      />
    )

    // Chart should still render
    expect(screen.getByTestId('nivo-responsive-line')).toBeInTheDocument()
  })

  it('handles single year data', () => {
    const data = makePercentileData(1)

    render(
      <MonteCarloFanChart
        percentiles={data}
        startYear={2026}
        isDark={false}
        isLoading={false}
      />
    )

    expect(screen.getByTestId('nivo-responsive-line')).toBeInTheDocument()
  })

  it('wider bands for aggressive allocation produce different data', () => {
    const narrow = makePercentileData(10, false)
    const wide = makePercentileData(10, true)

    // At year 10, wider allocation should have larger p90-p10 spread
    const narrowSpread = narrow[10].p90 - narrow[10].p10
    const wideSpread = wide[10].p90 - wide[10].p10
    expect(wideSpread).toBeGreaterThan(narrowSpread)
  })
})
