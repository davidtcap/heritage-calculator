"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { AlertTriangleIcon } from "lucide-react"
import type { Recipient } from "@/lib/storage/types"

export interface GiftingStrategy {
  annualExclusion: number
  lifetimeExemption: number
  startYear: number
  endYear: number
}

export interface GiftingStrategyErrors {
  annualExclusion?: string
  lifetimeExemption?: string
  startYear?: string
  endYear?: string
}

export function validateGiftingStrategy(
  strategy: GiftingStrategy
): GiftingStrategyErrors {
  const errors: GiftingStrategyErrors = {}

  if (strategy.annualExclusion < 0 || isNaN(strategy.annualExclusion)) {
    errors.annualExclusion = "Annual exclusion must be a non-negative number"
  }

  if (strategy.lifetimeExemption < 0 || isNaN(strategy.lifetimeExemption)) {
    errors.lifetimeExemption = "Lifetime exemption must be a non-negative number"
  }

  if (
    !Number.isInteger(strategy.startYear) ||
    strategy.startYear < 2000 ||
    strategy.startYear > 2100
  ) {
    errors.startYear = "Start year must be a valid year (2000-2100)"
  }

  if (
    !Number.isInteger(strategy.endYear) ||
    strategy.endYear < 2000 ||
    strategy.endYear > 2100
  ) {
    errors.endYear = "End year must be a valid year (2000-2100)"
  } else if (strategy.endYear < strategy.startYear) {
    errors.endYear = "End year must be greater than or equal to start year"
  }

  return errors
}

interface GiftingStrategyFormProps {
  strategy: GiftingStrategy
  onChange: (strategy: GiftingStrategy) => void
  errors: GiftingStrategyErrors
  recipients: Recipient[]
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function GiftingStrategyForm({
  strategy,
  onChange,
  errors,
  recipients,
}: GiftingStrategyFormProps) {
  const handleNumberChange = (
    field: keyof GiftingStrategy,
    value: string,
    isInteger = false
  ) => {
    const parsed = isInteger ? parseInt(value, 10) : parseFloat(value)
    const num = isNaN(parsed) ? 0 : parsed
    onChange({ ...strategy, [field]: num })
  }

  const recipientsExceedingExclusion = recipients.filter(
    (r) => r.annualGiftAmount > strategy.annualExclusion
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gifting Strategy</CardTitle>
        <CardDescription>
          Configure tax exclusion limits and gifting timeline.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {recipientsExceedingExclusion.length > 0 && (
          <Alert variant="destructive" role="alert">
            <AlertTriangleIcon className="size-4" />
            <AlertTitle>Gift Amount Exceeds Annual Exclusion</AlertTitle>
            <AlertDescription>
              {recipientsExceedingExclusion.map((r) => (
                <span key={r.id} className="block">
                  {r.name}&apos;s gift of{" "}
                  {currencyFormatter.format(r.annualGiftAmount)} exceeds the
                  annual exclusion of{" "}
                  {currencyFormatter.format(strategy.annualExclusion)}. The
                  excess ({currencyFormatter.format(r.annualGiftAmount - strategy.annualExclusion)})
                  counts against the lifetime exemption.
                </span>
              ))}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Annual Exclusion */}
          <div className="space-y-2">
            <Label htmlFor="annual-exclusion">Annual Exclusion ($)</Label>
            <Input
              id="annual-exclusion"
              type="number"
              min={0}
              step={1000}
              placeholder="e.g. 19000"
              value={strategy.annualExclusion || ""}
              onChange={(e) =>
                handleNumberChange("annualExclusion", e.target.value)
              }
              aria-invalid={!!errors.annualExclusion}
              aria-describedby={
                errors.annualExclusion ? "annual-exclusion-error" : undefined
              }
            />
            {errors.annualExclusion && (
              <p id="annual-exclusion-error" className="text-sm text-destructive">
                {errors.annualExclusion}
              </p>
            )}
          </div>

          {/* Lifetime Exemption */}
          <div className="space-y-2">
            <Label htmlFor="lifetime-exemption">Lifetime Exemption ($)</Label>
            <Input
              id="lifetime-exemption"
              type="number"
              min={0}
              step={100000}
              placeholder="e.g. 13990000"
              value={strategy.lifetimeExemption || ""}
              onChange={(e) =>
                handleNumberChange("lifetimeExemption", e.target.value)
              }
              aria-invalid={!!errors.lifetimeExemption}
              aria-describedby={
                errors.lifetimeExemption
                  ? "lifetime-exemption-error"
                  : undefined
              }
            />
            {errors.lifetimeExemption && (
              <p
                id="lifetime-exemption-error"
                className="text-sm text-destructive"
              >
                {errors.lifetimeExemption}
              </p>
            )}
          </div>

          {/* Start Year */}
          <div className="space-y-2">
            <Label htmlFor="gift-start-year">Gift Start Year</Label>
            <Input
              id="gift-start-year"
              type="number"
              min={2000}
              max={2100}
              step={1}
              placeholder="e.g. 2025"
              value={strategy.startYear || ""}
              onChange={(e) =>
                handleNumberChange("startYear", e.target.value, true)
              }
              aria-invalid={!!errors.startYear}
              aria-describedby={
                errors.startYear ? "gift-start-year-error" : undefined
              }
            />
            {errors.startYear && (
              <p id="gift-start-year-error" className="text-sm text-destructive">
                {errors.startYear}
              </p>
            )}
          </div>

          {/* End Year */}
          <div className="space-y-2">
            <Label htmlFor="gift-end-year">Gift End Year</Label>
            <Input
              id="gift-end-year"
              type="number"
              min={2000}
              max={2100}
              step={1}
              placeholder="e.g. 2045"
              value={strategy.endYear || ""}
              onChange={(e) =>
                handleNumberChange("endYear", e.target.value, true)
              }
              aria-invalid={!!errors.endYear}
              aria-describedby={
                errors.endYear ? "gift-end-year-error" : undefined
              }
            />
            {errors.endYear && (
              <p id="gift-end-year-error" className="text-sm text-destructive">
                {errors.endYear}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
