import { createServerFn } from "@tanstack/react-start"
import { hashPassword } from "better-auth/crypto"
import { and, count, desc, eq, like, or, type SQL } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { account, auditLog, session, user } from "@/db/schema"
import type { AccountStatus, Role } from "@/modules/access"
import { accountApprovedEmail, accountRejectedEmail } from "@/modules/mail/templates"
import { getAuth, WELCOME_MARKER } from "@/server/auth/auth.server"
import { requireActor } from "@/server/auth/guard.server"
import { closeAdminSockets } from "@/server/chat-hub.server"
import { appUrl, sendEmail } from "@/server/mail/mailer.server"

import {
  canApprove,
  canReject,
  checkUserUpdate,
  createUserSchema,
  listUsersSchema,
  rejectUserSchema,
  type UserActionResult,
  updateUserSchema,
  userIdSchema,
} from "./user-rules"

export interface UserListItem {
  id: string
  name: string
  email: string
  role: Role
  status: AccountStatus
  statusReason: string | null
  createdAt: string
  reviewedAt: string | null
}

const listColumns = {
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  statusReason: user.statusReason,
  createdAt: user.createdAt,
  reviewedAt: user.reviewedAt,
}

function toListItem(row: {
  id: string
  name: string
  email: string
  role: Role
  status: AccountStatus
  statusReason: string | null
  createdAt: Date
  reviewedAt: Date | null
}): UserListItem {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
  }
}

async function findUser(userId: string) {
  const [row] = await getDatabase()
    .select(listColumns)
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  return row
}

async function audit(
  actorId: string,
  action: string,
  targetId: string,
  details?: Record<string, unknown>,
) {
  await getDatabase()
    .insert(auditLog)
    .values({ actorId, action, targetType: "user", targetId, details })
}

/** Users for the dashboard tables, newest first. Admin only. */
export const listUsers = createServerFn({ method: "GET" })
  .validator(listUsersSchema)
  .handler(async ({ data }): Promise<UserListItem[]> => {
    await requireActor("users:manage")
    const filters: SQL[] = []
    if (data.status !== "all") filters.push(eq(user.status, data.status))
    if (data.role !== "all") filters.push(eq(user.role, data.role))
    if (data.q) {
      const term = `%${data.q.replace(/[%_\\]/g, "\\$&")}%`
      const match = or(like(user.name, term), like(user.email, term))
      if (match) filters.push(match)
    }
    const rows = await getDatabase()
      .select(listColumns)
      .from(user)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(user.createdAt))
      .limit(500)
    return rows.map(toListItem)
  })

/** Approve a pending (or previously rejected) signup and email the applicant. */
export const approveUser = createServerFn({ method: "POST" })
  .validator(userIdSchema)
  .handler(async ({ data }): Promise<UserActionResult> => {
    const actor = await requireActor("users:manage")
    const target = await findUser(data.userId)
    if (!target) return { ok: false, code: "NOT_FOUND" }
    if (!canApprove(target.status)) return { ok: false, code: "INVALID_TRANSITION" }

    await getDatabase()
      .update(user)
      .set({ status: "active", statusReason: null, reviewedAt: new Date(), reviewedBy: actor.id })
      .where(eq(user.id, target.id))
    await audit(actor.id, "user.approved", target.id, { from: target.status })
    await sendEmail(
      target.email,
      accountApprovedEmail({ name: target.name, loginUrl: appUrl("/auth") }),
    )
    return { ok: true }
  })

/** Reject a pending signup, optionally with a reason that is emailed to the applicant. */
export const rejectUser = createServerFn({ method: "POST" })
  .validator(rejectUserSchema)
  .handler(async ({ data }): Promise<UserActionResult> => {
    const actor = await requireActor("users:manage")
    const target = await findUser(data.userId)
    if (!target) return { ok: false, code: "NOT_FOUND" }
    if (!canReject(target.status)) return { ok: false, code: "INVALID_TRANSITION" }

    await getDatabase()
      .update(user)
      .set({
        status: "rejected",
        statusReason: data.reason || null,
        reviewedAt: new Date(),
        reviewedBy: actor.id,
      })
      .where(eq(user.id, target.id))
    await audit(actor.id, "user.rejected", target.id, { reason: data.reason || null })
    await sendEmail(target.email, accountRejectedEmail({ name: target.name, reason: data.reason }))
    return { ok: true }
  })

