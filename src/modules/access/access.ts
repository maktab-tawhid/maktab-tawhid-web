/**
 * Roles and permissions for the v1 dashboard (requirement §1, scope review G1).
 *
 * - researcher (محقق): member; reads members-only content and submits
 *   articles for admin review (kept from the old site, confirmed 30 Nov).
 * - supervisor (ناظر): member; reads members-only content and, read-only,
 *   the dashboard overview and the messages inbox.
 * - admin (مدیر): everything. Never offered on the signup form.
 */
export const roles = ["researcher", "supervisor", "admin"] as const
export type Role = (typeof roles)[number]

/** Roles a visitor may choose when signing up. */
export const signupRoles = ["researcher", "supervisor"] as const satisfies readonly Role[]
export type SignupRole = (typeof signupRoles)[number]

export const accountStatuses = ["pending", "active", "rejected", "disabled"] as const
export type AccountStatus = (typeof accountStatuses)[number]

export const permissions = [
  "members:read",
  /** Send an article for review; it goes live only after an admin approves it. */
  "articles:submit",
  "dashboard:access",
  "messages:read",
  "messages:manage",
  "chat:reply",
  "users:manage",
  "content:manage",
  "settings:manage",
] as const

export type Permission = (typeof permissions)[number]

export interface Actor {
  id: string
  role: Role
  status: AccountStatus
}

const rolePermissions = {
  admin: permissions,
  supervisor: ["members:read", "dashboard:access", "messages:read"],
  // dashboard:access only opens "my articles"; every other section needs more.
  researcher: ["members:read", "articles:submit", "dashboard:access"],
} as const satisfies Record<Role, readonly Permission[]>

export class AuthorizationError extends Error {
  readonly code = "FORBIDDEN"

  constructor(permission: Permission) {
    super(`Missing permission: ${permission}`)
    this.name = "AuthorizationError"
  }
}

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (roles as readonly string[]).includes(value)
}

export function isSignupRole(value: unknown): value is SignupRole {
  return typeof value === "string" && (signupRoles as readonly string[]).includes(value)
}

export function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === "string" && (accountStatuses as readonly string[]).includes(value)
}

/** Only active accounts hold any permission; pending, rejected and disabled hold none. */
export function can(actor: Actor | null | undefined, permission: Permission): boolean {
  if (actor?.status !== "active") return false
  return (rolePermissions[actor.role] as readonly Permission[]).includes(permission)
}

export function requirePermission(actor: Actor | null | undefined, permission: Permission): void {
  if (!can(actor, permission)) {
    throw new AuthorizationError(permission)
  }
}

export function permissionsFor(actor: Actor | null | undefined): Permission[] {
  return permissions.filter((p) => can(actor, p))
}

/** True when the actor holds at least one of the permissions. */
export function canAny(actor: Actor | null | undefined, list: readonly Permission[]): boolean {
  return list.some((p) => can(actor, p))
}

/**
 * Where a user lands after signing in: staff go to the dashboard, researchers
 * go to the site (they reach "my articles" from the header link).
 */
export function homePathFor(actor: Actor | null | undefined): "/admin" | "/" {
  return canAny(actor, ["users:manage", "messages:read"]) ? "/admin" : "/"
}

export const roleLabels: Record<Role, string> = {
  researcher: "محقق",
  supervisor: "ناظر",
  admin: "مدیر",
}

export const statusLabels: Record<AccountStatus, string> = {
  pending: "در انتظار تأیید",
  active: "فعال",
  rejected: "رد شده",
  disabled: "غیرفعال",
}
