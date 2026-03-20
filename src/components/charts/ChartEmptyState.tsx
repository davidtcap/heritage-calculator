'use client'

import { Card, CardContent } from '@/components/ui/card'
import { BarChart3Icon } from 'lucide-react'

interface ChartEmptyStateProps {
  message?: string
}

export function ChartEmptyState({
  message = 'Configure your scenario to see projections',
}: ChartEmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <BarChart3Icon className="mb-3 size-10 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  )
}
