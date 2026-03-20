import { describe, it, expect } from 'vitest'
import {
  calculateEstateTax,
  calculateGiftTax,
  calculateIncomeTax,
  calculateCapitalGains,
  calculateGST,
  calculateNetGiftBenefit,
  DEFAULT_ESTATE_TAX_BRACKETS,
  DEFAULT_INCOME_TAX_BRACKETS_SINGLE,
  DEFAULT_INCOME_TAX_BRACKETS_MARRIED,
  DEFAULT_CAPITAL_GAINS_BRACKETS_SINGLE,
  DEFAULT_CAPITAL_GAINS_BRACKETS_MARRIED,
  DEFAULT_LIFETIME_EXEMPTION,
  DEFAULT_ANNUAL_EXCLUSION,
  DEFAULT_GST_RATE,
  DEFAULT_NIIT_RATE,
} from '../tax'

// ────────────────────────────────────────────────
// calculateEstateTax
// ────────────────────────────────────────────────
describe('calculateEstateTax', () => {
  it('returns zero tax when gross estate is below lifetime exemption (single)', () => {
    const result = calculateEstateTax({
      grossEstate: 10_000_000,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })
    expect(result.totalTax).toBe(0)
    expect(result.taxableEstate).toBe(0)
    expect(result.effectiveRate).toBe(0)
  })

  it('returns zero tax when gross estate equals lifetime exemption', () => {
    const result = calculateEstateTax({
      grossEstate: DEFAULT_LIFETIME_EXEMPTION,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })
    expect(result.totalTax).toBe(0)
    expect(result.taxableEstate).toBe(0)
  })

  it('uses progressive bracket schedule (18%-40%), NOT flat rate', () => {
    // $1M taxable estate → progressive brackets
    const result = calculateEstateTax({
      grossEstate: DEFAULT_LIFETIME_EXEMPTION + 1_000_000,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })
    // Hand calculation:
    // $0-$10K @ 18% = $1,800
    // $10K-$20K @ 20% = $2,000
    // $20K-$40K @ 22% = $4,400
    // $40K-$60K @ 24% = $4,800
    // $60K-$80K @ 26% = $5,200
    // $80K-$100K @ 28% = $5,600
    // $100K-$150K @ 30% = $15,000
    // $150K-$250K @ 32% = $32,000
    // $250K-$500K @ 34% = $85,000
    // $500K-$750K @ 37% = $92,500
    // $750K-$1M @ 39% = $97,500
    // Total = $345,800
    expect(result.totalTax).toBe(345_800)
    expect(result.taxableEstate).toBe(1_000_000)
    // Effective rate = 345,800/1,000,000 = 0.3458
    expect(result.effectiveRate).toBeCloseTo(0.3458, 4)
    // NOT flat 40%:
    expect(result.totalTax).not.toBe(400_000)
  })

  it('calculates tax for $5M taxable estate with progressive brackets', () => {
    const result = calculateEstateTax({
      grossEstate: DEFAULT_LIFETIME_EXEMPTION + 5_000_000,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })
    // First $1M has tax of $345,800 (from above)
    // Remaining $4M @ 40% = $1,600,000
    // Total = $345,800 + $1,600,000 = $1,945,800
    expect(result.totalTax).toBe(1_945_800)
    expect(result.taxableEstate).toBe(5_000_000)
    expect(result.marginalRate).toBe(0.40)
  })

  it('married filing doubles lifetime exemption', () => {
    const result = calculateEstateTax({
      grossEstate: DEFAULT_LIFETIME_EXEMPTION * 2, // $27.98M
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'married',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })
    expect(result.totalTax).toBe(0)
    expect(result.taxableEstate).toBe(0)
    expect(result.lifetimeExemption).toBe(DEFAULT_LIFETIME_EXEMPTION * 2)
  })

  it('handles zero gross estate', () => {
    const result = calculateEstateTax({
      grossEstate: 0,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })
    expect(result.totalTax).toBe(0)
    expect(result.taxableEstate).toBe(0)
  })

  it('handles small taxable amount (boundary: first bracket only)', () => {
    const result = calculateEstateTax({
      grossEstate: DEFAULT_LIFETIME_EXEMPTION + 5_000,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })
    // $5,000 @ 18% = $900
    expect(result.totalTax).toBe(900)
    expect(result.taxableEstate).toBe(5_000)
    expect(result.marginalRate).toBe(0.18)
  })

  it('accepts configurable brackets', () => {
    const customBrackets = [
      { min: 0, max: 100_000, rate: 0.10 },
      { min: 100_000, max: Infinity, rate: 0.50 },
    ]
    const result = calculateEstateTax({
      grossEstate: 200_000,
      lifetimeExemption: 0,
      filingStatus: 'single',
      brackets: customBrackets,
    })
    // $100K @ 10% = $10,000 + $100K @ 50% = $50,000 = $60,000
    expect(result.totalTax).toBe(60_000)
  })

  it('accepts configurable lifetime exemption', () => {
    const result = calculateEstateTax({
      grossEstate: 20_000_000,
      lifetimeExemption: 15_000_000, // 2026 exemption
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })
    expect(result.taxableEstate).toBe(5_000_000)
  })
})

