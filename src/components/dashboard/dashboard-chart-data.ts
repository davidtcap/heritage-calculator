/**
 * Dashboard chart data computation utility.
 *
 * Pure TypeScript — takes a Scenario and computes chart data for:
 * - Wealth Projection (Gift vs No-Gift line series)
 * - Estate Tax Area (cumulative tax over time)
 * - Tax Bracket Bar (donor estate rate vs recipient income rates)
 */

import type { Scenario } from '@/lib/storage/types'
import type { ProjectionYearData, MonteCarloParams, MonteCarloResult, YearPercentiles } from '@/lib/engine/types'
import type { EstateTaxYearData } from '@/components/charts/EstateTaxAreaChart'
import type { TaxBracketData } from '@/components/charts/TaxBracketBarChart'
import { projectWealth } from '@/lib/engine/projection'
import { runMonteCarloSimulation } from '@/lib/engine/montecarlo'
import {
  calculateEstateTax,
  calculateIncomeTax,
  DEFAULT_ESTATE_TAX_BRACKETS,
} from '@/lib/engine/tax'

export interface DashboardChartData {
  giftProjection: ProjectionYearData[]
  noGiftProjection: ProjectionYearData[]
  estateTaxData: EstateTaxYearData[]
  taxBracketData: TaxBracketData[]
  startYear: number
}

export interface MonteCarloChartData {
  percentiles: YearPercentiles[]
  startYear: number
}

/**
 * Derive default asset return rates from expected return and allocation.
 * Simple approach: use the expected return as the blended rate,
 * then assign per-asset returns proportionally.
 */
function deriveAssetReturns(expectedReturn: number) {
  // Use sensible default per-asset-class returns
  // The scenario's expectedReturn is the blended rate, but projection engine
  // needs per-asset returns. We use the blended approach: all asset classes
  // use the same expected return (since it's already blended by the user).
  return {
    stocks: expectedReturn,
    bonds: expectedReturn,
    cash: expectedReturn,
  }
}

/**
 * Compute all chart data from a scenario.
 */
export function computeDashboardChartData(scenario: Scenario): DashboardChartData {
  const { donor, recipients, giftingStrategy, simulationParams } = scenario
  const currentYear = new Date().getFullYear()
  const years = giftingStrategy.endYear - giftingStrategy.startYear + 1
  const projectionYears = Math.max(years, 1)

  // Derive expected returns from the scenario's expected return rate
  const expectedReturns = deriveAssetReturns(donor.expectedReturn / 100) // convert % to decimal

  // Allocation as decimals (0–1)
  const allocation = {
    stocks: donor.portfolioAllocation.stocks / 100,
    bonds: donor.portfolioAllocation.bonds / 100,
    cash: donor.portfolioAllocation.cash / 100,
  }

  const inflationRate = simulationParams.inflationRate / 100

  // Total annual gifts across all recipients
  const totalAnnualGifts = recipients.reduce((sum, r) => sum + r.annualGiftAmount, 0)

  // ── No-Gift Projection ──
  const noGiftProjection = projectWealth({
    initialPortfolioValue: donor.netWorth,
    allocation,
    expectedReturns,
    inflationRate,
    annualGiftAmount: 0,
    years: projectionYears,
  })

  // ── Gift Projection ──
  const giftProjection = projectWealth({
    initialPortfolioValue: donor.netWorth,
    allocation,
    expectedReturns,
    inflationRate,
    annualGiftAmount: totalAnnualGifts,
    years: projectionYears,
  })

  // ── Estate Tax Area Data ──
  // Compute cumulative estate tax at each year for both strategies
  const baseExemption = giftingStrategy.lifetimeExemption
  const annualExclusion = giftingStrategy.annualExclusion

  // Track cumulative taxable gifts for exemption consumption
  const taxableGiftsPerYear = recipients.reduce((sum, r) => {
    return sum + Math.max(0, r.annualGiftAmount - annualExclusion)
  }, 0)

  const estateTaxData: EstateTaxYearData[] = noGiftProjection.yearByYear.map((noGiftYear, i) => {
    const giftYear = giftProjection.yearByYear[i]

    // No-gift estate tax: full estate at this point, full exemption
    const noGiftTax = calculateEstateTax({
      grossEstate: noGiftYear.nominalValue,
      lifetimeExemption: baseExemption,
      filingStatus: donor.filingStatus,
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })

    // Gift strategy estate tax: reduced estate, reduced exemption
    const cumulativeTaxableGifts = taxableGiftsPerYear * i
    const consumedExemption = Math.min(
      cumulativeTaxableGifts,
      donor.filingStatus === 'married' ? baseExemption * 2 : baseExemption
    )
    const remainingExemptionPerSpouse = donor.filingStatus === 'married'
      ? Math.max(0, baseExemption - consumedExemption / 2)
      : Math.max(0, baseExemption - consumedExemption)

    const giftTax = calculateEstateTax({
      grossEstate: giftYear.nominalValue,
      lifetimeExemption: remainingExemptionPerSpouse,
      filingStatus: donor.filingStatus,
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })

    return {
      year: currentYear + i,
      giftStrategyTax: giftTax.totalTax,
      noGiftStrategyTax: noGiftTax.totalTax,
    }
  })

  // ── Tax Bracket Bar Data ──
  // Donor's marginal estate tax rate
  const donorEstateTaxResult = calculateEstateTax({
    grossEstate: donor.netWorth,
    lifetimeExemption: baseExemption,
    filingStatus: donor.filingStatus,
    brackets: DEFAULT_ESTATE_TAX_BRACKETS,
  })

  const taxBracketData: TaxBracketData[] = recipients.map((recipient) => {
    const incomeTaxResult = calculateIncomeTax({
      income: recipient.annualIncome,
      filingStatus: recipient.filingStatus,
    })

    return {
      recipient: recipient.name,
      donorEstateRate: donorEstateTaxResult.effectiveRate > 0
        ? donorEstateTaxResult.effectiveRate
        : donorEstateTaxResult.marginalRate,
      recipientIncomeRate: incomeTaxResult.effectiveRate,
    }
  })

  return {
    giftProjection: giftProjection.yearByYear,
    noGiftProjection: noGiftProjection.yearByYear,
    estateTaxData,
    taxBracketData,
    startYear: currentYear,
  }
}

