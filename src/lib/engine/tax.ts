/**
 * Heritage Calculator — Tax Calculation Engine
 *
 * Pure TypeScript financial calculations with zero React/DOM dependencies.
 * All parameters are configurable (brackets, exemptions, rates).
 * Default values sourced from .factory/library/tax-rules.md (2025 federal rates).
 */

import type {
  TaxBracket,
  CapitalGainsBracket,
  EstateTaxParams,
  EstateTaxResult,
  GiftTaxParams,
  GiftTaxResult,
  IncomeTaxParams,
  IncomeTaxResult,
  CapitalGainsParams,
  CapitalGainsResult,
  GSTParams,
  GSTResult,
  NetGiftBenefitParams,
  NetGiftBenefitResult,
} from './types'

// ────────────────────────────────────────────────
// Default Constants (2025 Federal Rates)
// ────────────────────────────────────────────────

/** 2025 default annual gift tax exclusion per donor per recipient */
export const DEFAULT_ANNUAL_EXCLUSION = 19_000

/** 2025 default lifetime gift/estate tax exemption */
export const DEFAULT_LIFETIME_EXEMPTION = 13_990_000

/** GST flat rate */
export const DEFAULT_GST_RATE = 0.40

/** Net Investment Income Tax rate */
export const DEFAULT_NIIT_RATE = 0.038

/** NIIT threshold for single filers */
export const DEFAULT_NIIT_THRESHOLD_SINGLE = 200_000

/** NIIT threshold for married filers */
export const DEFAULT_NIIT_THRESHOLD_MARRIED = 250_000

/** Estate tax progressive bracket schedule (18% – 40%) */
export const DEFAULT_ESTATE_TAX_BRACKETS: TaxBracket[] = [
  { min: 0, max: 10_000, rate: 0.18 },
  { min: 10_000, max: 20_000, rate: 0.20 },
  { min: 20_000, max: 40_000, rate: 0.22 },
  { min: 40_000, max: 60_000, rate: 0.24 },
  { min: 60_000, max: 80_000, rate: 0.26 },
  { min: 80_000, max: 100_000, rate: 0.28 },
  { min: 100_000, max: 150_000, rate: 0.30 },
  { min: 150_000, max: 250_000, rate: 0.32 },
  { min: 250_000, max: 500_000, rate: 0.34 },
  { min: 500_000, max: 750_000, rate: 0.37 },
  { min: 750_000, max: 1_000_000, rate: 0.39 },
  { min: 1_000_000, max: Infinity, rate: 0.40 },
]

/** 2025 federal income tax brackets — Single */
export const DEFAULT_INCOME_TAX_BRACKETS_SINGLE: TaxBracket[] = [
  { min: 0, max: 11_925, rate: 0.10 },
  { min: 11_925, max: 48_475, rate: 0.12 },
  { min: 48_475, max: 103_350, rate: 0.22 },
  { min: 103_350, max: 197_300, rate: 0.24 },
  { min: 197_300, max: 250_525, rate: 0.32 },
  { min: 250_525, max: 626_350, rate: 0.35 },
  { min: 626_350, max: Infinity, rate: 0.37 },
]

/** 2025 federal income tax brackets — Married Filing Jointly */
export const DEFAULT_INCOME_TAX_BRACKETS_MARRIED: TaxBracket[] = [
  { min: 0, max: 23_850, rate: 0.10 },
  { min: 23_850, max: 96_950, rate: 0.12 },
  { min: 96_950, max: 206_700, rate: 0.22 },
  { min: 206_700, max: 394_600, rate: 0.24 },
  { min: 394_600, max: 501_050, rate: 0.32 },
  { min: 501_050, max: 751_600, rate: 0.35 },
  { min: 751_600, max: Infinity, rate: 0.37 },
]

/** 2025 long-term capital gains brackets — Single */
export const DEFAULT_CAPITAL_GAINS_BRACKETS_SINGLE: CapitalGainsBracket[] = [
  { min: 0, max: 48_350, rate: 0.00 },
  { min: 48_350, max: 533_400, rate: 0.15 },
  { min: 533_400, max: Infinity, rate: 0.20 },
]

/** 2025 long-term capital gains brackets — Married Filing Jointly */
export const DEFAULT_CAPITAL_GAINS_BRACKETS_MARRIED: CapitalGainsBracket[] = [
  { min: 0, max: 96_700, rate: 0.00 },
  { min: 96_700, max: 600_050, rate: 0.15 },
  { min: 600_050, max: Infinity, rate: 0.20 },
]

