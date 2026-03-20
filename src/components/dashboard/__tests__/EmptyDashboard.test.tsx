import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EmptyDashboard } from '../EmptyDashboard'

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

describe('EmptyDashboard', () => {
  it('renders an empty state message', () => {
    render(<EmptyDashboard />)
    expect(screen.getByText(/no scenarios/i)).toBeInTheDocument()
  })

  it('renders a CTA link to create a scenario', () => {
    render(<EmptyDashboard />)
    const link = screen.getByRole('link', { name: /create.*scenario/i })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute('href', '/scenario-builder')
  })
})
