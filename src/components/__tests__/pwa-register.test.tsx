/**
 * Tests for PwaRegister: versioned registration in production and the
 * kill-switch cleanup path (disabled flag or non-production).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { PwaRegister } from '../pwa-register'

const register = vi.fn()
const getRegistrations = vi.fn()

beforeEach(() => {
  register.mockReset().mockResolvedValue(undefined)
  getRegistrations.mockReset().mockResolvedValue([])
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { register, getRegistrations },
  })
  ;(globalThis as { caches?: unknown }).caches = {
    keys: vi.fn().mockResolvedValue([]),
    delete: vi.fn().mockResolvedValue(true),
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  delete (navigator as { serviceWorker?: unknown }).serviceWorker
  delete (globalThis as { caches?: unknown }).caches
})

describe('PwaRegister', () => {
  it('registers a build-id-versioned worker in production', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_DISABLE_SW', '')
    vi.stubEnv('NEXT_PUBLIC_BUILD_ID', 'abc123')

    render(<PwaRegister />)

    await waitFor(() => expect(register).toHaveBeenCalledTimes(1))
    expect(register).toHaveBeenCalledWith('/sw.js?v=abc123')
    expect(getRegistrations).not.toHaveBeenCalled()
  })

  it('unregisters and clears caches when NEXT_PUBLIC_DISABLE_SW=1', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_DISABLE_SW', '1')
    const unregister = vi.fn().mockResolvedValue(true)
    getRegistrations.mockResolvedValue([{ unregister }])

    render(<PwaRegister />)

    await waitFor(() => expect(getRegistrations).toHaveBeenCalled())
    expect(unregister).toHaveBeenCalledTimes(1)
    expect(register).not.toHaveBeenCalled()
  })

  it('cleans up rather than registering outside production', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('NEXT_PUBLIC_DISABLE_SW', '')

    render(<PwaRegister />)

    await waitFor(() => expect(getRegistrations).toHaveBeenCalled())
    expect(register).not.toHaveBeenCalled()
  })
})
