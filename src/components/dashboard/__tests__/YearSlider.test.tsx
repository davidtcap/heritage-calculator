import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { YearSlider } from '../YearSlider'

describe('YearSlider', () => {
  it('renders with correct min/max year labels', () => {
    const onYearChange = vi.fn()
    render(
      <YearSlider
        minYear={2026}
        maxYear={2056}
        selectedYear={2040}
        onYearChange={onYearChange}
      />
    )

    expect(screen.getByText('2026')).toBeDefined()
    expect(screen.getByText('2056')).toBeDefined()
  })

  it('displays the selected year label', () => {
    const onYearChange = vi.fn()
    render(
      <YearSlider
        minYear={2026}
        maxYear={2056}
        selectedYear={2040}
        onYearChange={onYearChange}
      />
    )

    const yearLabel = screen.getByTestId('year-slider-label')
    expect(yearLabel.textContent).toBe('2040')
  })

  it('renders the slider element', () => {
    const onYearChange = vi.fn()
    render(
      <YearSlider
        minYear={2026}
        maxYear={2056}
        selectedYear={2040}
        onYearChange={onYearChange}
      />
    )

    const sliderContainer = screen.getByTestId('year-slider')
    expect(sliderContainer).toBeDefined()
  })

  it('displays "Projection Year" label', () => {
    const onYearChange = vi.fn()
    render(
      <YearSlider
        minYear={2026}
        maxYear={2056}
        selectedYear={2040}
        onYearChange={onYearChange}
      />
    )

    expect(screen.getByText('Projection Year')).toBeDefined()
  })

  it('returns null when minYear >= maxYear (single year projection)', () => {
    const onYearChange = vi.fn()
    const { container } = render(
      <YearSlider
        minYear={2026}
        maxYear={2026}
        selectedYear={2026}
        onYearChange={onYearChange}
      />
    )

    // Should render nothing
    expect(container.innerHTML).toBe('')
  })

  it('has accessible label on the slider', () => {
    const onYearChange = vi.fn()
    render(
      <YearSlider
        minYear={2026}
        maxYear={2056}
        selectedYear={2040}
        onYearChange={onYearChange}
      />
    )

    const sliderContainer = screen.getByTestId('year-slider')
    expect(sliderContainer.querySelector('label')).toBeDefined()
    expect(sliderContainer.querySelector('label')?.textContent).toBe('Projection Year')
  })
})
