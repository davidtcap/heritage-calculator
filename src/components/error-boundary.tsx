"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AlertTriangleIcon } from "lucide-react"

interface ErrorBoundaryProps {
  children: React.ReactNode
  /** Optional label identifying the section that failed (e.g. "chart"). */
  section?: string
  /** Optional custom fallback. Receives the reset handler. */
  fallback?: (reset: () => void) => React.ReactNode
  /** Optional error reporter (e.g. future telemetry). */
  onError?: (error: Error, info: React.ErrorInfo) => void
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Reusable error boundary for isolating failures to a section of the UI
 * (e.g. a single chart) instead of crashing the whole page.
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.props.onError?.(error, info)
  }

  private reset = () => {
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (error === null) return this.props.children

    if (this.props.fallback) return this.props.fallback(this.reset)

    const section = this.props.section ?? "section"
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <AlertTriangleIcon className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">Something went wrong in this {section}.</p>
          <p className="max-w-sm text-xs text-muted-foreground">
            Your data is safe. Try again, or reload the page if the problem persists.
          </p>
          <Button variant="outline" size="sm" onClick={this.reset}>
            Try again
          </Button>
        </CardContent>
      </Card>
    )
  }
}
