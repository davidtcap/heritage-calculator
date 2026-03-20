'use client'

import { useSyncExternalStore, useMemo, useEffect, useCallback, useState } from 'react'
import { LocalStorageAdapter } from '@/lib/storage'
import type { Scenario } from '@/lib/storage/types'
import type { YearPercentiles } from '@/lib/engine/types'
import {
  ScenarioSelector,
  DashboardCards,
  EmptyDashboard,
  YearSlider,
  computeDashboardMetrics,
  computeDashboardMetricsAtYear,
  computeDashboardChartData,
  computeMonteCarloChartData,
} from '@/components/dashboard'
import type { DashboardMetrics } from '@/components/dashboard'
import type { DashboardChartData } from '@/components/dashboard'
import {
  WealthProjectionChart,
  EstateTaxAreaChart,
  TaxBracketBarChart,
  MonteCarloFanChart,
} from '@/components/charts'
import { useTheme } from '@/components/layout/ThemeProvider'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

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
  // Dispatch a custom event so the same-tab store subscription re-reads
  window.dispatchEvent(new Event('heritage-calculator-active-change'))
}

// ────────────────────────────────────────────────
// Dashboard Page
// ────────────────────────────────────────────────

export default function DashboardPage() {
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

  // Sync the resolved active ID back to localStorage (external system update).
  // This effect only writes to localStorage — it does NOT call setState.
  useEffect(() => {
    if (activeScenarioId !== rawActiveId) {
      // Write to external system (localStorage) and notify subscribers
      setActiveId(activeScenarioId)
    }
  }, [activeScenarioId, rawActiveId])

  // Derive active scenario and metrics
  const activeScenario: Scenario | null = useMemo(
    () => (activeScenarioId ? scenarios.find((s) => s.id === activeScenarioId) ?? null : null),
    [activeScenarioId, scenarios]
  )

  // Compute full chart data (all years)
  const chartData: DashboardChartData | null = useMemo(
    () => (activeScenario ? computeDashboardChartData(activeScenario) : null),
    [activeScenario]
  )

  // Year slider state
  const startYear = chartData?.startYear ?? new Date().getFullYear()
  const totalProjectionYears = chartData?.giftProjection.length ?? 0
  const maxYear = totalProjectionYears > 0 ? startYear + totalProjectionYears - 1 : startYear
  const [selectedYear, setSelectedYear] = useState<number>(maxYear)

  // Reset selected year when the active scenario changes (maxYear changes)
  useEffect(() => {
    setSelectedYear(maxYear)
  }, [maxYear])

  // Compute the year index (0-based) from the selected calendar year
  const selectedYearIndex = selectedYear - startYear

  // Compute metrics: if slider is at max, use the original full-range metrics;
  // otherwise compute at the selected year
  const metrics: DashboardMetrics | null = useMemo(() => {
    if (!activeScenario || !chartData) return null
    if (selectedYearIndex >= totalProjectionYears - 1) {
      // At the end of projection — use original metrics
      return computeDashboardMetrics(activeScenario)
    }
    return computeDashboardMetricsAtYear(
      activeScenario,
      chartData.giftProjection,
      chartData.noGiftProjection,
      selectedYearIndex
    )
  }, [activeScenario, chartData, selectedYearIndex, totalProjectionYears])

  // Filter chart data up to the selected year
  const filteredChartData = useMemo(() => {
    if (!chartData) return null
    const endIdx = selectedYearIndex + 1 // inclusive slice end
    return {
      ...chartData,
      giftProjection: chartData.giftProjection.slice(0, endIdx),
      noGiftProjection: chartData.noGiftProjection.slice(0, endIdx),
      estateTaxData: chartData.estateTaxData.slice(0, endIdx),
      // taxBracketData is not year-dependent, keep as-is
    }
  }, [chartData, selectedYearIndex])

  // Monte Carlo simulation state — runs asynchronously to show loading spinner
  const [mcPercentiles, setMcPercentiles] = useState<YearPercentiles[] | null>(null)
  const [mcStartYear, setMcStartYear] = useState<number>(new Date().getFullYear())
  const [mcLoading, setMcLoading] = useState(false)

  useEffect(() => {
    if (!activeScenario) {
      setMcPercentiles(null)
      setMcLoading(false)
      return
    }

    setMcLoading(true)
    setMcPercentiles(null)

    // Use setTimeout to let the loading spinner render before blocking computation
    const timer = setTimeout(() => {
      try {
        const mcData = computeMonteCarloChartData(activeScenario)
        setMcPercentiles(mcData.percentiles)
        setMcStartYear(mcData.startYear)
      } catch {
        // If simulation fails, just show empty state
        setMcPercentiles(null)
      } finally {
        setMcLoading(false)
      }
    }, 50)

    return () => clearTimeout(timer)
  }, [activeScenario])

  // Filter Monte Carlo percentiles up to selected year
  const filteredMcPercentiles = useMemo(() => {
    if (!mcPercentiles) return null
    const endIdx = selectedYearIndex + 1
    return mcPercentiles.slice(0, endIdx)
  }, [mcPercentiles, selectedYearIndex])

  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const handleScenarioChange = useCallback((scenarioId: string) => {
    setActiveId(scenarioId)
  }, [])

  const handleYearChange = useCallback((year: number) => {
    setSelectedYear(year)
  }, [])

  // Empty state: no scenarios at all
  if (scenarios.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Your financial overview will appear here.
          </p>
        </div>
        <EmptyDashboard />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Financial overview for{' '}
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

      {/* Year Slider */}
      {chartData && totalProjectionYears > 1 && (
        <Card>
          <CardContent className="pt-6">
            <YearSlider
              minYear={startYear}
              maxYear={maxYear}
              selectedYear={selectedYear}
              onYearChange={handleYearChange}
            />
          </CardContent>
        </Card>
      )}

      {metrics ? (
        <DashboardCards metrics={metrics} />
      ) : (
        <p className="text-muted-foreground">Select a scenario to view metrics.</p>
      )}

      {/* Charts Section */}
      <div className="grid gap-6 grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Wealth Projection</CardTitle>
          </CardHeader>
          <CardContent>
            <WealthProjectionChart
              giftProjection={filteredChartData?.giftProjection ?? null}
              noGiftProjection={filteredChartData?.noGiftProjection ?? null}
              startYear={filteredChartData?.startYear ?? new Date().getFullYear()}
              isDark={isDark}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estate Tax Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <EstateTaxAreaChart
              data={filteredChartData?.estateTaxData ?? null}
              isDark={isDark}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Tax Bracket Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <TaxBracketBarChart
              data={filteredChartData?.taxBracketData ?? null}
              isDark={isDark}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Monte Carlo Simulation</CardTitle>
          </CardHeader>
          <CardContent>
            <MonteCarloFanChart
              percentiles={filteredMcPercentiles}
              startYear={mcStartYear}
              isDark={isDark}
              isLoading={mcLoading}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
