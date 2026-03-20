import { describe, it, expect, beforeEach } from "vitest"
import {
  signup,
  login,
  logout,
  getSession,
  validateEmail,
  validatePassword,
} from "../auth"

describe("Auth Module", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe("validateEmail", () => {
    it("returns error for empty email", () => {
      expect(validateEmail("")).toBe("Email is required")
      expect(validateEmail("   ")).toBe("Email is required")
    })

    it("returns error for invalid email format", () => {
      expect(validateEmail("notanemail")).toBe(
        "Please enter a valid email address"
      )
      expect(validateEmail("missing@")).toBe(
        "Please enter a valid email address"
      )
      expect(validateEmail("@missing.com")).toBe(
        "Please enter a valid email address"
      )
    })

    it("returns null for valid email", () => {
      expect(validateEmail("user@example.com")).toBeNull()
      expect(validateEmail("test.user+tag@domain.co")).toBeNull()
    })
  })

  describe("validatePassword", () => {
    it("returns error for empty password", () => {
      expect(validatePassword("")).toBe("Password is required")
    })

    it("returns error for short password", () => {
      expect(validatePassword("12345")).toBe(
        "Password must be at least 6 characters"
      )
      expect(validatePassword("ab")).toBe(
        "Password must be at least 6 characters"
      )
    })

    it("returns null for valid password (6+ chars)", () => {
      expect(validatePassword("123456")).toBeNull()
      expect(validatePassword("longpassword")).toBeNull()
    })
  })

  describe("signup", () => {
    it("creates a user and session for valid inputs", () => {
      const result = signup("user@example.com", "password123")
      expect(result.success).toBe(true)
      expect(result.user).toBeDefined()
      expect(result.user?.email).toBe("user@example.com")
      expect(result.error).toBeUndefined()

      const session = getSession()
      expect(session).not.toBeNull()
      expect(session?.email).toBe("user@example.com")
    })

    it("stores user in localStorage", () => {
      signup("user@example.com", "password123")
      const raw = localStorage.getItem("heritage-calculator-users")
      expect(raw).not.toBeNull()
      const users = JSON.parse(raw!)
      expect(users).toHaveLength(1)
      expect(users[0].email).toBe("user@example.com")
    })

    it("returns error for empty email", () => {
      const result = signup("", "password123")
      expect(result.success).toBe(false)
      expect(result.error).toBe("Email is required")
    })

    it("returns error for invalid email", () => {
      const result = signup("bademail", "password123")
      expect(result.success).toBe(false)
      expect(result.error).toBe("Please enter a valid email address")
    })

    it("returns error for short password", () => {
      const result = signup("user@example.com", "12345")
      expect(result.success).toBe(false)
      expect(result.error).toBe("Password must be at least 6 characters")
    })

    it("returns error for empty password", () => {
      const result = signup("user@example.com", "")
      expect(result.success).toBe(false)
      expect(result.error).toBe("Password is required")
    })

    it("returns error for duplicate email", () => {
      signup("user@example.com", "password123")
      const result = signup("user@example.com", "password456")
      expect(result.success).toBe(false)
      expect(result.error).toBe("An account with this email already exists")
    })

    it("duplicate email check is case-insensitive", () => {
      signup("User@Example.com", "password123")
      const result = signup("user@example.com", "password456")
      expect(result.success).toBe(false)
      expect(result.error).toBe("An account with this email already exists")
    })

    it("stores email as lowercase", () => {
      const result = signup("User@Example.COM", "password123")
      expect(result.user?.email).toBe("user@example.com")
    })
  })

  describe("login", () => {
    beforeEach(() => {
      signup("user@example.com", "password123")
      // Clear the session set by signup so we can test login independently
      localStorage.removeItem("heritage-calculator-session")
    })

    it("logs in with valid credentials", () => {
      const result = login("user@example.com", "password123")
      expect(result.success).toBe(true)
      expect(result.user?.email).toBe("user@example.com")

      const session = getSession()
      expect(session).not.toBeNull()
      expect(session?.email).toBe("user@example.com")
    })

    it("login is case-insensitive for email", () => {
      const result = login("User@Example.com", "password123")
      expect(result.success).toBe(true)
    })

    it("returns generic error for wrong email", () => {
      const result = login("wrong@example.com", "password123")
      expect(result.success).toBe(false)
      expect(result.error).toBe("Invalid email or password")
    })

    it("returns generic error for wrong password", () => {
      const result = login("user@example.com", "wrongpassword")
      expect(result.success).toBe(false)
      expect(result.error).toBe("Invalid email or password")
    })

    it("returns same error for wrong email and wrong password (no leak)", () => {
      const wrongEmail = login("wrong@example.com", "password123")
      const wrongPass = login("user@example.com", "wrongpassword")
      expect(wrongEmail.error).toBe(wrongPass.error)
    })

    it("returns error for empty fields", () => {
      const emptyEmail = login("", "password123")
      expect(emptyEmail.success).toBe(false)
      expect(emptyEmail.error).toBe("Email is required")

      const emptyPass = login("user@example.com", "")
      expect(emptyPass.success).toBe(false)
      expect(emptyPass.error).toBe("Password is required")
    })
  })

  describe("logout", () => {
    it("clears the session from localStorage", () => {
      signup("user@example.com", "password123")
      expect(getSession()).not.toBeNull()

      logout()
      expect(getSession()).toBeNull()
    })
  })

  describe("getSession", () => {
    it("returns null when no session exists", () => {
      expect(getSession()).toBeNull()
    })

    it("returns session after signup", () => {
      signup("user@example.com", "password123")
      const session = getSession()
      expect(session?.email).toBe("user@example.com")
      expect(session?.userId).toBeDefined()
    })

    it("returns session after login", () => {
      signup("user@example.com", "password123")
      logout()
      login("user@example.com", "password123")
      const session = getSession()
      expect(session?.email).toBe("user@example.com")
    })

    it("handles corrupt localStorage gracefully", () => {
      localStorage.setItem("heritage-calculator-session", "not-json")
      expect(getSession()).toBeNull()
    })
  })
})
