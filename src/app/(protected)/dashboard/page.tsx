'use client'

import { useMemo, useEffect, useCallback, useState } from 'react'
import type { Scenario } from '@/lib/storage/types'
import type { YearPercentiles } from '@/lib/engine/types'
import { runMonteCarloSimulationAsync } from '@/lib/engine/montecarlo-client'
import { runMonteCarloSimulation } from '@/lib/engine/montecarlo'
import {
  ScenarioSelector,
  DashboardCards,
  EmptyDashboard,
  YearSlider,
  computeDashboardMetrics,
  computeDashboardMetricsAtYear,
  computeDashboardChartData,
  buildMonteCarloParams,
  buildMonteCarloChartData,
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
import { useScenarioStore } from '@/hooks/use-scenario-store'

// ────────────────────────────────────────────────
// Dashboard Page
// ────────────────────────────────────────────────

export default function DashboardPage() {
  const { scenarios, activeScenarioId: rawActiveId, setActiveId } = useScenarioStore()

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
  }, [activeScenarioId, rawActiveId, setActiveId])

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

  // Monte Carlo simulation state — runs asynchronously in a Web Worker
  // (falls back to the synchronous engine when Workers are unavailable)
  // so the dashboard UI stays responsive during 1000+ simulation runs.
  const [mcPercentiles, setMcPercentiles] = useState<YearPercentiles[] | null>(null)
  const [mcStartYear, setMcStartYear] = useState<number>(new Date().getFullYear())
  const [mcLoading, setMcLoading] = useState(false)

  useEffect(() => {
    if (!activeScenario) {
      setMcPercentiles(null)
      setMcLoading(false)
      return
    }

    let cancelled = false
    setMcLoading(true)
    setMcPercentiles(null)

    const params = buildMonteCarloParams(activeScenario)

    runMonteCarloSimulationAsync(params)
      .then((result) => {
        if (cancelled) return
        const mcData = buildMonteCarloChartData(activeScenario, result)
        setMcPercentiles(mcData.percentiles)
        setMcStartYear(mcData.startYear)
      })
      .catch((err) => {
        if (cancelled) return
        // Fallback: run the synchronous engine on the main thread so the
        // chart still renders even if the Worker path fails. Log loudly so a
        // real runtime worker failure is not masked by the silent fallback.
        console.warn(
          '[heritage-calculator] Monte Carlo worker run failed; using synchronous fallback.',
          err instanceof Error ? err.message : String(err)
        )
        try {
          const fallbackResult = runMonteCarloSimulation(params)
          const mcData = buildMonteCarloChartData(activeScenario, fallbackResult)
          setMcPercentiles(mcData.percentiles)
          setMcStartYear(mcData.startYear)
        } catch {
          setMcPercentiles(null)
        }
      })
      .finally(() => {
        if (!cancelled) setMcLoading(false)
      })

    return () => {
      cancelled = true
    }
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
  }, [setActiveId])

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
