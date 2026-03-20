import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeToggle } from '../ThemeToggle'
import { ThemeProvider } from '../ThemeProvider'

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  })

  it('renders a toggle button', async () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    )
    // Wait for mount effect
    await act(() => Promise.resolve())
    const button = screen.getByRole('button', { name: /toggle theme/i })
    expect(button).toBeInTheDocument()
  })

  it('toggles from light to dark on click', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    )
    await act(() => Promise.resolve())
    const button = screen.getByRole('button', { name: /toggle theme/i })
    await user.click(button)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('toggles from dark back to light on second click', async () => {
    const user = userEvent.setup()
    localStorage.setItem('heritage-calculator-theme', 'dark')
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    )
    await act(() => Promise.resolve())
    const button = screen.getByRole('button', { name: /toggle theme/i })
    await user.click(button)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