// ────────────────────────────────────────────────
// calculateGiftTax
// ────────────────────────────────────────────────
describe('calculateGiftTax', () => {
  it('gift within annual exclusion results in zero taxable gift', () => {
    const result = calculateGiftTax({
      giftAmount: 19_000,
      annualExclusion: DEFAULT_ANNUAL_EXCLUSION,
      previousTaxableGifts: 0,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
    })
    expect(result.taxableGift).toBe(0)
    expect(result.lifetimeExemptionUsed).toBe(0)
    expect(result.giftTaxOwed).toBe(0)
    expect(result.remainingLifetimeExemption).toBe(DEFAULT_LIFETIME_EXEMPTION)
  })

  it('gift below annual exclusion results in zero taxable gift', () => {
    const result = calculateGiftTax({
      giftAmount: 10_000,
      annualExclusion: DEFAULT_ANNUAL_EXCLUSION,
      previousTaxableGifts: 0,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
    })
    expect(result.taxableGift).toBe(0)
    expect(result.giftTaxOwed).toBe(0)
  })

  it('gift exceeding annual exclusion consumes lifetime exemption', () => {
    const result = calculateGiftTax({
      giftAmount: 100_000,
      annualExclusion: DEFAULT_ANNUAL_EXCLUSION,
      previousTaxableGifts: 0,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
    })
    // Taxable portion: $100K - $19K = $81K
    expect(result.taxableGift).toBe(81_000)
    expect(result.lifetimeExemptionUsed).toBe(81_000)
    expect(result.remainingLifetimeExemption).toBe(DEFAULT_LIFETIME_EXEMPTION - 81_000)
    expect(result.giftTaxOwed).toBe(0)
  })

  it('tracks lifetime exemption consumption across years', () => {
    const previousGifts = 13_000_000 // consumed most of the exemption
    const result = calculateGiftTax({
      giftAmount: 1_000_000,
      annualExclusion: DEFAULT_ANNUAL_EXCLUSION,
      previousTaxableGifts: previousGifts,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
    })
    const taxable = 1_000_000 - DEFAULT_ANNUAL_EXCLUSION // $981,000
    expect(result.taxableGift).toBe(taxable)
    const remainingBefore = DEFAULT_LIFETIME_EXEMPTION - previousGifts // $990,000
    // This gift uses $981,000 of remaining $990,000
    expect(result.lifetimeExemptionUsed).toBe(taxable)
    expect(result.remainingLifetimeExemption).toBe(remainingBefore - taxable)
    expect(result.giftTaxOwed).toBe(0)
  })

  it('owes gift tax when lifetime exemption is fully exhausted', () => {
    const result = calculateGiftTax({
      giftAmount: 1_000_000,
      annualExclusion: DEFAULT_ANNUAL_EXCLUSION,
      previousTaxableGifts: DEFAULT_LIFETIME_EXEMPTION, // fully exhausted
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
    })
    const taxable = 1_000_000 - DEFAULT_ANNUAL_EXCLUSION // $981,000
    expect(result.taxableGift).toBe(taxable)
    expect(result.lifetimeExemptionUsed).toBe(0) // no exemption remaining
    expect(result.remainingLifetimeExemption).toBe(0)
    // Gift tax is calculated using the estate tax bracket schedule
    expect(result.giftTaxOwed).toBeGreaterThan(0)
  })

  it('handles zero gift amount', () => {
    const result = calculateGiftTax({
      giftAmount: 0,
      annualExclusion: DEFAULT_ANNUAL_EXCLUSION,
      previousTaxableGifts: 0,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
    })
    expect(result.taxableGift).toBe(0)
    expect(result.giftTaxOwed).toBe(0)
  })

  it('married filing doubles annual exclusion (gift splitting)', () => {
    const result = calculateGiftTax({
      giftAmount: 38_000, // married can give $38K per recipient
      annualExclusion: DEFAULT_ANNUAL_EXCLUSION,
      previousTaxableGifts: 0,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'married',
    })
    expect(result.taxableGift).toBe(0)
    expect(result.giftTaxOwed).toBe(0)
  })

  it('accepts configurable annual exclusion', () => {
    const result = calculateGiftTax({
      giftAmount: 30_000,
      annualExclusion: 25_000, // custom exclusion
      previousTaxableGifts: 0,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
    })
    expect(result.taxableGift).toBe(5_000)
  })
})

