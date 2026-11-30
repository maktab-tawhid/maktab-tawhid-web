import "@tanstack/react-start/server-only"

import { randomBytes } from "node:crypto"
import { getCookie, setCookie, setResponseHeader } from "@tanstack/react-start/server"
import { and, eq, inArray, lt } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { chatConversation, chatMessage, siteSetting } from "@/db/schema"
import { CHAT_COOKIE, RETENTION_DAYS } from "@/modules/chat/chat-rules"
import { adminsOnlineNow } from "@/server/chat-hub.server"
import { conversationForCookie, hashSecret } from "@/server/chat-identity.server"

/* ------------------------------------------------------- Visitor identity */

export { hashSecret }

/** A new conversation id and the secret only the visitor's browser keeps. */
export function newConversationKeys() {
  return { id: crypto.randomUUID(), secret: randomBytes(32).toString("base64url") }
}

export function setChatCookie(id: string, secret: string) {
  writeChatCookie(`${id}.${secret}`)
}

/** Push the cookie's expiry forward while the visitor keeps chatting. */
export function renewChatCookie() {
  const raw = getCookie(CHAT_COOKIE)
  if (raw) writeChatCookie(raw)
}

function writeChatCookie(value: string) {
  setCookie(CHAT_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    // Read directly: the chat must not depend on the email settings being valid.
    secure: (process.env.APP_URL ?? "").startsWith("https://"),
    path: "/",
    maxAge: RETENTION_DAYS * 24 * 60 * 60,
  })
}

/** The visitor's conversation, if their cookie matches one. */
export function visitorConversation() {
  return conversationForCookie(getCookie(CHAT_COOKIE))
}

/** Chat polls are per-visitor/per-admin: never let a proxy or CDN cache them. */
export function noStore() {
  setResponseHeader("Cache-Control", "private, no-store")
}

/* --------------------------------------------------------------- Presence */

/**
 * An admin is online while at least one admin has /admin/chat open with a
 * live WebSocket (see chat-hub.server.ts). Async for callers' convenience.
 */
export async function adminsOnline(): Promise<boolean> {
  return adminsOnlineNow()
}

/* ------------------------------------------------------------ Email budget */

const NOTIFY_KEY = "chat_notify_budget"
/** At most this many "new chat" emails per hour, whatever the number of visitors. */
export const NOTIFY_PER_HOUR = 6

/** Spend one unit of the hourly email budget; false when it is used up. */
export async function takeNotifyBudget(): Promise<boolean> {
  const db = getDatabase()
  const hour = new Date().toISOString().slice(0, 13)
  const [row] = await db
    .select({ value: siteSetting.value })
    .from(siteSetting)
    .where(eq(siteSetting.key, NOTIFY_KEY))
    .limit(1)
  const used = row?.value.hour === hour && typeof row.value.count === "number" ? row.value.count : 0
  if (used >= NOTIFY_PER_HOUR) return false
  const value = { hour, count: used + 1 }
  await db
    .insert(siteSetting)
    .values({ key: NOTIFY_KEY, value })
    .onDuplicateKeyUpdate({ set: { value } })
  return true
}

/* -------------------------------------------------------------- Retention */

let lastPurge = 0

/** Delete conversations idle for RETENTION_DAYS. Runs at most hourly, on dashboard use. */
export async function purgeOldChats() {
  const now = Date.now()
  if (now - lastPurge < 60 * 60_000) return
  lastPurge = now
  const db = getDatabase()
  const cutoff = new Date(now - RETENTION_DAYS * 24 * 60 * 60_000)
  const old = await db
    .select({ id: chatConversation.id })
    .from(chatConversation)
    .where(lt(chatConversation.lastMessageAt, cutoff))
    .limit(500)
  if (!old.length) return
  const ids = old.map((o) => o.id)
  // Conversations first (re-checking the cutoff, so one that just got a new
  // message survives), then only the messages of those actually deleted.
  await db
    .delete(chatConversation)
    .where(and(inArray(chatConversation.id, ids), lt(chatConversation.lastMessageAt, cutoff)))
  const survivors = await db
    .select({ id: chatConversation.id })
    .from(chatConversation)
    .where(inArray(chatConversation.id, ids))
  const gone = ids.filter((id) => !survivors.some((s) => s.id === id))
  if (gone.length) await db.delete(chatMessage).where(inArray(chatMessage.conversationId, gone))
}
