import { createServerFn } from "@tanstack/react-start"
import { count } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { user } from "@/db/schema"
import { type AccountStatus, type Role, roles } from "@/modules/access"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { requireActor } from "@/server/auth/guard.server"

export interface DashboardOverview {
  pendingSignups: number
  activeByRole: Record<Role, number>
  totalUsers: number
}

/** Counts for the overview page. Admins and supervisors may read it. */
export const getDashboardOverview = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<DashboardOverview> => {
    await requireActor("dashboard:access")
    const rows = await getDatabase()
      .select({ role: user.role, status: user.status, n: count() })
      .from(user)
      .groupBy(user.role, user.status)

    const activeByRole = Object.fromEntries(roles.map((r) => [r, 0])) as Record<Role, number>
    let pendingSignups = 0
    let totalUsers = 0
    for (const row of rows as { role: Role; status: AccountStatus; n: number }[]) {
      totalUsers += row.n
      if (row.status === "pending") pendingSignups += row.n
      if (row.status === "active") activeByRole[row.role] += row.n
    }
    return { pendingSignups, activeByRole, totalUsers }
  })
