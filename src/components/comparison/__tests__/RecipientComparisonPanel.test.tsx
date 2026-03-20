import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RecipientComparisonPanel } from '../RecipientComparisonPanel'
import type { RecipientTaxAnalysis } from '../comparison-data'

// Mock Nivo chart to avoid SVG rendering complexity in JSDOM
vi.mock('@nivo/line', () => ({
  ResponsiveLine: () => <div data-testid="nivo-line-chart" />,
}))

function makeAnalysis(overrides: Partial<RecipientTaxAnalysis> = {}): RecipientTaxAnalysis {
  return {
    recipientId: 'r1',
    recipientName: 'Alice',
    relationship: 'child',
    annualGiftAmount: 19_000,
    projectedCumulativeGifts: 380_000,
    carryoverBasisCGTax: 45_600,
    stepUpBasisCGTax: 0,
    netGiftBenefit: 106_400,
    estateTaxSaved: 152_000,
    gstTax: 0,
    isSubjectToGST: false,
    niitTax: 0,
    hasNIITImpact: false,
    niitThreshold: 200_000,
    projection: [
      { year: 0, nominalValue: 50_000, realValue: 50_000, cumulativeGifts: 0 },
      { year: 1, nominalValue: 72_500, realValue: 70_388, cumulativeGifts: 19_000 },
    ],
    ...overrides,
  }
}

describe('RecipientComparisonPanel', () => {
  it('renders recipient name and relationship', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis()}
        startYear={2025}
        isDark={false}
      />
    )

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('child')).toBeInTheDocument()
  })

  it('shows annual gift amount and cumulative gifts', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis()}
        startYear={2025}
        isDark={false}
      />
    )

    expect(screen.getByText('$19,000')).toBeInTheDocument()
    expect(screen.getByText('$380,000')).toBeInTheDocument()
  })

  it('shows carryover basis CG tax for gift scenario', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis()}
        startYear={2025}
        isDark={false}
      />
    )

    expect(screen.getByText('Carryover Basis CG Tax (Gift)')).toBeInTheDocument()
    expect(screen.getByText('$45,600')).toBeInTheDocument()
  })

  it('shows step-up basis CG tax as $0 for inheritance', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis()}
        startYear={2025}
        isDark={false}
      />
    )

    expect(screen.getByText('Step-Up Basis CG Tax (Inheritance)')).toBeInTheDocument()
    expect(screen.getByText('$0')).toBeInTheDocument()
  })

  it('shows estate tax saved', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis()}
        startYear={2025}
        isDark={false}
      />
    )

    expect(screen.getByText('Estate Tax Saved')).toBeInTheDocument()
    expect(screen.getByText('$152,000')).toBeInTheDocument()
  })

  it('shows net benefit of gifting', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis()}
        startYear={2025}
        isDark={false}
      />
    )

    expect(screen.getByText('Net Benefit of Gifting')).toBeInTheDocument()
    expect(screen.getByText('$106,400')).toBeInTheDocument()
  })

  it('does NOT show GST section for child recipients', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis({ isSubjectToGST: false, gstTax: 0 })}
        startYear={2025}
        isDark={false}
      />
    )

    expect(
      screen.queryByText('Generation-Skipping Transfer (GST) Tax')
    ).not.toBeInTheDocument()
  })

  it('shows GST section for grandchild recipients', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis({
          recipientName: 'Bob',
          relationship: 'grandchild',
          isSubjectToGST: true,
          gstTax: 2_404_000,
        })}
        startYear={2025}
        isDark={false}
      />
    )

    expect(
      screen.getByText('Generation-Skipping Transfer (GST) Tax')
    ).toBeInTheDocument()
    expect(screen.getByText('$2,404,000')).toBeInTheDocument()
    expect(screen.getByText('grandchild')).toBeInTheDocument()
  })

  it('does NOT show NIIT section for low-income recipients', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis({ hasNIITImpact: false })}
        startYear={2025}
        isDark={false}
      />
    )

    expect(
      screen.queryByText('Net Investment Income Tax (NIIT)')
    ).not.toBeInTheDocument()
  })

  it('shows NIIT section for high-income recipients', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis({
          hasNIITImpact: true,
          niitTax: 11_552,
          niitThreshold: 200_000,
        })}
        startYear={2025}
        isDark={false}
      />
    )

    expect(screen.getByText('Net Investment Income Tax (NIIT)')).toBeInTheDocument()
    expect(screen.getByText('$11,552')).toBeInTheDocument()
    expect(screen.getByText(/\$200,000/)).toBeInTheDocument()
  })

  it('renders the projection chart', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis()}
        startYear={2025}
        isDark={false}
      />
    )

    expect(screen.getByText('Wealth Projection')).toBeInTheDocument()
    expect(screen.getByTestId('nivo-line-chart')).toBeInTheDocument()
  })

  it('renders without NaN or undefined values', () => {
    render(
      <RecipientComparisonPanel
        analysis={makeAnalysis()}
        startYear={2025}
        isDark={false}
      />
    )

    const allText = document.body.textContent || ''
    expect(allText).not.toContain('NaN')
    expect(allText).not.toContain('undefined')
  })
})
