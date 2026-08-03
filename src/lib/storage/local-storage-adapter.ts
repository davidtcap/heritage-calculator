import { scenarioSchema } from './schema'
import type { Scenario, StorageAdapter } from './types'

const SCENARIOS_KEY = 'heritage-calculator-scenarios'
const ACTIVE_KEY = 'heritage-calculator-active-scenario'

export class LocalStorageAdapter implements StorageAdapter {
  getScenarios(): Scenario[] {
    const scenarios = this.readScenarios()
    return scenarios.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
  }

  getScenario(id: string): Scenario | null {
    const scenarios = this.readScenarios()
    return scenarios.find((s) => s.id === id) ?? null
  }

  saveScenario(scenario: Scenario): void {
    const scenarios = this.readScenarios()
    const index = scenarios.findIndex((s) => s.id === scenario.id)

    if (index >= 0) {
      scenarios[index] = scenario
    } else {
      scenarios.push(scenario)
    }

    localStorage.setItem(SCENARIOS_KEY, JSON.stringify(scenarios))
    this.dispatchDataChangeEvent()
  }

  deleteScenario(id: string): void {
    const scenarios = this.readScenarios()
    const filtered = scenarios.filter((s) => s.id !== id)
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify(filtered))

    // Clear active scenario if it was the deleted one
    const activeId = this.getActiveScenarioId()
    if (activeId === id) {
      this.setActiveScenarioId(null)
    }

    this.dispatchDataChangeEvent()
  }

  getActiveScenarioId(): string | null {
    try {
      const raw = localStorage.getItem(ACTIVE_KEY)
      if (raw === null) return null
      const parsed: unknown = JSON.parse(raw)
      if (typeof parsed === 'string') return parsed
      return null
    } catch {
      return null
    }
  }

  setActiveScenarioId(id: string | null): void {
    if (id === null) {
      localStorage.removeItem(ACTIVE_KEY)
    } else {
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(id))
    }
  }

  private readScenarios(): Scenario[] {
    try {
      const raw = localStorage.getItem(SCENARIOS_KEY)
      if (raw === null) return []
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []

      const valid: Scenario[] = []
      for (const entry of parsed) {
        const result = scenarioSchema.safeParse(entry)
        if (result.success) {
          valid.push(result.data as Scenario)
        } else {
          // Log only a sanitized identifier (never scenario contents) so
          // corrupted data is observable without leaking private data.
          const entryId =
            typeof entry === 'object' && entry !== null && 'id' in entry
              ? String((entry as { id: unknown }).id)
              : '<no-id>'
          console.warn(
            `[heritage-calculator] Dropped invalid scenario from storage (id: ${entryId})`
          )
        }
      }
      return valid
    } catch {
      return []
    }
  }

  private dispatchDataChangeEvent(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('heritage-calculator-data-change'))
    }
  }
}