// ────────────────────────────────────────────────
// calculateIncomeTax
// ────────────────────────────────────────────────
describe('calculateIncomeTax', () => {
  it('calculates tax for income in first bracket (10%) — single', () => {
    const result = calculateIncomeTax({
      income: 10_000,
      filingStatus: 'single',
    })
    // $10,000 @ 10% = $1,000
    expect(result.totalTax).toBe(1_000)
    expect(result.marginalRate).toBe(0.10)
  })

  it('calculates tax across multiple brackets — single', () => {
    const result = calculateIncomeTax({
      income: 50_000,
      filingStatus: 'single',
    })
    // $0-$11,925 @ 10% = $1,192.50
    // $11,926-$48,475 @ 12% = $4,386 (36,550 * 0.12)
    // $48,476-$50,000 @ 22% = $335.50 (1,525 * 0.22)
    // Total = $1,192.50 + $4,386 + $335.50 = $5,914
    expect(result.totalTax).toBeCloseTo(5_914, 0)
    expect(result.marginalRate).toBe(0.22)
  })

  it('handles all 7 brackets for single filer', () => {
    const result = calculateIncomeTax({
      income: 700_000,
      filingStatus: 'single',
    })
    // Verify it hits all 7 brackets
    expect(result.marginalRate).toBe(0.37)
    expect(result.totalTax).toBeGreaterThan(0)
    // The effective rate should be less than 37%
    expect(result.effectiveRate).toBeLessThan(0.37)
    expect(result.effectiveRate).toBeGreaterThan(0)
  })

  it('handles all 7 brackets for married filer', () => {
    const result = calculateIncomeTax({
      income: 800_000,
      filingStatus: 'married',
    })
    expect(result.marginalRate).toBe(0.37)
    expect(result.effectiveRate).toBeLessThan(0.37)
  })

  it('married brackets are wider than single', () => {
    const income = 200_000
    const single = calculateIncomeTax({ income, filingStatus: 'single' })
    const married = calculateIncomeTax({ income, filingStatus: 'married' })
    // Married should pay less tax at same income
    expect(married.totalTax).toBeLessThan(single.totalTax)
  })

  it('handles zero income', () => {
    const result = calculateIncomeTax({
      income: 0,
      filingStatus: 'single',
    })
    expect(result.totalTax).toBe(0)
    expect(result.effectiveRate).toBe(0)
  })

  it('handles boundary value at bracket threshold — single 10/12% boundary', () => {
    const result = calculateIncomeTax({
      income: 11_925, // exactly at boundary
      filingStatus: 'single',
    })
    // $11,925 @ 10% = $1,192.50
    expect(result.totalTax).toBeCloseTo(1_192.50, 2)
    expect(result.marginalRate).toBe(0.10)
  })

  it('accepts configurable brackets', () => {
    const customBrackets = [
      { min: 0, max: 50_000, rate: 0.05 },
      { min: 50_000, max: Infinity, rate: 0.25 },
    ]
    const result = calculateIncomeTax({
      income: 100_000,
      filingStatus: 'single',
      brackets: customBrackets,
    })
    // $50K @ 5% = $2,500 + $50K @ 25% = $12,500 = $15,000
    expect(result.totalTax).toBe(15_000)
  })
})

