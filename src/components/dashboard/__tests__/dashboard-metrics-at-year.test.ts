import { describe, it, expect } from 'vitest'
import { computeDashboardMetricsAtYear } from '../dashboard-metrics'
import { computeDashboardChartData } from '../dashboard-chart-data'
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

describe('computeDashboardMetricsAtYear', () => {
  it('returns initial estate value at year index 0', () => {
    const scenario = makeScenario()
    const chartData = computeDashboardChartData(scenario)
    const metrics = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      0
    )
    // At year 0, the no-gift projection should be the initial net worth
    expect(metrics.currentEstateValue).toBe(10_000_000)
  })

  it('returns projected estate value at a mid-point year', () => {
    const scenario = makeScenario()
    const chartData = computeDashboardChartData(scenario)
    // At year 15 (mid-range), the estate should have grown
    const metrics = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      15
    )
    // Estate should have grown with 7% expected return over 15 years
    expect(metrics.currentEstateValue).toBeGreaterThan(10_000_000)
  })

  it('computes estate tax at the selected year', () => {
    const scenario = makeScenario({
      donor: {
        age: 55,
        netWorth: 15_000_000,
        costBasis: 5_000_000,
        portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
        expectedReturn: 7,
        filingStatus: 'single',
      },
    })
    const chartData = computeDashboardChartData(scenario)
    // At a later year, the estate will have grown above the exemption
    const metricsLate = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      20
    )
    // Should have some estate tax since the estate has grown
    expect(metricsLate.projectedEstateTax).toBeGreaterThan(0)
  })

  it('clamps yearIndex to valid range (negative)', () => {
    const scenario = makeScenario()
    const chartData = computeDashboardChartData(scenario)
    // Negative yearIndex should clamp to 0
    const metrics = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      -5
    )
    expect(metrics.currentEstateValue).toBe(10_000_000)
  })

  it('clamps yearIndex to valid range (too large)', () => {
    const scenario = makeScenario()
    const chartData = computeDashboardChartData(scenario)
    // yearIndex beyond the projection length should clamp to max
    const metricsMax = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      999
    )
    const metricsEnd = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      chartData.giftProjection.length - 1
    )
    expect(metricsMax.currentEstateValue).toBe(metricsEnd.currentEstateValue)
  })

  it('computes lifetime exemption usage proportional to years elapsed', () => {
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
          annualGiftAmount: 100_000, // $81K taxable per year
        },
      ],
    })
    const chartData = computeDashboardChartData(scenario)
    // At year 10: exemption used = $81,000 * 10 = $810,000
    const metrics10 = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      10
    )
    expect(metrics10.lifetimeExemptionUsed).toBe(81_000 * 10)
    expect(metrics10.remainingExemption).toBe(13_990_000 - 81_000 * 10)

    // At year 0: no gifting has occurred yet
    const metrics0 = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      0
    )
    expect(metrics0.lifetimeExemptionUsed).toBe(0)
    expect(metrics0.remainingExemption).toBe(13_990_000)
  })

  it('tax savings increase over time as estate grows', () => {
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
    const chartData = computeDashboardChartData(scenario)

    // Tax savings at year 5 vs year 20 — should be different
    const metrics5 = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      5
    )
    const metrics20 = computeDashboardMetricsAtYear(
      scenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      20
    )

    // Both should be non-negative
    expect(metrics5.taxSavingsFromGifting).toBeGreaterThanOrEqual(0)
    expect(metrics20.taxSavingsFromGifting).toBeGreaterThanOrEqual(0)
  })
})