// ────────────────────────────────────────────────
// Helper: Progressive tax computation
// ────────────────────────────────────────────────

/**
 * Compute tax over a progressive bracket schedule.
 * Returns { totalTax, marginalRate }.
 */
function computeProgressiveTax(
  amount: number,
  brackets: TaxBracket[]
): { totalTax: number; marginalRate: number } {
  if (amount <= 0) return { totalTax: 0, marginalRate: 0 }

  let totalTax = 0
  let marginalRate = 0

  for (const bracket of brackets) {
    if (amount <= bracket.min) break
    const taxableInBracket = Math.min(amount, bracket.max) - bracket.min
    if (taxableInBracket > 0) {
      totalTax += taxableInBracket * bracket.rate
      marginalRate = bracket.rate
    }
  }

  return { totalTax, marginalRate }
}

// ────────────────────────────────────────────────
// calculateEstateTax
// ────────────────────────────────────────────────

export interface CalculateEstateTaxInput {
  grossEstate: number
  lifetimeExemption: number
  filingStatus: 'single' | 'married'
  brackets: TaxBracket[]
}

/**
 * Compute estate tax using a progressive bracket schedule.
 * Married filing doubles the lifetime exemption (portability).
 */
export function calculateEstateTax(input: CalculateEstateTaxInput): EstateTaxResult {
  const { grossEstate, filingStatus, brackets } = input
  const effectiveExemption =
    filingStatus === 'married' ? input.lifetimeExemption * 2 : input.lifetimeExemption

  const taxableEstate = Math.max(0, grossEstate - effectiveExemption)
  const { totalTax, marginalRate } = computeProgressiveTax(taxableEstate, brackets)
  const effectiveRate = taxableEstate > 0 ? totalTax / taxableEstate : 0

  return {
    grossEstate,
    taxableEstate,
    totalTax,
    effectiveRate,
    marginalRate,
    lifetimeExemption: effectiveExemption,
  }
}

// ────────────────────────────────────────────────
// calculateGiftTax
// ────────────────────────────────────────────────

/**
 * Compute gift tax, tracking annual exclusion and lifetime exemption consumption.
 * Gift tax uses the same bracket schedule as estate tax (unified transfer tax).
 * Married filing doubles the annual exclusion via gift splitting.
 */
export function calculateGiftTax(params: GiftTaxParams): GiftTaxResult {
  const { giftAmount, filingStatus, previousTaxableGifts, lifetimeExemption } = params
  const annualExclusion =
    filingStatus === 'married' ? params.annualExclusion * 2 : params.annualExclusion

  // Amount exceeding the annual exclusion is "taxable"
  const taxableGift = Math.max(0, giftAmount - annualExclusion)

  // How much of the remaining lifetime exemption is available?
  const remainingExemptionBefore = Math.max(0, lifetimeExemption - previousTaxableGifts)

  // Exemption consumed by this gift
  const exemptionUsed = Math.min(taxableGift, remainingExemptionBefore)
  const remainingExemptionAfter = remainingExemptionBefore - exemptionUsed

  // Taxable amount not covered by exemption → gift tax owed
  const taxableAfterExemption = taxableGift - exemptionUsed
  let giftTaxOwed = 0
  if (taxableAfterExemption > 0) {
    // Gift tax is computed using the estate tax brackets on the cumulative taxable gifts
    // The incremental tax is: tax on (previous + current) - tax on previous
    const totalTaxableGifts = previousTaxableGifts + taxableGift
    const taxOnTotal = computeProgressiveTax(totalTaxableGifts, DEFAULT_ESTATE_TAX_BRACKETS).totalTax
    const taxOnPrevious = computeProgressiveTax(
      previousTaxableGifts,
      DEFAULT_ESTATE_TAX_BRACKETS
    ).totalTax
    // The tentative tax is the increment, but we credit back the exemption portion
    const tentativeTax = taxOnTotal - taxOnPrevious
    // The portion attributable to the non-exempted amount
    giftTaxOwed = taxableGift > 0 ? tentativeTax * (taxableAfterExemption / taxableGift) : 0
  }

  return {
    grossGift: giftAmount,
    taxableGift,
    lifetimeExemptionUsed: exemptionUsed,
    remainingLifetimeExemption: remainingExemptionAfter,
    giftTaxOwed,
  }
}