/**
 * Create an active account with any role (§1: admins exist only this way).
 * No password is chosen by the admin: the new user gets an email link to set one.
 */
export const createUser = createServerFn({ method: "POST" })
  .validator(createUserSchema)
  .handler(async ({ data }): Promise<UserActionResult> => {
    const actor = await requireActor("users:manage")
    const db = getDatabase()
    const [existing] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, data.email))
      .limit(1)
    if (existing) return { ok: false, code: "EMAIL_TAKEN" }

    const userId = crypto.randomUUID()
    await db.insert(user).values({
      id: userId,
      name: data.name,
      email: data.email,
      emailVerified: true,
      role: data.role,
      status: "active",
      reviewedAt: new Date(),
      reviewedBy: actor.id,
    })
    // Credential row with an unguessable placeholder password; the user replaces it
    // through the emailed link.
    await db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: await hashPassword(`${crypto.randomUUID()}${crypto.randomUUID()}`),
    })
    await audit(actor.id, "user.created", userId, { role: data.role })

    // Better Auth issues the token and calls sendResetPassword, which picks the
    // welcome template because of the marker in redirectTo.
    await getAuth().api.requestPasswordReset({
      body: { email: data.email, redirectTo: `/auth/reset?${WELCOME_MARKER}` },
    })
    return { ok: true }
  })

/** Change role and/or enable/disable an account. Disabling signs the user out everywhere. */
export const updateUser = createServerFn({ method: "POST" })
  .validator(updateUserSchema)
  .handler(async ({ data }): Promise<UserActionResult> => {
    const actor = await requireActor("users:manage")
    const db = getDatabase()
    const target = await findUser(data.userId)
    if (!target) return { ok: false, code: "NOT_FOUND" }

    const [admins] = await db
      .select({ n: count() })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.status, "active")))
    const problem = checkUserUpdate({
      actorId: actor.id,
      target,
      change: { role: data.role, status: data.status },
      activeAdminCount: admins?.n ?? 0,
    })
    if (problem) return { ok: false, code: problem }

    const patch: Partial<typeof user.$inferInsert> = {}
    if (data.role && data.role !== target.role) patch.role = data.role
    if (data.status && data.status !== target.status) patch.status = data.status
    if (Object.keys(patch).length === 0) return { ok: true }

    await db.update(user).set(patch).where(eq(user.id, target.id))
    if (patch.status === "disabled") await db.delete(session).where(eq(session.userId, target.id))
    // Live chat: a disabled or demoted admin stops receiving conversations at once.
    if (patch.status === "disabled" || patch.role) closeAdminSockets(target.id)
    await audit(actor.id, "user.updated", target.id, {
      ...(patch.role ? { role: { from: target.role, to: patch.role } } : {}),
      ...(patch.status ? { status: { from: target.status, to: patch.status } } : {}),
    })
    return { ok: true }
  })

/** Email the user a link to set a new password (e.g. they lost the welcome email). */
export const sendPasswordReset = createServerFn({ method: "POST" })
  .validator(userIdSchema)
  .handler(async ({ data }): Promise<UserActionResult> => {
    const actor = await requireActor("users:manage")
    const target = await findUser(data.userId)
    if (!target) return { ok: false, code: "NOT_FOUND" }
    await getAuth().api.requestPasswordReset({
      body: { email: target.email, redirectTo: "/auth/reset" },
    })
    await audit(actor.id, "user.reset_link_sent", target.id)
    return { ok: true }
  })
