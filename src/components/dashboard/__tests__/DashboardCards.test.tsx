import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DashboardCards } from '../DashboardCards'
import type { DashboardMetrics } from '../dashboard-metrics'

const mockMetrics: DashboardMetrics = {
  currentEstateValue: 10_000_000,
  projectedEstateTax: 2_349_800,
  taxSavingsFromGifting: 150_000,
  optimalAnnualGiftAmount: 38_000,
  lifetimeExemptionUsed: 2_511_000,
  remainingExemption: 11_479_000,
}

describe('DashboardCards', () => {
  it('renders four metric cards', () => {
    render(<DashboardCards metrics={mockMetrics} />)
    expect(screen.getByText('Current Estate Value')).toBeInTheDocument()
    expect(screen.getByText('Projected Estate Tax')).toBeInTheDocument()
    expect(screen.getByText('Tax Savings from Gifting')).toBeInTheDocument()
    expect(screen.getByText('Optimal Annual Gift Amount')).toBeInTheDocument()
  })

  it('renders formatted currency values', () => {
    render(<DashboardCards metrics={mockMetrics} />)
    // $10,000,000
    expect(screen.getByText('$10,000,000')).toBeInTheDocument()
    // $2,349,800
    expect(screen.getByText('$2,349,800')).toBeInTheDocument()
    // $38,000
    expect(screen.getByText('$38,000')).toBeInTheDocument()
  })

  it('renders lifetime exemption used and remaining', () => {
    render(<DashboardCards metrics={mockMetrics} />)
    expect(screen.getByText('Lifetime Exemption Used')).toBeInTheDocument()
    expect(screen.getByText('Remaining Exemption')).toBeInTheDocument()
    expect(screen.getByText('$2,511,000')).toBeInTheDocument()
    expect(screen.getByText('$11,479,000')).toBeInTheDocument()
  })

  it('renders zero values without NaN', () => {
    const zeroMetrics: DashboardMetrics = {
      currentEstateValue: 0,
      projectedEstateTax: 0,
      taxSavingsFromGifting: 0,
      optimalAnnualGiftAmount: 0,
      lifetimeExemptionUsed: 0,
      remainingExemption: 13_990_000,
    }
    render(<DashboardCards metrics={zeroMetrics} />)
    // Ensure no NaN values appear
    const allText = document.body.textContent || ''
    expect(allText).not.toContain('NaN')
    expect(allText).not.toContain('undefined')
  })
})
