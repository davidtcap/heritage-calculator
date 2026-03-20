import { describe, it, expect, beforeEach } from 'vitest'
import { LocalStorageAdapter } from '../local-storage-adapter'
import type { Scenario, Recipient } from '../types'

function createRecipient(overrides: Partial<Recipient> = {}): Recipient {
  return {
    id: 'r1',
    name: 'Alice',
    relationship: 'child',
    age: 30,
    annualIncome: 80_000,
    filingStatus: 'single',
    existingAssets: 50_000,
    annualGiftAmount: 19_000,
    ...overrides,
  }
}

function createScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    id: crypto.randomUUID(),
    name: 'Test Scenario',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    donor: {
      age: 55,
      netWorth: 10_000_000,
      costBasis: 2_000_000,
      portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
      expectedReturn: 7,
      filingStatus: 'single',
    },
    recipients: [createRecipient()],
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

describe('Scenario save/load/delete roundtrip data integrity', () => {
  let adapter: LocalStorageAdapter

  beforeEach(() => {
    localStorage.clear()
    adapter = new LocalStorageAdapter()
  })

  it('preserves all donor fields through save/load roundtrip', () => {
    const donor = {
      age: 72,
      netWorth: 25_000_000,
      costBasis: 8_000_000,
      portfolioAllocation: { stocks: 40, bonds: 40, cash: 20 },
      expectedReturn: 5.5,
      filingStatus: 'married' as const,
    }
    const scenario = createScenario({ donor })

    adapter.saveScenario(scenario)
    const loaded = adapter.getScenario(scenario.id)

    expect(loaded).not.toBeNull()
    expect(loaded!.donor).toEqual(donor)
  })

  it('preserves all recipient fields for multiple recipients through roundtrip', () => {
    const recipients: Recipient[] = [
      createRecipient({
        id: 'r1',
        name: 'Alice',
        relationship: 'child',
        age: 30,
        annualIncome: 120_000,
        filingStatus: 'married',
        existingAssets: 200_000,
        annualGiftAmount: 50_000,
      }),
      createRecipient({
        id: 'r2',
        name: 'Bob',
        relationship: 'grandchild',
        age: 5,
        annualIncome: 0,
        filingStatus: 'single',
        existingAssets: 0,
        annualGiftAmount: 19_000,
      }),
      createRecipient({
        id: 'r3',
        name: 'Charlie',
        relationship: 'child',
        age: 28,
        annualIncome: 75_000,
        filingStatus: 'single',
        existingAssets: 30_000,
        annualGiftAmount: 25_000,
      }),
    ]
    const scenario = createScenario({ recipients })

    adapter.saveScenario(scenario)
    const loaded = adapter.getScenario(scenario.id)

    expect(loaded).not.toBeNull()
    expect(loaded!.recipients).toHaveLength(3)
    expect(loaded!.recipients).toEqual(recipients)
  })

  it('preserves gifting strategy fields through roundtrip', () => {
    const giftingStrategy = {
      annualExclusion: 20_000,
      lifetimeExemption: 15_000_000,
      startYear: 2027,
      endYear: 2050,
    }
    const scenario = createScenario({ giftingStrategy })

    adapter.saveScenario(scenario)
    const loaded = adapter.getScenario(scenario.id)

    expect(loaded).not.toBeNull()
    expect(loaded!.giftingStrategy).toEqual(giftingStrategy)
  })

  it('preserves simulation params through roundtrip', () => {
    const simulationParams = {
      inflationRate: 4.5,
      volatility: 20,
      numSimulations: 5000,
    }
    const scenario = createScenario({ simulationParams })

    adapter.saveScenario(scenario)
    const loaded = adapter.getScenario(scenario.id)

    expect(loaded).not.toBeNull()
    expect(loaded!.simulationParams).toEqual(simulationParams)
  })

  it('preserves scenario metadata (name, timestamps) through roundtrip', () => {
    const scenario = createScenario({
      name: 'Metadata Test',
      createdAt: '2026-03-15T10:30:00.000Z',
      updatedAt: '2026-03-16T14:00:00.000Z',
    })

    adapter.saveScenario(scenario)
    const loaded = adapter.getScenario(scenario.id)

    expect(loaded).not.toBeNull()
    expect(loaded!.name).toBe('Metadata Test')
    expect(loaded!.createdAt).toBe('2026-03-15T10:30:00.000Z')
    expect(loaded!.updatedAt).toBe('2026-03-16T14:00:00.000Z')
  })

  it('handles save, update, and delete full lifecycle', () => {
    // Create scenario
    const scenario = createScenario({ name: 'Lifecycle V1' })
    adapter.saveScenario(scenario)
    adapter.setActiveScenarioId(scenario.id)

    // Verify saved
    expect(adapter.getScenarios()).toHaveLength(1)
    expect(adapter.getActiveScenarioId()).toBe(scenario.id)

    // Update scenario
    const updated: Scenario = {
      ...scenario,
      name: 'Lifecycle V2',
      updatedAt: new Date().toISOString(),
      donor: { ...scenario.donor, netWorth: 20_000_000 },
    }
    adapter.saveScenario(updated)

    // Verify updated (no duplicate)
    expect(adapter.getScenarios()).toHaveLength(1)
    expect(adapter.getScenario(scenario.id)!.name).toBe('Lifecycle V2')
    expect(adapter.getScenario(scenario.id)!.donor.netWorth).toBe(20_000_000)

    // Delete
    adapter.deleteScenario(scenario.id)
    expect(adapter.getScenarios()).toHaveLength(0)
    expect(adapter.getScenario(scenario.id)).toBeNull()
    expect(adapter.getActiveScenarioId()).toBeNull()
  })

  it('handles 10 recipients with diverse data through roundtrip', () => {
    const recipients: Recipient[] = Array.from({ length: 10 }, (_, i) =>
      createRecipient({
        id: `r${i}`,
        name: `Recipient ${i}`,
        relationship: i % 2 === 0 ? 'child' : 'grandchild',
        age: 5 + i * 3,
        annualIncome: i * 25_000,
        filingStatus: i % 3 === 0 ? 'married' : 'single',
        existingAssets: i * 15_000,
        annualGiftAmount: 10_000 + i * 5_000,
      })
    )
    const scenario = createScenario({ recipients })

    adapter.saveScenario(scenario)
    const loaded = adapter.getScenario(scenario.id)

    expect(loaded).not.toBeNull()
    expect(loaded!.recipients).toHaveLength(10)
    for (let i = 0; i < 10; i++) {
      const r = loaded!.recipients[i]
      expect(r.id).toBe(`r${i}`)
      expect(r.name).toBe(`Recipient ${i}`)
      expect(r.relationship).toBe(i % 2 === 0 ? 'child' : 'grandchild')
      expect(r.age).toBe(5 + i * 3)
      expect(r.annualIncome).toBe(i * 25_000)
      expect(r.filingStatus).toBe(i % 3 === 0 ? 'married' : 'single')
      expect(r.existingAssets).toBe(i * 15_000)
      expect(r.annualGiftAmount).toBe(10_000 + i * 5_000)
    }
  })

  it('multiple scenarios coexist independently', () => {
    const s1 = createScenario({ id: 'a', name: 'Alpha', recipients: [createRecipient({ id: 'r1', name: 'A-R1' })] })
    const s2 = createScenario({ id: 'b', name: 'Beta', recipients: [createRecipient({ id: 'r2', name: 'B-R1' }), createRecipient({ id: 'r3', name: 'B-R2' })] })

    adapter.saveScenario(s1)
    adapter.saveScenario(s2)

    expect(adapter.getScenarios()).toHaveLength(2)

    const loadedA = adapter.getScenario('a')
    const loadedB = adapter.getScenario('b')

    expect(loadedA!.name).toBe('Alpha')
    expect(loadedA!.recipients).toHaveLength(1)
    expect(loadedA!.recipients[0].name).toBe('A-R1')

    expect(loadedB!.name).toBe('Beta')
    expect(loadedB!.recipients).toHaveLength(2)
    expect(loadedB!.recipients[0].name).toBe('B-R1')
    expect(loadedB!.recipients[1].name).toBe('B-R2')

    // Delete one doesn't affect the other
    adapter.deleteScenario('a')
    expect(adapter.getScenarios()).toHaveLength(1)
    expect(adapter.getScenario('b')!.recipients).toHaveLength(2)
  })
})
