/**
 * Dashboard metric computation utility.
 *
 * Pure TypeScript — no React/DOM dependencies.
 * Takes a Scenario and computes the 4 summary metric card values
 * plus lifetime exemption tracking.
 */

import type { Scenario } from '@/lib/storage/types'
import type { ProjectionYearData } from '@/lib/engine/types'
import {
  calculateEstateTax,
  calculateCapitalGains,
  DEFAULT_ESTATE_TAX_BRACKETS,
} from '@/lib/engine/tax'

export interface DashboardMetrics {
  currentEstateValue: number
  projectedEstateTax: number
  taxSavingsFromGifting: number
  optimalAnnualGiftAmount: number
  lifetimeExemptionUsed: number
  remainingExemption: number
}

/**
 * Compute all dashboard summary metrics from a scenario.
 *
 * (1) Current Estate Value = donor net worth
 * (2) Projected Estate Tax = graduated bracket calculation on the no-gift estate
 * (3) Tax Savings from Gifting = estate tax (no-gift) - estate tax (with gifting) - carryover basis CG cost
 * (4) Optimal Annual Gift Amount = annual exclusion × number of recipients
 * (5) Lifetime Exemption Used / Remaining from gifting strategy
 */
export function computeDashboardMetrics(scenario: Scenario): DashboardMetrics {
  const { donor, recipients, giftingStrategy } = scenario

  // (1) Current Estate Value
  const currentEstateValue = donor.netWorth

  // Effective exemption based on filing status
  const baseExemption = giftingStrategy.lifetimeExemption
  const effectiveExemption =
    donor.filingStatus === 'married' ? baseExemption * 2 : baseExemption

  // (5) Lifetime Exemption Used — sum of taxable gifts across all years
  const giftingYears = Math.max(0, giftingStrategy.endYear - giftingStrategy.startYear + 1)
  const totalAnnualGifts = recipients.reduce((sum, r) => sum + r.annualGiftAmount, 0)
  const annualExclusion = giftingStrategy.annualExclusion

  // Taxable portion per year = sum of max(0, each recipient's gift - exclusion)
  const taxableGiftsPerYear = recipients.reduce((sum, r) => {
    return sum + Math.max(0, r.annualGiftAmount - annualExclusion)
  }, 0)
  const lifetimeExemptionUsed = Math.min(
    taxableGiftsPerYear * giftingYears,
    effectiveExemption
  )
  const remainingExemption = effectiveExemption - lifetimeExemptionUsed

  // (2) Projected Estate Tax — no-gift scenario
  // The estate at death is the current net worth (simplified: no growth applied for dashboard cards)
  const noGiftEstateTax = calculateEstateTax({
    grossEstate: currentEstateValue,
    lifetimeExemption: baseExemption,
    filingStatus: donor.filingStatus,
    brackets: DEFAULT_ESTATE_TAX_BRACKETS,
  })

  const projectedEstateTax = noGiftEstateTax.totalTax

  // (3) Tax Savings from Gifting
  // Estate tax WITH gifting: reduced estate = netWorth - total gifts over all years
  const totalGiftsOverTime = totalAnnualGifts * giftingYears
  const estateAfterGifting = Math.max(0, currentEstateValue - totalGiftsOverTime)

  // Estate tax on the reduced estate, accounting for exemption already consumed
  const withGiftEstateTax = calculateEstateTax({
    grossEstate: estateAfterGifting,
    lifetimeExemption: Math.max(0, baseExemption - lifetimeExemptionUsed / (donor.filingStatus === 'married' ? 2 : 1)),
    filingStatus: donor.filingStatus,
    brackets: DEFAULT_ESTATE_TAX_BRACKETS,
  })

  const estateTaxSaved = noGiftEstateTax.totalTax - withGiftEstateTax.totalTax

  // Carryover basis capital gains cost
  // For each recipient, compute the CG tax they'd owe on the gifted appreciation
  const appreciationRatio = donor.netWorth > 0
    ? Math.max(0, (donor.netWorth - donor.costBasis) / donor.netWorth)
    : 0

  let totalCapitalGainsCost = 0
  if (recipients.length > 0 && appreciationRatio > 0) {
    for (const recipient of recipients) {
      const totalGiftToRecipient = recipient.annualGiftAmount * giftingYears
      const giftAppreciation = totalGiftToRecipient * appreciationRatio
      const costBasisOfGift = totalGiftToRecipient - giftAppreciation

      const cgResult = calculateCapitalGains({
        costBasis: costBasisOfGift,
        currentValue: totalGiftToRecipient,
        recipientIncome: recipient.annualIncome,
        filingStatus: recipient.filingStatus,
        isInherited: false,
      })
      totalCapitalGainsCost += cgResult.totalTax
    }
  }

  const taxSavingsFromGifting = Math.max(0, estateTaxSaved - totalCapitalGainsCost)

  // (4) Optimal Annual Gift Amount = annual exclusion × recipient count
  const optimalAnnualGiftAmount = annualExclusion * recipients.length

  return {
    currentEstateValue,
    projectedEstateTax,
    taxSavingsFromGifting,
    optimalAnnualGiftAmount,
    lifetimeExemptionUsed,
    remainingExemption,
  }
}

