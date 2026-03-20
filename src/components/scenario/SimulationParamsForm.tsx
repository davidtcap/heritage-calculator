"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface SimulationParams {
  inflationRate: number
  volatility: number
  numSimulations: number
}

export interface SimulationParamsErrors {
  inflationRate?: string
  volatility?: string
  numSimulations?: string
}

export function validateSimulationParams(
  params: SimulationParams
): SimulationParamsErrors {
  const errors: SimulationParamsErrors = {}

  if (params.inflationRate < 0 || params.inflationRate > 20 || isNaN(params.inflationRate)) {
    errors.inflationRate = "Inflation rate must be between 0% and 20%"
  }

  if (params.volatility < 0 || params.volatility > 100 || isNaN(params.volatility)) {
    errors.volatility = "Volatility must be between 0% and 100%"
  }

  if (
    !Number.isInteger(params.numSimulations) ||
    params.numSimulations < 1 ||
    params.numSimulations > 100000
  ) {
    errors.numSimulations =
      "Number of simulations must be a positive integer (1-100,000)"
  }

  return errors
}

interface SimulationParamsFormProps {
  params: SimulationParams
  onChange: (params: SimulationParams) => void
  errors: SimulationParamsErrors
}

export function SimulationParamsForm({
  params,
  onChange,
  errors,
}: SimulationParamsFormProps) {
  const handleNumberChange = (
    field: keyof SimulationParams,
    value: string,
    isInteger = false
  ) => {
    const parsed = isInteger ? parseInt(value, 10) : parseFloat(value)
    const num = isNaN(parsed) ? 0 : parsed
    onChange({ ...params, [field]: num })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Simulation Parameters</CardTitle>
        <CardDescription>
          Configure Monte Carlo simulation settings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Inflation Rate */}
          <div className="space-y-2">
            <Label htmlFor="inflation-rate">Inflation Rate (%)</Label>
            <Input
              id="inflation-rate"
              type="number"
              min={0}
              max={20}
              step={0.1}
              placeholder="e.g. 3"
              value={params.inflationRate ?? ""}
              onChange={(e) =>
                handleNumberChange("inflationRate", e.target.value)
              }
              aria-invalid={!!errors.inflationRate}
              aria-describedby={
                errors.inflationRate ? "inflation-rate-error" : undefined
              }
            />
            {errors.inflationRate && (
              <p id="inflation-rate-error" className="text-sm text-destructive">
                {errors.inflationRate}
              </p>
            )}
          </div>

          {/* Volatility */}
          <div className="space-y-2">
            <Label htmlFor="volatility">Volatility (%)</Label>
            <Input
              id="volatility"
              type="number"
              min={0}
              max={100}
              step={0.5}
              placeholder="e.g. 15"
              value={params.volatility ?? ""}
              onChange={(e) => handleNumberChange("volatility", e.target.value)}
              aria-invalid={!!errors.volatility}
              aria-describedby={
                errors.volatility ? "volatility-error" : undefined
              }
            />
            {errors.volatility && (
              <p id="volatility-error" className="text-sm text-destructive">
                {errors.volatility}
              </p>
            )}
          </div>

          {/* Number of Simulations */}
          <div className="space-y-2">
            <Label htmlFor="num-simulations">Number of Simulations</Label>
            <Input
              id="num-simulations"
              type="number"
              min={1}
              max={100000}
              step={100}
              placeholder="e.g. 1000"
              value={params.numSimulations ?? ""}
              onChange={(e) =>
                handleNumberChange("numSimulations", e.target.value, true)
              }
              aria-invalid={!!errors.numSimulations}
              aria-describedby={
                errors.numSimulations ? "num-simulations-error" : undefined
              }
            />
            {errors.numSimulations && (
              <p id="num-simulations-error" className="text-sm text-destructive">
                {errors.numSimulations}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
