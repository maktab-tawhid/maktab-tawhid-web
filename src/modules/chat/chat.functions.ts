import { createServerFn } from "@tanstack/react-start"
import { and, asc, count, desc, eq, gt, gte, inArray, isNull, max, sql } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { chatConversation, chatMessage, user } from "@/db/schema"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { newChatAdminEmail } from "@/modules/mail/templates"
import { looksAutomated } from "@/modules/messages/message-rules"
import { getViewer, requireActor } from "@/server/auth/guard.server"
import {
  adminsOnline,
  hashSecret,
  newConversationKeys,
  noStore,
  purgeOldChats,
  renewChatCookie,
  setChatCookie,
  takeNotifyBudget,
  visitorConversation,
} from "@/server/chat.server"
import { markAdminPolled, publishToAdmins, publishToVisitor } from "@/server/chat-hub.server"
import { appUrl, sendEmail } from "@/server/mail/mailer.server"
import { clientIpHash, limitsDisabled } from "@/server/request.server"

import {
  adminListSchema,
  adminPollSchema,
  adminReplySchema,
  CHAT_LIMITS,
  type ChatErrorCode,
  type ChatSender,
  type ChatStatus,
  conversationStatusSchema,
  pollSchema,
  sendChatSchema,
  startChatSchema,
} from "./chat-rules"

export interface ChatLine {
  id: number
  sender: ChatSender
  body: string
  createdAt: string
}

const toLine = (m: {
  id: number
  sender: ChatSender
  body: string
  createdAt: Date
}): ChatLine => ({
  id: m.id,
  sender: m.sender,
  body: m.body,
  createdAt: m.createdAt.toISOString(),
})

/** Deliver a saved line to the visitor's open tabs and to every admin socket. */
function publishLine(conversationId: string, line: ChatLine) {
  publishToVisitor(conversationId, { type: "message", line })
  publishToAdmins({ type: "message", conversationId, line })
}

async function linesAfter(conversationId: string, after: number): Promise<ChatLine[]> {
  const rows = await getDatabase()
    .select({
      id: chatMessage.id,
      sender: chatMessage.sender,
      body: chatMessage.body,
      createdAt: chatMessage.createdAt,
    })
    .from(chatMessage)
    .where(and(eq(chatMessage.conversationId, conversationId), gt(chatMessage.id, after)))
    .orderBy(asc(chatMessage.id))
    .limit(200)
  return rows.map(toLine)
}

/** One email per conversation, only while no admin has the dashboard open. */
async function notifyIfOffline(
  conv: { id: string; name: string; email: string | null },
  message: string,
) {
  try {
    if (await adminsOnline()) return
    const db = getDatabase()
    // Claim the notification atomically so two requests never both send it.
    const [claim] = await db
      .update(chatConversation)
      .set({ notifiedAt: new Date() })
      .where(and(eq(chatConversation.id, conv.id), isNull(chatConversation.notifiedAt)))
    if (!claim || claim.affectedRows === 0) return
    // A global cap, so rotating IPs cannot flood the admins' mailboxes.
    if (!(await takeNotifyBudget())) return
    const admins = await db
      .select({ email: user.email })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.status, "active")))
    const mail = newChatAdminEmail({
      name: conv.name,
      email: conv.email,
      message,
      chatUrl: appUrl(`/admin/chat?c=${conv.id}`),
    })
    await Promise.all(admins.map((a) => sendEmail(a.email, mail)))
  } catch (error) {
    console.error("[chat] could not notify admins", error)
  }
}

/* ---------------------------------------------------------------- Visitor */

export interface VisitorChat {
  conversation: { status: ChatStatus; name: string } | null
  messages: ChatLine[]
  adminsOnline: boolean
}

/** The widget's poll: new lines in this browser's conversation (cookie), if any. */
export const getMyChat = createServerFn({ method: "GET" })
  .validator(pollSchema)
  .handler(async ({ data }): Promise<VisitorChat> => {
    noStore()
    const [conv, online] = await Promise.all([visitorConversation(), adminsOnline()])
    if (!conv) return { conversation: null, messages: [], adminsOnline: online }
    return {
      conversation: { status: conv.status, name: conv.name },
      messages: await linesAfter(conv.id, data.after),
      adminsOnline: online,
    }
  })

export type ChatResult = { ok: true } | { ok: false; code: ChatErrorCode }

