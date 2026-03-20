import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TaxBracketBarChart } from '../TaxBracketBarChart'

// Mock ResponsiveBar
vi.mock('@nivo/bar', () => ({
  ResponsiveBar: (props: Record<string, unknown>) => {
    const data = props.data as Array<Record<string, unknown>>
    return (
      <div data-testid="nivo-responsive-bar" data-group-mode={props.groupMode}>
        {data?.map((item, idx) => (
          <div
            key={idx}
            data-testid={`bar-item-${item.recipient}`}
            data-donor-rate={item['Donor Estate Tax Rate']}
            data-income-rate={item['Income Tax Rate']}
          >
            {String(item.recipient)}
          </div>
        ))}
      </div>
    )
  },
}))

interface TaxBracketData {
  recipient: string
  donorEstateRate: number
  recipientIncomeRate: number
}

function makeTaxBracketData(): TaxBracketData[] {
  return [
    { recipient: 'Alice', donorEstateRate: 0.40, recipientIncomeRate: 0.22 },
    { recipient: 'Bob', donorEstateRate: 0.40, recipientIncomeRate: 0.32 },
  ]
}

describe('TaxBracketBarChart', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with tax bracket data showing grouped bars', () => {
    render(
      <TaxBracketBarChart
        data={makeTaxBracketData()}
        isDark={false}
      />
    )

    const chart = screen.getByTestId('nivo-responsive-bar')
    expect(chart).toBeInTheDocument()
    expect(chart.getAttribute('data-group-mode')).toBe('grouped')
  })

  it('shows recipient names in bars', () => {
    render(
      <TaxBracketBarChart
        data={makeTaxBracketData()}
        isDark={false}
      />
    )

    expect(screen.getByTestId('bar-item-Alice')).toBeInTheDocument()
    expect(screen.getByTestId('bar-item-Bob')).toBeInTheDocument()
  })

  it('shows empty state without data', () => {
    render(
      <TaxBracketBarChart
        data={null}
        isDark={false}
      />
    )

    expect(screen.getByText(/configure your scenario/i)).toBeInTheDocument()
    expect(screen.queryByTestId('nivo-responsive-bar')).not.toBeInTheDocument()
  })

  it('shows empty state with empty array', () => {
    render(
      <TaxBracketBarChart
        data={[]}
        isDark={false}
      />
    )

    expect(screen.getByText(/add recipients/i)).toBeInTheDocument()
    expect(screen.queryByTestId('nivo-responsive-bar')).not.toBeInTheDocument()
  })

  it('applies dark theme when isDark is true', () => {
    render(
      <TaxBracketBarChart
        data={makeTaxBracketData()}
        isDark={true}
      />
    )

    expect(screen.getByTestId('nivo-responsive-bar')).toBeInTheDocument()
  })

  it('reflects different income tax rates for different recipients', () => {
    const data = makeTaxBracketData()

    render(
      <TaxBracketBarChart
        data={data}
        isDark={false}
      />
    )

    const alice = screen.getByTestId('bar-item-Alice')
    const bob = screen.getByTestId('bar-item-Bob')

    // Different income rates
    expect(alice.getAttribute('data-income-rate')).not.toBe(bob.getAttribute('data-income-rate'))
  })

  it('shows donor estate tax rate alongside recipient income rates', () => {
    const data = makeTaxBracketData()

    render(
      <TaxBracketBarChart
        data={data}
        isDark={false}
      />
    )

    // Both bars should have donor estate tax rate populated
    const alice = screen.getByTestId('bar-item-Alice')
    expect(alice.getAttribute('data-donor-rate')).toBeTruthy()
    expect(alice.getAttribute('data-income-rate')).toBeTruthy()
  })
})
