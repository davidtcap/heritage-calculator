/**
 * Monte Carlo Simulation Engine Tests
 *
 * Covers: runMonteCarloSimulation, geometric Brownian motion,
 * portfolio allocation, gifting deductions, inflation adjustment,
 * percentile aggregation, performance.
 */

import { describe, it, expect } from 'vitest'
import { runMonteCarloSimulation } from '../montecarlo'
import type { MonteCarloParams } from '../types'

/** Default test params for a typical simulation */
function defaultParams(overrides?: Partial<MonteCarloParams>): MonteCarloParams {
  return {
    initialPortfolioValue: 5_000_000,
    allocation: { stocks: 0.60, bonds: 0.30, cash: 0.10 },
    expectedReturns: { stocks: 0.10, bonds: 0.04, cash: 0.02 },
    volatility: { stocks: 0.15, bonds: 0.05, cash: 0.01 },
    inflationRate: 0.03,
    annualGiftAmount: 0,
    years: 30,
    numSimulations: 500,
    seed: 42,
    ...overrides,
  }
}

describe('runMonteCarloSimulation', () => {
  it('returns percentile data for each year including year 0', () => {
    const params = defaultParams({ years: 10, numSimulations: 100 })
    const result = runMonteCarloSimulation(params)

    // year 0 through year 10 = 11 entries
    expect(result.percentiles).toHaveLength(11)
    expect(result.percentiles[0].year).toBe(0)
    expect(result.percentiles[10].year).toBe(10)
  })

  it('year 0 percentiles all equal the initial portfolio value', () => {
    const params = defaultParams({ years: 5, numSimulations: 100 })
    const result = runMonteCarloSimulation(params)
    const y0 = result.percentiles[0]

    expect(y0.p10).toBe(5_000_000)
    expect(y0.p25).toBe(5_000_000)
    expect(y0.p50).toBe(5_000_000)
    expect(y0.p75).toBe(5_000_000)
    expect(y0.p90).toBe(5_000_000)
    expect(y0.mean).toBe(5_000_000)
  })

  it('percentile ordering is correct: p10 <= p25 <= p50 <= p75 <= p90', () => {
    const params = defaultParams({ years: 20, numSimulations: 500 })
    const result = runMonteCarloSimulation(params)

    for (const yp of result.percentiles) {
      expect(yp.p10).toBeLessThanOrEqual(yp.p25)
      expect(yp.p25).toBeLessThanOrEqual(yp.p50)
      expect(yp.p50).toBeLessThanOrEqual(yp.p75)
      expect(yp.p75).toBeLessThanOrEqual(yp.p90)
    }
  })

  it('produces reasonable growth over 30 years with typical params', () => {
    const params = defaultParams({ numSimulations: 500 })
    const result = runMonteCarloSimulation(params)
    const lastYear = result.percentiles[30]

    // With ~7.4% blended nominal return (0.6*10 + 0.3*4 + 0.1*2 = 7.4%),
    // $5M over 30 years should grow. Even p10 should be positive.
    expect(lastYear.p10).toBeGreaterThan(0)
    // Median should be significantly larger than initial
    expect(lastYear.p50).toBeGreaterThan(5_000_000)
    // Mean should be close to expected growth
    expect(lastYear.mean).toBeGreaterThan(5_000_000)
  })

  it('higher volatility produces wider percentile bands', () => {
    const lowVol = runMonteCarloSimulation(
      defaultParams({
        volatility: { stocks: 0.05, bonds: 0.02, cash: 0.005 },
        numSimulations: 500,
      })
    )
    const highVol = runMonteCarloSimulation(
      defaultParams({
        volatility: { stocks: 0.30, bonds: 0.10, cash: 0.03 },
        numSimulations: 500,
      })
    )

    const lowSpread = lowVol.percentiles[30].p90 - lowVol.percentiles[30].p10
    const highSpread = highVol.percentiles[30].p90 - highVol.percentiles[30].p10

    expect(highSpread).toBeGreaterThan(lowSpread)
  })

  it('different expected returns shift the median line', () => {
    const lowReturn = runMonteCarloSimulation(
      defaultParams({
        expectedReturns: { stocks: 0.04, bonds: 0.02, cash: 0.01 },
        numSimulations: 500,
      })
    )
    const highReturn = runMonteCarloSimulation(
      defaultParams({
        expectedReturns: { stocks: 0.15, bonds: 0.06, cash: 0.03 },
        numSimulations: 500,
      })
    )

    expect(highReturn.percentiles[30].p50).toBeGreaterThan(
      lowReturn.percentiles[30].p50
    )
  })

  it('annual gifting reduces portfolio value over time', () => {
    const noGift = runMonteCarloSimulation(
      defaultParams({ annualGiftAmount: 0, numSimulations: 500 })
    )
    const withGift = runMonteCarloSimulation(
      defaultParams({ annualGiftAmount: 100_000, numSimulations: 500 })
    )

    // At year 30, the gifted portfolio should be meaningfully lower
    expect(withGift.percentiles[30].p50).toBeLessThan(noGift.percentiles[30].p50)
  })

  it('portfolio cannot go below zero (floor at 0)', () => {
    // Large gifts + high volatility to force potential negatives
    const params = defaultParams({
      initialPortfolioValue: 100_000,
      annualGiftAmount: 50_000,
      volatility: { stocks: 0.30, bonds: 0.10, cash: 0.02 },
      years: 20,
      numSimulations: 200,
    })
    const result = runMonteCarloSimulation(params)

    for (const yp of result.percentiles) {
      expect(yp.p10).toBeGreaterThanOrEqual(0)
      expect(yp.p25).toBeGreaterThanOrEqual(0)
      expect(yp.p50).toBeGreaterThanOrEqual(0)
      expect(yp.p75).toBeGreaterThanOrEqual(0)
      expect(yp.p90).toBeGreaterThanOrEqual(0)
      expect(yp.mean).toBeGreaterThanOrEqual(0)
    }
  })

  it('portfolio allocation weights applied correctly (100% stocks vs 100% bonds)', () => {
    const allStocks = runMonteCarloSimulation(
      defaultParams({
        allocation: { stocks: 1.0, bonds: 0.0, cash: 0.0 },
        numSimulations: 500,
      })
    )
    const allBonds = runMonteCarloSimulation(
      defaultParams({
        allocation: { stocks: 0.0, bonds: 1.0, cash: 0.0 },
        numSimulations: 500,
      })
    )

    // All stocks should have higher median (10% return vs 4%)
    expect(allStocks.percentiles[30].p50).toBeGreaterThan(
      allBonds.percentiles[30].p50
    )
    // All stocks should have wider band (15% vol vs 5% vol)
    const stockSpread =
      allStocks.percentiles[30].p90 - allStocks.percentiles[30].p10
    const bondSpread =
      allBonds.percentiles[30].p90 - allBonds.percentiles[30].p10
    expect(stockSpread).toBeGreaterThan(bondSpread)
  })

  it('returns correct metadata', () => {
    const params = defaultParams({ years: 10, numSimulations: 200 })
    const result = runMonteCarloSimulation(params)

    expect(result.metadata.numSimulations).toBe(200)
    expect(result.metadata.years).toBe(10)
    expect(result.metadata.elapsedMs).toBeGreaterThanOrEqual(0)
  })

  it('seed produces deterministic results', () => {
    const params = defaultParams({ numSimulations: 100, seed: 123 })
    const result1 = runMonteCarloSimulation(params)
    const result2 = runMonteCarloSimulation(params)

    expect(result1.percentiles[30].p50).toBe(result2.percentiles[30].p50)
    expect(result1.percentiles[15].p25).toBe(result2.percentiles[15].p25)
  })

  it('handles zero initial portfolio value', () => {
    const params = defaultParams({
      initialPortfolioValue: 0,
      annualGiftAmount: 0,
      years: 5,
      numSimulations: 50,
    })
    const result = runMonteCarloSimulation(params)

    for (const yp of result.percentiles) {
      expect(yp.p50).toBe(0)
      expect(yp.mean).toBe(0)
    }
  })

  it('handles single simulation run', () => {
    const params = defaultParams({ numSimulations: 1, years: 5 })
    const result = runMonteCarloSimulation(params)

    // With a single simulation, all percentiles should be the same
    for (const yp of result.percentiles) {
      expect(yp.p10).toBe(yp.p90)
      expect(yp.p25).toBe(yp.p75)
      expect(yp.p50).toBe(yp.p10)
    }
  })

  it('inflation adjustment makes real values lower than nominal', () => {
    // We verify this indirectly: with inflation > 0, the values returned
    // (which are real / inflation-adjusted) should be lower than what
    // you'd get with 0% inflation
    const withInflation = runMonteCarloSimulation(
      defaultParams({ inflationRate: 0.05, numSimulations: 500 })
    )
    const noInflation = runMonteCarloSimulation(
      defaultParams({ inflationRate: 0.0, numSimulations: 500 })
    )

    expect(withInflation.percentiles[30].p50).toBeLessThan(
      noInflation.percentiles[30].p50
    )
  })

  it('performance: 1000 simulations × 30 years completes in under 2 seconds', () => {
    const params = defaultParams({ numSimulations: 1000, years: 30 })
    const start = performance.now()
    const result = runMonteCarloSimulation(params)
    const elapsed = performance.now() - start

    expect(elapsed).toBeLessThan(2000)
    expect(result.metadata.elapsedMs).toBeLessThan(2000)
  })

  it('throws or normalizes when allocation weights do not sum to 1.0', () => {
    expect(() =>
      runMonteCarloSimulation(
        defaultParams({
          allocation: { stocks: 0.50, bonds: 0.30, cash: 0.10 }, // sum = 0.90
          numSimulations: 10,
          years: 5,
        })
      )
    ).toThrow()
  })

  it('accepts allocation weights that sum to approximately 1.0 (within tolerance)', () => {
    expect(() =>
      runMonteCarloSimulation(
        defaultParams({
          allocation: { stocks: 0.60, bonds: 0.30, cash: 0.10 },
          numSimulations: 10,
          years: 5,
        })
      )
    ).not.toThrow()
  })
})