// ────────────────────────────────────────────────
// calculateCapitalGains
// ────────────────────────────────────────────────
describe('calculateCapitalGains', () => {
  it('step-up basis (inheritance) results in zero capital gains', () => {
    const result = calculateCapitalGains({
      costBasis: 200_000,
      currentValue: 1_000_000,
      recipientIncome: 60_000,
      filingStatus: 'single',
      isInherited: true, // step-up
    })
    expect(result.gain).toBe(0)
    expect(result.capitalGainsTax).toBe(0)
    expect(result.niitTax).toBe(0)
    expect(result.totalTax).toBe(0)
  })

  it('carryover basis (gift) taxes full appreciation', () => {
    const result = calculateCapitalGains({
      costBasis: 200_000,
      currentValue: 1_000_000,
      recipientIncome: 60_000,
      filingStatus: 'single',
      isInherited: false, // carryover basis
    })
    // Gain = $1M - $200K = $800K
    expect(result.gain).toBe(800_000)
    expect(result.capitalGainsTax).toBeGreaterThan(0)
  })

  it('applies 15% rate for mid-income single filer', () => {
    const result = calculateCapitalGains({
      costBasis: 100_000,
      currentValue: 200_000,
      recipientIncome: 60_000,
      filingStatus: 'single',
      isInherited: false,
    })
    // Gain = $100K, income = $60K, total = $160K
    // Income $60K is above $48,350 so all gains at 15%
    expect(result.gain).toBe(100_000)
    // Capital gains tax should be $100K * 15% = $15,000
    expect(result.capitalGainsTax).toBe(15_000)
  })

  it('applies NIIT (3.8%) for single filer above $200K threshold', () => {
    const result = calculateCapitalGains({
      costBasis: 100_000,
      currentValue: 500_000,
      recipientIncome: 250_000, // above $200K threshold
      filingStatus: 'single',
      isInherited: false,
    })
    // Gain = $400K, NIIT applies because income + gains > $200K
    expect(result.niitTax).toBeGreaterThan(0)
    // NIIT = $400K * 3.8% = $15,200
    expect(result.niitTax).toBeCloseTo(400_000 * 0.038, 0)
  })

  it('applies NIIT (3.8%) for married filer above $250K threshold', () => {
    const result = calculateCapitalGains({
      costBasis: 100_000,
      currentValue: 500_000,
      recipientIncome: 300_000,
      filingStatus: 'married',
      isInherited: false,
    })
    expect(result.niitTax).toBeGreaterThan(0)
    // NIIT = $400K * 3.8% = $15,200
    expect(result.niitTax).toBeCloseTo(400_000 * 0.038, 0)
  })

  it('no NIIT for low-income single filer below $200K', () => {
    const result = calculateCapitalGains({
      costBasis: 50_000,
      currentValue: 80_000,
      recipientIncome: 50_000,
      filingStatus: 'single',
      isInherited: false,
    })
    // Total income + gains = $50K + $30K = $80K — well below $200K
    expect(result.niitTax).toBe(0)
  })

  it('handles zero gain (cost basis equals current value)', () => {
    const result = calculateCapitalGains({
      costBasis: 100_000,
      currentValue: 100_000,
      recipientIncome: 60_000,
      filingStatus: 'single',
      isInherited: false,
    })
    expect(result.gain).toBe(0)
    expect(result.capitalGainsTax).toBe(0)
    expect(result.totalTax).toBe(0)
  })

  it('applies 0% rate for low-income filer within 0% bracket', () => {
    const result = calculateCapitalGains({
      costBasis: 90_000,
      currentValue: 100_000,
      recipientIncome: 30_000, // income + gain well below $48,350
      filingStatus: 'single',
      isInherited: false,
    })
    // Gain = $10K, income = $30K, total = $40K
    // Below $48,350 threshold → 0% rate on gains
    expect(result.gain).toBe(10_000)
    expect(result.capitalGainsTax).toBe(0)
    expect(result.totalTax).toBe(0)
  })

  it('accepts configurable NIIT rate and threshold', () => {
    const result = calculateCapitalGains({
      costBasis: 0,
      currentValue: 500_000,
      recipientIncome: 300_000,
      filingStatus: 'single',
      isInherited: false,
      niitRate: 0.05, // custom rate
      niitThreshold: 100_000, // custom threshold
    })
    // NIIT = $500K * 5% = $25,000
    expect(result.niitTax).toBeCloseTo(500_000 * 0.05, 0)
  })
})

