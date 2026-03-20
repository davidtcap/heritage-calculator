import { describe, it, expect } from "vitest"
import { validateDonorProfile } from "../DonorProfileForm"
import { validateRecipient } from "../RecipientForm"
import { validateGiftingStrategy } from "../GiftingStrategyForm"
import { validateSimulationParams } from "../SimulationParamsForm"
import type { DonorProfile } from "../DonorProfileForm"
import type { GiftingStrategy } from "../GiftingStrategyForm"
import type { SimulationParams } from "../SimulationParamsForm"
import type { Recipient } from "@/lib/storage/types"

describe("validateDonorProfile", () => {
  const validDonor: DonorProfile = {
    age: 55,
    netWorth: 10000000,
    costBasis: 2000000,
    portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
    expectedReturn: 7,
    filingStatus: "single",
  }

  it("returns no errors for a valid donor profile", () => {
    const errors = validateDonorProfile(validDonor)
    expect(Object.keys(errors)).toHaveLength(0)
  })

  it("rejects age less than 1", () => {
    const errors = validateDonorProfile({ ...validDonor, age: 0 })
    expect(errors.age).toBeDefined()
  })

  it("rejects age greater than 120", () => {
    const errors = validateDonorProfile({ ...validDonor, age: 121 })
    expect(errors.age).toBeDefined()
  })

  it("rejects non-integer age", () => {
    const errors = validateDonorProfile({ ...validDonor, age: 55.5 })
    expect(errors.age).toBeDefined()
  })

  it("accepts age at boundaries (1 and 120)", () => {
    expect(validateDonorProfile({ ...validDonor, age: 1 }).age).toBeUndefined()
    expect(validateDonorProfile({ ...validDonor, age: 120 }).age).toBeUndefined()
  })

  it("rejects negative net worth", () => {
    const errors = validateDonorProfile({ ...validDonor, netWorth: -100 })
    expect(errors.netWorth).toBeDefined()
  })

  it("accepts zero net worth", () => {
    const errors = validateDonorProfile({ ...validDonor, netWorth: 0, costBasis: 0 })
    expect(errors.netWorth).toBeUndefined()
  })

  it("rejects negative cost basis", () => {
    const errors = validateDonorProfile({ ...validDonor, costBasis: -1 })
    expect(errors.costBasis).toBeDefined()
  })

  it("rejects cost basis exceeding net worth", () => {
    const errors = validateDonorProfile({ ...validDonor, costBasis: 20000000 })
    expect(errors.costBasis).toBeDefined()
    expect(errors.costBasis).toContain("exceed")
  })

  it("accepts cost basis equal to net worth", () => {
    const errors = validateDonorProfile({
      ...validDonor,
      netWorth: 5000000,
      costBasis: 5000000,
    })
    expect(errors.costBasis).toBeUndefined()
  })

  it("rejects portfolio allocation not summing to 100%", () => {
    const errors = validateDonorProfile({
      ...validDonor,
      portfolioAllocation: { stocks: 50, bonds: 30, cash: 10 },
    })
    expect(errors.portfolioAllocation).toBeDefined()
    expect(errors.portfolioAllocation).toContain("100%")
  })

  it("accepts portfolio allocation summing to 100%", () => {
    const errors = validateDonorProfile({
      ...validDonor,
      portfolioAllocation: { stocks: 70, bonds: 20, cash: 10 },
    })
    expect(errors.portfolioAllocation).toBeUndefined()
  })

  it("rejects negative portfolio allocation values", () => {
    const errors = validateDonorProfile({
      ...validDonor,
      portfolioAllocation: { stocks: -10, bonds: 60, cash: 50 },
    })
    expect(errors.portfolioAllocation).toBeDefined()
  })

  it("rejects expected return below 1%", () => {
    const errors = validateDonorProfile({ ...validDonor, expectedReturn: 0.5 })
    expect(errors.expectedReturn).toBeDefined()
  })

  it("rejects expected return above 20%", () => {
    const errors = validateDonorProfile({ ...validDonor, expectedReturn: 21 })
    expect(errors.expectedReturn).toBeDefined()
  })

  it("accepts expected return at boundaries (1% and 20%)", () => {
    expect(
      validateDonorProfile({ ...validDonor, expectedReturn: 1 }).expectedReturn
    ).toBeUndefined()
    expect(
      validateDonorProfile({ ...validDonor, expectedReturn: 20 }).expectedReturn
    ).toBeUndefined()
  })
})

