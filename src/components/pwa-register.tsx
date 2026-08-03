"use client"

import { useEffect } from "react"

const CACHE_PREFIX = "heritage-calculator-"

/** Unregister any installed workers and delete our caches (kill switch). */
async function unregisterAndClear() {
  try {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map((r) => r.unregister()))
    if ("caches" in window) {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX)).map((k) => caches.delete(k))
      )
    }
  } catch {
    // Best-effort cleanup; failures here are non-fatal.
  }
}

/**
 * Registers the service worker in production, versioned by the build id so each
 * deploy invalidates the cache.
 *
 * Kill switch: setting NEXT_PUBLIC_DISABLE_SW=1 (or running outside production)
 * unregisters any installed worker and clears its caches instead of registering,
 * so a bad service worker can be recovered by shipping a build with the flag set.
 */
export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return

    const disabled = process.env.NEXT_PUBLIC_DISABLE_SW === "1"
    const isProduction = process.env.NODE_ENV === "production"

    if (disabled || !isProduction) {
      void unregisterAndClear()
      return
    }

    const buildId = process.env.NEXT_PUBLIC_BUILD_ID || "dev"
    navigator.serviceWorker
      .register(`/sw.js?v=${encodeURIComponent(buildId)}`)
      .catch(() => {
        // Registration failure is non-fatal; the app works without offline support.
      })
  }, [])

  return null
}