/**
 * Default per-asset-class volatility assumptions.
 * Used when the scenario only has a single volatility parameter.
 */
const DEFAULT_ASSET_VOLATILITY = {
  stocks: 0.18, // 18% annual std dev
  bonds: 0.06, // 6%
  cash: 0.01, // 1%
}

/**
 * Default per-asset-class expected return assumptions.
 */
const DEFAULT_ASSET_RETURNS = {
  stocks: 0.10, // 10%
  bonds: 0.05, // 5%
  cash: 0.02, // 2%
}

/**
 * Build Monte Carlo simulation parameters from a scenario.
 *
 * Pure synchronous helper — does not run the simulation itself.
 */
export function buildMonteCarloParams(
  scenario: Scenario
): MonteCarloParams {
  const { donor, recipients, giftingStrategy, simulationParams } = scenario
  const years = giftingStrategy.endYear - giftingStrategy.startYear + 1
  const projectionYears = Math.max(years, 1)

  // Allocation as decimals (0–1)
  const allocation = {
    stocks: donor.portfolioAllocation.stocks / 100,
    bonds: donor.portfolioAllocation.bonds / 100,
    cash: donor.portfolioAllocation.cash / 100,
  }

  // Scale default per-asset volatility by the scenario's volatility parameter.
  // The scenario stores a single volatility % (e.g. 15 for 15%).
  // We scale each asset class's default volatility proportionally.
  const volScale = (simulationParams.volatility / 100) / DEFAULT_ASSET_VOLATILITY.stocks
  const volatility = {
    stocks: DEFAULT_ASSET_VOLATILITY.stocks * volScale,
    bonds: DEFAULT_ASSET_VOLATILITY.bonds * volScale,
    cash: DEFAULT_ASSET_VOLATILITY.cash * volScale,
  }

  // Scale expected returns by the scenario's expected return vs default stocks return
  const retScale = (donor.expectedReturn / 100) / DEFAULT_ASSET_RETURNS.stocks
  const expectedReturns = {
    stocks: DEFAULT_ASSET_RETURNS.stocks * retScale,
    bonds: DEFAULT_ASSET_RETURNS.bonds * retScale,
    cash: DEFAULT_ASSET_RETURNS.cash * retScale,
  }

  const inflationRate = simulationParams.inflationRate / 100

  // Total annual gifts across all recipients
  const totalAnnualGifts = recipients.reduce(
    (sum, r) => sum + r.annualGiftAmount,
    0
  )

  return {
    initialPortfolioValue: donor.netWorth,
    allocation,
    expectedReturns,
    volatility,
    inflationRate,
    annualGiftAmount: totalAnnualGifts,
    years: projectionYears,
    numSimulations: simulationParams.numSimulations,
  }
}

/**
 * Build chart-ready data from a simulation result.
 *
 * Pure synchronous data-shaping helper — pairs the percentile data with
 * the chart's start year.
 */
export function buildMonteCarloChartData(
  scenario: Scenario,
  result: MonteCarloResult
): MonteCarloChartData {
  return {
    percentiles: result.percentiles,
    startYear: new Date().getFullYear(),
  }
}

/**
 * Compute Monte Carlo simulation data from a scenario.
 *
 * Synchronous convenience wrapper kept for backward compatibility. Runs the
 * simulation on the main thread. Prefer `runMonteCarloSimulationAsync` +
 * `buildMonteCarloChartData` for the dashboard to keep the UI responsive.
 */
export function computeMonteCarloChartData(
  scenario: Scenario
): MonteCarloChartData {
  const params = buildMonteCarloParams(scenario)
  const result = runMonteCarloSimulation(params)
  return buildMonteCarloChartData(scenario, result)
}
