/**
 * Heritage Calculator — Deterministic Wealth Projection Engine
 *
 * Pure TypeScript. No DOM/React dependencies.
 *
 * Computes year-by-year portfolio value using expected returns (no randomness).
 * Supports gift and no-gift scenarios by setting annualGiftAmount to 0 or a positive value.
 *
 * The blended annual return is calculated from the portfolio allocation weights
 * and per-asset-class expected return rates.
 */

import type {
  ProjectionParams,
  ProjectionResult,
  ProjectionYearData,
} from './types'

/**
 * Compute a deterministic year-by-year wealth projection.
 *
 * For each year:
 *   1. Apply blended return: value *= (1 + blendedReturn)
 *   2. Deduct annual gift amount
 *   3. Floor at zero
 *   4. Compute real (inflation-adjusted) value
 *
 * Returns an array of (years + 1) entries, starting with year 0 (initial value).
 */
export function projectWealth(params: ProjectionParams): ProjectionResult {
  const {
    initialPortfolioValue,
    allocation,
    expectedReturns,
    inflationRate,
    annualGiftAmount,
    years,
  } = params

  // Validate allocation weights sum to approximately 1.0
  const weightSum = allocation.stocks + allocation.bonds + allocation.cash
  if (Math.abs(weightSum - 1.0) > 0.01) {
    throw new Error(
      `Portfolio allocation weights must sum to 1.0 (got ${weightSum.toFixed(4)})`
    )
  }

  // Compute the blended annual return from allocation weights and expected returns
  const blendedReturn =
    allocation.stocks * expectedReturns.stocks +
    allocation.bonds * expectedReturns.bonds +
    allocation.cash * expectedReturns.cash

  const yearByYear: ProjectionYearData[] = []

  let nominalValue = initialPortfolioValue
  let cumulativeGifts = 0

  // Year 0: initial state
  yearByYear.push({
    year: 0,
    nominalValue,
    realValue: nominalValue, // no inflation adjustment at year 0
    cumulativeGifts: 0,
  })

  for (let y = 1; y <= years; y++) {
    if (nominalValue > 0) {
      // Apply blended return
      nominalValue *= 1 + blendedReturn

      // Deduct annual gift (only if portfolio has funds)
      nominalValue -= annualGiftAmount

      // Floor at zero
      if (nominalValue < 0) nominalValue = 0

      // Track cumulative gifts — only count when portfolio had funds to give
      cumulativeGifts += annualGiftAmount
    }

    // Compute real (inflation-adjusted) value
    const inflationFactor = Math.pow(1 + inflationRate, y)
    const realValue = nominalValue / inflationFactor

    yearByYear.push({
      year: y,
      nominalValue,
      realValue,
      cumulativeGifts,
    })
  }

  return { yearByYear }
}
