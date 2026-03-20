'use client'

import { useSyncExternalStore, useCallback } from 'react'
import { LocalStorageAdapter } from '@/lib/storage'
import type { Scenario } from '@/lib/storage/types'

const storage = new LocalStorageAdapter()

// ────────────────────────────────────────────────
// External store for scenarios list
// ────────────────────────────────────────────────

let scenariosCache: Scenario[] | null = null

function getSnapshotScenarios(): Scenario[] {
  if (scenariosCache === null) {
    scenariosCache = storage.getScenarios()
  }
  return scenariosCache
}

function getServerSnapshotScenarios(): Scenario[] {
  return []
}

function subscribeScenarios(callback: () => void): () => void {
  // Invalidate the cache on every (re-)subscribe so that a fresh mount
  // always reads the latest data from localStorage.  This fixes the bug
  // where navigating away (unmount) and back (remount) showed stale data
  // because the cache still held the old snapshot.
  scenariosCache = null

  const invalidateAndNotify = () => {
    scenariosCache = null
    callback()
  }
  const handleStorage = (e: StorageEvent) => {
    if (e.key?.startsWith('heritage-calculator-scenarios')) {
      invalidateAndNotify()
    }
  }
  window.addEventListener('storage', handleStorage)
  window.addEventListener('heritage-calculator-data-change', invalidateAndNotify)
  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('heritage-calculator-data-change', invalidateAndNotify)
  }
}

// ────────────────────────────────────────────────
// External store for active scenario ID
// ────────────────────────────────────────────────

let activeIdCache: string | null | undefined = undefined

function getSnapshotActiveId(): string | null {
  if (activeIdCache === undefined) {
    activeIdCache = storage.getActiveScenarioId()
  }
  return activeIdCache
}

function getServerSnapshotActiveId(): string | null {
  return null
}

function subscribeActiveId(callback: () => void): () => void {
  // Invalidate cache on every (re-)subscribe so remount reads fresh data
  activeIdCache = undefined

  const invalidateAndNotify = () => {
    activeIdCache = undefined
    callback()
  }
  const handleStorage = (e: StorageEvent) => {
    if (e.key?.startsWith('heritage-calculator-active-scenario')) {
      invalidateAndNotify()
    }
  }
  window.addEventListener('storage', handleStorage)
  window.addEventListener('heritage-calculator-active-change', invalidateAndNotify)
  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('heritage-calculator-active-change', invalidateAndNotify)
  }
}

// ────────────────────────────────────────────────
// Public API
// ────────────────────────────────────────────────

/** Imperatively set active ID in localStorage and invalidate the cache. */
export function setActiveScenarioId(id: string | null): void {
  storage.setActiveScenarioId(id)
  activeIdCache = undefined
  // Dispatch a custom event so the same-tab store subscription re-reads
  window.dispatchEvent(new Event('heritage-calculator-active-change'))
}

/**
 * Shared external store hook for scenario data.
 *
 * Uses `useSyncExternalStore` to subscribe to localStorage changes.
 * Caches are invalidated on every subscribe (mount), ensuring that
 * navigating between pages via client-side routing always shows fresh data.
 */
export function useScenarioStore() {
  const scenarios = useSyncExternalStore(
    subscribeScenarios,
    getSnapshotScenarios,
    getServerSnapshotScenarios,
  )

  const rawActiveId = useSyncExternalStore(
    subscribeActiveId,
    getSnapshotActiveId,
    getServerSnapshotActiveId,
  )

  const setActiveId = useCallback((id: string | null) => {
    setActiveScenarioId(id)
  }, [])

  return { scenarios, activeScenarioId: rawActiveId, setActiveId }
}
