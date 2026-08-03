import { describe, it, expect } from 'vitest'
import {
  serializeScenarios,
  parseScenariosImport,
  EXPORT_FORMAT,
  EXPORT_VERSION,
} from '../transfer'
import type { Scenario } from '../types'

function makeScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    id: 'test-1',
    name: 'Test Scenario',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    donor: {
      age: 65,
      netWorth: 10_000_000,
      costBasis: 2_000_000,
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

describe('serializeScenarios', () => {
  it('produces a versioned envelope round-trippable by parseScenariosImport', () => {
    const scenarios = [makeScenario(), makeScenario({ id: 'test-2', name: 'Second' })]
    const json = serializeScenarios(scenarios)
    const parsed = JSON.parse(json)

    expect(parsed.format).toBe(EXPORT_FORMAT)
    expect(parsed.version).toBe(EXPORT_VERSION)
    expect(typeof parsed.exportedAt).toBe('string')

    const result = parseScenariosImport(json)
    expect(result.scenarios).toHaveLength(2)
    expect(result.skipped).toBe(0)
    expect(result.scenarios[0].name).toBe('Test Scenario')
  })
})

describe('parseScenariosImport', () => {
  it('accepts a bare array of scenarios', () => {
    const json = JSON.stringify([makeScenario()])
    const result = parseScenariosImport(json)
    expect(result.scenarios).toHaveLength(1)
    expect(result.skipped).toBe(0)
  })

  it('skips invalid scenarios but keeps valid ones', () => {
    const json = JSON.stringify([
      makeScenario(),
      { id: 'bad', name: 'missing everything else' },
    ])
    const result = parseScenariosImport(json)
    expect(result.scenarios).toHaveLength(1)
    expect(result.skipped).toBe(1)
  })

  it('throws on non-JSON input', () => {
    expect(() => parseScenariosImport('not json {')).toThrow(/valid JSON/i)
  })

  it('throws when no valid scenarios are present', () => {
    const json = JSON.stringify([{ id: 'bad' }, { nope: true }])
    expect(() => parseScenariosImport(json)).toThrow(/no valid scenarios/i)
  })

  it('throws on an unrecognized shape', () => {
    const json = JSON.stringify({ something: 'else' })
    expect(() => parseScenariosImport(json)).toThrow(/unrecognized/i)
  })
})
