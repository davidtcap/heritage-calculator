'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { DashboardMetrics } from './dashboard-metrics'
import {
  DollarSignIcon,
  TrendingDownIcon,
  PiggyBankIcon,
  GiftIcon,
  ShieldIcon,
  ShieldCheckIcon,
} from 'lucide-react'

const currencyFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

function formatCurrency(value: number): string {
  return currencyFormat.format(value)
}

interface DashboardCardsProps {
  metrics: DashboardMetrics
}

interface MetricCardProps {
  title: string
  value: string
  icon: React.ReactNode
  description?: string
}

function MetricCard({ title, value, icon, description }: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  )
}

export function DashboardCards({ metrics }: DashboardCardsProps) {
  return (
    <div className="space-y-6">
      {/* Four primary metric cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Current Estate Value"
          value={formatCurrency(metrics.currentEstateValue)}
          icon={<DollarSignIcon className="size-4" />}
          description="Donor's current net worth"
        />
        <MetricCard
          title="Projected Estate Tax"
          value={formatCurrency(metrics.projectedEstateTax)}
          icon={<TrendingDownIcon className="size-4" />}
          description="Using graduated federal rates"
        />
        <MetricCard
          title="Tax Savings from Gifting"
          value={formatCurrency(metrics.taxSavingsFromGifting)}
          icon={<PiggyBankIcon className="size-4" />}
          description="Net of carryover basis CG cost"
        />
        <MetricCard
          title="Optimal Annual Gift Amount"
          value={formatCurrency(metrics.optimalAnnualGiftAmount)}
          icon={<GiftIcon className="size-4" />}
          description="Annual exclusion × recipients"
        />
      </div>

      {/* Exemption info row */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        <Card size="sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-sm font-medium">Lifetime Exemption Used</CardTitle>
            <div className="text-muted-foreground">
              <ShieldIcon className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-semibold">
              {formatCurrency(metrics.lifetimeExemptionUsed)}
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-sm font-medium">Remaining Exemption</CardTitle>
            <div className="text-muted-foreground">
              <ShieldCheckIcon className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-semibold">
              {formatCurrency(metrics.remainingExemption)}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
