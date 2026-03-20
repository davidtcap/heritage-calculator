import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { AppSidebar } from '../AppSidebar'
import { ThemeProvider } from '../ThemeProvider'
import { SidebarProvider } from '@/components/ui/sidebar'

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
    render(
      <ThemeProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </ThemeProvider>
    )
    expect(screen.getByText('Heritage Calculator')).toBeInTheDocument()
  })

  it('renders Dashboard navigation link', () => {
    render(
      <ThemeProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </ThemeProvider>
    )
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('renders Scenario Builder navigation link', () => {
    render(
      <ThemeProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </ThemeProvider>
    )
    expect(screen.getByText('Scenario Builder')).toBeInTheDocument()
  })

  it('renders Comparison navigation link', () => {
    render(
      <ThemeProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </ThemeProvider>
    )
    expect(screen.getByText('Comparison')).toBeInTheDocument()
  })

  it('highlights the active link based on current pathname', () => {
    render(
      <ThemeProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </ThemeProvider>
    )
    // Dashboard link should be active since our mock returns /dashboard
    const dashboardLink = screen.getByText('Dashboard').closest('[data-slot="sidebar-menu-button"]')
    expect(dashboardLink).toHaveAttribute('data-active')

    // Non-active links should not have data-active
    const comparisonLink = screen.getByText('Comparison').closest('[data-slot="sidebar-menu-button"]')
    expect(comparisonLink).not.toHaveAttribute('data-active')
  })

  it('renders the theme toggle', async () => {
    render(
      <ThemeProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </ThemeProvider>
    )
    // Wait for mounted state
    await act(() => Promise.resolve())
    expect(screen.getByRole('button', { name: /toggle theme/i })).toBeInTheDocument()
  })
})
