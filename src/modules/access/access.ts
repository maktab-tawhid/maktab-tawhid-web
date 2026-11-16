export const roles = ["admin", "editor", "author"] as const

export type Role = (typeof roles)[number]

export const permissions = [
  "content:read",
  "content:create",
  "content:update:own",
  "content:update:any",
  "content:publish",
  "media:manage",
  "users:manage",
  "settings:manage",
] as const

export type Permission = (typeof permissions)[number]

export interface Actor {
  id: string
  roles: readonly Role[]
}

export interface AuthorizationContext {
  ownerId?: string
}

export interface AuthorizationPolicy {
  can(actor: Actor | null, permission: Permission, context?: AuthorizationContext): boolean
  require(actor: Actor | null, permission: Permission, context?: AuthorizationContext): void
}

const rolePermissions = {
  admin: permissions,
  editor: [
    "content:read",
    "content:create",
    "content:update:own",
    "content:update:any",
    "content:publish",
    "media:manage",
  ],
  author: ["content:read", "content:create", "content:update:own", "media:manage"],
} as const satisfies Record<Role, readonly Permission[]>

export class AuthorizationError extends Error {
  readonly code = "FORBIDDEN"

  constructor(permission: Permission) {
    super(`Missing permission: ${permission}`)
    this.name = "AuthorizationError"
  }
}

export function can(
  actor: Actor | null,
  permission: Permission,
  context: AuthorizationContext = {},
): boolean {
  if (!actor) {
    return false
  }

  if (permission === "content:update:own" && (!context.ownerId || context.ownerId !== actor.id)) {
    return actor.roles.some((role) =>
      (rolePermissions[role] as readonly Permission[]).includes("content:update:any"),
    )
  }

  return actor.roles.some((role) =>
    (rolePermissions[role] as readonly Permission[]).includes(permission),
  )
}

export function requirePermission(
  actor: Actor | null,
  permission: Permission,
  context?: AuthorizationContext,
): void {
  if (!can(actor, permission, context)) {
    throw new AuthorizationError(permission)
  }
}

export const authorizationPolicy: AuthorizationPolicy = {
  can,
  require: requirePermission,
}
