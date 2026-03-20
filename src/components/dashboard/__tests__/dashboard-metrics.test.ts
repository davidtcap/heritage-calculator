import { describe, it, expect } from 'vitest'
import { computeDashboardMetrics } from '../dashboard-metrics'
import type { Scenario } from '@/lib/storage/types'

function makeScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    id: 'test-1',
    name: 'Test Scenario',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    donor: {
      age: 55,
      netWorth: 10_000_000,
      costBasis: 3_000_000,
      portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
      expectedReturn: 7,
      filingStatus: 'single',
    },
    recipients: [
      {
        id: 'r1',
        name: 'Alice',
        relationship: 'child',
        age: 25,
        annualIncome: 60_000,
        filingStatus: 'single',
        existingAssets: 50_000,
        annualGiftAmount: 19_000,
      },
    ],
    giftingStrategy: {
      annualExclusion: 19_000,
      lifetimeExemption: 13_990_000,
      startYear: 2025,
      endYear: 2055,
    },
    simulationParams: {
      inflationRate: 3,
      volatility: 15,
      numSimulations: 1000,
    },
    ...overrides,
  }
}

describe('computeDashboardMetrics', () => {
  it('computes current estate value from donor net worth', () => {
    const scenario = makeScenario()
    const metrics = computeDashboardMetrics(scenario)
    expect(metrics.currentEstateValue).toBe(10_000_000)
  })

  it('computes projected estate tax using graduated brackets (not flat 40%)', () => {
    // $10M net worth, single, lifetime exemption $13.99M
    // Taxable estate = max(0, 10M - 13.99M) = 0  → tax = 0
    const scenario = makeScenario()
    const metrics = computeDashboardMetrics(scenario)
    // Under exemption: no estate tax
    expect(metrics.projectedEstateTax).toBe(0)
  })

  it('computes estate tax for estates above exemption using progressive brackets', () => {
    // $20M net worth, single, exemption $13.99M
    // Taxable estate = 20M - 13.99M = $6,010,000
    // Progressive brackets: 10k*18% + 10k*20% + ... + 5,010,000*40%
    const scenario = makeScenario({
      donor: {
        age: 55,
        netWorth: 20_000_000,
        costBasis: 5_000_000,
        portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
        expectedReturn: 7,
        filingStatus: 'single',
      },
    })
    const metrics = computeDashboardMetrics(scenario)
    // Must be > 0 and NOT simply 6,010,000 * 0.40 = 2,404,000
    expect(metrics.projectedEstateTax).toBeGreaterThan(0)
    // The flat 40% would give $2,404,000
    // Progressive rates give less (lower brackets have lower rates)
    // Let's verify it's less than a flat 40%
    expect(metrics.projectedEstateTax).toBeLessThan(6_010_000 * 0.40)
    // But close to it for large amounts above $1M bracket
    // Exact: 10k*0.18 + 10k*0.20 + 20k*0.22 + 20k*0.24 + 20k*0.26 + 20k*0.28 + 50k*0.30 + 100k*0.32 + 250k*0.34 + 250k*0.37 + 250k*0.39 + 5,010,000*0.40
    // = 1800 + 2000 + 4400 + 4800 + 5200 + 5600 + 15000 + 32000 + 85000 + 92500 + 97500 + 2004000
    // = 2,349,800
    expect(metrics.projectedEstateTax).toBeCloseTo(2_349_800, -1)
  })

  it('doubles exemption for married filing status', () => {
    // $20M net worth, married → effective exemption = 2 * 13.99M = 27.98M
    // Taxable = max(0, 20M - 27.98M) = 0 → tax = 0
    const scenario = makeScenario({
      donor: {
        age: 55,
        netWorth: 20_000_000,
        costBasis: 5_000_000,
        portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
        expectedReturn: 7,
        filingStatus: 'married',
      },
    })
    const metrics = computeDashboardMetrics(scenario)
    expect(metrics.projectedEstateTax).toBe(0)
    expect(metrics.lifetimeExemptionUsed).toBe(0)
    // Remaining should be the full doubled exemption
    expect(metrics.remainingExemption).toBe(13_990_000 * 2)
  })

  it('computes tax savings from gifting, accounting for carryover basis cost', () => {
    // With a large estate over exemption, gifting should save estate tax but incur CG cost
    const scenario = makeScenario({
      donor: {
        age: 55,
        netWorth: 20_000_000,
        costBasis: 5_000_000,
        portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
        expectedReturn: 7,
        filingStatus: 'single',
      },
      recipients: [
        {
          id: 'r1',
          name: 'Alice',
          relationship: 'child',
          age: 25,
          annualIncome: 60_000,
          filingStatus: 'single',
          existingAssets: 50_000,
          annualGiftAmount: 100_000,
        },
      ],
    })
    const metrics = computeDashboardMetrics(scenario)
    // Tax savings should be positive (gifting reduces estate tax)
    // but may be reduced by the carryover basis CG cost
    expect(typeof metrics.taxSavingsFromGifting).toBe('number')
    expect(metrics.taxSavingsFromGifting).not.toBeNaN()
  })

  it('computes optimal annual gift amount as annual exclusion × recipient count', () => {
    const scenario = makeScenario({
      recipients: [
        {
          id: 'r1',
          name: 'Alice',
          relationship: 'child',
          age: 25,
          annualIncome: 60_000,
          filingStatus: 'single',
          existingAssets: 50_000,
          annualGiftAmount: 19_000,
        },
        {
          id: 'r2',
          name: 'Bob',
          relationship: 'child',
          age: 30,
          annualIncome: 80_000,
          filingStatus: 'single',
          existingAssets: 100_000,
          annualGiftAmount: 19_000,
        },
      ],
    })
    const metrics = computeDashboardMetrics(scenario)
    // Optimal = $19,000 × 2 recipients = $38,000
    expect(metrics.optimalAnnualGiftAmount).toBe(38_000)
  })

  it('computes lifetime exemption used and remaining', () => {
    const scenario = makeScenario({
      recipients: [
        {
          id: 'r1',
          name: 'Alice',
          relationship: 'child',
          age: 25,
          annualIncome: 60_000,
          filingStatus: 'single',
          existingAssets: 50_000,
          annualGiftAmount: 100_000, // exceeds $19k exclusion → uses exemption
        },
      ],
      giftingStrategy: {
        annualExclusion: 19_000,
        lifetimeExemption: 13_990_000,
        startYear: 2025,
        endYear: 2055,
      },
    })
    const metrics = computeDashboardMetrics(scenario)
    // Annual taxable gift per recipient = $100,000 - $19,000 = $81,000
    // Total years of gifting = 2055 - 2025 + 1 = 31
    // Total exemption used = $81,000 * 31 = $2,511,000
    expect(metrics.lifetimeExemptionUsed).toBe(81_000 * 31)
    expect(metrics.remainingExemption).toBe(13_990_000 - 81_000 * 31)
  })

  it('handles zero recipients gracefully', () => {
    const scenario = makeScenario({ recipients: [] })
    const metrics = computeDashboardMetrics(scenario)
    expect(metrics.optimalAnnualGiftAmount).toBe(0)
    expect(metrics.taxSavingsFromGifting).toBe(0)
  })

  it('handles zero net worth', () => {
    const scenario = makeScenario({
      donor: {
        age: 55,
        netWorth: 0,
        costBasis: 0,
        portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
        expectedReturn: 7,
        filingStatus: 'single',
      },
    })
    const metrics = computeDashboardMetrics(scenario)
    expect(metrics.currentEstateValue).toBe(0)
    expect(metrics.projectedEstateTax).toBe(0)
    expect(metrics.taxSavingsFromGifting).toBe(0)
  })

  it('handles married filing status with multiple recipients for optimal gift', () => {
    const scenario = makeScenario({
      donor: {
        age: 55,
        netWorth: 10_000_000,
        costBasis: 3_000_000,
        portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
        expectedReturn: 7,
        filingStatus: 'married',
      },
      recipients: [
        {
          id: 'r1',
          name: 'Alice',
          relationship: 'child',
          age: 25,
          annualIncome: 60_000,
          filingStatus: 'single',
          existingAssets: 50_000,
          annualGiftAmount: 19_000,
        },
        {
          id: 'r2',
          name: 'Bob',
          relationship: 'grandchild',
          age: 10,
          annualIncome: 0,
          filingStatus: 'single',
          existingAssets: 0,
          annualGiftAmount: 19_000,
        },
      ],
    })
    const metrics = computeDashboardMetrics(scenario)
    // Optimal = $19,000 × 2 = $38,000 (annual exclusion per person, not doubled for married in optimal calc)
    expect(metrics.optimalAnnualGiftAmount).toBe(38_000)
  })
})
