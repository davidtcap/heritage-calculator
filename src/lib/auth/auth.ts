"use client"

import type { User, Session, AuthResult } from "./types"

const USERS_KEY = "heritage-calculator-users"
const SESSION_KEY = "heritage-calculator-session"

function generateId(): string {
  return crypto.randomUUID()
}

/**
 * Simple hash function for mock auth.
 * NOT suitable for production — use bcrypt or similar in a real app.
 */
function hashPassword(password: string): string {
  let hash = 0
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i)
    hash = ((hash << 5) - hash + char) | 0
  }
  return `mock_${hash.toString(36)}`
}

function getUsers(): User[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return []
    return JSON.parse(raw) as User[]
  } catch {
    return []
  }
}

function saveUsers(users: User[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function getSession(): Session | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}

function setSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

function clearSessionStorage(): void {
  localStorage.removeItem(SESSION_KEY)
}

export function validateEmail(email: string): string | null {
  if (!email.trim()) return "Email is required"
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) return "Please enter a valid email address"
  return null
}

export function validatePassword(password: string): string | null {
  if (!password) return "Password is required"
  if (password.length < 6) return "Password must be at least 6 characters"
  return null
}

export function signup(email: string, password: string): AuthResult {
  const emailError = validateEmail(email)
  if (emailError) return { success: false, error: emailError }

  const passwordError = validatePassword(password)
  if (passwordError) return { success: false, error: passwordError }

  const users = getUsers()
  const exists = users.some(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  )
  if (exists) {
    return { success: false, error: "An account with this email already exists" }
  }

  const now = new Date().toISOString()
  const newUser: User = {
    id: generateId(),
    email: email.toLowerCase().trim(),
    passwordHash: hashPassword(password),
    createdAt: now,
  }

  users.push(newUser)
  saveUsers(users)

  const session: Session = {
    userId: newUser.id,
    email: newUser.email,
    createdAt: now,
  }
  setSession(session)

  return {
    success: true,
    user: { id: newUser.id, email: newUser.email, createdAt: newUser.createdAt },
  }
}

export function login(email: string, password: string): AuthResult {
  const emailError = validateEmail(email)
  if (emailError) return { success: false, error: emailError }

  const passwordError = validatePassword(password)
  if (passwordError) return { success: false, error: passwordError }

  const users = getUsers()
  const user = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase().trim()
  )

  if (!user || user.passwordHash !== hashPassword(password)) {
    return { success: false, error: "Invalid email or password" }
  }

  const session: Session = {
    userId: user.id,
    email: user.email,
    createdAt: new Date().toISOString(),
  }
  setSession(session)

  return {
    success: true,
    user: { id: user.id, email: user.email, createdAt: user.createdAt },
  }
}

export function logout(): void {
  clearSessionStorage()
}
