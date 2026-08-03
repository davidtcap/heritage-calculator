import { z } from 'zod'
import type { Recipient, Scenario } from './types'

const relationshipSchema = z.enum(['child', 'grandchild'])
const filingStatusSchema = z.enum(['single', 'married'])

export const recipientSchema = z.object({
  id: z.string(),
  name: z.string(),
  relationship: relationshipSchema,
  age: z.number(),
  annualIncome: z.number(),
  filingStatus: filingStatusSchema,
  existingAssets: z.number(),
  annualGiftAmount: z.number(),
})

const portfolioAllocationSchema = z.object({
  stocks: z.number(),
  bonds: z.number(),
  cash: z.number(),
})

const donorSchema = z.object({
  age: z.number(),
  netWorth: z.number(),
  costBasis: z.number(),
  portfolioAllocation: portfolioAllocationSchema,
  expectedReturn: z.number(),
  filingStatus: filingStatusSchema,
})

const giftingStrategySchema = z.object({
  annualExclusion: z.number(),
  lifetimeExemption: z.number(),
  startYear: z.number(),
  endYear: z.number(),
})

const simulationParamsSchema = z.object({
  inflationRate: z.number(),
  volatility: z.number(),
  numSimulations: z.number(),
})

export const scenarioSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  donor: donorSchema,
  recipients: z.array(recipientSchema),
  giftingStrategy: giftingStrategySchema,
  simulationParams: simulationParamsSchema,
})

// Compile-time check: fail typecheck if the Zod schema drifts from the
// TypeScript interfaces. Both directions must be assignable; when they are
// not, the conditional resolves to `false` which is not assignable to `true`,
// producing a compile error.
type _AssertRecipient = Recipient extends z.infer<typeof recipientSchema>
  ? z.infer<typeof recipientSchema> extends Recipient
    ? true
    : false
  : false

type _AssertScenario = Scenario extends z.infer<typeof scenarioSchema>
  ? z.infer<typeof scenarioSchema> extends Scenario
    ? true
    : false
  : false

const _recipientAssert: _AssertRecipient = true
const _scenarioAssert: _AssertScenario = true

// Exported so the assert consts above are considered "used" by the linter and
// remain available for diagnostics. Never logs scenario contents.
export const __schemaAsserts = [_recipientAssert, _scenarioAssert] as const

export type RecipientSchema = z.infer<typeof recipientSchema>
export type ScenarioSchema = z.infer<typeof scenarioSchema>
