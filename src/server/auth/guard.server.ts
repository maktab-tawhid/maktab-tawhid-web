import "@tanstack/react-start/server-only"

import { getRequestHeaders } from "@tanstack/react-start/server"

import { type Permission, requirePermission } from "@/modules/access"
import { type SessionUser, toSessionUser } from "@/modules/auth"

import { getAuth } from "./auth.server"

/**
 * Server-side gate for every dashboard server function: reads the session from
 * the request cookie and throws AuthorizationError unless the user is active
 * and holds the permission. Route guards only decide what to render.
 */
export async function requireActor(permission: Permission): Promise<SessionUser> {
  const result = await getAuth().api.getSession({ headers: getRequestHeaders() })
  const actor = toSessionUser(result?.user as Record<string, unknown> | undefined)
  requirePermission(actor, permission)
  return actor as SessionUser
}

/** The signed-in user for public pages, or null. Never throws. */
export async function getViewer(headers?: Headers): Promise<SessionUser | null> {
  try {
    const result = await getAuth().api.getSession({ headers: headers ?? getRequestHeaders() })
    return toSessionUser(result?.user as Record<string, unknown> | undefined)
  } catch {
    return null
  }
}
