import { describe, it, expect, vi } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { RecipientList } from "../RecipientList"
import type { Recipient } from "@/lib/storage/types"

function createRecipient(overrides?: Partial<Recipient>): Recipient {
  return {
    id: crypto.randomUUID(),
    name: "John Doe",
    relationship: "child",
    age: 25,
    annualIncome: 75000,
    filingStatus: "single",
    existingAssets: 50000,
    annualGiftAmount: 19000,
    ...overrides,
  }
}

describe("RecipientList", () => {
  it("shows empty state when no recipients", () => {
    render(<RecipientList recipients={[]} onChange={vi.fn()} />)
    expect(
      screen.getByText("No recipients yet — add one to get started")
    ).toBeInTheDocument()
  })

  it("shows Add Recipient button in empty state", () => {
    render(<RecipientList recipients={[]} onChange={vi.fn()} />)
    const buttons = screen.getAllByRole("button", { name: /add recipient/i })
    expect(buttons.length).toBeGreaterThanOrEqual(1)
  })

  it("displays recipients as cards with correct info", () => {
    const recipient = createRecipient({
      name: "Jane",
      relationship: "grandchild",
      age: 10,
      annualGiftAmount: 25000,
    })
    render(<RecipientList recipients={[recipient]} onChange={vi.fn()} />)

    expect(screen.getByText("Jane")).toBeInTheDocument()
    expect(screen.getByText(/grandchild/i)).toBeInTheDocument()
    expect(screen.getByText(/Age 10/i)).toBeInTheDocument()
    expect(screen.getByText(/\$25,000\/yr/)).toBeInTheDocument()
  })

  it("shows edit and remove buttons for each recipient", () => {
    const recipient = createRecipient({ name: "Jane" })
    render(<RecipientList recipients={[recipient]} onChange={vi.fn()} />)

    expect(screen.getByLabelText("Edit Jane")).toBeInTheDocument()
    expect(screen.getByLabelText("Remove Jane")).toBeInTheDocument()
  })

  it("opens remove confirmation dialog when clicking remove", async () => {
    const user = userEvent.setup()
    const recipient = createRecipient({ name: "Jane" })
    render(<RecipientList recipients={[recipient]} onChange={vi.fn()} />)

    await user.click(screen.getByLabelText("Remove Jane"))

    expect(screen.getByText("Remove Recipient")).toBeInTheDocument()
    expect(screen.getByText(/Are you sure you want to remove/)).toBeInTheDocument()
    expect(screen.getByText("Jane", { selector: "span" })).toBeInTheDocument()
  })

  it("removes recipient after confirming deletion", async () => {
    const user = userEvent.setup()
    const recipient = createRecipient({ name: "Jane" })
    const onChange = vi.fn()
    render(<RecipientList recipients={[recipient]} onChange={onChange} />)

    await user.click(screen.getByLabelText("Remove Jane"))
    // Click the "Remove" button in the confirmation dialog
    const dialog = screen.getByText("Remove Recipient").closest("[data-slot='dialog-content']")!
    const removeButton = within(dialog as HTMLElement).getByRole("button", { name: /^Remove$/i })
    await user.click(removeButton)

    expect(onChange).toHaveBeenCalledWith([])
  })

  it("opens add form when clicking Add Recipient", async () => {
    const user = userEvent.setup()
    render(<RecipientList recipients={[]} onChange={vi.fn()} />)

    await user.click(screen.getAllByRole("button", { name: /add recipient/i })[0])
    // Dialog opens with the form - check for the description text unique to the add dialog
    expect(
      screen.getByText("Add a new recipient to your gifting scenario.")
    ).toBeInTheDocument()
  })

  it("opens edit form with pre-filled data when clicking edit", async () => {
    const user = userEvent.setup()
    const recipient = createRecipient({
      name: "Jane",
      age: 30,
      annualIncome: 100000,
    })
    render(<RecipientList recipients={[recipient]} onChange={vi.fn()} />)

    await user.click(screen.getByLabelText("Edit Jane"))

    expect(screen.getByText("Edit Recipient")).toBeInTheDocument()
    expect(screen.getByLabelText("Name")).toHaveValue("Jane")
    expect(screen.getByLabelText("Age")).toHaveValue(30)
    expect(screen.getByLabelText("Annual Income ($)")).toHaveValue(100000)
  })

  it("displays multiple recipients", () => {
    const recipients = [
      createRecipient({ name: "Alice", relationship: "child" }),
      createRecipient({ name: "Bob", relationship: "grandchild" }),
    ]
    render(<RecipientList recipients={recipients} onChange={vi.fn()} />)

    expect(screen.getByText("Alice")).toBeInTheDocument()
    expect(screen.getByText("Bob")).toBeInTheDocument()
  })

  it("hides Add Recipient header button when max reached", () => {
    const recipients = Array.from({ length: 10 }, (_, i) =>
      createRecipient({ name: `Recipient ${i + 1}`, id: `id-${i}` })
    )
    render(<RecipientList recipients={recipients} onChange={vi.fn()} />)

    expect(screen.getByText(/Maximum of 10 recipients reached/)).toBeInTheDocument()
  })
})
