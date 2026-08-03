import { describe, it, expect, beforeEach, vi } from 'vitest'
import { LocalStorageAdapter } from '../local-storage-adapter'
import { recipientSchema, scenarioSchema } from '../schema'
import type { Scenario } from '../types'

const SCENARIOS_KEY = 'heritage-calculator-scenarios'

function createScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    id: 'test-1',
    name: 'Test Scenario',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    donor: {
      age: 55,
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
        age: 30,
        annualIncome: 80_000,
        filingStatus: 'single',
        existingAssets: 50_000,
        annualGiftAmount: 19_000,
      },
    ],
    giftingStrategy: {
      annualExclusion: 19_000,
      lifetimeExemption: 13_990_000,
      startYear: 2026,
      endYear: 2046,
    },
    simulationParams: {
      inflationRate: 3,
      volatility: 15,
      numSimulations: 1000,
    },
    ...overrides,
  }
}

describe('storage schema validation', () => {
  describe('scenarioSchema', () => {
    it('accepts a fully valid scenario', () => {
      const scenario = createScenario()
      const result = scenarioSchema.safeParse(scenario)
      expect(result.success).toBe(true)
    })

    it('accepts a scenario with married filing status and grandchild recipient', () => {
      const scenario = createScenario({
        donor: { ...createScenario().donor, filingStatus: 'married' },
        recipients: [
          {
            id: 'r1',
            name: 'Bob',
            relationship: 'grandchild',
            age: 10,
            annualIncome: 0,
            filingStatus: 'married',
            existingAssets: 0,
            annualGiftAmount: 19_000,
          },
        ],
      })
      const result = scenarioSchema.safeParse(scenario)
      expect(result.success).toBe(true)
    })

    it('accepts an empty recipients array', () => {
      const scenario = createScenario({ recipients: [] })
      const result = scenarioSchema.safeParse(scenario)
      expect(result.success).toBe(true)
    })

    it('accepts floating-point numeric fields', () => {
      const scenario = createScenario({
        donor: {
          ...createScenario().donor,
          expectedReturn: 7.25,
          portfolioAllocation: { stocks: 60.5, bonds: 29.5, cash: 10 },
        },
        simulationParams: {
          inflationRate: 2.5,
          volatility: 15.75,
          numSimulations: 1000,
        },
      })
      const result = scenarioSchema.safeParse(scenario)
      expect(result.success).toBe(true)
    })
  })

  describe('recipientSchema', () => {
    it('rejects an invalid relationship enum value', () => {
      const recipient = {
        id: 'r1',
        name: 'Alice',
        relationship: 'sibling',
        age: 30,
        annualIncome: 80_000,
        filingStatus: 'single',
        existingAssets: 50_000,
        annualGiftAmount: 19_000,
      }
      const result = recipientSchema.safeParse(recipient)
      expect(result.success).toBe(false)
    })

    it('rejects a non-number age', () => {
      const recipient = {
        id: 'r1',
        name: 'Alice',
        relationship: 'child',
        age: '30',
        annualIncome: 80_000,
        filingStatus: 'single',
        existingAssets: 50_000,
        annualGiftAmount: 19_000,
      }
      const result = recipientSchema.safeParse(recipient)
      expect(result.success).toBe(false)
    })

    it('rejects a missing field', () => {
      const recipient = {
        id: 'r1',
        name: 'Alice',
        relationship: 'child',
        age: 30,
        annualIncome: 80_000,
        filingStatus: 'single',
        existingAssets: 50_000,
        // annualGiftAmount omitted
      }
      const result = recipientSchema.safeParse(recipient)
      expect(result.success).toBe(false)
    })

    it('rejects an invalid filingStatus enum value', () => {
      const recipient = {
        id: 'r1',
        name: 'Alice',
        relationship: 'child',
        age: 30,
        annualIncome: 80_000,
        filingStatus: 'head-of-household',
        existingAssets: 50_000,
        annualGiftAmount: 19_000,
      }
      const result = recipientSchema.safeParse(recipient)
      expect(result.success).toBe(false)
    })
  })

  describe('LocalStorageAdapter drops corrupted entries', () => {
    let adapter: LocalStorageAdapter

    beforeEach(() => {
      localStorage.clear()
      adapter = new LocalStorageAdapter()
    })

    it('returns an empty array when localStorage is empty', () => {
      expect(adapter.getScenarios()).toEqual([])
    })

    it('returns an empty array for non-array JSON', () => {
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify({ wrong: 'shape' }))
      expect(adapter.getScenarios()).toEqual([])
    })

    it('returns an empty array for null JSON', () => {
      localStorage.setItem(SCENARIOS_KEY, 'null')
      expect(adapter.getScenarios()).toEqual([])
    })

    it('returns an empty array for corrupt JSON', () => {
      localStorage.setItem(SCENARIOS_KEY, 'not-valid-json{{{')
      expect(adapter.getScenarios()).toEqual([])
    })

    it('passes through all entries when every entry is valid', () => {
      const s1 = createScenario({ id: 's1', updatedAt: '2026-01-01T00:00:00.000Z' })
      const s2 = createScenario({ id: 's2', updatedAt: '2026-01-02T00:00:00.000Z' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1, s2]))

      const result = adapter.getScenarios()
      expect(result).toHaveLength(2)
      // Sorted by updatedAt descending
      expect(result[0].id).toBe('s2')
      expect(result[1].id).toBe('s1')
    })

    it('drops entries with missing fields without throwing', () => {
      const valid = createScenario({ id: 'good' })
      const missingDonor = { ...valid, donor: undefined }
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([missingDonor, valid]))

      const result = adapter.getScenarios()
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('good')
    })

    it('drops entries with wrong-typed fields without throwing', () => {
      const valid = createScenario({ id: 'good' })
      const wrongType = { ...valid, id: 123 }
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([wrongType, valid]))

      const result = adapter.getScenarios()
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('good')
    })

    it('drops entries with bad enum values without throwing', () => {
      const valid = createScenario({ id: 'good' })
      const badEnum = {
        ...valid,
        id: 'bad-enum',
        donor: { ...valid.donor, filingStatus: 'widowed' },
      }
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([badEnum, valid]))

      const result = adapter.getScenarios()
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('good')
    })

    it('drops entries with corrupted nested recipient data', () => {
      const valid = createScenario({ id: 'good' })
      const badRecipient = {
        ...valid,
        id: 'bad-recipient',
        recipients: [
          {
            ...valid.recipients[0],
            relationship: 'cousin',
          },
        ],
      }
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([badRecipient, valid]))

      const result = adapter.getScenarios()
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('good')
    })

    it('drops entries with missing portfolioAllocation sub-fields', () => {
      const valid = createScenario({ id: 'good' })
      const badPortfolio = {
        ...valid,
        id: 'bad-portfolio',
        donor: {
          ...valid.donor,
          portfolioAllocation: { stocks: 60, bonds: 30 },
        },
      }
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([badPortfolio, valid]))

      const result = adapter.getScenarios()
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('good')
    })

    it('drops a primitive (non-object) entry in the array', () => {
      const valid = createScenario({ id: 'good' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([42, 'oops', null, valid]))

      const result = adapter.getScenarios()
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('good')
    })

    it('drops all entries when none are valid, returning an empty array', () => {
      const bad1 = { id: 'bad', name: 'No donor' }
      const bad2 = { id: 'bad2', name: 'Wrong', donor: 'not-an-object' }
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([bad1, bad2]))

      expect(adapter.getScenarios()).toEqual([])
    })

    it('logs a sanitized warning per dropped entry without scenario contents', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const valid = createScenario({ id: 'good' })
      const bad = { ...valid, id: 'corrupt-1', donor: undefined }
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([bad, valid]))

      adapter.getScenarios()

      // Exactly one warning for the single dropped entry
      expect(warnSpy).toHaveBeenCalledTimes(1)
      const message = warnSpy.mock.calls[0][0] as string
      expect(message).toContain('corrupt-1')
      // Must not leak private scenario contents (e.g. donor net worth)
      expect(message).not.toContain('10_000_000')
      expect(message).not.toContain('netWorth')

      warnSpy.mockRestore()
    })

    it('preserves valid entries across save/delete after a corrupted load', () => {
      const valid = createScenario({ id: 'keep' })
      const bad = { ...valid, id: 'drop-me', donor: undefined }
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([bad, valid]))

      // Save a fresh scenario; valid + new should remain, bad dropped
      const fresh = createScenario({ id: 'fresh', updatedAt: '2026-07-01T00:00:00.000Z' })
      adapter.saveScenario(fresh)

      const result = adapter.getScenarios()
      expect(result.map((s) => s.id).sort()).toEqual(['fresh', 'keep'])
    })
  })
})
