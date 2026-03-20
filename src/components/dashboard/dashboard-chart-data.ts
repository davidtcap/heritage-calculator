/**
 * Dashboard chart data computation utility.
 *
 * Pure TypeScript — takes a Scenario and computes chart data for:
 * - Wealth Projection (Gift vs No-Gift line series)
 * - Estate Tax Area (cumulative tax over time)
 * - Tax Bracket Bar (donor estate rate vs recipient income rates)
 */

import type { Scenario } from '@/lib/storage/types'
import type { ProjectionYearData } from '@/lib/engine/types'
import type { EstateTaxYearData } from '@/components/charts/EstateTaxAreaChart'
import type { TaxBracketData } from '@/components/charts/TaxBracketBarChart'
import { projectWealth } from '@/lib/engine/projection'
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
