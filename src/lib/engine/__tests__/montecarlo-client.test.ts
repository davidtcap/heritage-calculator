/**
 * Tests for the async Monte Carlo client wrapper.
 *
 * jsdom does not provide a `Worker` global, so these tests exercise the
 * synchronous fallback path: `runMonteCarloSimulationAsync` resolves using
 * the synchronous engine without any Worker.
 */

import { describe, it, expect } from 'vitest'
import { runMonteCarloSimulationAsync } from '../montecarlo-client'
import { runMonteCarloSimulation } from '../montecarlo'
import type { MonteCarloParams } from '../types'

function defaultParams(overrides?: Partial<MonteCarloParams>): MonteCarloParams {
  return {
    initialPortfolioValue: 5_000_000,
    allocation: { stocks: 0.60, bonds: 0.30, cash: 0.10 },
    expectedReturns: { stocks: 0.10, bonds: 0.04, cash: 0.02 },
    volatility: { stocks: 0.15, bonds: 0.05, cash: 0.01 },
    inflationRate: 0.03,
    annualGiftAmount: 0,
    years: 30,
    numSimulations: 100,
    seed: 42,
    ...overrides,
  }
}

describe('runMonteCarloSimulationAsync', () => {
  it('falls back to the synchronous engine when Worker is unavailable (jsdom)', async () => {
    // Sanity check: jsdom does not define Worker
    expect(typeof Worker).toBe('undefined')

    const params = defaultParams({ years: 5, numSimulations: 50 })
    const result = await runMonteCarloSimulationAsync(params)

    // Must produce the same output as the synchronous engine
    const syncResult = runMonteCarloSimulation(params)
    expect(result.percentiles).toEqual(syncResult.percentiles)
    expect(result.metadata.numSimulations).toBe(50)
    expect(result.metadata.years).toBe(5)
  })

  it('resolves with valid percentile data', async () => {
    const params = defaultParams({ years: 10, numSimulations: 100 })
    const result = await runMonteCarloSimulationAsync(params)

    // year 0 through year 10 = 11 entries
    expect(result.percentiles).toHaveLength(11)
    expect(result.percentiles[0].year).toBe(0)
    expect(result.percentiles[10].year).toBe(10)
  })

  it('is deterministic with a fixed seed via the fallback path', async () => {
    const params = defaultParams({ years: 20, numSimulations: 100, seed: 999 })
    const result1 = await runMonteCarloSimulationAsync(params)
    const result2 = await runMonteCarloSimulationAsync(params)

    expect(result1.percentiles[20].p50).toBe(result2.percentiles[20].p50)
  })

  it('rejects when the synchronous engine throws (invalid allocation)', async () => {
    const params = defaultParams({
      allocation: { stocks: 0.50, bonds: 0.30, cash: 0.10 }, // sum = 0.90
      numSimulations: 10,
      years: 5,
    })

    await expect(runMonteCarloSimulationAsync(params)).rejects.toThrow()
  })
})
