import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { AppSidebar } from '../AppSidebar'
import { ThemeProvider } from '../ThemeProvider'
import { SidebarProvider } from '@/components/ui/sidebar'
import { AuthProvider } from '@/lib/auth'

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: vi.fn(() => '/dashboard'),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  })),
}))

// We need to mock useIsMobile to return false (desktop) by default
vi.mock('@/hooks/use-mobile', () => ({
  useIsMobile: vi.fn(() => false),
}))

function renderSidebar() {
  return render(
    <AuthProvider>
      <ThemeProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

describe('AppSidebar', () => {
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

  it('renders app branding "Heritage Calculator"', () => {
    renderSidebar()
    expect(screen.getByText('Heritage Calculator')).toBeInTheDocument()
  })

  it('renders Dashboard navigation link', () => {
    renderSidebar()
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('renders Scenario Builder navigation link', () => {
    renderSidebar()
    expect(screen.getByText('Scenario Builder')).toBeInTheDocument()
  })

  it('renders Comparison navigation link', () => {
    renderSidebar()
    expect(screen.getByText('Comparison')).toBeInTheDocument()
  })

  it('highlights the active link based on current pathname', () => {
    renderSidebar()
    // Dashboard link should be active since our mock returns /dashboard
    const dashboardLink = screen.getByText('Dashboard').closest('[data-slot="sidebar-menu-button"]')
    expect(dashboardLink).toHaveAttribute('data-active')

    // Non-active links should not have data-active
    const comparisonLink = screen.getByText('Comparison').closest('[data-slot="sidebar-menu-button"]')
    expect(comparisonLink).not.toHaveAttribute('data-active')
  })

  it('renders the theme toggle', async () => {
    renderSidebar()
    // Wait for mounted state
    await act(() => Promise.resolve())
    expect(screen.getByRole('button', { name: /toggle theme/i })).toBeInTheDocument()
  })

  it('displays user email when logged in', async () => {
    // Seed a session in localStorage
    localStorage.setItem(
      'heritage-calculator-session',
      JSON.stringify({ userId: '1', email: 'test@example.com', createdAt: new Date().toISOString() })
    )
    renderSidebar()
    // Wait for effect to run
    await act(() => Promise.resolve())
    expect(screen.getByText('test@example.com')).toBeInTheDocument()
  })

  it('renders logout button when logged in', async () => {
    localStorage.setItem(
      'heritage-calculator-session',
      JSON.stringify({ userId: '1', email: 'test@example.com', createdAt: new Date().toISOString() })
    )
    renderSidebar()
    await act(() => Promise.resolve())
    expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('does not show user email or logout when not logged in', async () => {
    renderSidebar()
    await act(() => Promise.resolve())
    expect(screen.queryByText('test@example.com')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument()
  })
})
