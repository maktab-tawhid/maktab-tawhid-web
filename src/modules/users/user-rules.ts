import { z } from "zod"

import { type AccountStatus, accountStatuses, type Role, roles } from "@/modules/access"

/** Input contracts for the user-management server functions. */

export const userIdSchema = z.object({ userId: z.string().min(1).max(36) })

export const listUsersSchema = z.object({
  status: z.enum([...accountStatuses, "all"]).default("all"),
  role: z.enum([...roles, "all"]).default("all"),
  q: z.string().trim().max(100).default(""),
})

export const rejectUserSchema = userIdSchema.extend({
  reason: z.string().trim().max(500).default(""),
})

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  // Normalise first, then validate, so " Ali@Example.ORG " is accepted as ali@example.org.
  email: z.string().trim().toLowerCase().max(191).pipe(z.email()),
  role: z.enum(roles),
})

export const updateUserSchema = userIdSchema.extend({
  role: z.enum(roles).optional(),
  /** Only active <-> disabled here; pending/rejected go through approve/reject. */
  status: z.enum(["active", "disabled"]).optional(),
})

export type ListUsersInput = z.input<typeof listUsersSchema>
export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>

export const userErrorCodes = [
  "NOT_FOUND",
  "EMAIL_TAKEN",
  "SELF_CHANGE",
  "LAST_ADMIN",
  "INVALID_TRANSITION",
] as const
export type UserErrorCode = (typeof userErrorCodes)[number]

export type UserActionResult = { ok: true } | { ok: false; code: UserErrorCode }

export const userErrorMessages: Record<UserErrorCode, string> = {
  NOT_FOUND: "این کاربر پیدا نشد؛ شاید حذف شده باشد.",
  EMAIL_TAKEN: "با این ایمیل قبلاً حساب ساخته شده است.",
  SELF_CHANGE: "نقش یا وضعیت حساب خودتان را نمی‌توانید تغییر دهید.",
  LAST_ADMIN: "سامانه باید دست‌کم یک مدیر فعال داشته باشد.",
  INVALID_TRANSITION: "این تغییر برای وضعیت فعلی کاربر ممکن نیست.",
}

interface Target {
  id: string
  role: Role
  status: AccountStatus
}

/**
 * Guards against locking the organisation out of its own dashboard:
 * nobody changes their own role or status, and the last active admin can be
 * neither demoted nor disabled.
 */
export function checkUserUpdate(input: {
  actorId: string
  target: Target
  change: { role?: Role; status?: "active" | "disabled" }
  activeAdminCount: number
}): UserErrorCode | null {
  const { actorId, target, change, activeAdminCount } = input
  const roleChanges = change.role !== undefined && change.role !== target.role
  const statusChanges = change.status !== undefined && change.status !== target.status
  if (!roleChanges && !statusChanges) return null
  if (target.id === actorId) return "SELF_CHANGE"
  if (statusChanges && target.status !== "active" && target.status !== "disabled") {
    return "INVALID_TRANSITION"
  }
  const losesActiveAdmin =
    target.role === "admin" &&
    target.status === "active" &&
    ((roleChanges && change.role !== "admin") || (statusChanges && change.status === "disabled"))
  if (losesActiveAdmin && activeAdminCount <= 1) return "LAST_ADMIN"
  return null
}

/** Approve: pending or previously rejected signups become active. */
export function canApprove(status: AccountStatus): boolean {
  return status === "pending" || status === "rejected"
}

/** Reject: only signups still waiting. */
export function canReject(status: AccountStatus): boolean {
  return status === "pending"
}
