import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import LandingPage from '../page'

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

describe('Landing Page', () => {
  it('renders the app title "Heritage Calculator"', () => {
    render(<LandingPage />)
    expect(screen.getByText('Heritage Calculator')).toBeInTheDocument()
  })

  it('renders a description/tagline about the app', () => {
    render(<LandingPage />)
    expect(screen.getByText(/gift tax strategy/i)).toBeInTheDocument()
  })

  it('renders Get Started CTA button linking to dashboard', () => {
    render(<LandingPage />)
    const getStartedLink = screen.getByRole('link', { name: /get started/i })
    expect(getStartedLink).toBeInTheDocument()
    expect(getStartedLink).toHaveAttribute('href', '/dashboard')
  })

  it('renders feature highlights', () => {
    render(<LandingPage />)
    // Should mention key features
    expect(screen.getByText(/Monte Carlo/i)).toBeInTheDocument()
    expect(screen.getByText(/Scenario Builder/i)).toBeInTheDocument()
  })

  it('does NOT render a sidebar', () => {
    render(<LandingPage />)
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: /sidebar/i })).not.toBeInTheDocument()
  })
})
