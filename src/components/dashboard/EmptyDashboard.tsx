'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { PlusCircleIcon } from 'lucide-react'

export function EmptyDashboard() {
  return (
    <Card className="mx-auto max-w-lg">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <PlusCircleIcon className="mb-4 size-12 text-muted-foreground" />
        <h3 className="text-lg font-semibold">No Scenarios Yet</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          Create your first scenario to see estate planning metrics, tax projections,
          and gifting strategies on your dashboard.
        </p>
        <Link
          href="/scenario-builder"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
        >
          Create a Scenario
        </Link>
      </CardContent>
    </Card>
  )
}
