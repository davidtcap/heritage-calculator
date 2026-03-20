'use client'

import { useSyncExternalStore, useMemo, useEffect, useCallback } from 'react'
import { LocalStorageAdapter } from '@/lib/storage'
import type { Scenario } from '@/lib/storage/types'
import { useTheme } from '@/components/layout/ThemeProvider'
import {
  RecipientComparisonPanel,
  computeComparisonData,
} from '@/components/comparison'
import type { ComparisonData } from '@/components/comparison'
import { ScenarioSelector } from '@/components/dashboard'
import { Card, CardContent } from '@/components/ui/card'
import { UsersIcon, UserIcon } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

const storage = new LocalStorageAdapter()

// ────────────────────────────────────────────────
// External store for scenarios list
// ────────────────────────────────────────────────

let scenariosCache: Scenario[] | null = null

function getSnapshotScenarios(): Scenario[] {
  if (scenariosCache === null) {
    scenariosCache = storage.getScenarios()
  }
  return scenariosCache
}

function getServerSnapshotScenarios(): Scenario[] {
  return []
}

function subscribeScenarios(callback: () => void): () => void {
  const invalidateAndNotify = () => {
    scenariosCache = null
    callback()
  }
  const handleStorage = (e: StorageEvent) => {
    if (e.key?.startsWith('heritage-calculator-scenarios')) {
      invalidateAndNotify()
    }
  }
  window.addEventListener('storage', handleStorage)
  window.addEventListener('heritage-calculator-data-change', invalidateAndNotify)
  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('heritage-calculator-data-change', invalidateAndNotify)
  }
}

// ────────────────────────────────────────────────
// External store for active scenario ID
// ────────────────────────────────────────────────

let activeIdCache: string | null | undefined = undefined

function getSnapshotActiveId(): string | null {
  if (activeIdCache === undefined) {
    activeIdCache = storage.getActiveScenarioId()
  }
  return activeIdCache
}

function getServerSnapshotActiveId(): string | null {
  return null
}

function subscribeActiveId(callback: () => void): () => void {
  const invalidateAndNotify = () => {
    activeIdCache = undefined
    callback()
  }
  const handleStorage = (e: StorageEvent) => {
    if (e.key?.startsWith('heritage-calculator-active-scenario')) {
      invalidateAndNotify()
    }
  }
  window.addEventListener('storage', handleStorage)
  window.addEventListener('heritage-calculator-active-change', invalidateAndNotify)
  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('heritage-calculator-active-change', invalidateAndNotify)
  }
}

/** Imperatively set active ID in localStorage and invalidate the cache. */
function setActiveId(id: string | null): void {
  storage.setActiveScenarioId(id)
  activeIdCache = undefined
  window.dispatchEvent(new Event('heritage-calculator-active-change'))
}

// ────────────────────────────────────────────────
// Comparison Page
// ────────────────────────────────────────────────

export default function ComparisonPage() {
  const scenarios = useSyncExternalStore(
    subscribeScenarios,
    getSnapshotScenarios,
    getServerSnapshotScenarios
  )

  const rawActiveId = useSyncExternalStore(
    subscribeActiveId,
    getSnapshotActiveId,
    getServerSnapshotActiveId
  )

  // Resolve the active ID: if the stored one is stale, fall back to the first scenario.
  const activeScenarioId = useMemo(() => {
    if (rawActiveId && scenarios.find((s) => s.id === rawActiveId)) {
      return rawActiveId
    }
    return scenarios.length > 0 ? scenarios[0].id : null
  }, [rawActiveId, scenarios])

  // Sync the resolved active ID back to localStorage
  useEffect(() => {
    if (activeScenarioId !== rawActiveId) {
      setActiveId(activeScenarioId)
    }
  }, [activeScenarioId, rawActiveId])

  const activeScenario: Scenario | null = useMemo(
    () =>
      activeScenarioId
        ? scenarios.find((s) => s.id === activeScenarioId) ?? null
        : null,
    [activeScenarioId, scenarios]
  )

  // Compute comparison data
  const comparisonData: ComparisonData | null = useMemo(
    () => (activeScenario ? computeComparisonData(activeScenario) : null),
    [activeScenario]
  )

  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const handleScenarioChange = useCallback((scenarioId: string) => {
    setActiveId(scenarioId)
  }, [])

  // Empty state: no scenarios at all
  if (scenarios.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Recipient Comparison</h1>
          <p className="mt-1 text-muted-foreground">
            Compare gifting strategies across recipients.
          </p>
        </div>
        <EmptyComparisonState message="Create a scenario first to compare recipients." showCTA />
      </div>
    )
  }

  const recipientCount = comparisonData?.recipients.length ?? 0

  return (
    <div className="space-y-6">
      {/* Page Header with Scenario Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Recipient Comparison</h1>
          <p className="mt-1 text-muted-foreground">
            Side-by-side comparison for{' '}
            <span className="font-medium text-foreground">
              {activeScenario?.name ?? 'your scenario'}
            </span>
          </p>
        </div>
        <ScenarioSelector
          scenarios={scenarios}
          activeScenarioId={activeScenarioId}
          onScenarioChange={handleScenarioChange}
        />
      </div>

      {/* No recipients state */}
      {recipientCount === 0 && (
        <EmptyComparisonState message="Add recipients to compare strategies" />
      )}

      {/* Single recipient state — full width */}
      {recipientCount === 1 && comparisonData && (
        <div className="grid grid-cols-1">
          <RecipientComparisonPanel
            analysis={comparisonData.recipients[0]}
            startYear={comparisonData.startYear}
            isDark={isDark}
          />
        </div>
      )}

      {/* Multiple recipients — side-by-side on desktop, stacked on mobile */}
      {recipientCount >= 2 && comparisonData && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {comparisonData.recipients.map((analysis) => (
            <RecipientComparisonPanel
              key={analysis.recipientId}
              analysis={analysis}
              startYear={comparisonData.startYear}
              isDark={isDark}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ────────────────────────────────────────────────
// Empty/Placeholder State Component
// ────────────────────────────────────────────────

function EmptyComparisonState({
  message,
  showCTA = false,
}: {
  message: string
  showCTA?: boolean
}) {
  return (
    <Card className="mx-auto max-w-lg">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <UsersIcon className="mb-4 size-12 text-muted-foreground" />
        <h3 className="text-lg font-semibold">No Recipients</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">{message}</p>
        {showCTA && (
          <Button className="mt-6" render={<Link href="/scenario-builder" />}>
            Create a Scenario
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
