import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import NotFound from '../not-found'

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

describe('404 Not Found Page', () => {
  it('renders a 404 message', () => {
    render(<NotFound />)
    expect(screen.getByText(/404/)).toBeInTheDocument()
  })

  it('renders a descriptive message', () => {
    render(<NotFound />)
    expect(screen.getByText(/page.*not found/i)).toBeInTheDocument()
  })

  it('renders a link back to home', () => {
    render(<NotFound />)
    const homeLink = screen.getByRole('link', { name: /home|back/i })
    expect(homeLink).toBeInTheDocument()
    expect(homeLink).toHaveAttribute('href', '/')
  })
})
