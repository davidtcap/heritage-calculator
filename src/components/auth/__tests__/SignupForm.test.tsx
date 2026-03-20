import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { SignupForm } from "../SignupForm"
import { AuthProvider } from "@/lib/auth"

const mockPush = vi.fn()
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/signup",
}))

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode
    href: string
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

function renderSignup() {
  return render(
    <AuthProvider>
      <SignupForm />
    </AuthProvider>
  )
}

describe("SignupForm", () => {
  beforeEach(() => {
    localStorage.clear()
    mockPush.mockClear()
  })

  it("renders email and password fields and submit button", () => {
    renderSignup()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /sign up/i })).toBeInTheDocument()
  })

  it("shows validation errors when submitting empty form", async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.click(screen.getByRole("button", { name: /sign up/i }))

    expect(screen.getByText("Email is required")).toBeInTheDocument()
    expect(screen.getByText("Password is required")).toBeInTheDocument()
  })

  it("shows error for invalid email format", async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.type(screen.getByLabelText(/email/i), "notanemail")
    await user.type(screen.getByLabelText(/password/i), "password123")
    await user.click(screen.getByRole("button", { name: /sign up/i }))

    expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument()
  })

  it("shows error for short password", async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.type(screen.getByLabelText(/email/i), "user@example.com")
    await user.type(screen.getByLabelText(/password/i), "12345")
    await user.click(screen.getByRole("button", { name: /sign up/i }))

    expect(screen.getByText("Password must be at least 6 characters")).toBeInTheDocument()
  })

  it("shows error for duplicate email", async () => {
    // Pre-seed a user
    localStorage.setItem(
      "heritage-calculator-users",
      JSON.stringify([
        {
          id: "1",
          email: "existing@example.com",
          passwordHash: "mock_123",
          createdAt: new Date().toISOString(),
        },
      ])
    )

    const user = userEvent.setup()
    renderSignup()

    await user.type(screen.getByLabelText(/email/i), "existing@example.com")
    await user.type(screen.getByLabelText(/password/i), "password123")
    await user.click(screen.getByRole("button", { name: /sign up/i }))

    expect(screen.getByText("An account with this email already exists")).toBeInTheDocument()
  })

  it("redirects to /dashboard on successful signup", async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.type(screen.getByLabelText(/email/i), "new@example.com")
    await user.type(screen.getByLabelText(/password/i), "password123")
    await user.click(screen.getByRole("button", { name: /sign up/i }))

    expect(mockPush).toHaveBeenCalledWith("/dashboard")
  })

  it("stores user and session in localStorage on successful signup", async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.type(screen.getByLabelText(/email/i), "new@example.com")
    await user.type(screen.getByLabelText(/password/i), "password123")
    await user.click(screen.getByRole("button", { name: /sign up/i }))

    const usersRaw = localStorage.getItem("heritage-calculator-users")
    expect(usersRaw).not.toBeNull()
    const users = JSON.parse(usersRaw!)
    expect(users).toHaveLength(1)
    expect(users[0].email).toBe("new@example.com")

    const sessionRaw = localStorage.getItem("heritage-calculator-session")
    expect(sessionRaw).not.toBeNull()
    const session = JSON.parse(sessionRaw!)
    expect(session.email).toBe("new@example.com")
  })

  it("has a link to the login page", () => {
    renderSignup()
    const loginLink = screen.getByRole("link", { name: /log in/i })
    expect(loginLink).toBeInTheDocument()
    expect(loginLink).toHaveAttribute("href", "/login")
  })
})
