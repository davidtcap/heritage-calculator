import { describe, it, expect } from 'vitest'
import {
  formatDollarScale,
  formatDollarFull,
  formatPercent,
  getChartTheme,
  lightTheme,
  darkTheme,
} from '../chart-utils'

describe('formatDollarScale', () => {
  it('formats millions with M suffix', () => {
    expect(formatDollarScale(1_000_000)).toBe('$1M')
    expect(formatDollarScale(2_500_000)).toBe('$2.5M')
    expect(formatDollarScale(10_000_000)).toBe('$10M')
  })

  it('formats thousands with K suffix', () => {
    expect(formatDollarScale(500_000)).toBe('$500K')
    expect(formatDollarScale(1_500)).toBe('$1.5K')
    expect(formatDollarScale(100_000)).toBe('$100K')
  })

  it('formats small values without suffix', () => {
    expect(formatDollarScale(500)).toBe('$500')
    expect(formatDollarScale(0)).toBe('$0')
  })

  it('formats billions with B suffix', () => {
    expect(formatDollarScale(1_000_000_000)).toBe('$1B')
    expect(formatDollarScale(2_500_000_000)).toBe('$2.5B')
  })

  it('handles negative values', () => {
    expect(formatDollarScale(-1_000_000)).toBe('-$1M')
    expect(formatDollarScale(-500_000)).toBe('-$500K')
  })
})

describe('formatDollarFull', () => {
  it('formats with dollar sign and commas', () => {
    expect(formatDollarFull(1_234_567)).toBe('$1,234,567')
  })

  it('formats zero', () => {
    expect(formatDollarFull(0)).toBe('$0')
  })

  it('formats negative values', () => {
    expect(formatDollarFull(-500_000)).toBe('-$500,000')
  })
})

describe('formatPercent', () => {
  it('formats decimal as percentage', () => {
    expect(formatPercent(0.375)).toBe('37.5%')
    expect(formatPercent(0.40)).toBe('40.0%')
    expect(formatPercent(0.10)).toBe('10.0%')
  })

  it('formats zero', () => {
    expect(formatPercent(0)).toBe('0.0%')
  })
})

describe('getChartTheme', () => {
  it('returns dark theme when isDark is true', () => {
    const theme = getChartTheme(true)
    expect(theme).toBe(darkTheme)
  })

  it('returns light theme when isDark is false', () => {
    const theme = getChartTheme(false)
    expect(theme).toBe(lightTheme)
  })

  it('dark theme has light-colored text', () => {
    expect(darkTheme.text?.fill).toBe('#e5e7eb')
  })

  it('light theme has dark-colored text', () => {
    expect(lightTheme.text?.fill).toBe('#374151')
  })

  it('dark theme tooltip has dark background', () => {
    const container = darkTheme.tooltip?.container as Record<string, string>
    expect(container?.background).toBe('#1f2937')
  })

  it('light theme tooltip has light background', () => {
    const container = lightTheme.tooltip?.container as Record<string, string>
    expect(container?.background).toBe('#ffffff')
  })
})
