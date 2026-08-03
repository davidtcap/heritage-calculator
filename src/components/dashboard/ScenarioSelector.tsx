'use client'

import { useMemo } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Scenario } from '@/lib/storage/types'

interface ScenarioSelectorProps {
  scenarios: Scenario[]
  activeScenarioId: string | null
  onScenarioChange: (scenarioId: string) => void
}

export function ScenarioSelector({
  scenarios,
  activeScenarioId,
  onScenarioChange,
}: ScenarioSelectorProps) {
  const activeScenarioName = useMemo(() => {
    if (!activeScenarioId) return null
    return scenarios.find((s) => s.id === activeScenarioId)?.name ?? null
  }, [activeScenarioId, scenarios])

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor="active-scenario-select"
        className="text-sm font-medium text-muted-foreground whitespace-nowrap"
      >
        Active Scenario
      </label>
      <Select
        value={activeScenarioId ?? undefined}
        onValueChange={(value) => {
          if (value !== null) {
            onScenarioChange(value)
          }
        }}
      >
        <SelectTrigger id="active-scenario-select" className="w-[260px]">
          <SelectValue placeholder="Select a scenario">
            {activeScenarioName ?? 'Select a scenario'}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {scenarios.map((scenario) => (
            <SelectItem key={scenario.id} value={scenario.id}>
              {scenario.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
