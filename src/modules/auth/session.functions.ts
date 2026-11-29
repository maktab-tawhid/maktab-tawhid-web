import { createServerFn } from "@tanstack/react-start"
import { getRequestHeaders } from "@tanstack/react-start/server"

import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { getAuth } from "@/server/auth/auth.server"

import { type SessionUser, toSessionUser } from "./auth-rules"

/** The signed-in user, or null. Used by the root route and route guards. */
export const getCurrentUser = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<SessionUser | null> => {
    try {
      const result = await getAuth().api.getSession({ headers: getRequestHeaders() })
      const current = toSessionUser(result?.user as Record<string, unknown> | undefined)
      // A user disabled after signing in loses access on the next request.
      return current && current.status === "active" ? current : null
    } catch (error) {
      // Public pages stay up when the database is unreachable; visitors are treated as signed out.
      console.error("[auth] session lookup failed", error)
      return null
    }
  })