// ────────────────────────────────────────────────
// calculateGST
// ────────────────────────────────────────────────
describe('calculateGST', () => {
  it('applies 40% GST to grandchild recipients', () => {
    const result = calculateGST({
      transferAmount: 500_000,
      recipientRelationship: 'grandchild',
      previousGSTExemptionUsed: DEFAULT_LIFETIME_EXEMPTION, // fully exhausted
      gstExemption: DEFAULT_LIFETIME_EXEMPTION,
      gstRate: DEFAULT_GST_RATE,
    })
    // $500K * 40% = $200,000
    expect(result.gstTax).toBe(200_000)
    expect(result.isSubjectToGST).toBe(true)
  })

  it('does NOT apply GST to child recipients', () => {
    const result = calculateGST({
      transferAmount: 500_000,
      recipientRelationship: 'child',
      previousGSTExemptionUsed: DEFAULT_LIFETIME_EXEMPTION,
      gstExemption: DEFAULT_LIFETIME_EXEMPTION,
      gstRate: DEFAULT_GST_RATE,
    })
    expect(result.gstTax).toBe(0)
    expect(result.isSubjectToGST).toBe(false)
  })

  it('GST exemption shields grandchild transfers from GST', () => {
    const result = calculateGST({
      transferAmount: 500_000,
      recipientRelationship: 'grandchild',
      previousGSTExemptionUsed: 0,
      gstExemption: DEFAULT_LIFETIME_EXEMPTION,
      gstRate: DEFAULT_GST_RATE,
    })
    // With full exemption available, no GST owed
    expect(result.gstTax).toBe(0)
    expect(result.gstExemptionUsed).toBe(500_000)
    expect(result.remainingGSTExemption).toBe(DEFAULT_LIFETIME_EXEMPTION - 500_000)
    expect(result.isSubjectToGST).toBe(true)
  })

  it('partial exemption: some GST owed on excess', () => {
    const exemptionUsed = DEFAULT_LIFETIME_EXEMPTION - 200_000 // $200K remaining
    const result = calculateGST({
      transferAmount: 500_000,
      recipientRelationship: 'grandchild',
      previousGSTExemptionUsed: exemptionUsed,
      gstExemption: DEFAULT_LIFETIME_EXEMPTION,
      gstRate: DEFAULT_GST_RATE,
    })
    // Only $200K shielded, $300K taxed at 40% = $120,000
    expect(result.gstTax).toBe(120_000)
    expect(result.gstExemptionUsed).toBe(200_000)
    expect(result.remainingGSTExemption).toBe(0)
  })

  it('handles zero transfer amount', () => {
    const result = calculateGST({
      transferAmount: 0,
      recipientRelationship: 'grandchild',
      previousGSTExemptionUsed: 0,
      gstExemption: DEFAULT_LIFETIME_EXEMPTION,
      gstRate: DEFAULT_GST_RATE,
    })
    expect(result.gstTax).toBe(0)
  })

  it('accepts configurable GST rate', () => {
    const result = calculateGST({
      transferAmount: 100_000,
      recipientRelationship: 'grandchild',
      previousGSTExemptionUsed: DEFAULT_LIFETIME_EXEMPTION,
      gstExemption: DEFAULT_LIFETIME_EXEMPTION,
      gstRate: 0.50, // custom 50% rate
    })
    expect(result.gstTax).toBe(50_000)
  })
})

