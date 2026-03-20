import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { LoginForm } from "../LoginForm"
import { AuthProvider, signup } from "@/lib/auth"

const mockPush = vi.fn()
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/login",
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

function renderLogin() {
  return render(
    <AuthProvider>
      <LoginForm />
    </AuthProvider>
  )
}

describe("LoginForm", () => {
  beforeEach(() => {
    localStorage.clear()
    mockPush.mockClear()
    // Create a test user
    signup("test@example.com", "password123")
    // Clear the session created by signup
    localStorage.removeItem("heritage-calculator-session")
  })

  it("renders email and password fields and submit button", () => {
    renderLogin()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument()
  })

  it("shows validation errors when submitting empty form", async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole("button", { name: /log in/i }))

    expect(screen.getByText("Email is required")).toBeInTheDocument()
    expect(screen.getByText("Password is required")).toBeInTheDocument()
  })

  it("shows generic error for wrong email", async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/email/i), "wrong@example.com")
    await user.type(screen.getByLabelText(/password/i), "password123")
    await user.click(screen.getByRole("button", { name: /log in/i }))

    expect(screen.getByText("Invalid email or password")).toBeInTheDocument()
  })

  it("shows generic error for wrong password", async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/email/i), "test@example.com")
    await user.type(screen.getByLabelText(/password/i), "wrongpassword")
    await user.click(screen.getByRole("button", { name: /log in/i }))

    expect(screen.getByText("Invalid email or password")).toBeInTheDocument()
  })

  it("redirects to /dashboard on successful login", async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/email/i), "test@example.com")
    await user.type(screen.getByLabelText(/password/i), "password123")
    await user.click(screen.getByRole("button", { name: /log in/i }))

    expect(mockPush).toHaveBeenCalledWith("/dashboard")
  })

  it("sets session in localStorage on successful login", async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/email/i), "test@example.com")
    await user.type(screen.getByLabelText(/password/i), "password123")
    await user.click(screen.getByRole("button", { name: /log in/i }))

    const sessionRaw = localStorage.getItem("heritage-calculator-session")
    expect(sessionRaw).not.toBeNull()
    const session = JSON.parse(sessionRaw!)
    expect(session.email).toBe("test@example.com")
  })

  it("has a link to the sign-up page", () => {
    renderLogin()
    const signupLink = screen.getByRole("link", { name: /sign up/i })
    expect(signupLink).toBeInTheDocument()
    expect(signupLink).toHaveAttribute("href", "/signup")
  })
})
