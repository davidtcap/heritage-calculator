'use client'

import { Slider } from '@/components/ui/slider'

interface YearSliderProps {
  /** The minimum year (current year) */
  minYear: number
  /** The maximum year (projection end year) */
  maxYear: number
  /** The currently selected year */
  selectedYear: number
  /** Called when the slider value changes */
  onYearChange: (year: number) => void
}

export function YearSlider({
  minYear,
  maxYear,
  selectedYear,
  onYearChange,
}: YearSliderProps) {
  // Guard against min >= max (only one year of data)
  if (minYear >= maxYear) {
    return null
  }

  return (
    <div className="w-full space-y-2" data-testid="year-slider">
      <div className="flex items-center justify-between">
        <label
          htmlFor="year-slider"
          className="text-sm font-medium text-muted-foreground"
        >
          Projection Year
        </label>
        <span
          className="rounded-md bg-primary/10 px-2.5 py-0.5 text-sm font-semibold tabular-nums text-primary"
          data-testid="year-slider-label"
        >
          {selectedYear}
        </span>
      </div>
      <Slider
        id="year-slider"
        min={minYear}
        max={maxYear}
        step={1}
        value={[selectedYear]}
        onValueChange={(value: number | readonly number[]) => {
          if (Array.isArray(value) && value.length > 0) {
            onYearChange(value[0])
          } else if (typeof value === 'number') {
            onYearChange(value)
          }
        }}
        aria-label={`Projection year: ${selectedYear}`}
        aria-valuemin={minYear}
        aria-valuemax={maxYear}
        aria-valuenow={selectedYear}
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{minYear}</span>
        <span>{maxYear}</span>
      </div>
    </div>
  )
}
