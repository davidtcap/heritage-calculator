/**
 * Web Worker for the Monte Carlo simulation.
 *
 * Runs `runMonteCarloSimulation` off the main thread so the dashboard UI
 * stays responsive during 1000+ simulation runs.
 *
 * Message protocol:
 *   Inbound:  { id: number, params: MonteCarloParams }
 *   Outbound: { id: number, result: MonteCarloResult }
 *             | { id: number, error: string }
 */

import { runMonteCarloSimulation } from './montecarlo'
import type { MonteCarloParams, MonteCarloResult } from './types'

export type MonteCarloWorkerRequest = {
  id: number
  params: MonteCarloParams
}

export type MonteCarloWorkerResponse =
  | { id: number; result: MonteCarloResult }
  | { id: number; error: string }

self.onmessage = (event: MessageEvent<MonteCarloWorkerRequest>) => {
  const { id, params } = event.data
  try {
    const result = runMonteCarloSimulation(params)
    const response: MonteCarloWorkerResponse = { id, result }
    self.postMessage(response)
  } catch (err) {
    const response: MonteCarloWorkerResponse = {
      id,
      error: err instanceof Error ? err.message : String(err),
    }
    self.postMessage(response)
  }
}
