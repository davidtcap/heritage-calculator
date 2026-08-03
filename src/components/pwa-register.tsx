"use client"

import { useEffect } from "react"

/**
 * Registers the service worker in production only.
 * Skipped in development to avoid stale-cache confusion while iterating.
 */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return
    if (!("serviceWorker" in navigator)) return

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Registration failure is non-fatal; the app works fine without offline support
    })
  }, [])

  return null
}
