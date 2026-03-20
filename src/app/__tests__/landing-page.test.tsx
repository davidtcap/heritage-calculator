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

  it('renders Sign Up CTA button', () => {
    render(<LandingPage />)
    const signUpLink = screen.getByRole('link', { name: /sign up/i })
    expect(signUpLink).toBeInTheDocument()
    expect(signUpLink).toHaveAttribute('href', '/signup')
  })

  it('renders Log In CTA button', () => {
    render(<LandingPage />)
    const loginLink = screen.getByRole('link', { name: /log in/i })
    expect(loginLink).toBeInTheDocument()
    expect(loginLink).toHaveAttribute('href', '/login')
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
