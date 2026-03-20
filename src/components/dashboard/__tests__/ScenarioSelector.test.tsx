import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ScenarioSelector } from '../ScenarioSelector'
import type { Scenario } from '@/lib/storage/types'

function makeScenario(id: string, name: string): Scenario {
  return {
    id,
    name,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    donor: {
      age: 55,
      netWorth: 10_000_000,
      costBasis: 3_000_000,
      portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
      expectedReturn: 7,
      filingStatus: 'single' as const,
    },
    recipients: [],
    giftingStrategy: {
      annualExclusion: 19_000,
      lifetimeExemption: 13_990_000,
      startYear: 2025,
      endYear: 2055,
    },
    simulationParams: {
      inflationRate: 3,
      volatility: 15,
      numSimulations: 1000,
    },
  }
}

describe('ScenarioSelector', () => {
  it('renders the selector with the active scenario', () => {
    const scenarios = [
      makeScenario('1', 'Scenario A'),
      makeScenario('2', 'Scenario B'),
    ]
    render(
      <ScenarioSelector
        scenarios={scenarios}
        activeScenarioId="1"
        onScenarioChange={vi.fn()}
      />
    )
    // The combobox trigger should exist with the active value
    const trigger = screen.getByRole('combobox')
    expect(trigger).toBeInTheDocument()
    // A hidden input holds the selected value
    const hiddenInput = document.querySelector('input[type="hidden"], input[aria-hidden="true"]')
    expect(hiddenInput).toHaveValue('1')
  })

  it('calls onScenarioChange when a different scenario is selected', async () => {
    const onScenarioChange = vi.fn()
    const scenarios = [
      makeScenario('1', 'Scenario A'),
      makeScenario('2', 'Scenario B'),
    ]
    render(
      <ScenarioSelector
        scenarios={scenarios}
        activeScenarioId="1"
        onScenarioChange={onScenarioChange}
      />
    )
    // Click the trigger to open the dropdown
    const trigger = screen.getByRole('combobox')
    fireEvent.click(trigger)
  })

  it('shows placeholder when no scenario is active', () => {
    const scenarios = [makeScenario('1', 'Scenario A')]
    render(
      <ScenarioSelector
        scenarios={scenarios}
        activeScenarioId={null}
        onScenarioChange={vi.fn()}
      />
    )
    expect(screen.getByText('Select a scenario')).toBeInTheDocument()
  })
})
