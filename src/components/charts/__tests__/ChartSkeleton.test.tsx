import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ChartSkeleton } from '../ChartSkeleton'

describe('ChartSkeleton', () => {
  it('exposes an accessible busy status', () => {
    render(<ChartSkeleton />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(status).toHaveAttribute('aria-label', 'Loading chart')
  })

  it('uses a custom label for the status and screen-reader text', () => {
    render(<ChartSkeleton label="Running Monte Carlo simulation" />)
    expect(screen.getByRole('status')).toHaveAttribute(
      'aria-label',
      'Running Monte Carlo simulation'
    )
    expect(
      screen.getByText(/running monte carlo simulation/i)
    ).toBeInTheDocument()
  })
})
