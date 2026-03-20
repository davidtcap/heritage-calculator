import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { Scenario } from '@/lib/storage/types'

const SCENARIOS_KEY = 'heritage-calculator-scenarios'
const ACTIVE_KEY = 'heritage-calculator-active-scenario'

function makeScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    id: 'test-1',
    name: 'Test Scenario',
    createdAt: '2025-01-01',
    updatedAt: '2025-01-01',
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

// Dynamic import to reset module-level state between tests
async function importHook() {
  vi.resetModules()
  return import('@/hooks/use-scenario-store')
}

describe('useScenarioStore', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns empty scenarios when localStorage is empty', async () => {
    const { useScenarioStore } = await importHook()
    const { result } = renderHook(() => useScenarioStore())

    expect(result.current.scenarios).toEqual([])
    expect(result.current.activeScenarioId).toBeNull()
  })

  it('returns scenarios from localStorage on initial mount', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))

    const { useScenarioStore } = await importHook()
    const { result } = renderHook(() => useScenarioStore())

    expect(result.current.scenarios).toHaveLength(1)
    expect(result.current.scenarios[0].id).toBe('test-1')
  })

  it('returns active scenario ID from localStorage', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify('test-1'))

    const { useScenarioStore } = await importHook()
    const { result } = renderHook(() => useScenarioStore())

    expect(result.current.activeScenarioId).toBe('test-1')
  })

  it('updates scenarios when heritage-calculator-data-change event fires', async () => {
    const { useScenarioStore } = await importHook()
    const { result } = renderHook(() => useScenarioStore())

    expect(result.current.scenarios).toEqual([])

    // Simulate saving a scenario externally
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))

    act(() => {
      window.dispatchEvent(new Event('heritage-calculator-data-change'))
    })

    expect(result.current.scenarios).toHaveLength(1)
    expect(result.current.scenarios[0].id).toBe('test-1')
  })

  it('reads fresh data on remount after localStorage changed while unmounted', async () => {
    // This is the core bug test: simulate the Builder -> Dashboard navigation flow
    // 1. Mount the hook (dashboard is shown, no scenarios)
    const { useScenarioStore } = await importHook()
    const { result, unmount } = renderHook(() => useScenarioStore())

    expect(result.current.scenarios).toEqual([])

    // 2. Unmount (user navigates to builder)
    unmount()

    // 3. While unmounted, a scenario is saved to localStorage
    //    (builder saves data and dispatches event, but dashboard isn't listening)
    const scenario = makeScenario({ id: 'new-scenario', name: 'Created in Builder' })
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    // The event fires but nobody is listening
    window.dispatchEvent(new Event('heritage-calculator-data-change'))

    // 4. Remount (user navigates back to dashboard)
    const { result: result2 } = renderHook(() => useScenarioStore())

    // The dashboard MUST show the new scenario data
    expect(result2.current.scenarios).toHaveLength(1)
    expect(result2.current.scenarios[0].id).toBe('new-scenario')
    expect(result2.current.scenarios[0].name).toBe('Created in Builder')
  })

  it('reads fresh active ID on remount after it changed while unmounted', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify('test-1'))

    const { useScenarioStore } = await importHook()
    const { result, unmount } = renderHook(() => useScenarioStore())

    // Initially active ID is set to test-1
    expect(result.current.activeScenarioId).toBe('test-1')

    unmount()

    // While unmounted, a new scenario is saved and set as active
    const scenario2 = makeScenario({ id: 'scenario-2', name: 'Scenario 2', updatedAt: '2025-06-01' })
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario, scenario2]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify('scenario-2'))
    window.dispatchEvent(new Event('heritage-calculator-data-change'))

    // Remount
    const { result: result2 } = renderHook(() => useScenarioStore())

    expect(result2.current.activeScenarioId).toBe('scenario-2')
  })

  it('setActiveId updates localStorage and notifies subscribers', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))

    const { useScenarioStore } = await importHook()
    const { result } = renderHook(() => useScenarioStore())

    act(() => {
      result.current.setActiveId('test-1')
    })

    expect(result.current.activeScenarioId).toBe('test-1')
    const stored = JSON.parse(localStorage.getItem(ACTIVE_KEY)!)
    expect(stored).toBe('test-1')
  })

  it('handles scenario deletion and remount showing empty state', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify('test-1'))

    const { useScenarioStore } = await importHook()
    const { result, unmount } = renderHook(() => useScenarioStore())

    expect(result.current.scenarios).toHaveLength(1)

    unmount()

    // While unmounted, all scenarios are deleted
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([]))
    localStorage.removeItem(ACTIVE_KEY)
    window.dispatchEvent(new Event('heritage-calculator-data-change'))

    // Remount
    const { result: result2 } = renderHook(() => useScenarioStore())

    expect(result2.current.scenarios).toEqual([])
    expect(result2.current.activeScenarioId).toBeNull()
  })

  it('handles scenario edit and remount showing updated values', async () => {
    const scenario = makeScenario({ name: 'Original Name' })
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))

    const { useScenarioStore } = await importHook()
    const { result, unmount } = renderHook(() => useScenarioStore())

    expect(result.current.scenarios[0].name).toBe('Original Name')

    unmount()

    // While unmounted, scenario is updated
    const updated = makeScenario({ name: 'Updated Name' })
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([updated]))
    window.dispatchEvent(new Event('heritage-calculator-data-change'))

    // Remount
    const { result: result2 } = renderHook(() => useScenarioStore())

    expect(result2.current.scenarios[0].name).toBe('Updated Name')
  })
})
