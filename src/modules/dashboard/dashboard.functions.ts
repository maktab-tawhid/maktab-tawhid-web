import { createServerFn } from "@tanstack/react-start"
import { and, count, eq } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { article, book, journalIssue, message, scholar, user } from "@/db/schema"
import { type AccountStatus, can, canAny, type Role, roles } from "@/modules/access"
import type { ArticleStatus } from "@/modules/content/catalog"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { requireActor } from "@/server/auth/guard.server"

export interface DashboardOverview {
  /** Staff only (admins and supervisors). */
  users: { pendingSignups: number; activeByRole: Record<Role, number>; totalUsers: number } | null
  /** Content managers only. */
  content: { scholars: number; issues: number; books: number; pendingArticles: number } | null
  /** Staff with inbox access: unhandled contact messages and comments. */
  inbox: { newContacts: number; pendingComments: number } | null
  /** Researchers: their own submissions by status. */
  myArticles: Record<ArticleStatus, number> | null
}

/** Counts for the overview page; each block only for those allowed to see it. */
export const getDashboardOverview = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<DashboardOverview> => {
    const actor = await requireActor("dashboard:access")
    const db = getDatabase()
    const overview: DashboardOverview = {
      users: null,
      content: null,
      inbox: null,
      myArticles: null,
    }

    if (canAny(actor, ["users:manage", "messages:read"])) {
      const rows = await db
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
      overview.users = { pendingSignups, activeByRole, totalUsers }
    }

    if (can(actor, "messages:read")) {
      const [[contacts], [comments]] = await Promise.all([
        db
          .select({ n: count() })
          .from(message)
          .where(and(eq(message.kind, "contact"), eq(message.status, "new"))),
        db
          .select({ n: count() })
          .from(message)
          .where(and(eq(message.kind, "comment"), eq(message.status, "pending"))),
      ])
      overview.inbox = { newContacts: contacts?.n ?? 0, pendingComments: comments?.n ?? 0 }
    }

    if (can(actor, "content:manage")) {
      const [[s], [i], [b], [p]] = await Promise.all([
        db.select({ n: count() }).from(scholar),
        db.select({ n: count() }).from(journalIssue),
        db.select({ n: count() }).from(book),
        db.select({ n: count() }).from(article).where(eq(article.status, "pending")),
      ])
      overview.content = {
        scholars: s?.n ?? 0,
        issues: i?.n ?? 0,
        books: b?.n ?? 0,
        pendingArticles: p?.n ?? 0,
      }
    } else if (can(actor, "articles:submit")) {
      const rows = await db
        .select({ status: article.status, n: count() })
        .from(article)
        .where(eq(article.submittedBy, actor.id))
        .groupBy(article.status)
      const mine = { pending: 0, published: 0, rejected: 0 }
      for (const r of rows) mine[r.status] = r.n
      overview.myArticles = mine
    }

    return overview
  })
