/**
 * Async client wrapper for the Monte Carlo simulation.
 *
 * Spins up a module Web Worker (`montecarlo.worker.ts`) to run the
 * computation off the main thread. Correlates requests by id and
 * rejects on error or timeout.
 *
 * In non-browser environments (e.g. jsdom tests where `Worker` is
 * undefined), falls back to the synchronous engine so callers do not
 * need to mock the Worker.
 */

import { runMonteCarloSimulation } from './montecarlo'
import type {
  MonteCarloParams,
  MonteCarloResult,
} from './types'
import type { MonteCarloWorkerResponse } from './montecarlo.worker'

/** Default timeout for a single simulation run (ms). */
const DEFAULT_TIMEOUT_MS = 30_000

/** Module-level Worker singleton (created lazily in browser environments). */
let worker: Worker | null = null

/** Monotonic request id counter. */
let nextId = 0

/** Pending request handlers keyed by id. */
const pending = new Map<
  number,
  {
    resolve: (result: MonteCarloResult) => void
    reject: (error: Error) => void
    timer: ReturnType<typeof setTimeout>
  }
>()

/**
 * Lazily create and wire up the module-level Worker.
 * Returns null if Workers are unavailable.
 */
function getWorker(): Worker | null {
  if (worker) return worker
  if (typeof Worker === 'undefined') return null

  worker = new Worker(
    new URL('./montecarlo.worker.ts', import.meta.url),
    { type: 'module' }
  )

  worker.onmessage = (event: MessageEvent<MonteCarloWorkerResponse>) => {
    const { id } = event.data
    const handler = pending.get(id)
    if (!handler) return

    clearTimeout(handler.timer)
    pending.delete(id)

    if ('error' in event.data) {
      handler.reject(new Error(event.data.error))
    } else {
      handler.resolve(event.data.result)
    }
  }

  worker.onerror = (event) => {
    // Reject all pending requests — the worker is in an unknown state
    for (const [id, handler] of pending) {
      clearTimeout(handler.timer)
      pending.delete(id)
      handler.reject(
        new Error(event.message || 'Monte Carlo worker error')
      )
    }
  }

  return worker
}

/**
 * Run the Monte Carlo simulation asynchronously in a Web Worker.
 *
 * Falls back to the synchronous engine when Workers are unavailable
 * (e.g. jsdom), so tests work without mocking.
 *
 * @param params Simulation parameters
 * @param timeoutMs Optional timeout in milliseconds
 * @returns Promise resolving to the simulation result
 */
export function runMonteCarloSimulationAsync(
  params: MonteCarloParams,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<MonteCarloResult> {
  const activeWorker = getWorker()

  // Fallback: no Worker available → run synchronously
  if (!activeWorker) {
    try {
      return Promise.resolve(runMonteCarloSimulation(params))
    } catch (err) {
      return Promise.reject(
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }

  return new Promise<MonteCarloResult>((resolve, reject) => {
    const id = nextId++

    const timer = setTimeout(() => {
      pending.delete(id)
      reject(new Error(`Monte Carlo simulation timed out after ${timeoutMs}ms`))
    }, timeoutMs)

    pending.set(id, { resolve, reject, timer })

    activeWorker.postMessage({ id, params })
  })
}

/**
 * Terminate the module-level Worker (if any) and clear pending requests.
 * Primarily useful for tests and explicit teardown.
 */
export function terminateMonteCarloWorker(): void {
  if (worker) {
    worker.terminate()
    worker = null
  }
  for (const [, handler] of pending) {
    clearTimeout(handler.timer)
    handler.reject(new Error('Monte Carlo worker terminated'))
  }
  pending.clear()
}
