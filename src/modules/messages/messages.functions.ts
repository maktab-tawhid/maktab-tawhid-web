import { createServerFn } from "@tanstack/react-start"
import { and, asc, count, desc, eq, gte, inArray, isNull } from "drizzle-orm"
import { z } from "zod"

import { getDatabase } from "@/db/client.server"
import { article, chatConversation, message, user } from "@/db/schema"
import { can } from "@/modules/access"
import { canSeeArticle } from "@/modules/content/content-access"
import { newContactMessageAdminEmail } from "@/modules/mail/templates"
import { audit } from "@/server/audit.server"
import { getViewer, requireActor } from "@/server/auth/guard.server"
import { appUrl, sendEmail } from "@/server/mail/mailer.server"
import { clientIpHash, formRateLimit } from "@/server/request.server"

import type { MessageKind, MessageStatus } from "./catalog"
import {
  commentSchema,
  contactSchema,
  inboxListSchema,
  looksAutomated,
  messageActionSchema,
  messageIdSchema,
  RATE_LIMIT,
  type SubmitResult,
  statusFitsKind,
} from "./message-rules"

/* --------------------------------------------------------------- Helpers */

async function overRateLimit(ipHash: string): Promise<boolean> {
  const limit = formRateLimit()
  if (limit === 0) return false
  const since = new Date(Date.now() - RATE_LIMIT.windowMinutes * 60_000)
  const [row] = await getDatabase()
    .select({ n: count() })
    .from(message)
    .where(and(eq(message.ipHash, ipHash), gte(message.createdAt, since)))
  return (row?.n ?? 0) >= limit
}

/** Comments exist only on published articles the viewer may see (requirement §4). */
async function commentableArticle(articleId: number) {
  const [target] = await getDatabase()
    .select({
      audience: article.audience,
      status: article.status,
      submittedBy: article.submittedBy,
    })
    .from(article)
    .where(eq(article.id, articleId))
    .limit(1)
  if (target?.status !== "published") return false
  return canSeeArticle(target, await getViewer())
}

async function notifyAdminsOfContact(input: {
  name: string
  email: string
  subject: string
  message: string
}) {
  try {
    const admins = await getDatabase()
      .select({ email: user.email })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.status, "active")))
    const mail = newContactMessageAdminEmail({ ...input, inboxUrl: appUrl("/admin/messages") })
    await Promise.all(admins.map((a) => sendEmail(a.email, mail)))
  } catch (error) {
    console.error("[messages] could not notify admins", error)
  }
}

/* ---------------------------------------------------------- Public forms */

/** Contact form (/contact and the home page). Lands in the inbox as "new". */
export const submitContact = createServerFn({ method: "POST" })
  .validator(contactSchema)
  .handler(async ({ data }): Promise<SubmitResult> => {
    // Bots get the same answer as people, and nothing is stored.
    if (looksAutomated(data)) return { ok: true }
    const ipHash = clientIpHash()
    if (await overRateLimit(ipHash)) return { ok: false, code: "RATE_LIMITED" }
    const viewer = await getViewer()
    await getDatabase()
      .insert(message)
      .values({
        kind: "contact",
        status: "new",
        name: data.name,
        email: data.email,
        subject: data.subject,
        body: data.message,
        userId: viewer?.id ?? null,
        ipHash,
      })
    await notifyAdminsOfContact(data)
    return { ok: true }
  })

/** Article comment. Stays hidden until an admin approves it (scope default G11). */
export const submitComment = createServerFn({ method: "POST" })
  .validator(commentSchema)
  .handler(async ({ data }): Promise<SubmitResult> => {
    if (looksAutomated(data)) return { ok: true }
    if (!(await commentableArticle(data.articleId))) return { ok: false, code: "NOT_FOUND" }
    const viewer = await getViewer()
    const ipHash = clientIpHash()
    if (await overRateLimit(ipHash)) return { ok: false, code: "RATE_LIMITED" }
    await getDatabase()
      .insert(message)
      .values({
        kind: "comment",
        status: "pending",
        name: data.name,
        email: data.email,
        body: data.message,
        articleId: data.articleId,
        userId: viewer?.id ?? null,
        ipHash,
      })
    return { ok: true }
  })

export interface PublicComment {
  id: number
  name: string
  body: string
  createdAt: string
}

