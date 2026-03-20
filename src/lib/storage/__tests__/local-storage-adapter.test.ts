import { describe, it, expect, beforeEach, vi } from 'vitest'
import { LocalStorageAdapter } from '../local-storage-adapter'
import type { Scenario } from '../types'

const SCENARIOS_KEY = 'heritage-calculator-scenarios'
const ACTIVE_KEY = 'heritage-calculator-active-scenario'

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

describe('LocalStorageAdapter', () => {
  let adapter: LocalStorageAdapter

  beforeEach(() => {
    localStorage.clear()
    adapter = new LocalStorageAdapter()
  })

  describe('getScenarios', () => {
    it('returns an empty array when localStorage is empty', () => {
      expect(adapter.getScenarios()).toEqual([])
    })

    it('returns all saved scenarios', () => {
      const s1 = createScenario({ id: 's1', updatedAt: '2026-01-01T00:00:00.000Z' })
      const s2 = createScenario({ id: 's2', updatedAt: '2026-01-02T00:00:00.000Z' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1, s2]))

      const result = adapter.getScenarios()
      expect(result).toHaveLength(2)
    })

    it('returns scenarios sorted by updatedAt descending (most recent first)', () => {
      const older = createScenario({ id: 's1', name: 'Older', updatedAt: '2026-01-01T00:00:00.000Z' })
      const newer = createScenario({ id: 's2', name: 'Newer', updatedAt: '2026-06-15T00:00:00.000Z' })
      // Store in non-sorted order
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([older, newer]))

      const result = adapter.getScenarios()
      expect(result[0].id).toBe('s2')
      expect(result[1].id).toBe('s1')
    })

    it('handles corrupt JSON in localStorage gracefully', () => {
      localStorage.setItem(SCENARIOS_KEY, 'not-valid-json{{{')
      expect(adapter.getScenarios()).toEqual([])
    })

    it('handles non-array data in localStorage gracefully', () => {
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify({ wrong: 'shape' }))
      expect(adapter.getScenarios()).toEqual([])
    })

    it('handles null stored value gracefully', () => {
      localStorage.setItem(SCENARIOS_KEY, 'null')
      expect(adapter.getScenarios()).toEqual([])
    })
  })

  describe('getScenario', () => {
    it('returns the matching scenario by id', () => {
      const s1 = createScenario({ id: 'abc' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1]))

      const result = adapter.getScenario('abc')
      expect(result).not.toBeNull()
      expect(result!.id).toBe('abc')
      expect(result!.name).toBe('Test Scenario')
    })

    it('returns null when no scenario matches the id', () => {
      const s1 = createScenario({ id: 'abc' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1]))

      expect(adapter.getScenario('nonexistent')).toBeNull()
    })

    it('returns null when localStorage is empty', () => {
      expect(adapter.getScenario('any-id')).toBeNull()
    })

    it('returns null when localStorage contains corrupt data', () => {
      localStorage.setItem(SCENARIOS_KEY, 'broken')
      expect(adapter.getScenario('any-id')).toBeNull()
    })
  })

  describe('saveScenario', () => {
    it('creates a new scenario when none exist', () => {
      const scenario = createScenario({ id: 'new-1' })
      adapter.saveScenario(scenario)

      const stored = JSON.parse(localStorage.getItem(SCENARIOS_KEY)!)
      expect(stored).toHaveLength(1)
      expect(stored[0].id).toBe('new-1')
    })

    it('adds a scenario alongside existing ones', () => {
      const existing = createScenario({ id: 'existing' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([existing]))

      const newScenario = createScenario({ id: 'new-2', name: 'Second Scenario' })
      adapter.saveScenario(newScenario)

      const stored = JSON.parse(localStorage.getItem(SCENARIOS_KEY)!)
      expect(stored).toHaveLength(2)
    })

    it('updates an existing scenario (upsert by id)', () => {
      const original = createScenario({ id: 'upsert-test', name: 'Original' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([original]))

      const updated = createScenario({ id: 'upsert-test', name: 'Updated' })
      adapter.saveScenario(updated)

      const stored = JSON.parse(localStorage.getItem(SCENARIOS_KEY)!)
      expect(stored).toHaveLength(1)
      expect(stored[0].name).toBe('Updated')
    })

    it('preserves other scenarios when upserting', () => {
      const s1 = createScenario({ id: 's1', name: 'First' })
      const s2 = createScenario({ id: 's2', name: 'Second' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1, s2]))

      const updatedS1 = createScenario({ id: 's1', name: 'First Updated' })
      adapter.saveScenario(updatedS1)

      const stored = JSON.parse(localStorage.getItem(SCENARIOS_KEY)!)
      expect(stored).toHaveLength(2)
      const first = stored.find((s: Scenario) => s.id === 's1')
      const second = stored.find((s: Scenario) => s.id === 's2')
      expect(first.name).toBe('First Updated')
      expect(second.name).toBe('Second')
    })

    it('handles corrupt localStorage gracefully on save', () => {
      localStorage.setItem(SCENARIOS_KEY, 'corrupt-data')
      const scenario = createScenario({ id: 'recovery' })

      // Should not throw — starts fresh
      adapter.saveScenario(scenario)

      const stored = JSON.parse(localStorage.getItem(SCENARIOS_KEY)!)
      expect(stored).toHaveLength(1)
      expect(stored[0].id).toBe('recovery')
    })

    it('persists the full scenario data including recipients', () => {
      const scenario = createScenario({
        id: 'full-data',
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
          {
            id: 'r2',
            name: 'Bob',
            relationship: 'grandchild',
            age: 10,
            annualIncome: 0,
            filingStatus: 'single',
            existingAssets: 0,
            annualGiftAmount: 19_000,
          },
        ],
      })
      adapter.saveScenario(scenario)

      const result = adapter.getScenario('full-data')
      expect(result).not.toBeNull()
      expect(result!.recipients).toHaveLength(2)
      expect(result!.recipients[0].name).toBe('Alice')
      expect(result!.recipients[1].name).toBe('Bob')
      expect(result!.recipients[1].relationship).toBe('grandchild')
    })
  })

  describe('deleteScenario', () => {
    it('removes a scenario by id', () => {
      const s1 = createScenario({ id: 'del-1' })
      const s2 = createScenario({ id: 'del-2' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1, s2]))

      adapter.deleteScenario('del-1')

      const stored = JSON.parse(localStorage.getItem(SCENARIOS_KEY)!)
      expect(stored).toHaveLength(1)
      expect(stored[0].id).toBe('del-2')
    })

    it('does nothing when deleting a nonexistent id', () => {
      const s1 = createScenario({ id: 'keep-me' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1]))

      adapter.deleteScenario('nonexistent')

      const stored = JSON.parse(localStorage.getItem(SCENARIOS_KEY)!)
      expect(stored).toHaveLength(1)
    })

    it('handles empty localStorage gracefully', () => {
      // Should not throw
      adapter.deleteScenario('any-id')
      expect(adapter.getScenarios()).toEqual([])
    })

    it('handles corrupt localStorage gracefully on delete', () => {
      localStorage.setItem(SCENARIOS_KEY, 'corrupt')
      // Should not throw
      adapter.deleteScenario('any-id')
      // After recovery, storage should be empty
      expect(adapter.getScenarios()).toEqual([])
    })

    it('clears active scenario id if deleting the active scenario', () => {
      const s1 = createScenario({ id: 'active-one' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1]))
      localStorage.setItem(ACTIVE_KEY, JSON.stringify('active-one'))

      adapter.deleteScenario('active-one')

      expect(adapter.getActiveScenarioId()).toBeNull()
    })

    it('preserves active scenario id when deleting a different scenario', () => {
      const s1 = createScenario({ id: 'keep-active' })
      const s2 = createScenario({ id: 'delete-me' })
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify([s1, s2]))
      localStorage.setItem(ACTIVE_KEY, JSON.stringify('keep-active'))

      adapter.deleteScenario('delete-me')

      expect(adapter.getActiveScenarioId()).toBe('keep-active')
    })
  })

  describe('getActiveScenarioId', () => {
    it('returns null when no active scenario is set', () => {
      expect(adapter.getActiveScenarioId()).toBeNull()
    })

    it('returns the stored active scenario id', () => {
      localStorage.setItem(ACTIVE_KEY, JSON.stringify('my-active-id'))
      expect(adapter.getActiveScenarioId()).toBe('my-active-id')
    })

    it('handles corrupt localStorage gracefully', () => {
      localStorage.setItem(ACTIVE_KEY, 'not-valid-json{{{')
      expect(adapter.getActiveScenarioId()).toBeNull()
    })

    it('returns null when stored value is JSON null', () => {
      localStorage.setItem(ACTIVE_KEY, 'null')
      expect(adapter.getActiveScenarioId()).toBeNull()
    })
  })

  describe('setActiveScenarioId', () => {
    it('sets the active scenario id', () => {
      adapter.setActiveScenarioId('scenario-123')
      const stored = JSON.parse(localStorage.getItem(ACTIVE_KEY)!)
      expect(stored).toBe('scenario-123')
    })

    it('clears the active scenario id when set to null', () => {
      adapter.setActiveScenarioId('some-id')
      adapter.setActiveScenarioId(null)
      expect(adapter.getActiveScenarioId()).toBeNull()
    })

    it('overwrites a previously set active scenario id', () => {
      adapter.setActiveScenarioId('first')
      adapter.setActiveScenarioId('second')
      expect(adapter.getActiveScenarioId()).toBe('second')
    })
  })

  describe('integration: full CRUD workflow', () => {
    it('supports create, read, update, delete lifecycle', () => {
      // Create
      const scenario = createScenario({ id: 'lifecycle', name: 'V1' })
      adapter.saveScenario(scenario)
      expect(adapter.getScenarios()).toHaveLength(1)
      expect(adapter.getScenario('lifecycle')!.name).toBe('V1')

      // Set active
      adapter.setActiveScenarioId('lifecycle')
      expect(adapter.getActiveScenarioId()).toBe('lifecycle')

      // Update
      const updated = createScenario({ id: 'lifecycle', name: 'V2', updatedAt: '2026-06-01T00:00:00.000Z' })
      adapter.saveScenario(updated)
      expect(adapter.getScenarios()).toHaveLength(1)
      expect(adapter.getScenario('lifecycle')!.name).toBe('V2')

      // Delete
      adapter.deleteScenario('lifecycle')
      expect(adapter.getScenarios()).toHaveLength(0)
      expect(adapter.getScenario('lifecycle')).toBeNull()
      expect(adapter.getActiveScenarioId()).toBeNull()
    })

    it('manages multiple scenarios independently', () => {
      const s1 = createScenario({ id: 'multi-1', name: 'Scenario A', updatedAt: '2026-01-01T00:00:00.000Z' })
      const s2 = createScenario({ id: 'multi-2', name: 'Scenario B', updatedAt: '2026-02-01T00:00:00.000Z' })
      const s3 = createScenario({ id: 'multi-3', name: 'Scenario C', updatedAt: '2026-03-01T00:00:00.000Z' })

      adapter.saveScenario(s1)
      adapter.saveScenario(s2)
      adapter.saveScenario(s3)

      expect(adapter.getScenarios()).toHaveLength(3)
      // Most recent first
      expect(adapter.getScenarios()[0].id).toBe('multi-3')

      adapter.setActiveScenarioId('multi-2')
      expect(adapter.getActiveScenarioId()).toBe('multi-2')

      adapter.deleteScenario('multi-1')
      expect(adapter.getScenarios()).toHaveLength(2)
      expect(adapter.getActiveScenarioId()).toBe('multi-2')

      adapter.deleteScenario('multi-2')
      expect(adapter.getScenarios()).toHaveLength(1)
      expect(adapter.getActiveScenarioId()).toBeNull()
    })
  })

  describe('data-change event dispatch', () => {
    it('dispatches heritage-calculator-data-change event after saveScenario', () => {
      const handler = vi.fn()
      window.addEventListener('heritage-calculator-data-change', handler)

      const scenario = createScenario({ id: 'event-test' })
      adapter.saveScenario(scenario)

      expect(handler).toHaveBeenCalledTimes(1)
      expect(handler).toHaveBeenCalledWith(expect.any(Event))

      window.removeEventListener('heritage-calculator-data-change', handler)
    })

    it('dispatches heritage-calculator-data-change event after deleteScenario', () => {
      const scenario = createScenario({ id: 'del-event' })
      adapter.saveScenario(scenario)

      const handler = vi.fn()
      window.addEventListener('heritage-calculator-data-change', handler)

      adapter.deleteScenario('del-event')

      expect(handler).toHaveBeenCalledTimes(1)
      expect(handler).toHaveBeenCalledWith(expect.any(Event))

      window.removeEventListener('heritage-calculator-data-change', handler)
    })

    it('dispatches event even when deleting a non-existent scenario', () => {
      const handler = vi.fn()
      window.addEventListener('heritage-calculator-data-change', handler)

      adapter.deleteScenario('nonexistent')

      expect(handler).toHaveBeenCalledTimes(1)

      window.removeEventListener('heritage-calculator-data-change', handler)
    })

    it('dispatches event on save even when updating an existing scenario', () => {
      const scenario = createScenario({ id: 'update-event', name: 'V1' })
      adapter.saveScenario(scenario)

      const handler = vi.fn()
      window.addEventListener('heritage-calculator-data-change', handler)

      const updated = createScenario({ id: 'update-event', name: 'V2' })
      adapter.saveScenario(updated)

      expect(handler).toHaveBeenCalledTimes(1)

      window.removeEventListener('heritage-calculator-data-change', handler)
    })
  })
})