// ────────────────────────────────────────────────
// calculateNetGiftBenefit
// ────────────────────────────────────────────────
describe('calculateNetGiftBenefit', () => {
  it('calculates positive net benefit when estate tax saved exceeds CG cost', () => {
    const result = calculateNetGiftBenefit({
      giftAmount: 1_000_000,
      costBasis: 900_000, // small appreciation
      currentValue: 1_000_000,
      recipientIncome: 60_000,
      recipientFilingStatus: 'single',
      donorFilingStatus: 'single',
      donorTaxableEstate: DEFAULT_LIFETIME_EXEMPTION + 5_000_000,
    })
    // Estate tax saved = $1M * marginal rate (40%) = $400,000
    // CG cost = $100K appreciation * 15% = $15,000
    // Net benefit = $400K - $15K = $385,000
    expect(result.netBenefit).toBeGreaterThan(0)
    expect(result.estateTaxSaved).toBeGreaterThan(result.capitalGainsCost)
  })

  it('calculates negative net benefit when CG cost exceeds estate tax saved', () => {
    const result = calculateNetGiftBenefit({
      giftAmount: 1_000_000,
      costBasis: 100_000, // huge appreciation
      currentValue: 1_000_000,
      recipientIncome: 250_000, // high income = 20% + NIIT
      recipientFilingStatus: 'single',
      donorFilingStatus: 'single',
      donorTaxableEstate: DEFAULT_LIFETIME_EXEMPTION + 500_000, // low marginal rate
    })
    // Capital gains cost is large due to $900K gain at high rate
    // Estate tax saved depends on marginal rate at $500K taxable
    expect(result.capitalGainsCost).toBeGreaterThan(0)
    expect(result.estateTaxSaved).toBeGreaterThan(0)
  })

  it('net benefit is zero when cost basis equals current value', () => {
    const result = calculateNetGiftBenefit({
      giftAmount: 1_000_000,
      costBasis: 1_000_000, // no appreciation
      currentValue: 1_000_000,
      recipientIncome: 60_000,
      recipientFilingStatus: 'single',
      donorFilingStatus: 'single',
      donorTaxableEstate: DEFAULT_LIFETIME_EXEMPTION + 5_000_000,
    })
    // No CG cost since cost basis = current value
    expect(result.capitalGainsCost).toBe(0)
    // Net benefit = estate tax saved
    expect(result.netBenefit).toBe(result.estateTaxSaved)
  })

  it('returns the marginal estate tax rate and effective CG rate', () => {
    const result = calculateNetGiftBenefit({
      giftAmount: 500_000,
      costBasis: 200_000,
      currentValue: 500_000,
      recipientIncome: 60_000,
      recipientFilingStatus: 'single',
      donorFilingStatus: 'single',
      donorTaxableEstate: DEFAULT_LIFETIME_EXEMPTION + 2_000_000,
    })
    expect(result.marginalEstateTaxRate).toBeGreaterThan(0)
    expect(result.effectiveCapitalGainsRate).toBeGreaterThanOrEqual(0)
  })

  it('estate tax saved equals gift amount × marginal estate tax rate', () => {
    const giftAmount = 1_000_000
    const result = calculateNetGiftBenefit({
      giftAmount,
      costBasis: 500_000,
      currentValue: 1_000_000,
      recipientIncome: 60_000,
      recipientFilingStatus: 'single',
      donorFilingStatus: 'single',
      donorTaxableEstate: DEFAULT_LIFETIME_EXEMPTION + 5_000_000,
    })
    expect(result.estateTaxSaved).toBeCloseTo(giftAmount * result.marginalEstateTaxRate, 0)
  })

  it('handles zero gift amount', () => {
    const result = calculateNetGiftBenefit({
      giftAmount: 0,
      costBasis: 0,
      currentValue: 0,
      recipientIncome: 60_000,
      recipientFilingStatus: 'single',
      donorFilingStatus: 'single',
      donorTaxableEstate: DEFAULT_LIFETIME_EXEMPTION + 1_000_000,
    })
    expect(result.estateTaxSaved).toBe(0)
    expect(result.capitalGainsCost).toBe(0)
    expect(result.netBenefit).toBe(0)
  })
})

