"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AlertTriangleIcon } from "lucide-react"

export default function ProtectedError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Route error:", error.message)
  }, [error])

  return (
    <div className="flex flex-1 items-center justify-center py-16">
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
          <AlertTriangleIcon className="size-12 text-muted-foreground" />
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            This page hit an unexpected error. Your scenarios are stored locally
            and have not been lost.
          </p>
          <div className="flex gap-2">
            <Button onClick={reset}>Try again</Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Reload page
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
