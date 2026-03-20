import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { GiftingStrategyForm } from "../GiftingStrategyForm"
import type { GiftingStrategy, GiftingStrategyErrors } from "../GiftingStrategyForm"
import type { Recipient } from "@/lib/storage/types"

const defaultStrategy: GiftingStrategy = {
  annualExclusion: 19000,
  lifetimeExemption: 13990000,
  startYear: 2025,
  endYear: 2045,
}

function createRecipient(overrides?: Partial<Recipient>): Recipient {
  return {
    id: "r1",
    name: "John",
    relationship: "child",
    age: 25,
    annualIncome: 75000,
    filingStatus: "single",
    existingAssets: 50000,
    annualGiftAmount: 19000,
    ...overrides,
  }
}

function renderForm(
  overrides?: Partial<{
    strategy: GiftingStrategy
    errors: GiftingStrategyErrors
    recipients: Recipient[]
    onChange: (s: GiftingStrategy) => void
  }>
) {
  const onChange = overrides?.onChange ?? vi.fn()
  return {
    onChange,
    ...render(
      <GiftingStrategyForm
        strategy={overrides?.strategy ?? defaultStrategy}
        onChange={onChange}
        errors={overrides?.errors ?? {}}
        recipients={overrides?.recipients ?? []}
      />
    ),
  }
}

describe("GiftingStrategyForm", () => {
  it("renders all form fields", () => {
    renderForm()
    expect(screen.getByText("Gifting Strategy")).toBeInTheDocument()
    expect(screen.getByLabelText("Annual Exclusion ($)")).toBeInTheDocument()
    expect(screen.getByLabelText("Lifetime Exemption ($)")).toBeInTheDocument()
    expect(screen.getByLabelText("Gift Start Year")).toBeInTheDocument()
    expect(screen.getByLabelText("Gift End Year")).toBeInTheDocument()
  })

  it("displays default values", () => {
    renderForm()
    expect(screen.getByLabelText("Annual Exclusion ($)")).toHaveValue(19000)
    expect(screen.getByLabelText("Lifetime Exemption ($)")).toHaveValue(13990000)
    expect(screen.getByLabelText("Gift Start Year")).toHaveValue(2025)
    expect(screen.getByLabelText("Gift End Year")).toHaveValue(2045)
  })

  it("calls onChange when annual exclusion is modified", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderForm({ onChange })

    const input = screen.getByLabelText("Annual Exclusion ($)")
    await user.clear(input)
    await user.type(input, "20000")

    expect(onChange).toHaveBeenCalled()
  })

  it("shows warning when gift amount exceeds annual exclusion", () => {
    const recipients = [
      createRecipient({ name: "Jane", annualGiftAmount: 50000 }),
    ]
    renderForm({ recipients })

    expect(
      screen.getByText("Gift Amount Exceeds Annual Exclusion")
    ).toBeInTheDocument()
    expect(screen.getByText(/Jane's gift of/)).toBeInTheDocument()
    expect(screen.getByText(/\$50,000/)).toBeInTheDocument()
    expect(screen.getByText(/\$31,000/)).toBeInTheDocument() // excess
  })

  it("does not show warning when gift is within exclusion", () => {
    const recipients = [
      createRecipient({ name: "Jane", annualGiftAmount: 15000 }),
    ]
    renderForm({ recipients })

    expect(
      screen.queryByText("Gift Amount Exceeds Annual Exclusion")
    ).not.toBeInTheDocument()
  })

  it("shows warning for multiple recipients exceeding exclusion", () => {
    const recipients = [
      createRecipient({ id: "r1", name: "Jane", annualGiftAmount: 50000 }),
      createRecipient({ id: "r2", name: "Bob", annualGiftAmount: 30000 }),
    ]
    renderForm({ recipients })

    expect(screen.getByText(/Jane's gift of/)).toBeInTheDocument()
    expect(screen.getByText(/Bob's gift of/)).toBeInTheDocument()
  })

  it("displays validation errors", () => {
    renderForm({
      errors: {
        endYear: "End year must be greater than or equal to start year",
      },
    })

    expect(
      screen.getByText("End year must be greater than or equal to start year")
    ).toBeInTheDocument()
  })
})
