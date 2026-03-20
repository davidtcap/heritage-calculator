import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { SimulationParamsForm } from "../SimulationParamsForm"
import type { SimulationParams, SimulationParamsErrors } from "../SimulationParamsForm"

const defaultParams: SimulationParams = {
  inflationRate: 3,
  volatility: 15,
  numSimulations: 1000,
}

function renderForm(
  overrides?: Partial<{
    params: SimulationParams
    errors: SimulationParamsErrors
    onChange: (p: SimulationParams) => void
  }>
) {
  const onChange = overrides?.onChange ?? vi.fn()
  return {
    onChange,
    ...render(
      <SimulationParamsForm
        params={overrides?.params ?? defaultParams}
        onChange={onChange}
        errors={overrides?.errors ?? {}}
      />
    ),
  }
}

describe("SimulationParamsForm", () => {
  it("renders all form fields", () => {
    renderForm()
    expect(screen.getByText("Simulation Parameters")).toBeInTheDocument()
    expect(screen.getByLabelText("Inflation Rate (%)")).toBeInTheDocument()
    expect(screen.getByLabelText("Volatility (%)")).toBeInTheDocument()
    expect(screen.getByLabelText("Number of Simulations")).toBeInTheDocument()
  })

  it("displays default values", () => {
    renderForm()
    expect(screen.getByLabelText("Inflation Rate (%)")).toHaveValue(3)
    expect(screen.getByLabelText("Volatility (%)")).toHaveValue(15)
    expect(screen.getByLabelText("Number of Simulations")).toHaveValue(1000)
  })

  it("calls onChange when inflation rate is modified", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderForm({ onChange })

    const input = screen.getByLabelText("Inflation Rate (%)")
    await user.clear(input)
    await user.type(input, "5")

    expect(onChange).toHaveBeenCalled()
  })

  it("calls onChange when number of simulations is modified", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderForm({ onChange })

    const input = screen.getByLabelText("Number of Simulations")
    await user.clear(input)
    await user.type(input, "5")

    expect(onChange).toHaveBeenCalled()
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(typeof lastCall.numSimulations).toBe("number")
  })

  it("displays validation errors", () => {
    renderForm({
      errors: {
        inflationRate: "Inflation rate must be between 0% and 20%",
        numSimulations: "Number of simulations must be a positive integer",
      },
    })

    expect(
      screen.getByText("Inflation rate must be between 0% and 20%")
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Number of simulations must be a positive integer/)
    ).toBeInTheDocument()
  })

  it("sets aria-invalid on fields with errors", () => {
    renderForm({
      errors: {
        volatility: "Invalid volatility",
      },
    })

    expect(screen.getByLabelText("Volatility (%)")).toHaveAttribute(
      "aria-invalid",
      "true"
    )
  })
})
