export interface User {
  id: string
  email: string
  passwordHash: string
  createdAt: string
}

export interface Session {
  userId: string
  email: string
  createdAt: string
}

export interface AuthResult {
  success: boolean
  error?: string
  user?: Omit<User, "passwordHash">
}
