import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { DonorProfileForm } from "../DonorProfileForm"
import type { DonorProfile, DonorProfileErrors } from "../DonorProfileForm"

const defaultDonor: DonorProfile = {
  age: 55,
  netWorth: 10000000,
  costBasis: 2000000,
  portfolioAllocation: { stocks: 60, bonds: 30, cash: 10 },
  expectedReturn: 7,
  filingStatus: "single",
}

function renderForm(
  overrides?: Partial<{
    donor: DonorProfile
    errors: DonorProfileErrors
    onChange: (d: DonorProfile) => void
  }>
) {
  const onChange = overrides?.onChange ?? vi.fn()
  return {
    onChange,
    ...render(
      <DonorProfileForm
        donor={overrides?.donor ?? defaultDonor}
        onChange={onChange}
        errors={overrides?.errors ?? {}}
      />
    ),
  }
}

describe("DonorProfileForm", () => {
  it("renders the form with all fields", () => {
    renderForm()
    expect(screen.getByText("Donor Profile")).toBeInTheDocument()
    expect(screen.getByLabelText("Age")).toBeInTheDocument()
    expect(screen.getByLabelText("Net Worth ($)")).toBeInTheDocument()
    expect(screen.getByLabelText("Cost Basis / Unrealized Gains ($)")).toBeInTheDocument()
    expect(screen.getByLabelText("Expected Annual Return (%)")).toBeInTheDocument()
    expect(screen.getByLabelText("Stocks (%)")).toBeInTheDocument()
    expect(screen.getByLabelText("Bonds (%)")).toBeInTheDocument()
    expect(screen.getByLabelText("Cash (%)")).toBeInTheDocument()
  })

  it("displays donor values in form fields", () => {
    renderForm()
    expect(screen.getByLabelText("Age")).toHaveValue(55)
    expect(screen.getByLabelText("Net Worth ($)")).toHaveValue(10000000)
    expect(screen.getByLabelText("Cost Basis / Unrealized Gains ($)")).toHaveValue(2000000)
    expect(screen.getByLabelText("Expected Annual Return (%)")).toHaveValue(7)
    expect(screen.getByLabelText("Stocks (%)")).toHaveValue(60)
    expect(screen.getByLabelText("Bonds (%)")).toHaveValue(30)
    expect(screen.getByLabelText("Cash (%)")).toHaveValue(10)
  })

  it("calls onChange when age is modified", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderForm({ onChange })

    const ageInput = screen.getByLabelText("Age")
    await user.clear(ageInput)
    await user.type(ageInput, "6")

    expect(onChange).toHaveBeenCalled()
    // With a controlled component and mock onChange, check the last call has the age field set
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(typeof lastCall.age).toBe("number")
  })

  it("calls onChange when net worth is modified", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderForm({ onChange })

    const netWorthInput = screen.getByLabelText("Net Worth ($)")
    await user.clear(netWorthInput)
    await user.type(netWorthInput, "5000000")

    expect(onChange).toHaveBeenCalled()
  })

  it("calls onChange when portfolio allocation is modified", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderForm({ onChange })

    const stocksInput = screen.getByLabelText("Stocks (%)")
    await user.clear(stocksInput)
    await user.type(stocksInput, "7")

    expect(onChange).toHaveBeenCalled()
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(typeof lastCall.portfolioAllocation.stocks).toBe("number")
    expect(lastCall.portfolioAllocation).toHaveProperty("bonds")
    expect(lastCall.portfolioAllocation).toHaveProperty("cash")
  })

  it("displays validation errors when provided", () => {
    renderForm({
      errors: {
        age: "Age must be a positive integer between 1 and 120",
        portfolioAllocation: "Portfolio allocation must sum to 100%",
      },
    })

    expect(
      screen.getByText("Age must be a positive integer between 1 and 120")
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Portfolio allocation must sum to 100%/)
    ).toBeInTheDocument()
  })

  it("sets aria-invalid on fields with errors", () => {
    renderForm({
      errors: {
        age: "Invalid age",
        netWorth: "Invalid net worth",
      },
    })

    expect(screen.getByLabelText("Age")).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByLabelText("Net Worth ($)")).toHaveAttribute(
      "aria-invalid",
      "true"
    )
  })

  it("renders filing status select", () => {
    renderForm()
    expect(screen.getByLabelText("Filing Status")).toBeInTheDocument()
  })
})