/**
 * Compute dashboard metrics at a specific projection year using pre-computed
 * projection data (gift and no-gift strategies).
 *
 * The yearIndex is 0-based relative to the projection start:
 *   - yearIndex 0 = initial state (current year)
 *   - yearIndex N = N years into the projection
 *
 * Returns metrics reflecting the estate value, estate tax, and tax savings
 * at the selected year in the projection.
 */
export function computeDashboardMetricsAtYear(
  scenario: Scenario,
  giftProjection: ProjectionYearData[],
  noGiftProjection: ProjectionYearData[],
  yearIndex: number
): DashboardMetrics {
  const { donor, recipients, giftingStrategy } = scenario

  // Clamp yearIndex to valid range
  const maxIdx = Math.min(giftProjection.length - 1, noGiftProjection.length - 1)
  const idx = Math.max(0, Math.min(yearIndex, maxIdx))

  // Estate value at the selected year (no-gift strategy shows full estate)
  const currentEstateValue = Math.round(noGiftProjection[idx].nominalValue)

  // Effective exemption based on filing status
  const baseExemption = giftingStrategy.lifetimeExemption
  const effectiveExemption =
    donor.filingStatus === 'married' ? baseExemption * 2 : baseExemption
  const annualExclusion = giftingStrategy.annualExclusion

  // Lifetime exemption used up to selected year
  const taxableGiftsPerYear = recipients.reduce((sum, r) => {
    return sum + Math.max(0, r.annualGiftAmount - annualExclusion)
  }, 0)
  const yearsOfGifting = idx // years elapsed = yearIndex (0-based)
  const lifetimeExemptionUsed = Math.min(
    taxableGiftsPerYear * yearsOfGifting,
    effectiveExemption
  )
  const remainingExemption = effectiveExemption - lifetimeExemptionUsed

  // Projected estate tax at selected year (no-gift scenario)
  const noGiftEstateTax = calculateEstateTax({
    grossEstate: noGiftProjection[idx].nominalValue,
    lifetimeExemption: baseExemption,
    filingStatus: donor.filingStatus,
    brackets: DEFAULT_ESTATE_TAX_BRACKETS,
  })
  const projectedEstateTax = noGiftEstateTax.totalTax

  // Estate tax WITH gifting at selected year
  const withGiftEstateTax = calculateEstateTax({
    grossEstate: giftProjection[idx].nominalValue,
    lifetimeExemption: Math.max(
      0,
      baseExemption -
        lifetimeExemptionUsed /
          (donor.filingStatus === 'married' ? 2 : 1)
    ),
    filingStatus: donor.filingStatus,
    brackets: DEFAULT_ESTATE_TAX_BRACKETS,
  })

  const estateTaxSaved = noGiftEstateTax.totalTax - withGiftEstateTax.totalTax

  // Carryover basis capital gains cost up to selected year
  const appreciationRatio =
    donor.netWorth > 0
      ? Math.max(0, (donor.netWorth - donor.costBasis) / donor.netWorth)
      : 0

  let totalCapitalGainsCost = 0
  if (recipients.length > 0 && appreciationRatio > 0) {
    for (const recipient of recipients) {
      const totalGiftToRecipient = recipient.annualGiftAmount * yearsOfGifting
      const giftAppreciation = totalGiftToRecipient * appreciationRatio
      const costBasisOfGift = totalGiftToRecipient - giftAppreciation

      const cgResult = calculateCapitalGains({
        costBasis: costBasisOfGift,
        currentValue: totalGiftToRecipient,
        recipientIncome: recipient.annualIncome,
        filingStatus: recipient.filingStatus,
        isInherited: false,
      })
      totalCapitalGainsCost += cgResult.totalTax
    }
  }

  const taxSavingsFromGifting = Math.max(0, estateTaxSaved - totalCapitalGainsCost)
  const optimalAnnualGiftAmount = annualExclusion * recipients.length

  return {
    currentEstateValue,
    projectedEstateTax,
    taxSavingsFromGifting,
    optimalAnnualGiftAmount,
    lifetimeExemptionUsed,
    remainingExemption,
  }
}