async function tooManyMessages(conversationId: string) {
  if (limitsDisabled()) return false
  const since = new Date(Date.now() - CHAT_LIMITS.windowMinutes * 60_000)
  const [row] = await getDatabase()
    .select({ n: count() })
    .from(chatMessage)
    .where(
      and(
        eq(chatMessage.conversationId, conversationId),
        eq(chatMessage.sender, "visitor"),
        gte(chatMessage.createdAt, since),
      ),
    )
  return (row?.n ?? 0) >= CHAT_LIMITS.messagesPerConversation
}

async function addVisitorMessage(conv: { id: string }, message: string) {
  const db = getDatabase()
  const createdAt = new Date()
  const [inserted] = await db
    .insert(chatMessage)
    .values({ conversationId: conv.id, sender: "visitor", body: message, createdAt })
    .$returningId()
  await db
    .update(chatConversation)
    .set({
      status: "open",
      lastMessageAt: new Date(),
      unreadForAdmin: sql`${chatConversation.unreadForAdmin} + 1`,
    })
    .where(eq(chatConversation.id, conv.id))
  if (inserted) {
    publishLine(conv.id, {
      id: inserted.id,
      sender: "visitor",
      body: message,
      createdAt: createdAt.toISOString(),
    })
  }
}

/** First message: creates the conversation (name required, email optional) and sets the cookie. */
export const startChat = createServerFn({ method: "POST" })
  .validator(startChatSchema)
  .handler(async ({ data }): Promise<ChatResult> => {
    if (looksAutomated(data)) return { ok: true }
    const db = getDatabase()

    // Already chatting in this browser: just add the message.
    const existing = await visitorConversation()
    if (existing) {
      if (await tooManyMessages(existing.id)) return { ok: false, code: "RATE_LIMITED" }
      await addVisitorMessage(existing, data.message)
      return { ok: true }
    }

    const ipHash = clientIpHash()
    const since = new Date(Date.now() - CHAT_LIMITS.windowMinutes * 60_000)
    const [recent] = await db
      .select({ n: count() })
      .from(chatConversation)
      .where(and(eq(chatConversation.ipHash, ipHash), gte(chatConversation.createdAt, since)))
    if (!limitsDisabled() && (recent?.n ?? 0) >= CHAT_LIMITS.conversationsPerIp) {
      return { ok: false, code: "RATE_LIMITED" }
    }

    const viewer = await getViewer()
    const { id, secret } = newConversationKeys()
    const conv = { id, name: data.name, email: data.email || viewer?.email || null }
    await db.insert(chatConversation).values({
      ...conv,
      secretHash: hashSecret(secret),
      userId: viewer?.id ?? null,
      ipHash,
    })
    await addVisitorMessage(conv, data.message)
    setChatCookie(id, secret)
    // Don't make the visitor wait for the mail server.
    void notifyIfOffline(conv, data.message)
    return { ok: true }
  })

export const sendChat = createServerFn({ method: "POST" })
  .validator(sendChatSchema)
  .handler(async ({ data }): Promise<ChatResult> => {
    const conv = await visitorConversation()
    if (!conv) return { ok: false, code: "NO_CHAT" }
    if (await tooManyMessages(conv.id)) return { ok: false, code: "RATE_LIMITED" }
    await addVisitorMessage(conv, data.message)
    renewChatCookie()
    if (!conv.lastAdminReplyAt) void notifyIfOffline(conv, data.message)
    return { ok: true }
  })

/* ------------------------------------------------------------------ Admin */

export interface ConversationSummary {
  id: string
  name: string
  email: string | null
  status: ChatStatus
  unread: number
  lastMessageAt: string
  lastAdminReplyAt: string | null
  preview: string
  previewFrom: ChatSender | null
}

