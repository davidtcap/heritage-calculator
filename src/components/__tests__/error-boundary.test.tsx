import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorBoundary } from '../error-boundary'

function ThrowingChild({ message }: { message?: string }): React.ReactNode {
  throw new Error(message ?? 'boom')
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    // React logs caught errors to console.error; keep test output clean
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('renders children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>all good</p>
      </ErrorBoundary>
    )
    expect(screen.getByText('all good')).toBeInTheDocument()
  })

  it('shows default fallback with section name when a child throws', () => {
    render(
      <ErrorBoundary section="chart">
        <ThrowingChild />
      </ErrorBoundary>
    )
    expect(
      screen.getByText('Something went wrong in this chart.')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /try again/i })
    ).toBeInTheDocument()
  })

  it('resets and re-renders children when Try again is clicked', async () => {
    const user = userEvent.setup()
    let shouldThrow = true

    function MaybeThrows() {
      if (shouldThrow) throw new Error('boom')
      return <p>recovered</p>
    }

    render(
      <ErrorBoundary>
        <MaybeThrows />
      </ErrorBoundary>
    )
    expect(screen.queryByText('recovered')).not.toBeInTheDocument()

    shouldThrow = false
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(screen.getByText('recovered')).toBeInTheDocument()
  })

  it('uses a custom fallback when provided', () => {
    render(
      <ErrorBoundary fallback={(reset) => <button onClick={reset}>custom reset</button>}>
        <ThrowingChild />
      </ErrorBoundary>
    )
    expect(
      screen.getByRole('button', { name: 'custom reset' })
    ).toBeInTheDocument()
  })

  it('calls onError with the caught error', () => {
    const onError = vi.fn()
    render(
      <ErrorBoundary onError={onError}>
        <ThrowingChild message="specific failure" />
      </ErrorBoundary>
    )
    expect(onError).toHaveBeenCalledOnce()
    expect(onError.mock.calls[0][0].message).toBe('specific failure')
  })
})
