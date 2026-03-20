/**
 * Heritage Calculator — Monte Carlo Simulation Engine
 *
 * Pure TypeScript implementation using geometric Brownian motion (log-normal returns)
 * per asset class. No DOM/React dependencies.
 *
 * The engine simulates year-by-year portfolio evolution:
 * 1. For each simulation run and each year:
 *    - Generate a random annual return per asset class using GBM
 *    - Compute portfolio return as the weighted sum of asset returns
 *    - Apply return to portfolio value
 *    - Deduct annual gifts
 *    - Floor at zero
 * 2. After all simulations, aggregate into percentiles per year
 * 3. All values are reported in real (inflation-adjusted) terms
 */

import type {
  MonteCarloParams,
  MonteCarloResult,
  YearPercentiles,
} from './types'

// ────────────────────────────────────────────────
// Seeded PRNG (Mulberry32) for reproducibility
// ────────────────────────────────────────────────

/**
 * Mulberry32 — a fast, high-quality 32-bit PRNG.
 * Returns a function that produces uniform random numbers in [0, 1).
 */
function mulberry32(seed: number): () => number {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Box-Muller transform: convert two uniform random numbers to a
 * standard normal random variable (mean 0, std 1).
 */
function boxMuller(rand: () => number): number {
  const u1 = rand()
  const u2 = rand()
  // Guard against log(0)
  const safe = u1 < 1e-10 ? 1e-10 : u1
  return Math.sqrt(-2 * Math.log(safe)) * Math.cos(2 * Math.PI * u2)
}

// ────────────────────────────────────────────────
// Percentile computation
// ────────────────────────────────────────────────

/**
 * Compute the p-th percentile from a sorted array using linear interpolation.
 * p is in [0, 100]. The array MUST be sorted ascending.
 */
function percentile(sorted: Float64Array, p: number): number {
  const n = sorted.length
  if (n === 0) return 0
  if (n === 1) return sorted[0]

  const rank = (p / 100) * (n - 1)
  const lower = Math.floor(rank)
  const upper = Math.ceil(rank)
  const weight = rank - lower

  if (upper >= n) return sorted[n - 1]
  return sorted[lower] * (1 - weight) + sorted[upper] * weight
}

// ────────────────────────────────────────────────
// Main simulation
// ────────────────────────────────────────────────

/**
 * Run the Monte Carlo simulation engine.
 *
 * Uses geometric Brownian motion (log-normal returns) per asset class:
 *   ln(S_{t+1}/S_t) ~ N(μ - σ²/2, σ)
 *   => S_{t+1} = S_t * exp((μ - σ²/2) + σ * Z), Z ~ N(0,1)
 *
 * The portfolio return each year is the weighted sum of per-asset returns.
 *
 * All output values are in real (inflation-adjusted) terms.
 */
export function runMonteCarloSimulation(
  params: MonteCarloParams
): MonteCarloResult {
  const {
    initialPortfolioValue,
    allocation,
    expectedReturns,
    volatility,
    inflationRate,
    annualGiftAmount,
    years,
    numSimulations,
  } = params

  const startTime = performance.now()

  // Validate allocation weights sum to approximately 1.0
  const weightSum = allocation.stocks + allocation.bonds + allocation.cash
  if (Math.abs(weightSum - 1.0) > 0.01) {
    throw new Error(
      `Portfolio allocation weights must sum to 1.0 (got ${weightSum.toFixed(4)})`
    )
  }

  // Create PRNG
  const seed = params.seed ?? Math.floor(Math.random() * 2147483647)
  const rand = mulberry32(seed)

  // Pre-compute GBM drift terms per asset class:
  // drift = μ - σ²/2 (the log-space drift for geometric Brownian motion)
  const assetClasses = ['stocks', 'bonds', 'cash'] as const
  const drifts: Record<string, number> = {}
  for (const asset of assetClasses) {
    const mu = expectedReturns[asset]
    const sigma = volatility[asset]
    drifts[asset] = mu - (sigma * sigma) / 2
  }

  // Allocate a 2D array: yearValues[year] = Float64Array of sim values
  // We store values per-year for efficient percentile computation
  const numYears = years + 1 // include year 0
  const yearValues: Float64Array[] = new Array(numYears)
  for (let y = 0; y < numYears; y++) {
    yearValues[y] = new Float64Array(numSimulations)
  }

  // Run simulations
  for (let sim = 0; sim < numSimulations; sim++) {
    let portfolioValue = initialPortfolioValue

    // Year 0
    yearValues[0][sim] = portfolioValue

    for (let y = 1; y <= years; y++) {
      if (portfolioValue <= 0) {
        // Portfolio depleted — remain at zero
        yearValues[y][sim] = 0
        continue
      }

      // Generate log-normal return per asset class using GBM
      // Portfolio return = sum of (weight * (exp(drift + sigma*Z) - 1))
      // Actually, for a multi-asset portfolio with GBM:
      //   portfolioValue *= sum_i( w_i * exp(drift_i + sigma_i * Z_i) )
      // where each Z_i is an independent standard normal
      let portfolioMultiplier = 0
      for (const asset of assetClasses) {
        const weight = allocation[asset]
        if (weight <= 0) continue

        const z = boxMuller(rand)
        const sigma = volatility[asset]
        const drift = drifts[asset]
        // Log-normal: S_{t+1}/S_t = exp(drift + sigma * Z)
        const assetReturn = Math.exp(drift + sigma * z)
        portfolioMultiplier += weight * assetReturn
      }

      // Apply portfolio return
      portfolioValue *= portfolioMultiplier

      // Deduct annual gifts
      portfolioValue -= annualGiftAmount

      // Floor at zero
      if (portfolioValue < 0) portfolioValue = 0

      // Adjust for inflation (report in real terms)
      // Real value = nominal / (1 + inflation)^year
      const inflationFactor = Math.pow(1 + inflationRate, y)
      yearValues[y][sim] = portfolioValue / inflationFactor
    }
  }

  // Aggregate percentiles per year
  const percentiles: YearPercentiles[] = new Array(numYears)

  for (let y = 0; y < numYears; y++) {
    const values = yearValues[y]

    // Sort in-place for percentile computation
    values.sort()

    // Compute mean
    let sum = 0
    for (let i = 0; i < numSimulations; i++) {
      sum += values[i]
    }
    const mean = sum / numSimulations

    percentiles[y] = {
      year: y,
      p10: percentile(values, 10),
      p25: percentile(values, 25),
      p50: percentile(values, 50),
      p75: percentile(values, 75),
      p90: percentile(values, 90),
      mean,
    }
  }

  const elapsedMs = performance.now() - startTime

  return {
    percentiles,
    metadata: {
      numSimulations,
      years,
      elapsedMs,
    },
  }
}