/** Approved comments of one article, oldest first. Never exposes emails. */
export const listArticleComments = createServerFn({ method: "GET" })
  .validator(z.object({ articleId: z.coerce.number().int().positive() }))
  .handler(async ({ data }): Promise<PublicComment[]> => {
    // Same visibility as the article itself: nothing for members-only or unpublished ones.
    if (!(await commentableArticle(data.articleId))) return []
    const rows = await getDatabase()
      .select({
        id: message.id,
        name: message.name,
        body: message.body,
        createdAt: message.createdAt,
      })
      .from(message)
      .where(
        and(
          eq(message.kind, "comment"),
          eq(message.status, "approved"),
          eq(message.articleId, data.articleId),
        ),
      )
      .orderBy(asc(message.createdAt))
      .limit(200)
    return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
  })

/* ------------------------------------------------------------------ Inbox */

export interface InboxItem {
  id: number
  kind: MessageKind
  status: MessageStatus
  name: string
  email: string
  subject: string | null
  body: string
  articleId: number | null
  articleTitle: string | null
  createdAt: string
  handledAt: string | null
}

export interface InboxPage {
  items: InboxItem[]
  counts: { newContacts: number; pendingComments: number }
  canManage: boolean
  /** Open chats nobody has answered yet (scope G9: offline chats wait in the inbox). */
  waitingChats: number | null
}

/** Inbox for supervisors (read) and admins (read + manage), newest first. */
export const listInbox = createServerFn({ method: "GET" })
  .validator(inboxListSchema)
  .handler(async ({ data }): Promise<InboxPage> => {
    const actor = await requireActor("messages:read")
    const db = getDatabase()
    const rows = await db
      .select()
      .from(message)
      .where(
        data.status === "all"
          ? eq(message.kind, data.kind)
          : and(eq(message.kind, data.kind), eq(message.status, data.status)),
      )
      .orderBy(desc(message.createdAt))
      .limit(300)

    const articleIds = [...new Set(rows.map((r) => r.articleId).filter((id): id is number => !!id))]
    const titles = articleIds.length
      ? await db
          .select({ id: article.id, title: article.title })
          .from(article)
          .where(inArray(article.id, articleIds))
      : []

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

    return {
      items: rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        status: r.status,
        name: r.name,
        email: r.email,
        subject: r.subject,
        body: r.body,
        articleId: r.articleId,
        articleTitle: titles.find((t) => t.id === r.articleId)?.title ?? null,
        createdAt: r.createdAt.toISOString(),
        handledAt: r.handledAt ? r.handledAt.toISOString() : null,
      })),
      counts: { newContacts: contacts?.n ?? 0, pendingComments: comments?.n ?? 0 },
      canManage: can(actor, "messages:manage"),
      waitingChats: can(actor, "chat:reply")
        ? ((
            await db
              .select({ n: count() })
              .from(chatConversation)
              .where(
                and(eq(chatConversation.status, "open"), isNull(chatConversation.lastAdminReplyAt)),
              )
          )[0]?.n ?? 0)
        : null,
    }
  })

export type InboxActionResult = { ok: true } | { ok: false; code: "NOT_FOUND" | "INVALID" }

/** Mark read/unread, archive, approve or reject. Admins only. */
export const setMessageStatus = createServerFn({ method: "POST" })
  .validator(messageActionSchema)
  .handler(async ({ data }): Promise<InboxActionResult> => {
    const actor = await requireActor("messages:manage")
    const db = getDatabase()
    const [current] = await db
      .select({ kind: message.kind, status: message.status })
      .from(message)
      .where(eq(message.id, data.id))
      .limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    if (!statusFitsKind(current.kind, data.status)) return { ok: false, code: "INVALID" }
    await db
      .update(message)
      .set({ status: data.status, handledBy: actor.id, handledAt: new Date() })
      .where(eq(message.id, data.id))
    if (current.kind === "comment" && current.status !== data.status) {
      await audit(actor.id, `comment.${data.status}`, { type: "message", id: data.id })
    }
    return { ok: true }
  })

export const deleteMessage = createServerFn({ method: "POST" })
  .validator(messageIdSchema)
  .handler(async ({ data }): Promise<InboxActionResult> => {
    const actor = await requireActor("messages:manage")
    const db = getDatabase()
    const [current] = await db
      .select({ kind: message.kind })
      .from(message)
      .where(eq(message.id, data.id))
      .limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    await db.delete(message).where(eq(message.id, data.id))
    await audit(
      actor.id,
      "message.deleted",
      { type: "message", id: data.id },
      { kind: current.kind },
    )
    return { ok: true }
  })
