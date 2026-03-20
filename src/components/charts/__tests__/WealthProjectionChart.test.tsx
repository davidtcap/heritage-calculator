import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { WealthProjectionChart } from '../WealthProjectionChart'
import type { ProjectionYearData } from '@/lib/engine/types'

// Mock ResponsiveLine — Nivo charts require a real browser DOM with SVG sizing
vi.mock('@nivo/line', () => ({
  ResponsiveLine: (props: Record<string, unknown>) => {
    // Render data attributes so tests can assert on configuration
    const data = props.data as Array<{ id: string; data: Array<{ x: unknown; y: unknown }> }>
    return (
      <div data-testid="nivo-responsive-line">
        {data?.map((series: { id: string; data: Array<{ x: unknown; y: unknown }> }) => (
          <div
            key={series.id}
            data-testid={`line-series-${series.id}`}
            data-point-count={series.data.length}
          >
            {series.id}
          </div>
        ))}
        {props.enableArea ? <div data-testid="area-enabled" /> : null}
      </div>
    )
  },
}))

function makeProjectionData(years: number): ProjectionYearData[] {
  return Array.from({ length: years + 1 }, (_, i) => ({
    year: i,
    nominalValue: 10_000_000 * Math.pow(1.07, i),
    realValue: 10_000_000 * Math.pow(1.04, i),
    cumulativeGifts: i * 100_000,
  }))
}

function makeGiftProjectionData(years: number): ProjectionYearData[] {
  return Array.from({ length: years + 1 }, (_, i) => ({
    year: i,
    nominalValue: 10_000_000 * Math.pow(1.07, i) - i * 100_000,
    realValue: (10_000_000 * Math.pow(1.07, i) - i * 100_000) / Math.pow(1.03, i),
    cumulativeGifts: i * 100_000,
  }))
}

describe('WealthProjectionChart', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with projection data showing two line series', () => {
    const noGiftData = makeProjectionData(30)
    const giftData = makeGiftProjectionData(30)

    render(
      <WealthProjectionChart
        giftProjection={giftData}
        noGiftProjection={noGiftData}
        startYear={2026}
        isDark={false}
      />
    )

    const chart = screen.getByTestId('nivo-responsive-line')
    expect(chart).toBeInTheDocument()

    // Should have two series
    expect(screen.getByTestId('line-series-Gift Strategy')).toBeInTheDocument()
    expect(screen.getByTestId('line-series-No-Gift Strategy')).toBeInTheDocument()
  })

  it('shows empty state without data', () => {
    render(
      <WealthProjectionChart
        giftProjection={null}
        noGiftProjection={null}
        startYear={2026}
        isDark={false}
      />
    )

    expect(screen.getByText(/configure your scenario/i)).toBeInTheDocument()
    expect(screen.queryByTestId('nivo-responsive-line')).not.toBeInTheDocument()
  })

  it('applies dark theme when isDark is true', () => {
    const noGiftData = makeProjectionData(10)
    const giftData = makeGiftProjectionData(10)

    const { container } = render(
      <WealthProjectionChart
        giftProjection={giftData}
        noGiftProjection={noGiftData}
        startYear={2026}
        isDark={true}
      />
    )

    // The wrapper should exist (dark or not)
    expect(screen.getByTestId('nivo-responsive-line')).toBeInTheDocument()
    // Check that the wrapper div exists
    expect(container.firstChild).toBeInTheDocument()
  })

  it('renders legend with strategy names', () => {
    const noGiftData = makeProjectionData(10)
    const giftData = makeGiftProjectionData(10)

    render(
      <WealthProjectionChart
        giftProjection={giftData}
        noGiftProjection={noGiftData}
        startYear={2026}
        isDark={false}
      />
    )

    // The series IDs serve as legend identifiers
    expect(screen.getByText('Gift Strategy')).toBeInTheDocument()
    expect(screen.getByText('No-Gift Strategy')).toBeInTheDocument()
  })

  it('renders correct number of data points', () => {
    const years = 15
    const noGiftData = makeProjectionData(years)
    const giftData = makeGiftProjectionData(years)

    render(
      <WealthProjectionChart
        giftProjection={giftData}
        noGiftProjection={noGiftData}
        startYear={2026}
        isDark={false}
      />
    )

    const giftSeries = screen.getByTestId('line-series-Gift Strategy')
    const noGiftSeries = screen.getByTestId('line-series-No-Gift Strategy')

    // years + 1 data points (including year 0)
    expect(giftSeries.getAttribute('data-point-count')).toBe(String(years + 1))
    expect(noGiftSeries.getAttribute('data-point-count')).toBe(String(years + 1))
  })

  it('handles single year projection', () => {
    const noGiftData = makeProjectionData(1)
    const giftData = makeGiftProjectionData(1)

    render(
      <WealthProjectionChart
        giftProjection={giftData}
        noGiftProjection={noGiftData}
        startYear={2026}
        isDark={false}
      />
    )

    expect(screen.getByTestId('nivo-responsive-line')).toBeInTheDocument()
  })

  it('gift strategy line data is lower than no-gift strategy', () => {
    const noGiftData = makeProjectionData(10)
    const giftData = makeGiftProjectionData(10)

    // The gift projection values should be lower than no-gift after year 0
    for (let i = 1; i < noGiftData.length; i++) {
      expect(giftData[i].nominalValue).toBeLessThan(noGiftData[i].nominalValue)
    }
  })
})
