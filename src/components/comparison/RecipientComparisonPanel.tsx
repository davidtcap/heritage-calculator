'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  UserIcon,
  UsersIcon,
  AlertTriangleIcon,
  TrendingUpIcon,
  TrendingDownIcon,
} from 'lucide-react'
import type { RecipientTaxAnalysis } from './comparison-data'
import { RecipientProjectionChart } from './RecipientProjectionChart'

const currencyFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

function formatCurrency(value: number): string {
  return currencyFormat.format(value)
}

interface RecipientComparisonPanelProps {
  analysis: RecipientTaxAnalysis
  startYear: number
  isDark: boolean
}

export function RecipientComparisonPanel({
  analysis,
  startYear,
  isDark,
}: RecipientComparisonPanelProps) {
  const isNetPositive = analysis.netGiftBenefit > 0

  return (
    <Card className="flex flex-col">
      {/* Header: Recipient name and relationship */}
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          {analysis.relationship === 'grandchild' ? (
            <UsersIcon className="size-5 text-muted-foreground" />
          ) : (
            <UserIcon className="size-5 text-muted-foreground" />
          )}
          <div>
            <CardTitle className="text-lg">{analysis.recipientName}</CardTitle>
            <p className="text-xs capitalize text-muted-foreground">
              {analysis.relationship}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        {/* Gift Summary */}
        <div className="space-y-1">
          <h4 className="text-sm font-medium text-muted-foreground">Gift Summary</h4>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-xs text-muted-foreground">Annual Gift</p>
              <p className="text-sm font-semibold">{formatCurrency(analysis.annualGiftAmount)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Cumulative Gifts</p>
              <p className="text-sm font-semibold">
                {formatCurrency(analysis.projectedCumulativeGifts)}
              </p>
            </div>
          </div>
        </div>

        {/* Tax Impact Analysis */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Tax Impact Analysis</h4>

          {/* Carryover vs Step-up Basis */}
          <div className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Carryover Basis CG Tax (Gift)
              </span>
              <span className="text-sm font-medium text-destructive">
                {formatCurrency(analysis.carryoverBasisCGTax)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Step-Up Basis CG Tax (Inheritance)
              </span>
              <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                {formatCurrency(analysis.stepUpBasisCGTax)}
              </span>
            </div>
          </div>

          {/* Estate Tax Saved & Net Benefit */}
          <div className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Estate Tax Saved</span>
              <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                {formatCurrency(analysis.estateTaxSaved)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t pt-2">
              <span className="text-xs font-medium">Net Benefit of Gifting</span>
              <span
                className={`flex items-center gap-1 text-sm font-bold ${
                  isNetPositive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-destructive'
                }`}
              >
                {isNetPositive ? (
                  <TrendingUpIcon className="size-3.5" />
                ) : (
                  <TrendingDownIcon className="size-3.5" />
                )}
                {formatCurrency(analysis.netGiftBenefit)}
              </span>
            </div>
          </div>
        </div>

        {/* GST Tax (grandchild only) */}
        {analysis.isSubjectToGST && (
          <div className="space-y-1">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <AlertTriangleIcon className="size-3.5 text-amber-500" />
              Generation-Skipping Transfer (GST) Tax
            </h4>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950">
              <div className="flex items-center justify-between">
                <span className="text-xs text-amber-700 dark:text-amber-300">
                  GST Tax Burden (40%)
                </span>
                <span className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                  {formatCurrency(analysis.gstTax)}
                </span>
              </div>
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                Additional tax for skipping a generation (grandchild recipient)
              </p>
            </div>
          </div>
        )}

        {/* NIIT Impact (high-income only) */}
        {analysis.hasNIITImpact && (
          <div className="space-y-1">
            <h4 className="text-sm font-medium text-muted-foreground">
              Net Investment Income Tax (NIIT)
            </h4>
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-950">
              <div className="flex items-center justify-between">
                <span className="text-xs text-blue-700 dark:text-blue-300">
                  NIIT Impact (3.8%)
                </span>
                <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                  {formatCurrency(analysis.niitTax)}
                </span>
              </div>
              <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">
                Income above {formatCurrency(analysis.niitThreshold)} threshold
              </p>
            </div>
          </div>
        )}

        {/* Per-recipient Projection Chart */}
        <div className="space-y-1">
          <h4 className="text-sm font-medium text-muted-foreground">Wealth Projection</h4>
          <RecipientProjectionChart
            projection={analysis.projection}
            startYear={startYear}
            isDark={isDark}
            recipientName={analysis.recipientName}
          />
        </div>
      </CardContent>
    </Card>
  )
}
