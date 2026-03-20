/**
 * Per-recipient comparison data computation utility.
 *
 * Pure TypeScript — takes a Scenario and computes per-recipient tax analysis
 * for the Recipient Comparison View page.
 */

import type { Scenario, Recipient } from '@/lib/storage/types'
import type { ProjectionYearData } from '@/lib/engine/types'
import {
  calculateCapitalGains,
  calculateGST,
  calculateNetGiftBenefit,
  DEFAULT_GST_RATE,
  DEFAULT_NIIT_THRESHOLD_SINGLE,
  DEFAULT_NIIT_THRESHOLD_MARRIED,
} from '@/lib/engine/tax'

/** Per-recipient tax analysis result */
export interface RecipientTaxAnalysis {
  recipientId: string
  recipientName: string
  relationship: 'child' | 'grandchild'
  annualGiftAmount: number
  projectedCumulativeGifts: number
  /** Capital gains tax from carryover basis (gift scenario) */
  carryoverBasisCGTax: number
  /** Capital gains from step-up basis (inheritance scenario — always 0) */
  stepUpBasisCGTax: number
  /** Net benefit of gifting to this specific recipient */
  netGiftBenefit: number
  /** Estate tax saved by gifting to this recipient */
  estateTaxSaved: number
  /** GST tax burden (only for grandchild recipients) */
  gstTax: number
  /** Whether this recipient is subject to GST */
  isSubjectToGST: boolean
  /** NIIT tax impact (3.8% for high-income recipients) */
  niitTax: number
  /** Whether NIIT applies to this recipient */
  hasNIITImpact: boolean
  /** NIIT threshold for this recipient's filing status */
  niitThreshold: number
  /** Per-recipient wealth projection data */
  projection: ProjectionYearData[]
}

/** Full comparison data for all recipients */
export interface ComparisonData {
  recipients: RecipientTaxAnalysis[]
  startYear: number
  projectionYears: number
}

/**
 * Compute per-recipient tax analysis and projection for the comparison view.
 */
export function computeComparisonData(scenario: Scenario): ComparisonData {
  const { donor, recipients, giftingStrategy, simulationParams } = scenario
  const currentYear = new Date().getFullYear()
  const years = Math.max(giftingStrategy.endYear - giftingStrategy.startYear + 1, 1)

  // Derive expected returns from the scenario's expected return rate
  const expectedReturn = donor.expectedReturn / 100
  const expectedReturns = {
    stocks: expectedReturn,
    bonds: expectedReturn,
    cash: expectedReturn,
  }

  // Allocation as decimals (0–1)
  const allocation = {
    stocks: donor.portfolioAllocation.stocks / 100,
    bonds: donor.portfolioAllocation.bonds / 100,
    cash: donor.portfolioAllocation.cash / 100,
  }

  const inflationRate = simulationParams.inflationRate / 100

  // Appreciation ratio for cost basis calculations
  const appreciationRatio =
    donor.netWorth > 0
      ? Math.max(0, (donor.netWorth - donor.costBasis) / donor.netWorth)
      : 0

  const baseExemption = giftingStrategy.lifetimeExemption

  const recipientAnalyses: RecipientTaxAnalysis[] = recipients.map((recipient) => {
    return computeRecipientAnalysis(
      recipient,
      donor,
      giftingStrategy,
      years,
      appreciationRatio,
      baseExemption,
      allocation,
      expectedReturns,
      inflationRate
    )
  })

  return {
    recipients: recipientAnalyses,
    startYear: currentYear,
    projectionYears: years,
  }
}

function computeRecipientAnalysis(
  recipient: Recipient,
  donor: Scenario['donor'],
  giftingStrategy: Scenario['giftingStrategy'],
  years: number,
  appreciationRatio: number,
  baseExemption: number,
  allocation: { stocks: number; bonds: number; cash: number },
  expectedReturns: { stocks: number; bonds: number; cash: number },
  inflationRate: number
): RecipientTaxAnalysis {
  const totalGiftToRecipient = recipient.annualGiftAmount * years

  // Capital gains from carryover basis (gift scenario)
  const giftAppreciation = totalGiftToRecipient * appreciationRatio
  const costBasisOfGift = totalGiftToRecipient - giftAppreciation

  const carryoverCG = calculateCapitalGains({
    costBasis: costBasisOfGift,
    currentValue: totalGiftToRecipient,
    recipientIncome: recipient.annualIncome,
    filingStatus: recipient.filingStatus,
    isInherited: false,
  })

  // Step-up basis (inheritance scenario) — always zero
  const stepUpCG = calculateCapitalGains({
    costBasis: totalGiftToRecipient,
    currentValue: totalGiftToRecipient,
    recipientIncome: recipient.annualIncome,
    filingStatus: recipient.filingStatus,
    isInherited: true,
  })

  // Net gift benefit analysis
  const netBenefit = calculateNetGiftBenefit({
    giftAmount: totalGiftToRecipient,
    costBasis: donor.costBasis,
    currentValue: donor.netWorth,
    recipientIncome: recipient.annualIncome,
    recipientFilingStatus: recipient.filingStatus,
    donorFilingStatus: donor.filingStatus,
    donorTaxableEstate: donor.netWorth,
    lifetimeExemption: baseExemption,
  })

  // GST tax (for grandchild recipients)
  const gst = calculateGST({
    transferAmount: totalGiftToRecipient,
    recipientRelationship: recipient.relationship,
    previousGSTExemptionUsed: 0,
    gstExemption: baseExemption,
    gstRate: DEFAULT_GST_RATE,
  })

  // NIIT impact
  const niitThreshold =
    recipient.filingStatus === 'married'
      ? DEFAULT_NIIT_THRESHOLD_MARRIED
      : DEFAULT_NIIT_THRESHOLD_SINGLE
  const hasNIITImpact = recipient.annualIncome > niitThreshold
  const niitTax = carryoverCG.niitTax

  // Per-recipient wealth projection: their existing assets + incoming gifts growing over time
  // We compute this directly since the projection engine doesn't support inflows
  const blendedReturn =
    allocation.stocks * expectedReturns.stocks +
    allocation.bonds * expectedReturns.bonds +
    allocation.cash * expectedReturns.cash

  const projectionData: ProjectionYearData[] = []
  let nominalValue = recipient.existingAssets

  projectionData.push({
    year: 0,
    nominalValue,
    realValue: nominalValue,
    cumulativeGifts: 0,
  })

  let cumulativeGifts = 0
  for (let y = 1; y <= years; y++) {
    // Apply growth to existing portfolio
    nominalValue *= 1 + blendedReturn
    // Add annual gift inflow
    nominalValue += recipient.annualGiftAmount
    cumulativeGifts += recipient.annualGiftAmount

    const inflationFactor = Math.pow(1 + inflationRate, y)
    const realValue = nominalValue / inflationFactor

    projectionData.push({ year: y, nominalValue, realValue, cumulativeGifts })
  }

  return {
    recipientId: recipient.id,
    recipientName: recipient.name,
    relationship: recipient.relationship,
    annualGiftAmount: recipient.annualGiftAmount,
    projectedCumulativeGifts: totalGiftToRecipient,
    carryoverBasisCGTax: carryoverCG.totalTax,
    stepUpBasisCGTax: stepUpCG.totalTax,
    netGiftBenefit: netBenefit.netBenefit,
    estateTaxSaved: netBenefit.estateTaxSaved,
    gstTax: gst.gstTax,
    isSubjectToGST: gst.isSubjectToGST,
    niitTax,
    hasNIITImpact,
    niitThreshold,
    projection: projectionData,
  }
}