// ────────────────────────────────────────────────
// calculateIncomeTax
// ────────────────────────────────────────────────

/**
 * Compute federal income tax using a 7-bracket progressive schedule.
 * Supports both Single and Married filing statuses.
 */
export function calculateIncomeTax(params: IncomeTaxParams): IncomeTaxResult {
  const { income, filingStatus } = params
  const brackets =
    params.brackets ??
    (filingStatus === 'married'
      ? DEFAULT_INCOME_TAX_BRACKETS_MARRIED
      : DEFAULT_INCOME_TAX_BRACKETS_SINGLE)

  const { totalTax, marginalRate } = computeProgressiveTax(income, brackets)
  const effectiveRate = income > 0 ? totalTax / income : 0

  return { totalTax, effectiveRate, marginalRate }
}

// ────────────────────────────────────────────────
// calculateCapitalGains
// ────────────────────────────────────────────────

/**
 * Compute long-term capital gains tax including step-up vs carryover basis.
 * Includes NIIT (3.8% above $200K/$250K thresholds).
 *
 * For inherited assets (step-up basis), gain is zero.
 * For gifted assets (carryover basis), gain = currentValue - costBasis.
 *
 * The capital gains rate depends on the recipient's total income (ordinary + gains).
 */
export function calculateCapitalGains(params: CapitalGainsParams): CapitalGainsResult {
  const {
    costBasis,
    currentValue,
    recipientIncome,
    filingStatus,
    isInherited,
  } = params

  // Step-up basis: gain is zero (basis resets to FMV at death)
  if (isInherited) {
    return { gain: 0, capitalGainsTax: 0, niitTax: 0, totalTax: 0, effectiveRate: 0 }
  }

  // Carryover basis: gain = currentValue - costBasis
  const gain = Math.max(0, currentValue - costBasis)
  if (gain === 0) {
    return { gain: 0, capitalGainsTax: 0, niitTax: 0, totalTax: 0, effectiveRate: 0 }
  }

  const cgBrackets =
    params.capitalGainsBrackets ??
    (filingStatus === 'married'
      ? DEFAULT_CAPITAL_GAINS_BRACKETS_MARRIED
      : DEFAULT_CAPITAL_GAINS_BRACKETS_SINGLE)

  // Capital gains are "stacked" on top of ordinary income to determine the rate.
  // We compute the gains tax by: tax on (income + gains) - tax on (income alone)
  // using the capital gains brackets.
  const taxOnIncomeAndGains = computeCapitalGainsTax(recipientIncome + gain, cgBrackets)
  const taxOnIncome = computeCapitalGainsTax(recipientIncome, cgBrackets)
  const capitalGainsTax = taxOnIncomeAndGains - taxOnIncome

  // NIIT: 3.8% on investment income for MAGI above threshold
  const niitRate = params.niitRate ?? DEFAULT_NIIT_RATE
  const niitThreshold =
    params.niitThreshold ??
    (filingStatus === 'married' ? DEFAULT_NIIT_THRESHOLD_MARRIED : DEFAULT_NIIT_THRESHOLD_SINGLE)

  let niitTax = 0
  const magi = recipientIncome + gain
  if (magi > niitThreshold) {
    // NIIT applies to the lesser of: net investment income or MAGI above threshold
    const investmentIncome = gain
    const magiExcess = magi - niitThreshold
    niitTax = Math.min(investmentIncome, magiExcess) * niitRate
  }

  const totalTax = capitalGainsTax + niitTax
  const effectiveRate = gain > 0 ? totalTax / gain : 0

  return { gain, capitalGainsTax, niitTax, totalTax, effectiveRate }
}

/**
 * Compute capital gains tax at a given total income level using CG brackets.
 * This sums the tax over each bracket, similar to progressive income tax.
 */
function computeCapitalGainsTax(amount: number, brackets: CapitalGainsBracket[]): number {
  if (amount <= 0) return 0
  let tax = 0
  for (const bracket of brackets) {
    if (amount <= bracket.min) break
    const taxableInBracket = Math.min(amount, bracket.max) - bracket.min
    if (taxableInBracket > 0) {
      tax += taxableInBracket * bracket.rate
    }
  }
  return tax
}

