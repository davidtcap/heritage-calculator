import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ScenarioBuilderPage from '../page'
import { LocalStorageAdapter } from '@/lib/storage'
import type { Scenario } from '@/lib/storage/types'

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
  Toaster: () => null,
}))

/**
 * Create a scenario with invalid recipient data to pre-seed into localStorage.
 * This simulates the case where a scenario is loaded that has recipients
 * with validation errors (e.g., empty name, age 0).
 */
function createScenarioWithBadRecipient(): Scenario {
  return {
    id: 'bad-recipient-test',
    name: 'Bad Recipient Scenario',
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
        id: 'r-bad',
        name: '',  // Invalid: empty name
        relationship: 'child',
        age: 0,    // Invalid: age must be >= 1
        annualIncome: 50_000,
        filingStatus: 'single',
        existingAssets: 10_000,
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
  }
}

describe('ScenarioBuilderPage recipient validation gate', () => {
  let adapter: LocalStorageAdapter

  beforeEach(() => {
    localStorage.clear()
    adapter = new LocalStorageAdapter()
    vi.clearAllMocks()
  })

  it('blocks saving when a loaded scenario has recipients with invalid data', async () => {
    const user = userEvent.setup()
    const { toast } = await import('sonner')

    // Pre-seed a scenario with invalid recipient data and set as active
    const badScenario = createScenarioWithBadRecipient()
    adapter.saveScenario(badScenario)
    adapter.setActiveScenarioId(badScenario.id)

    render(<ScenarioBuilderPage />)

    // The page should auto-load the active scenario on mount.
    // Wait for the scenario name to appear in the input (it's loaded from the active scenario).
    const nameInput = screen.getByPlaceholderText(/scenario name/i)
    // The scenario name should be loaded
    await vi.waitFor(() => {
      expect(nameInput).toHaveValue('Bad Recipient Scenario')
    })

    // Try to save — should be blocked because recipients have invalid data
    const saveButton = screen.getByRole('button', { name: /save scenario/i })
    await user.click(saveButton)

    // Should show warning toast about validation errors
    expect(toast.warning).toHaveBeenCalledWith(
      expect.stringMatching(/validation/i)
    )
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('blocks saving when recipients have only empty name (other fields valid)', async () => {
    const user = userEvent.setup()
    const { toast } = await import('sonner')

    // Create scenario with recipient that has valid age but empty name
    const scenario: Scenario = {
      id: 'empty-name-test',
      name: 'Empty Name Scenario',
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
          id: 'r-empty-name',
          name: '',        // Invalid: empty name
          relationship: 'child',
          age: 25,         // Valid
          annualIncome: 50_000,
          filingStatus: 'single',
          existingAssets: 10_000,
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
    }

    adapter.saveScenario(scenario)
    adapter.setActiveScenarioId(scenario.id)

    render(<ScenarioBuilderPage />)

    const nameInput = screen.getByPlaceholderText(/scenario name/i)
    await vi.waitFor(() => {
      expect(nameInput).toHaveValue('Empty Name Scenario')
    })

    const saveButton = screen.getByRole('button', { name: /save scenario/i })
    await user.click(saveButton)

    expect(toast.warning).toHaveBeenCalledWith(
      expect.stringMatching(/validation/i)
    )
  })

  it('allows saving when all recipients have valid data', async () => {
    const user = userEvent.setup()
    const { toast } = await import('sonner')

    // Create scenario with valid recipient data
    const scenario: Scenario = {
      id: 'valid-test',
      name: 'Valid Scenario',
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
          id: 'r-valid',
          name: 'Alice',
          relationship: 'child',
          age: 25,
          annualIncome: 50_000,
          filingStatus: 'single',
          existingAssets: 10_000,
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
    }

    adapter.saveScenario(scenario)
    adapter.setActiveScenarioId(scenario.id)

    render(<ScenarioBuilderPage />)

    const nameInput = screen.getByPlaceholderText(/scenario name/i)
    await vi.waitFor(() => {
      expect(nameInput).toHaveValue('Valid Scenario')
    })

    const saveButton = screen.getByRole('button', { name: /save scenario/i })
    await user.click(saveButton)

    expect(toast.success).toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })
})
