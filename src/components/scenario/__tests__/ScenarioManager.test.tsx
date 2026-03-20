import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ScenarioManager } from '../ScenarioManager'
import { LocalStorageAdapter } from '@/lib/storage'
import type { Scenario, Recipient } from '@/lib/storage/types'

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
  Toaster: () => null,
}))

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

function createTestScenario(overrides: Partial<Scenario> = {}): Scenario {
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

const defaultFormState = {
  donor: {
    age: 55,
    netWorth: 10_000_000,
    costBasis: 2_000_000,
    portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
    expectedReturn: 7,
    filingStatus: 'single' as const,
  },
  recipients: [createRecipient()],
  strategy: {
    annualExclusion: 19_000,
    lifetimeExemption: 13_990_000,
    startYear: 2026,
    endYear: 2046,
  },
  simParams: {
    inflationRate: 3,
    volatility: 15,
    numSimulations: 1000,
  },
}

describe('ScenarioManager', () => {
  let adapter: LocalStorageAdapter

  beforeEach(() => {
    localStorage.clear()
    adapter = new LocalStorageAdapter()
    vi.clearAllMocks()
  })

  describe('Save', () => {
    it('shows an error when trying to save without a scenario name', async () => {
      const user = userEvent.setup()
      const { toast } = await import('sonner')

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      const saveButton = screen.getByRole('button', { name: /save scenario/i })
      await user.click(saveButton)

      expect(toast.error).toHaveBeenCalledWith(
        expect.stringMatching(/name/i)
      )
    })

    it('saves a new scenario with a unique ID and shows success toast', async () => {
      const user = userEvent.setup()
      const onScenarioChange = vi.fn()
      const { toast } = await import('sonner')

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={onScenarioChange}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      const nameInput = screen.getByPlaceholderText(/scenario name/i)
      await user.type(nameInput, 'My First Scenario')

      const saveButton = screen.getByRole('button', { name: /save scenario/i })
      await user.click(saveButton)

      // Should call toast.success
      expect(toast.success).toHaveBeenCalled()

      // Should have saved to localStorage
      const scenarios = adapter.getScenarios()
      expect(scenarios).toHaveLength(1)
      expect(scenarios[0].name).toBe('My First Scenario')
      expect(scenarios[0].donor.age).toBe(55)
      expect(scenarios[0].donor.netWorth).toBe(10_000_000)
      expect(scenarios[0].recipients).toHaveLength(1)
      expect(scenarios[0].recipients[0].name).toBe('Alice')

      // Should have set active scenario
      expect(onScenarioChange).toHaveBeenCalledWith(scenarios[0].id)
    })

    it('updates an existing scenario on re-save', async () => {
      const user = userEvent.setup()
      const existingScenario = createTestScenario({ id: 'existing-1', name: 'Existing' })
      adapter.saveScenario(existingScenario)

      const updatedFormState = {
        ...defaultFormState,
        donor: { ...defaultFormState.donor, age: 60 },
      }

      render(
        <ScenarioManager
          currentScenarioId="existing-1"
          onScenarioChange={() => {}}
          formState={updatedFormState}
          onLoadScenario={() => {}}
        />
      )

      const saveButton = screen.getByRole('button', { name: /save scenario/i })
      await user.click(saveButton)

      const scenarios = adapter.getScenarios()
      expect(scenarios).toHaveLength(1)
      expect(scenarios[0].id).toBe('existing-1')
      expect(scenarios[0].donor.age).toBe(60)
    })

    it('sets updatedAt timestamp on save', async () => {
      const user = userEvent.setup()
      const beforeSave = new Date().toISOString()

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      const nameInput = screen.getByPlaceholderText(/scenario name/i)
      await user.type(nameInput, 'Timestamp Test')

      const saveButton = screen.getByRole('button', { name: /save scenario/i })
      await user.click(saveButton)

      const scenarios = adapter.getScenarios()
      expect(new Date(scenarios[0].updatedAt).getTime()).toBeGreaterThanOrEqual(
        new Date(beforeSave).getTime()
      )
    })
  })

  describe('Load', () => {
    it('shows saved scenarios in the list', () => {
      const s1 = createTestScenario({ id: 's1', name: 'Scenario A' })
      const s2 = createTestScenario({ id: 's2', name: 'Scenario B' })
      adapter.saveScenario(s1)
      adapter.saveScenario(s2)

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      expect(screen.getByText('Scenario A')).toBeInTheDocument()
      expect(screen.getByText('Scenario B')).toBeInTheDocument()
    })

    it('calls onLoadScenario with scenario data when selecting a scenario', async () => {
      const user = userEvent.setup()
      const recipients = [
        createRecipient({ id: 'r1', name: 'Alice' }),
        createRecipient({ id: 'r2', name: 'Bob', relationship: 'grandchild', age: 10 }),
        createRecipient({ id: 'r3', name: 'Charlie', age: 5 }),
      ]
      const scenario = createTestScenario({
        id: 's1',
        name: 'My Scenario',
        recipients,
        donor: {
          age: 65,
          netWorth: 5_000_000,
          costBasis: 1_000_000,
          portfolioAllocation: { stocks: 40, bonds: 40, cash: 20 },
          expectedReturn: 5,
          filingStatus: 'married',
        },
      })
      adapter.saveScenario(scenario)

      const onLoadScenario = vi.fn()
      const onScenarioChange = vi.fn()

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={onScenarioChange}
          formState={defaultFormState}
          onLoadScenario={onLoadScenario}
        />
      )

      const loadButton = screen.getByRole('button', { name: /load my scenario/i })
      await user.click(loadButton)

      expect(onLoadScenario).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 's1',
          name: 'My Scenario',
          donor: expect.objectContaining({
            age: 65,
            netWorth: 5_000_000,
            filingStatus: 'married',
          }),
          recipients: expect.arrayContaining([
            expect.objectContaining({ name: 'Alice' }),
            expect.objectContaining({ name: 'Bob', relationship: 'grandchild' }),
            expect.objectContaining({ name: 'Charlie' }),
          ]),
        })
      )
      expect(onScenarioChange).toHaveBeenCalledWith('s1')
    })
  })

  describe('Delete', () => {
    it('shows a confirmation dialog when clicking delete', async () => {
      const user = userEvent.setup()
      const scenario = createTestScenario({ id: 's1', name: 'To Delete' })
      adapter.saveScenario(scenario)

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      const deleteButton = screen.getByRole('button', { name: /delete to delete/i })
      await user.click(deleteButton)

      expect(screen.getByText(/are you sure/i)).toBeInTheDocument()
    })

    it('removes the scenario from localStorage and list after confirming delete', async () => {
      const user = userEvent.setup()
      const scenario = createTestScenario({ id: 's1', name: 'To Delete' })
      adapter.saveScenario(scenario)

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      expect(screen.getByText('To Delete')).toBeInTheDocument()

      const deleteButton = screen.getByRole('button', { name: /delete to delete/i })
      await user.click(deleteButton)

      const confirmButton = screen.getByRole('button', { name: /confirm/i })
      await user.click(confirmButton)

      // Should be removed from localStorage
      expect(adapter.getScenarios()).toHaveLength(0)

      // Should be removed from the list
      await waitFor(() => {
        expect(screen.queryByText('To Delete')).not.toBeInTheDocument()
      })
    })

    it('does not delete when cancelling the confirmation', async () => {
      const user = userEvent.setup()
      const scenario = createTestScenario({ id: 's1', name: 'Keep Me' })
      adapter.saveScenario(scenario)

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      const deleteButton = screen.getByRole('button', { name: /delete keep me/i })
      await user.click(deleteButton)

      const cancelButton = screen.getByRole('button', { name: /cancel/i })
      await user.click(cancelButton)

      expect(adapter.getScenarios()).toHaveLength(1)
      expect(screen.getByText('Keep Me')).toBeInTheDocument()
    })
  })

  describe('Multiple recipients roundtrip', () => {
    it('correctly serializes and deserializes up to 10 recipients', async () => {
      const user = userEvent.setup()
      const recipients: Recipient[] = Array.from({ length: 10 }, (_, i) =>
        createRecipient({
          id: `r${i}`,
          name: `Recipient ${i}`,
          relationship: i % 2 === 0 ? 'child' : 'grandchild',
          age: 20 + i,
          annualIncome: 50_000 + i * 10_000,
          filingStatus: i % 3 === 0 ? 'married' : 'single',
          existingAssets: i * 10_000,
          annualGiftAmount: 19_000 + i * 1_000,
        })
      )

      const formWithManyRecipients = {
        ...defaultFormState,
        recipients,
      }

      const onScenarioChange = vi.fn()

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={onScenarioChange}
          formState={formWithManyRecipients}
          onLoadScenario={() => {}}
        />
      )

      const nameInput = screen.getByPlaceholderText(/scenario name/i)
      await user.type(nameInput, 'Many Recipients')

      const saveButton = screen.getByRole('button', { name: /save scenario/i })
      await user.click(saveButton)

      const scenarios = adapter.getScenarios()
      expect(scenarios).toHaveLength(1)
      expect(scenarios[0].recipients).toHaveLength(10)

      // Verify each recipient's data integrity
      for (let i = 0; i < 10; i++) {
        const r = scenarios[0].recipients[i]
        expect(r.name).toBe(`Recipient ${i}`)
        expect(r.relationship).toBe(i % 2 === 0 ? 'child' : 'grandchild')
        expect(r.age).toBe(20 + i)
        expect(r.annualIncome).toBe(50_000 + i * 10_000)
        expect(r.filingStatus).toBe(i % 3 === 0 ? 'married' : 'single')
        expect(r.existingAssets).toBe(i * 10_000)
        expect(r.annualGiftAmount).toBe(19_000 + i * 1_000)
      }
    })
  })

  describe('Active scenario tracking', () => {
    it('sets the active scenario in localStorage after save', async () => {
      const user = userEvent.setup()
      const onScenarioChange = vi.fn()

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={onScenarioChange}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      const nameInput = screen.getByPlaceholderText(/scenario name/i)
      await user.type(nameInput, 'Active Test')

      const saveButton = screen.getByRole('button', { name: /save scenario/i })
      await user.click(saveButton)

      // Verify active scenario was set
      const activeId = adapter.getActiveScenarioId()
      expect(activeId).toBeTruthy()
      expect(onScenarioChange).toHaveBeenCalledWith(activeId)
    })

    it('clears active scenario ID when the active scenario is deleted', async () => {
      const user = userEvent.setup()
      const scenario = createTestScenario({ id: 's1', name: 'Active One' })
      adapter.saveScenario(scenario)
      adapter.setActiveScenarioId('s1')

      const onScenarioChange = vi.fn()

      render(
        <ScenarioManager
          currentScenarioId="s1"
          onScenarioChange={onScenarioChange}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      const deleteButton = screen.getByRole('button', { name: /delete active one/i })
      await user.click(deleteButton)

      const confirmButton = screen.getByRole('button', { name: /confirm/i })
      await user.click(confirmButton)

      expect(adapter.getActiveScenarioId()).toBeNull()
      expect(onScenarioChange).toHaveBeenCalledWith(null)
    })
  })

  describe('Empty state', () => {
    it('shows a message when no scenarios are saved', () => {
      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      expect(screen.getByText(/no saved scenarios/i)).toBeInTheDocument()
    })
  })

  describe('Validation gate', () => {
    it('shows a warning toast and prevents save when hasValidationErrors is true', async () => {
      const user = userEvent.setup()
      const { toast } = await import('sonner')

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
          hasValidationErrors={true}
        />
      )

      const nameInput = screen.getByPlaceholderText(/scenario name/i)
      await user.type(nameInput, 'Bad Scenario')

      const saveButton = screen.getByRole('button', { name: /save scenario/i })
      await user.click(saveButton)

      expect(toast.warning).toHaveBeenCalledWith(
        expect.stringMatching(/validation/i)
      )
      expect(toast.success).not.toHaveBeenCalled()
      expect(adapter.getScenarios()).toHaveLength(0)
    })

    it('allows save when hasValidationErrors is false', async () => {
      const user = userEvent.setup()
      const { toast } = await import('sonner')

      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
          hasValidationErrors={false}
        />
      )

      const nameInput = screen.getByPlaceholderText(/scenario name/i)
      await user.type(nameInput, 'Good Scenario')

      const saveButton = screen.getByRole('button', { name: /save scenario/i })
      await user.click(saveButton)

      expect(toast.success).toHaveBeenCalled()
      expect(adapter.getScenarios()).toHaveLength(1)
    })
  })

  describe('New Scenario button', () => {
    it('renders New Scenario button when onNewScenario is provided', () => {
      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
          onNewScenario={() => {}}
        />
      )

      expect(screen.getByRole('button', { name: /new scenario/i })).toBeInTheDocument()
    })

    it('does not render New Scenario button when onNewScenario is not provided', () => {
      render(
        <ScenarioManager
          currentScenarioId={null}
          onScenarioChange={() => {}}
          formState={defaultFormState}
          onLoadScenario={() => {}}
        />
      )

      expect(screen.queryByRole('button', { name: /new scenario/i })).not.toBeInTheDocument()
    })

    it('clears active scenario and calls onNewScenario and onScenarioChange(null)', async () => {
      const user = userEvent.setup()
      const onNewScenario = vi.fn()
      const onScenarioChange = vi.fn()

      const scenario = createTestScenario({ id: 's1', name: 'Existing' })
      adapter.saveScenario(scenario)
      adapter.setActiveScenarioId('s1')

      render(
        <ScenarioManager
          currentScenarioId="s1"
          onScenarioChange={onScenarioChange}
          formState={defaultFormState}
          onLoadScenario={() => {}}
          onNewScenario={onNewScenario}
        />
      )

      const newButton = screen.getByRole('button', { name: /new scenario/i })
      await user.click(newButton)

      expect(onNewScenario).toHaveBeenCalled()
      expect(onScenarioChange).toHaveBeenCalledWith(null)
      expect(adapter.getActiveScenarioId()).toBeNull()
    })
  })
})
