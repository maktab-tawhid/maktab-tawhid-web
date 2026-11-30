import { z } from "zod"

import { commentStatuses, contactStatuses, type MessageStatus, messageKinds } from "./catalog"

/**
 * Public forms (contact, article comments) and inbox actions. Pure; shared by
 * the forms and the server functions.
 *
 * Spam defences, all invisible to people:
 * - a honeypot field (`website`) that people never see or fill;
 * - a minimum fill time (bots submit instantly);
 * - a per-IP limit, counted in the database so it survives restarts.
 */

const email = z.string().trim().toLowerCase().max(191).pipe(z.email())

/** Fields every public form sends besides its own. */
const antiSpam = {
  /** Hidden honeypot; must stay empty. */
  website: z.string().max(200).default(""),
  /** Milliseconds between the form appearing and being sent. */
  elapsedMs: z.coerce.number().int().min(0).default(0),
}

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email,
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(5000),
  ...antiSpam,
})
export type ContactInput = z.input<typeof contactSchema>

export const commentSchema = z.object({
  articleId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  email,
  message: z.string().trim().min(5).max(3000),
  ...antiSpam,
})
export type CommentInput = z.input<typeof commentSchema>

export const MIN_FILL_MS = 3000
/** Default per-IP limit; FORM_RATE_LIMIT can change maxPerWindow (see request.server.ts). */
export const RATE_LIMIT = { windowMinutes: 10, maxPerWindow: 8 } as const

export type SubmitResult = { ok: true } | { ok: false; code: SubmitErrorCode }
export const submitErrorCodes = ["RATE_LIMITED", "NOT_FOUND", "INVALID"] as const
export type SubmitErrorCode = (typeof submitErrorCodes)[number]

export const submitErrorMessages: Record<SubmitErrorCode, string> = {
  RATE_LIMITED: "پیام‌های زیادی از این دستگاه رسیده است. لطفاً چند دقیقهٔ دیگر دوباره تلاش کنید.",
  NOT_FOUND: "این مقاله پیدا نشد.",
  INVALID: "لطفاً همهٔ بخش‌ها را درست پر کنید.",
}

/**
 * True when a submission looks automated. Such submissions get a normal
 * "sent" answer but are dropped, so bots learn nothing.
 */
export function looksAutomated(input: { website: string; elapsedMs: number }): boolean {
  return input.website.trim() !== "" || input.elapsedMs < MIN_FILL_MS
}

/* ------------------------------------------------------------------ Inbox */

export const inboxListSchema = z.object({
  kind: z.enum(messageKinds).catch("contact"),
  status: z
    .enum(["new", "read", "archived", "pending", "approved", "rejected", "all"])
    .catch("all"),
})

export const messageActionSchema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(["new", "read", "archived", "pending", "approved", "rejected"]),
})

export const messageIdSchema = z.object({ id: z.coerce.number().int().positive() })

/** A status change must stay within the message's own kind. */
export function statusFitsKind(kind: "contact" | "comment", status: MessageStatus): boolean {
  return kind === "contact"
    ? (contactStatuses as readonly string[]).includes(status)
    : (commentStatuses as readonly string[]).includes(status)
}
