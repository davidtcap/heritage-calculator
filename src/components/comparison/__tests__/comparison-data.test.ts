import { describe, it, expect } from 'vitest'
import { computeComparisonData } from '../comparison-data'
import type { Scenario } from '@/lib/storage/types'

function makeScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    id: 'test-1',
    name: 'Test Scenario',
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
    donor: {
      age: 65,
      netWorth: 10_000_000,
      costBasis: 2_000_000, // $8M unrealized gains
      portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
      expectedReturn: 7,
      filingStatus: 'single',
    },
    recipients: [
      {
        id: 'r1',
        name: 'Alice',
        relationship: 'child',
        age: 35,
        annualIncome: 40_000,
        filingStatus: 'single',
        existingAssets: 50_000,
        annualGiftAmount: 19_000,
      },
      {
        id: 'r2',
        name: 'Bob',
        relationship: 'grandchild',
        age: 10,
        annualIncome: 250_000,
        filingStatus: 'single',
        existingAssets: 10_000,
        annualGiftAmount: 19_000,
      },
    ],
    giftingStrategy: {
      annualExclusion: 19_000,
      lifetimeExemption: 13_990_000,
      startYear: 2025,
      endYear: 2044,
    },
    simulationParams: {
      inflationRate: 3,
      volatility: 15,
      numSimulations: 1000,
    },
    ...overrides,
  }
}

