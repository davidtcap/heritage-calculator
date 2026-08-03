import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { Scenario } from '@/lib/storage/types'

// Mock Nivo chart to avoid SVG rendering complexity in JSDOM
vi.mock('@nivo/line', () => ({
  ResponsiveLine: () => <div data-testid="nivo-line-chart" />,
}))

// Mock ThemeProvider
vi.mock('@/components/layout/ThemeProvider', () => ({
  useTheme: () => ({ resolvedTheme: 'light', theme: 'light', setTheme: vi.fn(), mounted: true }),
}))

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
      {
        id: 'r2',
        name: 'Bob',
        relationship: 'grandchild',
        age: 10,
        annualIncome: 250_000,
        filingStatus: 'single',
        existingAssets: 10_000,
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

// Dynamic import to reset module-level cache between tests
async function renderComparisonPage() {
  vi.resetModules()
  const { default: ComparisonPage } = await import('@/app/(protected)/comparison/page')
  const utils = render(<ComparisonPage />)
  // Flush pending effects (store sync, slider layout) so assertions see settled DOM
  await act(async () => {})
  return utils
}

describe('ComparisonPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    // Guarantee previous renders unmount even if auto-cleanup is bypassed,
    // so stale store subscribers can't re-render into the next test's DOM
    cleanup()
  })

  it('shows empty state when no scenarios exist', async () => {
    await renderComparisonPage()

    expect(screen.getByText('Recipient Comparison')).toBeInTheDocument()
    expect(screen.getByText('No Recipients')).toBeInTheDocument()
    expect(
      screen.getByText('Create a scenario first to compare recipients.')
    ).toBeInTheDocument()
  })

  it('shows empty state when scenario has no recipients', async () => {
    const scenario = makeScenario({ recipients: [] })
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    expect(screen.getByText('Add recipients to compare strategies')).toBeInTheDocument()
  })

  it('shows single full-width panel for single recipient', async () => {
    const scenario = makeScenario({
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
    })
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('child')).toBeInTheDocument()
    expect(screen.getAllByText('Gift Summary')).toHaveLength(1)
  })

  it('shows multiple panels for multiple recipients', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('Bob')).toBeInTheDocument()
    expect(screen.getAllByText('Gift Summary')).toHaveLength(2)
  })

  it('labels panels with recipient name and relationship', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('child')).toBeInTheDocument()
    expect(screen.getByText('Bob')).toBeInTheDocument()
    expect(screen.getByText('grandchild')).toBeInTheDocument()
  })

  it('shows GST section only for grandchild, not for child', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    const gstHeaders = screen.getAllByText('Generation-Skipping Transfer (GST) Tax')
    expect(gstHeaders).toHaveLength(1)
  })

  it('shows NIIT section for high-income recipient', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    const niitHeaders = screen.getAllByText('Net Investment Income Tax (NIIT)')
    expect(niitHeaders).toHaveLength(1)
  })

  it('shows carryover basis cost per recipient', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    const carryoverLabels = screen.getAllByText('Carryover Basis CG Tax (Gift)')
    expect(carryoverLabels).toHaveLength(2)

    const stepUpLabels = screen.getAllByText('Step-Up Basis CG Tax (Inheritance)')
    expect(stepUpLabels).toHaveLength(2)
  })

  it('renders projection charts for each recipient', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    const charts = screen.getAllByTestId('nivo-line-chart')
    expect(charts).toHaveLength(2)
  })

  it('does not show NaN or undefined values', async () => {
    const scenario = makeScenario()
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    const allText = document.body.textContent || ''
    expect(allText).not.toContain('NaN')
    expect(allText).not.toContain('undefined')
  })

  it('shows page title and scenario name', async () => {
    const scenario = makeScenario({ name: 'My Estate Plan' })
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify([scenario]))
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(scenario.id))

    await renderComparisonPage()

    expect(screen.getByText('Recipient Comparison')).toBeInTheDocument()
    // Scenario name appears in both the header and the scenario selector
    const nameElements = screen.getAllByText('My Estate Plan')
    expect(nameElements.length).toBeGreaterThanOrEqual(1)
  })

  it('shows CTA button in no-scenario empty state', async () => {
    await renderComparisonPage()

    expect(screen.getByText('Create a Scenario')).toBeInTheDocument()
  })
})
