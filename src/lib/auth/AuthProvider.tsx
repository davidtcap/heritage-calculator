"use client"

import * as React from "react"
import type { Session } from "./types"
import { getSession, logout as logoutFn } from "./auth"

interface AuthContextValue {
  session: Session | null
  isLoading: boolean
  isLoggingOut: boolean
  refreshSession: () => void
  logout: () => void
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isLoggingOut, setIsLoggingOut] = React.useState(false)

  const refreshSession = React.useCallback(() => {
    const s = getSession()
    setSession(s)
    setIsLoading(false)
  }, [])

  React.useEffect(() => {
    refreshSession()
  }, [refreshSession])

  const logout = React.useCallback(() => {
    setIsLoggingOut(true)
    logoutFn()
    setSession(null)
  }, [])

  const value = React.useMemo<AuthContextValue>(
    () => ({ session, isLoading, isLoggingOut, refreshSession, logout }),
    [session, isLoading, isLoggingOut, refreshSession, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
