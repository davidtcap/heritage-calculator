"use client"

import * as React from "react"
import {
  DonorProfileForm,
  validateDonorProfile,
  RecipientList,
  GiftingStrategyForm,
  validateGiftingStrategy,
  SimulationParamsForm,
  validateSimulationParams,
  ScenarioManager,
  validateRecipient,
} from "@/components/scenario"
import type {
  DonorProfile,
  DonorProfileErrors,
  GiftingStrategy,
  GiftingStrategyErrors,
  SimulationParams,
  SimulationParamsErrors,
} from "@/components/scenario"
import type { Recipient } from "@/lib/storage/types"
import type { Scenario } from "@/lib/storage/types"
import { LocalStorageAdapter } from "@/lib/storage"

const currentYear = new Date().getFullYear()

const defaultDonor: DonorProfile = {
  age: 0,
  netWorth: 0,
  costBasis: 0,
  portfolioAllocation: { stocks: 0, bonds: 0, cash: 0 },
  expectedReturn: 0,
  filingStatus: "single",
}

const defaultStrategy: GiftingStrategy = {
  annualExclusion: 19000,
  lifetimeExemption: 13990000,
  startYear: currentYear,
  endYear: currentYear + 20,
}

const defaultSimParams: SimulationParams = {
  inflationRate: 3,
  volatility: 15,
  numSimulations: 1000,
}

const adapter = new LocalStorageAdapter()

export default function ScenarioBuilderPage() {
  const [currentScenarioId, setCurrentScenarioId] = React.useState<string | null>(null)
  const [donor, setDonor] = React.useState<DonorProfile>(defaultDonor)
  const [donorErrors, setDonorErrors] = React.useState<DonorProfileErrors>({})
  const [recipients, setRecipients] = React.useState<Recipient[]>([])
  const [strategy, setStrategy] = React.useState<GiftingStrategy>(defaultStrategy)
  const [strategyErrors, setStrategyErrors] = React.useState<GiftingStrategyErrors>({})
  const [simParams, setSimParams] = React.useState<SimulationParams>(defaultSimParams)
  const [simParamsErrors, setSimParamsErrors] = React.useState<SimulationParamsErrors>({})

  // Auto-restore active scenario on mount
  React.useEffect(() => {
    const activeId = adapter.getActiveScenarioId()
    if (activeId) {
      const scenario = adapter.getScenario(activeId)
      if (scenario) {
        setCurrentScenarioId(scenario.id)
        setDonor(scenario.donor)
        setRecipients(scenario.recipients)
        setStrategy(scenario.giftingStrategy)
        setSimParams(scenario.simulationParams)
      }
    }
  }, [])

  // Compute whether any validation errors exist (including recipient-level errors)
  const hasValidationErrors = React.useMemo(() => {
    const hasDonorErrors = Object.keys(donorErrors).length > 0
    const hasStrategyErrors = Object.keys(strategyErrors).length > 0
    const hasSimParamsErrors = Object.keys(simParamsErrors).length > 0
    const hasRecipientErrors = recipients.some(
      (r) => Object.keys(validateRecipient(r)).length > 0
    )
    return hasDonorErrors || hasStrategyErrors || hasSimParamsErrors || hasRecipientErrors
  }, [donorErrors, strategyErrors, simParamsErrors, recipients])

  const handleDonorChange = (newDonor: DonorProfile) => {
    setDonor(newDonor)
    const errors = validateDonorProfile(newDonor)
    setDonorErrors(errors)
  }

  const handleStrategyChange = (newStrategy: GiftingStrategy) => {
    setStrategy(newStrategy)
    const errors = validateGiftingStrategy(newStrategy)
    setStrategyErrors(errors)
  }

  const handleSimParamsChange = (newParams: SimulationParams) => {
    setSimParams(newParams)
    const errors = validateSimulationParams(newParams)
    setSimParamsErrors(errors)
  }

  const handleLoadScenario = (scenario: Scenario) => {
    setDonor(scenario.donor)
    setDonorErrors({})
    setRecipients(scenario.recipients)
    setStrategy(scenario.giftingStrategy)
    setStrategyErrors({})
    setSimParams(scenario.simulationParams)
    setSimParamsErrors({})
  }

  const handleNewScenario = () => {
    setDonor(defaultDonor)
    setDonorErrors({})
    setRecipients([])
    setStrategy(defaultStrategy)
    setStrategyErrors({})
    setSimParams(defaultSimParams)
    setSimParamsErrors({})
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Scenario Builder</h1>
        <p className="mt-1 text-muted-foreground">
          Configure your gifting scenarios to compare tax strategies.
        </p>
      </div>

      <ScenarioManager
        currentScenarioId={currentScenarioId}
        onScenarioChange={setCurrentScenarioId}
        formState={{
          donor,
          recipients,
          strategy,
          simParams,
        }}
        onLoadScenario={handleLoadScenario}
        hasValidationErrors={hasValidationErrors}
        onNewScenario={handleNewScenario}
      />

      <DonorProfileForm
        donor={donor}
        onChange={handleDonorChange}
        errors={donorErrors}
      />

      <RecipientList
        recipients={recipients}
        onChange={setRecipients}
      />

      <GiftingStrategyForm
        strategy={strategy}
        onChange={handleStrategyChange}
        errors={strategyErrors}
        recipients={recipients}
      />

      <SimulationParamsForm
        params={simParams}
        onChange={handleSimParamsChange}
        errors={simParamsErrors}
      />
    </div>
  )
}
