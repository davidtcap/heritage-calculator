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

/** True once we've warned about a failed worker construction (warn once). */
let warnedConstructionFailure = false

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

/** Reject and clear every pending request with the given error. */
function rejectAllPending(error: Error): void {
  for (const [id, handler] of pending) {
    clearTimeout(handler.timer)
    pending.delete(id)
    handler.reject(error)
  }
}

/**
 * Lazily create and wire up the module-level Worker.
 *
 * Returns null in two distinct cases:
 *   1. No `Worker` global (SSR / jsdom) — expected, silent.
 *   2. `Worker` exists but construction throws (e.g. a browser without
 *      module-worker support, or a bundling/deploy issue) — unexpected,
 *      so we warn loudly (once) before falling back.
 */
function getWorker(): Worker | null {
  if (worker) return worker
  if (typeof Worker === 'undefined') return null

  let created: Worker
  try {
    created = new Worker(
      new URL('./montecarlo.worker.ts', import.meta.url),
      { type: 'module' }
    )
  } catch (err) {
    if (!warnedConstructionFailure) {
      warnedConstructionFailure = true
      console.warn(
        '[heritage-calculator] Monte Carlo Web Worker unavailable; ' +
          'falling back to synchronous simulation on the main thread. ' +
          'The UI may briefly freeze during large simulations.',
        err instanceof Error ? err.message : String(err)
      )
    }
    return null
  }

  created.onmessage = (event: MessageEvent<MonteCarloWorkerResponse>) => {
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

  created.onerror = (event) => {
    // The worker crashed and is in an unknown state. Reject in-flight work
    // and discard the singleton so the next call recreates a fresh worker
    // instead of reusing a dead one.
    const message =
      (event as ErrorEvent).message || 'Monte Carlo worker crashed'
    console.warn(`[heritage-calculator] ${message}; recreating worker on next run.`)
    rejectAllPending(new Error(message))
    try {
      created.terminate()
    } catch {
      // ignore
    }
    if (worker === created) worker = null
  }

  worker = created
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
  rejectAllPending(new Error('Monte Carlo worker terminated'))
}