/** Conversation list for /admin/chat, newest activity first. */
export const listChats = createServerFn({ method: "GET" })
  .validator(adminListSchema)
  .handler(async ({ data }): Promise<ConversationSummary[]> => {
    await requireActor("chat:reply")
    noStore()
    // Socket fallback: a visible chat page that polls still counts as online.
    if (data.visible) markAdminPolled()
    await purgeOldChats()
    const db = getDatabase()
    const convs = await db
      .select()
      .from(chatConversation)
      .orderBy(desc(chatConversation.lastMessageAt))
      .limit(100)
    if (data.include && !convs.some((c) => c.id === data.include)) {
      const [extra] = await db
        .select()
        .from(chatConversation)
        .where(eq(chatConversation.id, data.include))
        .limit(1)
      if (extra) convs.push(extra)
    }
    if (!convs.length) return []

    const ids = convs.map((c) => c.id)
    const lastIds = await db
      .select({ conversationId: chatMessage.conversationId, id: max(chatMessage.id) })
      .from(chatMessage)
      .where(inArray(chatMessage.conversationId, ids))
      .groupBy(chatMessage.conversationId)
    const wanted = lastIds.map((l) => l.id).filter((id): id is number => id !== null)
    const lasts = wanted.length
      ? await db
          .select({
            conversationId: chatMessage.conversationId,
            sender: chatMessage.sender,
            body: chatMessage.body,
          })
          .from(chatMessage)
          .where(inArray(chatMessage.id, wanted))
      : []

    return convs.map((c) => {
      const last = lasts.find((l) => l.conversationId === c.id)
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        status: c.status,
        unread: c.unreadForAdmin,
        lastMessageAt: c.lastMessageAt.toISOString(),
        lastAdminReplyAt: c.lastAdminReplyAt ? c.lastAdminReplyAt.toISOString() : null,
        preview: last ? last.body.slice(0, 120) : "",
        previewFrom: last?.sender ?? null,
      }
    })
  })

export interface AdminChatPoll {
  found: boolean
  messages: ChatLine[]
}

/** New lines in one conversation; opening it clears its unread count. */
export const getChat = createServerFn({ method: "GET" })
  .validator(adminPollSchema)
  .handler(async ({ data }): Promise<AdminChatPoll> => {
    await requireActor("chat:reply")
    noStore()
    const db = getDatabase()
    const [conv] = await db
      .select({ id: chatConversation.id, unread: chatConversation.unreadForAdmin })
      .from(chatConversation)
      .where(eq(chatConversation.id, data.id))
      .limit(1)
    if (!conv) return { found: false, messages: [] }
    const messages = await linesAfter(conv.id, data.after)
    // Only a tab the admin is looking at marks the conversation read.
    if (data.visible && conv.unread > 0) {
      await db
        .update(chatConversation)
        .set({ unreadForAdmin: 0 })
        .where(eq(chatConversation.id, conv.id))
      publishToAdmins({ type: "conversation", conversationId: conv.id })
    }
    return { found: true, messages }
  })

export const replyChat = createServerFn({ method: "POST" })
  .validator(adminReplySchema)
  .handler(async ({ data }): Promise<ChatResult> => {
    const actor = await requireActor("chat:reply")
    const db = getDatabase()
    const [conv] = await db
      .select({ id: chatConversation.id })
      .from(chatConversation)
      .where(eq(chatConversation.id, data.id))
      .limit(1)
    if (!conv) return { ok: false, code: "NO_CHAT" }
    const now = new Date()
    const [inserted] = await db
      .insert(chatMessage)
      .values({
        conversationId: conv.id,
        sender: "admin",
        adminId: actor.id,
        body: data.message,
        createdAt: now,
      })
      .$returningId()
    await db
      .update(chatConversation)
      .set({ status: "open", lastMessageAt: now, lastAdminReplyAt: now, unreadForAdmin: 0 })
      .where(eq(chatConversation.id, conv.id))
    if (inserted) {
      publishLine(conv.id, {
        id: inserted.id,
        sender: "admin",
        body: data.message,
        createdAt: now.toISOString(),
      })
    }
    return { ok: true }
  })

export const setChatStatus = createServerFn({ method: "POST" })
  .validator(conversationStatusSchema)
  .handler(async ({ data }): Promise<ChatResult> => {
    await requireActor("chat:reply")
    await getDatabase()
      .update(chatConversation)
      .set({ status: data.status })
      .where(eq(chatConversation.id, data.id))
    publishToVisitor(data.id, { type: "status", status: data.status })
    publishToAdmins({ type: "conversation", conversationId: data.id })
    return { ok: true }
  })

/** Sidebar badge on every dashboard page: conversations with unread visitor messages. */
export const getChatBadge = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<{ unread: number; waiting: number }> => {
    await requireActor("chat:reply")
    noStore()
    const db = getDatabase()
    const [[unread], [waiting]] = await Promise.all([
      db
        .select({ n: count() })
        .from(chatConversation)
        .where(gt(chatConversation.unreadForAdmin, 0)),
      // Open conversations nobody has answered yet (shown in the inbox too).
      db
        .select({ n: count() })
        .from(chatConversation)
        .where(and(eq(chatConversation.status, "open"), isNull(chatConversation.lastAdminReplyAt))),
    ])
    return { unread: unread?.n ?? 0, waiting: waiting?.n ?? 0 }
  })
