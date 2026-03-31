"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export interface DonorProfile {
  age: number
  netWorth: number
  costBasis: number
  portfolioAllocation: { stocks: number; bonds: number; cash: number }
  expectedReturn: number
  filingStatus: "single" | "married"
}

export interface DonorProfileErrors {
  age?: string
  netWorth?: string
  costBasis?: string
  portfolioAllocation?: string
  expectedReturn?: string
  filingStatus?: string
}

export function validateDonorProfile(donor: DonorProfile): DonorProfileErrors {
  const errors: DonorProfileErrors = {}

  if (!Number.isInteger(donor.age) || donor.age < 1 || donor.age > 120) {
    errors.age = "Age must be a positive integer between 1 and 120"
  }

  if (donor.netWorth < 0 || isNaN(donor.netWorth)) {
    errors.netWorth = "Net worth must be a non-negative number"
  }

  if (donor.costBasis < 0 || isNaN(donor.costBasis)) {
    errors.costBasis = "Cost basis must be a non-negative number"
  } else if (donor.costBasis > donor.netWorth) {
    errors.costBasis = "Cost basis cannot exceed net worth"
  }

  const { stocks, bonds, cash } = donor.portfolioAllocation
  const sum = stocks + bonds + cash
  if (Math.abs(sum - 100) > 0.01) {
    errors.portfolioAllocation = `Portfolio allocation must sum to 100% (currently ${sum.toFixed(1)}%)`
  }
  if (stocks < 0 || bonds < 0 || cash < 0) {
    errors.portfolioAllocation = "Portfolio percentages must be non-negative"
  }

  if (donor.expectedReturn < 1 || donor.expectedReturn > 20 || isNaN(donor.expectedReturn)) {
    errors.expectedReturn = "Expected return must be between 1% and 20%"
  }

  return errors
}

interface DonorProfileFormProps {
  donor: DonorProfile
  onChange: (donor: DonorProfile) => void
  errors: DonorProfileErrors
}