describe("validateRecipient", () => {
  const validRecipient: Omit<Recipient, "id"> = {
    name: "John",
    relationship: "child",
    age: 25,
    annualIncome: 75000,
    filingStatus: "single",
    existingAssets: 50000,
    annualGiftAmount: 19000,
  }

  it("returns no errors for a valid recipient", () => {
    const errors = validateRecipient(validRecipient)
    expect(Object.keys(errors)).toHaveLength(0)
  })

  it("rejects empty name", () => {
    const errors = validateRecipient({ ...validRecipient, name: "" })
    expect(errors.name).toBeDefined()
  })

  it("rejects whitespace-only name", () => {
    const errors = validateRecipient({ ...validRecipient, name: "   " })
    expect(errors.name).toBeDefined()
  })

  it("rejects age less than 1", () => {
    const errors = validateRecipient({ ...validRecipient, age: 0 })
    expect(errors.age).toBeDefined()
  })

  it("rejects age greater than 120", () => {
    const errors = validateRecipient({ ...validRecipient, age: 121 })
    expect(errors.age).toBeDefined()
  })

  it("rejects non-integer age", () => {
    const errors = validateRecipient({ ...validRecipient, age: 25.5 })
    expect(errors.age).toBeDefined()
  })

  it("rejects negative annual income", () => {
    const errors = validateRecipient({ ...validRecipient, annualIncome: -100 })
    expect(errors.annualIncome).toBeDefined()
  })

  it("accepts zero annual income", () => {
    const errors = validateRecipient({ ...validRecipient, annualIncome: 0 })
    expect(errors.annualIncome).toBeUndefined()
  })

  it("rejects negative existing assets", () => {
    const errors = validateRecipient({ ...validRecipient, existingAssets: -1 })
    expect(errors.existingAssets).toBeDefined()
  })

  it("rejects negative annual gift amount", () => {
    const errors = validateRecipient({ ...validRecipient, annualGiftAmount: -1 })
    expect(errors.annualGiftAmount).toBeDefined()
  })

  it("accepts zero annual gift amount", () => {
    const errors = validateRecipient({ ...validRecipient, annualGiftAmount: 0 })
    expect(errors.annualGiftAmount).toBeUndefined()
  })

  it("accepts grandchild relationship", () => {
    const errors = validateRecipient({
      ...validRecipient,
      relationship: "grandchild",
    })
    expect(Object.keys(errors)).toHaveLength(0)
  })
})

describe("validateGiftingStrategy", () => {
  const validStrategy: GiftingStrategy = {
    annualExclusion: 19000,
    lifetimeExemption: 13990000,
    startYear: 2025,
    endYear: 2045,
  }

  it("returns no errors for a valid strategy", () => {
    const errors = validateGiftingStrategy(validStrategy)
    expect(Object.keys(errors)).toHaveLength(0)
  })

  it("rejects negative annual exclusion", () => {
    const errors = validateGiftingStrategy({
      ...validStrategy,
      annualExclusion: -1,
    })
    expect(errors.annualExclusion).toBeDefined()
  })

  it("rejects negative lifetime exemption", () => {
    const errors = validateGiftingStrategy({
      ...validStrategy,
      lifetimeExemption: -1,
    })
    expect(errors.lifetimeExemption).toBeDefined()
  })

  it("rejects end year before start year", () => {
    const errors = validateGiftingStrategy({
      ...validStrategy,
      startYear: 2030,
      endYear: 2025,
    })
    expect(errors.endYear).toBeDefined()
    expect(errors.endYear).toContain("greater than or equal")
  })

  it("accepts end year equal to start year", () => {
    const errors = validateGiftingStrategy({
      ...validStrategy,
      startYear: 2025,
      endYear: 2025,
    })
    expect(errors.endYear).toBeUndefined()
  })

  it("rejects start year out of range", () => {
    const errors = validateGiftingStrategy({
      ...validStrategy,
      startYear: 1999,
    })
    expect(errors.startYear).toBeDefined()
  })

  it("rejects non-integer start year", () => {
    const errors = validateGiftingStrategy({
      ...validStrategy,
      startYear: 2025.5,
    })
    expect(errors.startYear).toBeDefined()
  })
})

describe("validateSimulationParams", () => {
  const validParams: SimulationParams = {
    inflationRate: 3,
    volatility: 15,
    numSimulations: 1000,
  }

  it("returns no errors for valid params", () => {
    const errors = validateSimulationParams(validParams)
    expect(Object.keys(errors)).toHaveLength(0)
  })

  it("rejects negative inflation rate", () => {
    const errors = validateSimulationParams({
      ...validParams,
      inflationRate: -1,
    })
    expect(errors.inflationRate).toBeDefined()
  })

  it("rejects inflation rate above 20%", () => {
    const errors = validateSimulationParams({
      ...validParams,
      inflationRate: 21,
    })
    expect(errors.inflationRate).toBeDefined()
  })

  it("rejects negative volatility", () => {
    const errors = validateSimulationParams({
      ...validParams,
      volatility: -1,
    })
    expect(errors.volatility).toBeDefined()
  })

  it("rejects volatility above 100%", () => {
    const errors = validateSimulationParams({
      ...validParams,
      volatility: 101,
    })
    expect(errors.volatility).toBeDefined()
  })

  it("rejects non-integer number of simulations", () => {
    const errors = validateSimulationParams({
      ...validParams,
      numSimulations: 1000.5,
    })
    expect(errors.numSimulations).toBeDefined()
  })

  it("rejects zero simulations", () => {
    const errors = validateSimulationParams({
      ...validParams,
      numSimulations: 0,
    })
    expect(errors.numSimulations).toBeDefined()
  })

  it("accepts boundary values", () => {
    const errors = validateSimulationParams({
      inflationRate: 0,
      volatility: 0,
      numSimulations: 1,
    })
    expect(Object.keys(errors)).toHaveLength(0)
  })
})
