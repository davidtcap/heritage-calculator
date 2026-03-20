"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth"

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const { session, isLoading, isLoggingOut } = useAuth()
  const router = useRouter()

  React.useEffect(() => {
    if (!isLoading && !session && !isLoggingOut) {
      router.replace("/login")
    }
  }, [session, isLoading, isLoggingOut, router])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-muted-foreground">Loading…</div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return <>{children}</>
}