export function DonorProfileForm({ donor, onChange, errors }: DonorProfileFormProps) {
  const handleNumberChange = (
    field: keyof DonorProfile,
    value: string,
    isInteger = false
  ) => {
    const parsed = isInteger ? parseInt(value, 10) : parseFloat(value)
    const num = isNaN(parsed) ? 0 : parsed
    onChange({ ...donor, [field]: num })
  }

  const handleAllocationChange = (
    field: keyof DonorProfile["portfolioAllocation"],
    value: string
  ) => {
    const parsed = parseFloat(value)
    const num = isNaN(parsed) ? 0 : parsed
    onChange({
      ...donor,
      portfolioAllocation: {
        ...donor.portfolioAllocation,
        [field]: num,
      },
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Donor Profile</CardTitle>
        <CardDescription>
          Enter the donor&apos;s financial information and filing status.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Age */}
          <div className="space-y-2">
            <Label htmlFor="donor-age">Age</Label>
            <Input
              id="donor-age"
              type="number"
              min={1}
              max={120}
              step={1}
              placeholder="e.g. 55"
              value={donor.age ?? ""}
              onChange={(e) => handleNumberChange("age", e.target.value, true)}
              aria-invalid={!!errors.age}
              aria-describedby={errors.age ? "donor-age-error" : undefined}
            />
            {errors.age && (
              <p id="donor-age-error" className="text-sm text-destructive">
                {errors.age}
              </p>
            )}
          </div>

          {/* Filing Status */}
          <div className="space-y-2">
            <Label htmlFor="donor-filing-status">Filing Status</Label>
            <Select
              value={donor.filingStatus}
              onValueChange={(val: string | null) => {
                if (val) {
                  onChange({
                    ...donor,
                    filingStatus: val as "single" | "married",
                  })
                }
              }}
              items={[
                { value: "single", label: "Single" },
                { value: "married", label: "Married" },
              ]}
            >
              <SelectTrigger id="donor-filing-status" className="w-full">
                <SelectValue placeholder="Select filing status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="single">Single</SelectItem>
                <SelectItem value="married">Married</SelectItem>
              </SelectContent>
            </Select>
            {errors.filingStatus && (
              <p className="text-sm text-destructive">{errors.filingStatus}</p>
            )}
          </div>

          {/* Net Worth */}
          <div className="space-y-2">
            <Label htmlFor="donor-net-worth">Net Worth ($)</Label>
            <Input
              id="donor-net-worth"
              type="number"
              min={0}
              step={1000}
              placeholder="e.g. 10000000"
              value={donor.netWorth ?? ""}
              onChange={(e) => handleNumberChange("netWorth", e.target.value)}
              aria-invalid={!!errors.netWorth}
              aria-describedby={errors.netWorth ? "donor-net-worth-error" : undefined}
            />
            {errors.netWorth && (
              <p id="donor-net-worth-error" className="text-sm text-destructive">
                {errors.netWorth}
              </p>
            )}
          </div>

          {/* Cost Basis */}
          <div className="space-y-2">
            <Label htmlFor="donor-cost-basis">Cost Basis / Unrealized Gains ($)</Label>
            <Input
              id="donor-cost-basis"
              type="number"
              min={0}
              step={1000}
              placeholder="e.g. 2000000"
              value={donor.costBasis ?? ""}
              onChange={(e) => handleNumberChange("costBasis", e.target.value)}
              aria-invalid={!!errors.costBasis}
              aria-describedby={errors.costBasis ? "donor-cost-basis-error" : undefined}
            />
            {errors.costBasis && (
              <p id="donor-cost-basis-error" className="text-sm text-destructive">
                {errors.costBasis}
              </p>
            )}
          </div>

          {/* Expected Return */}
          <div className="space-y-2">
            <Label htmlFor="donor-expected-return">Expected Annual Return (%)</Label>
            <Input
              id="donor-expected-return"
              type="number"
              min={1}
              max={20}
              step={0.1}
              placeholder="e.g. 7"
              value={donor.expectedReturn ?? ""}
              onChange={(e) => handleNumberChange("expectedReturn", e.target.value)}
              aria-invalid={!!errors.expectedReturn}
              aria-describedby={errors.expectedReturn ? "donor-expected-return-error" : undefined}
            />
            {errors.expectedReturn && (
              <p id="donor-expected-return-error" className="text-sm text-destructive">
                {errors.expectedReturn}
              </p>
            )}
          </div>
        </div>

        {/* Portfolio Allocation */}
        <div className="mt-6">
          <Label className="mb-3 block text-base font-medium">Portfolio Allocation</Label>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="allocation-stocks" className="text-sm font-normal text-muted-foreground">
                Stocks (%)
              </Label>
              <Input
                id="allocation-stocks"
                type="number"
                min={0}
                max={100}
                step={1}
                placeholder="e.g. 60"
                value={donor.portfolioAllocation.stocks ?? ""}
                onChange={(e) => handleAllocationChange("stocks", e.target.value)}
                aria-invalid={!!errors.portfolioAllocation}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="allocation-bonds" className="text-sm font-normal text-muted-foreground">
                Bonds (%)
              </Label>
              <Input
                id="allocation-bonds"
                type="number"
                min={0}
                max={100}
                step={1}
                placeholder="e.g. 30"
                value={donor.portfolioAllocation.bonds ?? ""}
                onChange={(e) => handleAllocationChange("bonds", e.target.value)}
                aria-invalid={!!errors.portfolioAllocation}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="allocation-cash" className="text-sm font-normal text-muted-foreground">
                Cash (%)
              </Label>
              <Input
                id="allocation-cash"
                type="number"
                min={0}
                max={100}
                step={1}
                placeholder="e.g. 10"
                value={donor.portfolioAllocation.cash ?? ""}
                onChange={(e) => handleAllocationChange("cash", e.target.value)}
                aria-invalid={!!errors.portfolioAllocation}
              />
            </div>
          </div>
          {errors.portfolioAllocation && (
            <p className="mt-2 text-sm text-destructive" role="alert">
              {errors.portfolioAllocation}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
