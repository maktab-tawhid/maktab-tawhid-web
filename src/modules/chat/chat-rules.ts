import { z } from "zod"

/**
 * Live chat (requirement §2: visitor messages reach the dashboard live and the
 * admin answers there). Hostinger shared hosting has no inbound WebSockets,
 * so both sides poll for messages newer than the last one they have.
 * Scope defaults (G9): the visitor gives a name first; when no admin is
 * online the conversation waits for a reply and admins get one email.
 * Pure; shared by the widget, the dashboard and the server.
 */

export const chatSenders = ["visitor", "admin"] as const
export type ChatSender = (typeof chatSenders)[number]

export const chatStatuses = ["open", "closed"] as const
export type ChatStatus = (typeof chatStatuses)[number]

/**
 * Messages are pushed over a WebSocket (see chat-socket-rules.ts). These
 * polling intervals (ms) are only the fallback while the socket is down.
 */
export const POLL = {
  visible: 3000,
  fallback: 5000,
  hidden: 15000,
  /** Dashboard sidebar badge when its socket is down. */
  badge: 30000,
} as const

/** Kept for the presence helper below (sockets now decide presence exactly). */
export const ONLINE_WINDOW_MS = 2 * 60_000
/** Conversations idle this long are deleted. */
export const RETENTION_DAYS = 90
/** New conversations per IP per 10 minutes, and messages per conversation per 10 minutes. */
export const CHAT_LIMITS = { conversationsPerIp: 3, messagesPerConversation: 30, windowMinutes: 10 }

export const MESSAGE_MAX = 2000

const body = z.string().trim().min(1).max(MESSAGE_MAX)

export const startChatSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(191)
    .default("")
    .refine((v) => v === "" || z.email().safeParse(v).success, "INVALID_EMAIL"),
  message: body,
  /** Honeypot and fill time, as on the contact form. */
  website: z.string().max(200).default(""),
  elapsedMs: z.coerce.number().int().min(0).default(0),
})
export type StartChatInput = z.input<typeof startChatSchema>

export const sendChatSchema = z.object({ message: body })

export const pollSchema = z.object({ after: z.coerce.number().int().min(0).default(0) })

export const conversationIdSchema = z.object({ id: z.uuid() })
/**
 * `visible`: the admin's tab is in front. Only then does polling count as
 * "online" and mark messages read, so a forgotten background tab does neither.
 */
export const adminListSchema = z.object({
  visible: z.boolean().default(true),
  /** A conversation to include even if it is older than the list's first 100. */
  include: z.uuid().optional(),
})
export const adminPollSchema = conversationIdSchema.extend({
  after: z.coerce.number().int().min(0).default(0),
  visible: z.boolean().default(true),
})
export const adminReplySchema = conversationIdSchema.extend({ message: body })
export const conversationStatusSchema = conversationIdSchema.extend({
  status: z.enum(chatStatuses),
})

export const chatErrorCodes = ["RATE_LIMITED", "NO_CHAT", "INVALID"] as const
export type ChatErrorCode = (typeof chatErrorCodes)[number]
export const chatErrorMessages: Record<ChatErrorCode, string> = {
  RATE_LIMITED: "از این دستگاه پیام یا گفتگوی زیادی فرستاده شده است. لطفاً چند دقیقه صبر کنید.",
  NO_CHAT: "گفتگو پیدا نشد. لطفاً دوباره شروع کنید.",
  INVALID: "پیام فرستاده نشد. دوباره تلاش کنید.",
}

/** Cookie holding the visitor's conversation: "<conversationId>.<secret>". */
export const CHAT_COOKIE = "mt_chat"

export function parseChatCookie(value: string | undefined): { id: string; secret: string } | null {
  if (!value) return null
  const [id, secret, ...rest] = value.split(".")
  if (rest.length || !id || !secret) return null
  if (!z.uuid().safeParse(id).success || !/^[A-Za-z0-9_-]{32,64}$/.test(secret)) return null
  return { id, secret }
}

export function isOnline(lastSeen: Date | string | null | undefined, now = Date.now()): boolean {
  if (!lastSeen) return false
  return now - new Date(lastSeen).getTime() < ONLINE_WINDOW_MS
}

/**
 * Cursor to ask the server with: a little before the last id seen, because
 * auto-increment ids from two near-simultaneous inserts can commit out of
 * order. Clients drop the duplicates by id.
 */
export function pollCursor(lastId: number): number {
  return Math.max(0, lastId - 20)
}

/** Next poll delay: fast while the page is visible, slow in a background tab. */
export function pollDelay(visible: boolean): number {
  return visible ? POLL.visible : POLL.hidden
}
