'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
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
        <Button className="mt-6" render={<Link href="/scenario-builder" />}>
          Create a Scenario
        </Button>
      </CardContent>
    </Card>
  )
}