// ────────────────────────────────────────────────
// calculateGST
// ────────────────────────────────────────────────

/**
 * Compute Generation-Skipping Transfer (GST) tax.
 * Applies 40% flat rate to transfers to grandchildren (skip persons)
 * with exemption tracking. Not applied to children.
 */
export function calculateGST(params: GSTParams): GSTResult {
  const { transferAmount, recipientRelationship, previousGSTExemptionUsed, gstExemption, gstRate } =
    params

  // GST does not apply to children (non-skip persons)
  if (recipientRelationship === 'child') {
    return {
      gstTax: 0,
      gstExemptionUsed: 0,
      remainingGSTExemption: Math.max(0, gstExemption - previousGSTExemptionUsed),
      isSubjectToGST: false,
    }
  }

  // Grandchild (skip person) — GST applies
  const remainingExemption = Math.max(0, gstExemption - previousGSTExemptionUsed)
  const exemptionUsed = Math.min(transferAmount, remainingExemption)
  const taxableAmount = transferAmount - exemptionUsed
  const gstTax = taxableAmount * gstRate

  return {
    gstTax,
    gstExemptionUsed: exemptionUsed,
    remainingGSTExemption: remainingExemption - exemptionUsed,
    isSubjectToGST: true,
  }
}

// ────────────────────────────────────────────────
// calculateNetGiftBenefit
// ────────────────────────────────────────────────

/**
 * Core tradeoff calculator: estate_tax_saved - capital_gains_cost = net_benefit.
 *
 * Estate tax saved = gift amount × marginal estate tax rate (the rate at which
 * the estate would be taxed on that last dollar).
 *
 * Capital gains cost = the tax the recipient pays on appreciation (carryover basis).
 */
export function calculateNetGiftBenefit(params: NetGiftBenefitParams): NetGiftBenefitResult {
  const {
    giftAmount,
    costBasis,
    currentValue,
    recipientIncome,
    recipientFilingStatus,
    donorFilingStatus,
    donorTaxableEstate,
  } = params

  if (giftAmount === 0) {
    return {
      estateTaxSaved: 0,
      capitalGainsCost: 0,
      netBenefit: 0,
      marginalEstateTaxRate: 0,
      effectiveCapitalGainsRate: 0,
    }
  }

  const brackets = params.estateTaxBrackets ?? DEFAULT_ESTATE_TAX_BRACKETS
  const lifetimeExemption = params.lifetimeExemption ?? DEFAULT_LIFETIME_EXEMPTION

  // Determine the marginal estate tax rate by computing tax at current estate
  // and at estate minus gift
  const taxableEstateAboveExemption = Math.max(
    0,
    donorTaxableEstate -
      (donorFilingStatus === 'married' ? lifetimeExemption * 2 : lifetimeExemption)
  )
  const taxWithout = computeProgressiveTax(taxableEstateAboveExemption, brackets)
  const taxableAfterGift = Math.max(0, taxableEstateAboveExemption - giftAmount)
  const taxWith = computeProgressiveTax(taxableAfterGift, brackets)

  const estateTaxSaved = taxWithout.totalTax - taxWith.totalTax
  const marginalEstateTaxRate = giftAmount > 0 ? estateTaxSaved / giftAmount : 0

  // Capital gains cost (carryover basis)
  const cgResult = calculateCapitalGains({
    costBasis,
    currentValue,
    recipientIncome,
    filingStatus: recipientFilingStatus,
    isInherited: false, // gift = carryover basis
    capitalGainsBrackets: params.capitalGainsBrackets,
    niitThreshold: params.niitThreshold,
    niitRate: params.niitRate,
  })

  // Scale CG cost proportionally if gift is smaller than current value
  // (the appreciation is proportional)
  const appreciationRatio = currentValue > 0 ? giftAmount / currentValue : 0
  const proportionalGain = cgResult.gain * appreciationRatio
  const capitalGainsCost =
    proportionalGain > 0 ? cgResult.totalTax * (proportionalGain / cgResult.gain) : 0

  const effectiveCapitalGainsRate = proportionalGain > 0 ? capitalGainsCost / proportionalGain : 0

  const netBenefit = estateTaxSaved - capitalGainsCost

  return {
    estateTaxSaved,
    capitalGainsCost,
    netBenefit,
    marginalEstateTaxRate,
    effectiveCapitalGainsRate,
  }
}
