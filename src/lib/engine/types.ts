/**
 * Engine types for the Heritage Calculator financial engine.
 * All types are pure TypeScript with no React/Next.js dependencies.
 */

export type FilingStatus = 'single' | 'married'
export type RecipientRelationship = 'child' | 'grandchild'

/** A single bracket in a progressive tax schedule */
export interface TaxBracket {
  min: number
  max: number // Infinity for the top bracket
  rate: number // decimal (e.g. 0.18 for 18%)
}

/** Configurable estate tax parameters */
export interface EstateTaxParams {
  brackets: TaxBracket[]
  lifetimeExemption: number
  filingStatus: FilingStatus
}

/** Result of estate tax calculation */
export interface EstateTaxResult {
  grossEstate: number
  taxableEstate: number
  totalTax: number
  effectiveRate: number
  marginalRate: number
  lifetimeExemption: number
}

/** Configurable gift tax parameters */
export interface GiftTaxParams {
  giftAmount: number
  annualExclusion: number
  previousTaxableGifts: number // cumulative taxable gifts in prior years
  lifetimeExemption: number
  filingStatus: FilingStatus
}

/** Result of gift tax calculation */
export interface GiftTaxResult {
  grossGift: number
  taxableGift: number // amount above annual exclusion
  lifetimeExemptionUsed: number // amount consumed from lifetime exemption this gift
  remainingLifetimeExemption: number
  giftTaxOwed: number // tax owed if lifetime exemption is exhausted
}

/** Configurable income tax parameters */
export interface IncomeTaxParams {
  income: number
  filingStatus: FilingStatus
  brackets?: TaxBracket[] // optional override; defaults to 2025 brackets
}

/** Result of income tax calculation */
export interface IncomeTaxResult {
  totalTax: number
  effectiveRate: number
  marginalRate: number
}

/** Configurable capital gains tax parameters */
export interface CapitalGainsParams {
  costBasis: number
  currentValue: number
  recipientIncome: number
  filingStatus: FilingStatus
  isInherited: boolean // true = step-up basis, false = carryover basis (gift)
  capitalGainsBrackets?: CapitalGainsBracket[] // optional override
  niitThreshold?: number // optional override (default based on filing status)
  niitRate?: number // optional override (default 0.038)
}

/** Capital gains tax bracket */
export interface CapitalGainsBracket {
  min: number
  max: number // Infinity for the top bracket
  rate: number
}

/** Result of capital gains calculation */
export interface CapitalGainsResult {
  gain: number // appreciation: currentValue - costBasis (or 0 for step-up)
  capitalGainsTax: number
  niitTax: number
  totalTax: number
  effectiveRate: number
}

/** Configurable GST tax parameters */
export interface GSTParams {
  transferAmount: number
  recipientRelationship: RecipientRelationship
  previousGSTExemptionUsed: number
  gstExemption: number // default mirrors estate exemption
  gstRate: number // default 0.40
}

/** Result of GST calculation */
export interface GSTResult {
  gstTax: number
  gstExemptionUsed: number
  remainingGSTExemption: number
  isSubjectToGST: boolean
}

/** Parameters for net gift benefit tradeoff analysis */
export interface NetGiftBenefitParams {
  giftAmount: number
  costBasis: number
  currentValue: number
  recipientIncome: number
  recipientFilingStatus: FilingStatus
  donorFilingStatus: FilingStatus
  donorTaxableEstate: number // total taxable estate (for marginal estate tax rate)
  estateTaxBrackets?: TaxBracket[]
  capitalGainsBrackets?: CapitalGainsBracket[]
  niitThreshold?: number
  niitRate?: number
  lifetimeExemption?: number
}

/** Result of net gift benefit analysis */
export interface NetGiftBenefitResult {
  estateTaxSaved: number
  capitalGainsCost: number
  netBenefit: number // estateTaxSaved - capitalGainsCost (positive = gifting is better)
  marginalEstateTaxRate: number
  effectiveCapitalGainsRate: number
}
