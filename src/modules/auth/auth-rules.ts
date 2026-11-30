import {
  type AccountStatus,
  isAccountStatus,
  isRole,
  isSignupRole,
  type Role,
  type SignupRole,
} from "@/modules/access"

/**
 * Pure rules behind the auth hooks, kept free of Better Auth and the database
 * so they can be unit-tested.
 */

/** Signup may only ask for researcher or supervisor, and always starts pending (§1). */
export function sanitizeSignup(requestedRole: unknown): { role: SignupRole; status: "pending" } {
  return { role: isSignupRole(requestedRole) ? requestedRole : "researcher", status: "pending" }
}

export const loginBlockCodes = {
  pending: "ACCOUNT_PENDING",
  rejected: "ACCOUNT_REJECTED",
  disabled: "ACCOUNT_DISABLED",
} as const satisfies Record<Exclude<AccountStatus, "active">, string>

export type LoginBlockCode = (typeof loginBlockCodes)[keyof typeof loginBlockCodes]

/** Returns the reason a user may not sign in, or null when the account is active. */
export function loginBlockFor(status: unknown): LoginBlockCode | null {
  if (status === "active") return null
  if (isAccountStatus(status)) return loginBlockCodes[status as Exclude<AccountStatus, "active">]
  return loginBlockCodes.pending
}

export interface SessionUser {
  id: string
  name: string
  email: string
  role: Role
  status: AccountStatus
}

/** Narrows whatever the auth library returns into the app's user shape. */
export function toSessionUser(raw: Record<string, unknown> | null | undefined): SessionUser | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.email !== "string") return null
  return {
    id: raw.id,
    name: typeof raw.name === "string" ? raw.name : "",
    email: raw.email,
    role: isRole(raw.role) ? raw.role : "researcher",
    status: isAccountStatus(raw.status) ? raw.status : "pending",
  }
}

/**
 * Only same-site paths are allowed as a post-login destination
 * ("/library", "/api/files/…"); anything else (other hosts, "//evil",
 * "/\\evil", javascript:) falls back to null.
 */
export function safeRedirect(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 512) return null
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null
  // biome-ignore lint/suspicious/noControlCharactersInRegex: reject control characters
  if (/[\u0000-\u001f\\]/.test(value)) return null
  return value
}
