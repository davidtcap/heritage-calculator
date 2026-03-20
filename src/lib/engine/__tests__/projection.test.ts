/**
 * Deterministic Projection Engine Tests
 *
 * Covers: projectWealth for gift and no-gift scenarios,
 * inflation adjustment, portfolio allocation, edge cases.
 */

import { describe, it, expect } from 'vitest'
import { projectWealth } from '../projection'
import type { ProjectionParams } from '../types'

/** Default test params */
function defaultParams(overrides?: Partial<ProjectionParams>): ProjectionParams {
  return {
    initialPortfolioValue: 5_000_000,
    allocation: { stocks: 0.60, bonds: 0.30, cash: 0.10 },
    expectedReturns: { stocks: 0.10, bonds: 0.04, cash: 0.02 },
    inflationRate: 0.03,
    annualGiftAmount: 0,
    years: 30,
    ...overrides,
  }
}

describe('projectWealth', () => {
  it('returns year-by-year data for the correct number of years', () => {
    const result = projectWealth(defaultParams({ years: 10 }))
    // year 0 through year 10 = 11 entries
    expect(result.yearByYear).toHaveLength(11)
    expect(result.yearByYear[0].year).toBe(0)
    expect(result.yearByYear[10].year).toBe(10)
  })

  it('year 0 equals the initial portfolio value', () => {
    const result = projectWealth(defaultParams())
    const y0 = result.yearByYear[0]

    expect(y0.nominalValue).toBe(5_000_000)
    expect(y0.realValue).toBe(5_000_000)
    expect(y0.cumulativeGifts).toBe(0)
  })

  it('nominal value grows with blended expected return (no gifts)', () => {
    const result = projectWealth(
      defaultParams({ annualGiftAmount: 0, years: 1 })
    )
    // Blended return = 0.6*10% + 0.3*4% + 0.1*2% = 7.4%
    const y1 = result.yearByYear[1]
    const expectedNominal = 5_000_000 * (1 + 0.074)
    expect(y1.nominalValue).toBeCloseTo(expectedNominal, 0)
  })

  it('real value accounts for inflation', () => {
    const result = projectWealth(
      defaultParams({ inflationRate: 0.03, years: 1 })
    )
    const y1 = result.yearByYear[1]
    // Nominal should be higher than real when inflation > 0
    expect(y1.nominalValue).toBeGreaterThan(y1.realValue)
    // Real = nominal / (1 + inflation)^year
    const expectedReal = y1.nominalValue / (1.03)
    expect(y1.realValue).toBeCloseTo(expectedReal, 0)
  })

  it('no-gift scenario: portfolio grows monotonically', () => {
    const result = projectWealth(defaultParams({ annualGiftAmount: 0 }))
    for (let i = 1; i < result.yearByYear.length; i++) {
      expect(result.yearByYear[i].nominalValue).toBeGreaterThan(
        result.yearByYear[i - 1].nominalValue
      )
    }
  })

  it('gift scenario: annual gifts are deducted', () => {
    const result = projectWealth(
      defaultParams({ annualGiftAmount: 100_000, years: 5 })
    )
    // Cumulative gifts should increment by 100K per year
    expect(result.yearByYear[0].cumulativeGifts).toBe(0)
    expect(result.yearByYear[1].cumulativeGifts).toBe(100_000)
    expect(result.yearByYear[5].cumulativeGifts).toBe(500_000)
  })

  it('gift vs no-gift: gifting produces lower portfolio value', () => {
    const noGift = projectWealth(defaultParams({ annualGiftAmount: 0 }))
    const withGift = projectWealth(defaultParams({ annualGiftAmount: 100_000 }))

    expect(withGift.yearByYear[30].nominalValue).toBeLessThan(
      noGift.yearByYear[30].nominalValue
    )
  })

  it('100% stock allocation uses stock return rate', () => {
    const result = projectWealth(
      defaultParams({
        allocation: { stocks: 1.0, bonds: 0.0, cash: 0.0 },
        expectedReturns: { stocks: 0.10, bonds: 0.04, cash: 0.02 },
        inflationRate: 0.0,
        annualGiftAmount: 0,
        years: 1,
      })
    )
    const expectedNominal = 5_000_000 * 1.10
    expect(result.yearByYear[1].nominalValue).toBeCloseTo(expectedNominal, 0)
  })

  it('handles zero initial portfolio value', () => {
    const result = projectWealth(
      defaultParams({ initialPortfolioValue: 0, years: 5 })
    )
    for (const y of result.yearByYear) {
      expect(y.nominalValue).toBe(0)
      expect(y.realValue).toBe(0)
    }
  })

  it('portfolio floors at zero (large gifts drain portfolio)', () => {
    const result = projectWealth(
      defaultParams({
        initialPortfolioValue: 100_000,
        annualGiftAmount: 80_000,
        years: 10,
      })
    )
    // At some point the portfolio should hit zero and stay there
    for (const y of result.yearByYear) {
      expect(y.nominalValue).toBeGreaterThanOrEqual(0)
      expect(y.realValue).toBeGreaterThanOrEqual(0)
    }
  })

  it('zero inflation means nominal equals real', () => {
    const result = projectWealth(
      defaultParams({ inflationRate: 0.0, years: 10 })
    )
    for (const y of result.yearByYear) {
      expect(y.nominalValue).toBeCloseTo(y.realValue, 2)
    }
  })

  it('higher inflation produces lower real values', () => {
    const lowInflation = projectWealth(
      defaultParams({ inflationRate: 0.02, years: 30 })
    )
    const highInflation = projectWealth(
      defaultParams({ inflationRate: 0.06, years: 30 })
    )

    expect(highInflation.yearByYear[30].realValue).toBeLessThan(
      lowInflation.yearByYear[30].realValue
    )
  })

  it('handles single year projection', () => {
    const result = projectWealth(defaultParams({ years: 0 }))
    expect(result.yearByYear).toHaveLength(1)
    expect(result.yearByYear[0].nominalValue).toBe(5_000_000)
  })

  it('cumulative gifts do not count year 0', () => {
    const result = projectWealth(
      defaultParams({ annualGiftAmount: 50_000, years: 3 })
    )
    expect(result.yearByYear[0].cumulativeGifts).toBe(0)
    expect(result.yearByYear[3].cumulativeGifts).toBe(150_000)
  })
})