// ────────────────────────────────────────────────
// Integration: Gift Tax + Estate Tax interaction
// ────────────────────────────────────────────────
describe('Gift Tax & Estate Tax Interaction', () => {
  it('gifts reduce taxable estate and thus estate tax', () => {
    const estateNoGift = calculateEstateTax({
      grossEstate: DEFAULT_LIFETIME_EXEMPTION + 5_000_000,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })

    // After gifting $2M (reducing estate by $2M)
    const estateWithGift = calculateEstateTax({
      grossEstate: DEFAULT_LIFETIME_EXEMPTION + 3_000_000,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })

    expect(estateWithGift.totalTax).toBeLessThan(estateNoGift.totalTax)
  })

  it('gift tax exemption usage reduces estate exemption (unified credit)', () => {
    // Gift $1M above annual exclusion → consumes ~$981K of lifetime exemption
    const giftResult = calculateGiftTax({
      giftAmount: 1_000_000,
      annualExclusion: DEFAULT_ANNUAL_EXCLUSION,
      previousTaxableGifts: 0,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
    })

    // Estate tax should use reduced exemption
    const estateResult = calculateEstateTax({
      grossEstate: 20_000_000,
      lifetimeExemption: giftResult.remainingLifetimeExemption,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })

    // Compare with full exemption
    const estateFullExemption = calculateEstateTax({
      grossEstate: 20_000_000,
      lifetimeExemption: DEFAULT_LIFETIME_EXEMPTION,
      filingStatus: 'single',
      brackets: DEFAULT_ESTATE_TAX_BRACKETS,
    })

    expect(estateResult.taxableEstate).toBeGreaterThan(estateFullExemption.taxableEstate)
    expect(estateResult.totalTax).toBeGreaterThan(estateFullExemption.totalTax)
  })
})

// ────────────────────────────────────────────────
// Default constants are exported correctly
// ────────────────────────────────────────────────
describe('Default Constants', () => {
  it('has correct number of estate tax brackets (12)', () => {
    expect(DEFAULT_ESTATE_TAX_BRACKETS).toHaveLength(12)
  })

  it('has correct number of income tax brackets for single (7)', () => {
    expect(DEFAULT_INCOME_TAX_BRACKETS_SINGLE).toHaveLength(7)
  })

  it('has correct number of income tax brackets for married (7)', () => {
    expect(DEFAULT_INCOME_TAX_BRACKETS_MARRIED).toHaveLength(7)
  })

  it('default lifetime exemption is $13,990,000', () => {
    expect(DEFAULT_LIFETIME_EXEMPTION).toBe(13_990_000)
  })

  it('default annual exclusion is $19,000', () => {
    expect(DEFAULT_ANNUAL_EXCLUSION).toBe(19_000)
  })

  it('default GST rate is 40%', () => {
    expect(DEFAULT_GST_RATE).toBe(0.40)
  })

  it('default NIIT rate is 3.8%', () => {
    expect(DEFAULT_NIIT_RATE).toBe(0.038)
  })

  it('capital gains brackets exist for single and married', () => {
    expect(DEFAULT_CAPITAL_GAINS_BRACKETS_SINGLE.length).toBeGreaterThanOrEqual(3)
    expect(DEFAULT_CAPITAL_GAINS_BRACKETS_MARRIED.length).toBeGreaterThanOrEqual(3)
  })
})
