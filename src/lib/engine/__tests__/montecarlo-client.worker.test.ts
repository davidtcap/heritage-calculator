/**
 * Tests for the Web Worker code path of the Monte Carlo client.
 *
 * jsdom has no `Worker` global, so we inject a fake one to exercise the real
 * client logic: id correlation, error handling, timeout, and recreation of
 * the singleton after a crash. This is the path the jsdom fallback test cannot
 * reach.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  runMonteCarloSimulationAsync,
  terminateMonteCarloWorker,
} from '../montecarlo-client'
import type { MonteCarloParams, MonteCarloResult } from '../types'

type PostedMessage = { id: number; params: MonteCarloParams }

class FakeWorker {
  static instances: FakeWorker[] = []
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: Partial<ErrorEvent>) => void) | null = null
  posted: PostedMessage[] = []
  terminated = false

  constructor() {
    FakeWorker.instances.push(this)
  }

  postMessage(message: PostedMessage) {
    this.posted.push(message)
  }

  terminate() {
    this.terminated = true
  }

  /** Simulate the worker replying successfully to a posted request. */
  respond(id: number, result: MonteCarloResult) {
    this.onmessage?.({ data: { id, result } } as MessageEvent)
  }

  /** Simulate the worker replying with an error for a request. */
  respondError(id: number, error: string) {
    this.onmessage?.({ data: { id, error } } as MessageEvent)
  }

  /** Simulate the worker crashing. */
  crash(message: string) {
    this.onerror?.({ message } as Partial<ErrorEvent>)
  }
}

function params(overrides?: Partial<MonteCarloParams>): MonteCarloParams {
  return {
    initialPortfolioValue: 1_000_000,
    allocation: { stocks: 0.6, bonds: 0.3, cash: 0.1 },
    expectedReturns: { stocks: 0.1, bonds: 0.04, cash: 0.02 },
    volatility: { stocks: 0.15, bonds: 0.05, cash: 0.01 },
    inflationRate: 0.03,
    annualGiftAmount: 0,
    years: 5,
    numSimulations: 10,
    seed: 1,
    ...overrides,
  }
}

function fakeResult(): MonteCarloResult {
  return {
    percentiles: [
      { year: 0, p10: 1, p25: 1, p50: 1, p75: 1, p90: 1, mean: 1 },
    ],
    metadata: { numSimulations: 10, years: 5, elapsedMs: 1 },
  }
}

describe('runMonteCarloSimulationAsync (Worker path)', () => {
  beforeEach(() => {
    FakeWorker.instances = []
    ;(globalThis as { Worker?: unknown }).Worker =
      FakeWorker as unknown as typeof Worker
  })

  afterEach(() => {
    terminateMonteCarloWorker()
    delete (globalThis as { Worker?: unknown }).Worker
    vi.useRealTimers()
  })

  it('posts params to the worker and resolves the correlated response', async () => {
    const promise = runMonteCarloSimulationAsync(params())

    expect(FakeWorker.instances).toHaveLength(1)
    const w = FakeWorker.instances[0]
    expect(w.posted).toHaveLength(1)

    const { id } = w.posted[0]
    const result = fakeResult()
    w.respond(id, result)

    await expect(promise).resolves.toBe(result)
  })

  it('reuses a single worker across calls and correlates by id', async () => {
    const p1 = runMonteCarloSimulationAsync(params())
    const p2 = runMonteCarloSimulationAsync(params({ years: 10 }))

    expect(FakeWorker.instances).toHaveLength(1)
    const w = FakeWorker.instances[0]
    expect(w.posted).toHaveLength(2)

    const [first, second] = w.posted
    const r2 = fakeResult()
    // Respond out of order to prove id correlation
    w.respond(second.id, r2)
    w.respond(first.id, fakeResult())

    await expect(p2).resolves.toBe(r2)
    await expect(p1).resolves.toBeDefined()
  })

  it('rejects when the worker reports an error for the request', async () => {
    const promise = runMonteCarloSimulationAsync(params())
    const w = FakeWorker.instances[0]
    w.respondError(w.posted[0].id, 'bad allocation')
    await expect(promise).rejects.toThrow('bad allocation')
  })

  it('rejects in-flight work and recreates the worker after a crash', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const promise = runMonteCarloSimulationAsync(params())
    const firstWorker = FakeWorker.instances[0]

    firstWorker.crash('boom')
    await expect(promise).rejects.toThrow('boom')
    expect(firstWorker.terminated).toBe(true)

    // Next call must construct a brand-new worker, not reuse the dead one
    const promise2 = runMonteCarloSimulationAsync(params())
    expect(FakeWorker.instances).toHaveLength(2)
    const secondWorker = FakeWorker.instances[1]
    secondWorker.respond(secondWorker.posted[0].id, fakeResult())
    await expect(promise2).resolves.toBeDefined()

    warn.mockRestore()
  })

  it('rejects with a timeout when the worker never responds', async () => {
    vi.useFakeTimers()
    const promise = runMonteCarloSimulationAsync(params(), 1000)
    const rejection = expect(promise).rejects.toThrow(/timed out/i)
    vi.advanceTimersByTime(1001)
    await rejection
  })
})
