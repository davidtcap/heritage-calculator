import { describe, it, expect } from 'vitest'

describe('Project Setup', () => {
  it('smoke test passes', () => {
    expect(true).toBe(true)
  })

  it('can import from @/ alias', async () => {
    const { cn } = await import('@/lib/utils')
    expect(typeof cn).toBe('function')
  })

  it('cn utility merges class names', async () => {
    const { cn } = await import('@/lib/utils')
    const result = cn('foo', 'bar')
    expect(result).toContain('foo')
    expect(result).toContain('bar')
  })
})
