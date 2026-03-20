export interface Recipient {
  id: string
  name: string
  relationship: 'child' | 'grandchild'
  age: number
  annualIncome: number
  filingStatus: 'single' | 'married'
  existingAssets: number
  annualGiftAmount: number
}

export interface Scenario {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  donor: {
    age: number
    netWorth: number
    costBasis: number
    portfolioAllocation: { stocks: number; bonds: number; cash: number }
    expectedReturn: number
    filingStatus: 'single' | 'married'
  }
  recipients: Recipient[]
  giftingStrategy: {
    annualExclusion: number
    lifetimeExemption: number
    startYear: number
    endYear: number
  }
  simulationParams: {
    inflationRate: number
    volatility: number
    numSimulations: number
  }
}

export interface StorageAdapter {
  getScenarios(): Scenario[]
  getScenario(id: string): Scenario | null
  saveScenario(scenario: Scenario): void
  deleteScenario(id: string): void
  getActiveScenarioId(): string | null
  setActiveScenarioId(id: string | null): void
}