describe('computeComparisonData', () => {
  it('returns analysis for each recipient', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    expect(result.recipients).toHaveLength(2)
    expect(result.recipients[0].recipientName).toBe('Alice')
    expect(result.recipients[1].recipientName).toBe('Bob')
  })

  it('computes correct start year and projection years', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    expect(result.startYear).toBe(new Date().getFullYear())
    expect(result.projectionYears).toBe(20) // 2025 to 2044
  })

  it('returns empty recipients array when no recipients', () => {
    const scenario = makeScenario({ recipients: [] })
    const result = computeComparisonData(scenario)

    expect(result.recipients).toHaveLength(0)
  })

  it('returns single recipient for single-recipient scenario', () => {
    const scenario = makeScenario({
      recipients: [
        {
          id: 'r1',
          name: 'Alice',
          relationship: 'child',
          age: 35,
          annualIncome: 40_000,
          filingStatus: 'single',
          existingAssets: 50_000,
          annualGiftAmount: 19_000,
        },
      ],
    })
    const result = computeComparisonData(scenario)

    expect(result.recipients).toHaveLength(1)
    expect(result.recipients[0].recipientName).toBe('Alice')
  })

  it('computes projected cumulative gifts correctly', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    // $19,000 × 20 years = $380,000
    expect(result.recipients[0].projectedCumulativeGifts).toBe(380_000)
    expect(result.recipients[1].projectedCumulativeGifts).toBe(380_000)
  })

  it('shows zero capital gains tax for step-up basis (inheritance)', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    expect(result.recipients[0].stepUpBasisCGTax).toBe(0)
    expect(result.recipients[1].stepUpBasisCGTax).toBe(0)
  })

  it('computes carryover basis CG tax for gift scenario', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    // With $10M estate, $2M cost basis (80% appreciation), gifting $380K
    // Carryover basis means recipient has CG on appreciation portion
    expect(result.recipients[0].carryoverBasisCGTax).toBeGreaterThan(0)
  })

  it('does NOT show GST for child recipients', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    const alice = result.recipients.find((r) => r.recipientName === 'Alice')!
    expect(alice.isSubjectToGST).toBe(false)
    expect(alice.gstTax).toBe(0)
  })

  it('shows GST tax for grandchild recipients', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    const bob = result.recipients.find((r) => r.recipientName === 'Bob')!
    expect(bob.isSubjectToGST).toBe(true)
    // GST is 40% on amounts above exemption; with $13.99M exemption and $380K gift,
    // the gift is under exemption so gstTax = 0 but isSubjectToGST = true
    expect(bob.gstTax).toBe(0) // under exemption
  })

  it('computes GST tax when gift exceeds GST exemption', () => {
    const scenario = makeScenario({
      recipients: [
        {
          id: 'r1',
          name: 'Grandchild',
          relationship: 'grandchild',
          age: 10,
          annualIncome: 0,
          filingStatus: 'single',
          existingAssets: 0,
          annualGiftAmount: 1_000_000,
        },
      ],
      giftingStrategy: {
        annualExclusion: 19_000,
        lifetimeExemption: 13_990_000,
        startYear: 2025,
        endYear: 2044,
      },
    })
    const result = computeComparisonData(scenario)

    // $1M × 20 years = $20M > $13.99M exemption
    // GST on $20M - $13.99M = $6.01M × 40% = $2,404,000
    const grandchild = result.recipients[0]
    expect(grandchild.isSubjectToGST).toBe(true)
    expect(grandchild.gstTax).toBeGreaterThan(0)
    expect(grandchild.gstTax).toBeCloseTo(2_404_000, -2)
  })

  it('shows NIIT impact for high-income recipients (>$200K single)', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    // Bob has $250K income (> $200K single threshold)
    const bob = result.recipients.find((r) => r.recipientName === 'Bob')!
    expect(bob.hasNIITImpact).toBe(true)
    expect(bob.niitThreshold).toBe(200_000)
  })

  it('does NOT show NIIT for low-income recipients', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    // Alice has $40K income (< $200K)
    const alice = result.recipients.find((r) => r.recipientName === 'Alice')!
    expect(alice.hasNIITImpact).toBe(false)
  })

  it('uses $250K NIIT threshold for married filing status', () => {
    const scenario = makeScenario({
      recipients: [
        {
          id: 'r1',
          name: 'Carol',
          relationship: 'child',
          age: 40,
          annualIncome: 220_000,
          filingStatus: 'married',
          existingAssets: 0,
          annualGiftAmount: 19_000,
        },
      ],
    })
    const result = computeComparisonData(scenario)

    // $220K income < $250K married threshold
    const carol = result.recipients[0]
    expect(carol.hasNIITImpact).toBe(false)
    expect(carol.niitThreshold).toBe(250_000)
  })

  it('computes per-recipient projection with correct number of data points', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    // 20 years = 21 data points (year 0 through 20)
    expect(result.recipients[0].projection).toHaveLength(21)
    expect(result.recipients[1].projection).toHaveLength(21)
  })

  it('projection year 0 equals recipient existing assets', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    expect(result.recipients[0].projection[0].nominalValue).toBe(50_000) // Alice's existing assets
    expect(result.recipients[1].projection[0].nominalValue).toBe(10_000) // Bob's existing assets
  })

  it('projection values grow over time with gifts added', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    const aliceProjection = result.recipients[0].projection
    // Each year should be larger than the previous (growth + gifts)
    for (let i = 1; i < aliceProjection.length; i++) {
      expect(aliceProjection[i].nominalValue).toBeGreaterThan(
        aliceProjection[i - 1].nominalValue
      )
    }
  })

  it('projection cumulative gifts track correctly', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    const aliceProjection = result.recipients[0].projection
    expect(aliceProjection[0].cumulativeGifts).toBe(0)
    expect(aliceProjection[1].cumulativeGifts).toBe(19_000)
    expect(aliceProjection[10].cumulativeGifts).toBe(190_000)
    expect(aliceProjection[20].cumulativeGifts).toBe(380_000)
  })

  it('returns relationship type for each recipient', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    expect(result.recipients[0].relationship).toBe('child')
    expect(result.recipients[1].relationship).toBe('grandchild')
  })

  it('computes estate tax saved per recipient', () => {
    const scenario = makeScenario()
    const result = computeComparisonData(scenario)

    // With a $10M estate below $13.99M exemption, estate tax savings may be 0
    // But the function should still compute without error
    expect(typeof result.recipients[0].estateTaxSaved).toBe('number')
    expect(typeof result.recipients[0].netGiftBenefit).toBe('number')
  })

  it('handles zero net worth donor gracefully', () => {
    const scenario = makeScenario({
      donor: {
        age: 65,
        netWorth: 0,
        costBasis: 0,
        portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
        expectedReturn: 7,
        filingStatus: 'single',
      },
    })
    const result = computeComparisonData(scenario)

    expect(result.recipients).toHaveLength(2)
    expect(result.recipients[0].carryoverBasisCGTax).toBe(0)
    expect(result.recipients[0].estateTaxSaved).toBe(0)
  })

  it('handles large estate above exemption with correct tax savings', () => {
    const scenario = makeScenario({
      donor: {
        age: 65,
        netWorth: 25_000_000,
        costBasis: 5_000_000,
        portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
        expectedReturn: 7,
        filingStatus: 'single',
      },
    })
    const result = computeComparisonData(scenario)

    // Estate is above exemption, so gifting should save estate tax
    expect(result.recipients[0].estateTaxSaved).toBeGreaterThan(0)
  })
})
