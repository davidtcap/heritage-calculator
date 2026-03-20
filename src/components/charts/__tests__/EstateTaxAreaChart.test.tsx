import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EstateTaxAreaChart } from '../EstateTaxAreaChart'

// Mock ResponsiveLine — same mock as WealthProjection but we also check enableArea
vi.mock('@nivo/line', () => ({
  ResponsiveLine: (props: Record<string, unknown>) => {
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

interface EstateTaxYearData {
  year: number
  giftStrategyTax: number
  noGiftStrategyTax: number
}

function makeEstateTaxData(years: number): EstateTaxYearData[] {
  return Array.from({ length: years + 1 }, (_, i) => ({
    year: 2026 + i,
    giftStrategyTax: i * 50_000,
    noGiftStrategyTax: i * 80_000,
  }))
}

describe('EstateTaxAreaChart', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with estate tax data showing two area series', () => {
    const data = makeEstateTaxData(20)

    render(
      <EstateTaxAreaChart
        data={data}
        isDark={false}
      />
    )

    const chart = screen.getByTestId('nivo-responsive-line')
    expect(chart).toBeInTheDocument()

    expect(screen.getByTestId('line-series-Gift Strategy')).toBeInTheDocument()
    expect(screen.getByTestId('line-series-No-Gift Strategy')).toBeInTheDocument()
  })

  it('enables area fill', () => {
    const data = makeEstateTaxData(10)

    render(
      <EstateTaxAreaChart
        data={data}
        isDark={false}
      />
    )

    expect(screen.getByTestId('area-enabled')).toBeInTheDocument()
  })

  it('shows empty state without data', () => {
    render(
      <EstateTaxAreaChart
        data={null}
        isDark={false}
      />
    )

    expect(screen.getByText(/configure your scenario/i)).toBeInTheDocument()
    expect(screen.queryByTestId('nivo-responsive-line')).not.toBeInTheDocument()
  })

  it('applies dark theme when isDark is true', () => {
    const data = makeEstateTaxData(10)

    render(
      <EstateTaxAreaChart
        data={data}
        isDark={true}
      />
    )

    expect(screen.getByTestId('nivo-responsive-line')).toBeInTheDocument()
  })

  it('renders correct number of data points', () => {
    const years = 15
    const data = makeEstateTaxData(years)

    render(
      <EstateTaxAreaChart
        data={data}
        isDark={false}
      />
    )

    const giftSeries = screen.getByTestId('line-series-Gift Strategy')
    const noGiftSeries = screen.getByTestId('line-series-No-Gift Strategy')

    expect(giftSeries.getAttribute('data-point-count')).toBe(String(years + 1))
    expect(noGiftSeries.getAttribute('data-point-count')).toBe(String(years + 1))
  })
})
