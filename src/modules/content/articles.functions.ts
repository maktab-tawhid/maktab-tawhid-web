import { createServerFn } from "@tanstack/react-start"
import { and, count, desc, eq, inArray, sql } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { type ArticleRow, article, message, user } from "@/db/schema"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import {
  articlePublishedEmail,
  articleRejectedEmail,
  articleSubmittedAdminEmail,
} from "@/modules/mail/templates"
import { fileUrl } from "@/modules/media"
import { audit, currentDateLabel } from "@/server/audit.server"
import { getViewer, requireActor } from "@/server/auth/guard.server"
import { appUrl, sendEmail } from "@/server/mail/mailer.server"
import { deleteFiles, fileSizes, filesUsable, replacedFiles } from "@/server/media/files.server"

import type { ArticleAudience, ArticleStatus, ArticleTopic } from "./catalog"
import { canSeeArticle, isMember } from "./content-access"
import {
  articleInputSchema,
  articleListSchema,
  articleReviewSchema,
  articleSubmissionSchema,
  articleSubmissionUpdateSchema,
  articleUpdateSchema,
  type ContentResult,
  canAuthorEdit,
  canReview,
  idSchema,
} from "./content-rules"

export interface ArticleCard {
  id: number
  title: string
  author: string
  topic: ArticleTopic
  audience: ArticleAudience
  dateLabel: string
  abstract: string
  keywords: string[]
  views: number
  featured: boolean
}

export interface ArticleDetail extends ArticleCard {
  status: ArticleStatus
  body: string
  pdfUrl: string | null
  pdfSizeBytes: number | null
}

function toCard(row: ArticleRow): ArticleCard {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    topic: row.topic,
    audience: row.audience,
    dateLabel: row.dateLabel,
    abstract: row.abstract,
    keywords: row.keywords,
    views: row.views,
    featured: row.featured,
  }
}

const publishedFor = (member: boolean) =>
  member
    ? eq(article.status, "published")
    : and(eq(article.status, "published"), eq(article.audience, "public"))

/* ------------------------------------------------------------ Public pages */

export interface ArticlesPage {
  articles: ArticleCard[]
  /** Members-only articles hidden from a signed-out visitor (requirement §4). */
  hiddenMembersOnly: number
}

/** مقالات page: public articles for everyone, members' articles for members. */
export const getArticlesPage = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<ArticlesPage> => {
    const member = isMember(await getViewer())
    const db = getDatabase()
    const rows = await db
      .select()
      .from(article)
      .where(publishedFor(member))
      .orderBy(desc(article.featured), desc(article.publishedAt), desc(article.id))
    let hiddenMembersOnly = 0
    if (!member) {
      const [hidden] = await db
        .select({ n: count() })
        .from(article)
        .where(and(eq(article.status, "published"), eq(article.audience, "members")))
      hiddenMembersOnly = hidden?.n ?? 0
    }
    return { articles: rows.map(toCard), hiddenMembersOnly }
  })

export type ArticleLookup =
  | { status: "ok"; article: ArticleDetail }
  | { status: "login" }
  | { status: "not-found" }

/** One article. Counts a view when a published article is opened. */
export const getArticle = createServerFn({ method: "GET" })
  .validator(idSchema)
  .handler(async ({ data }): Promise<ArticleLookup> => {
    const db = getDatabase()
    const [row] = await db.select().from(article).where(eq(article.id, data.id)).limit(1)
    if (!row) return { status: "not-found" }
    const viewer = await getViewer()
    if (!canSeeArticle(row, viewer)) {
      // A published members-only article: tell visitors to sign in. Anything else stays hidden.
      const membersOnly = row.status === "published" && row.audience === "members"
      return membersOnly && !viewer ? { status: "login" } : { status: "not-found" }
    }
    if (row.status === "published") {
      await db
        .update(article)
        .set({ views: sql`${article.views} + 1` })
        .where(eq(article.id, row.id))
    }
    const sizes = await fileSizes([row.pdfFileId])
    return {
      status: "ok",
      article: {
        ...toCard(row),
        views: row.status === "published" ? row.views + 1 : row.views,
        status: row.status,
        body: row.body,
        pdfUrl: row.pdfFileId ? fileUrl(row.pdfFileId, true) : null,
        pdfSizeBytes: row.pdfFileId ? (sizes.get(row.pdfFileId) ?? null) : null,
      },
    }
  })

/* --------------------------------------------------------------- Dashboard */

export interface ArticleAdminItem extends ArticleCard {
  status: ArticleStatus
  body: string
  pdfFileId: string | null
  submittedBy: string | null
  submitterName: string | null
  reviewNote: string | null
  createdAt: string
}

async function withSubmitters(rows: ArticleRow[]): Promise<ArticleAdminItem[]> {
  const ids = [...new Set(rows.map((r) => r.submittedBy).filter((id): id is string => !!id))]
  const names = ids.length
    ? await getDatabase()
        .select({ id: user.id, name: user.name })
        .from(user)
        .where(inArray(user.id, ids))
    : []
  return rows.map((r) => ({
    ...toCard(r),
    status: r.status,
    body: r.body,
    pdfFileId: r.pdfFileId,
    submittedBy: r.submittedBy,
    submitterName: names.find((n) => n.id === r.submittedBy)?.name ?? null,
    reviewNote: r.reviewNote,
    createdAt: r.createdAt.toISOString(),
  }))
}

export interface ArticleAdminList {
  items: ArticleAdminItem[]
  counts: Record<ArticleStatus, number>
}

export const listArticlesAdmin = createServerFn({ method: "GET" })
  .validator(articleListSchema)
  .handler(async ({ data }): Promise<ArticleAdminList> => {
    await requireActor("content:manage")
    const db = getDatabase()
    const rows = await db
      .select()
      .from(article)
      .where(eq(article.status, data.status))
      .orderBy(desc(article.createdAt))
    const grouped = await db
      .select({ status: article.status, n: count() })
      .from(article)
      .groupBy(article.status)
    const counts = { pending: 0, published: 0, rejected: 0 }
    for (const g of grouped) counts[g.status] = g.n
    return { items: await withSubmitters(rows), counts }
  })

/** Admin upload: published immediately (requirement §4). */
export const createArticle = createServerFn({ method: "POST" })
  .validator(articleInputSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    if (!(await filesUsable([{ id: data.pdfFileId, kind: "pdf" }], actor.id))) {
      return { ok: false, code: "BAD_FILE" }
    }
    const now = new Date()
    const [result] = await getDatabase()
      .insert(article)
      .values({
        ...data,
        dateLabel: data.dateLabel || currentDateLabel(now),
        status: "published",
        reviewedBy: actor.id,
        reviewedAt: now,
        publishedAt: now,
      })
      .$returningId()
    if (!result) return { ok: false, code: "NOT_FOUND" }
    await audit(actor.id, "article.created", { type: "article", id: result.id })
    return { ok: true, id: result.id }
  })

export const updateArticle = createServerFn({ method: "POST" })
  .validator(articleUpdateSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const { id, ...values } = data
    const [current] = await db.select().from(article).where(eq(article.id, id)).limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    if (
      !(await filesUsable([{ id: values.pdfFileId, kind: "pdf" }], actor.id, [current.pdfFileId]))
    ) {
      return { ok: false, code: "BAD_FILE" }
    }
    await db
      .update(article)
      .set({ ...values, dateLabel: values.dateLabel || current.dateLabel })
      .where(eq(article.id, id))
    await deleteFiles(replacedFiles([current.pdfFileId], [values.pdfFileId]))
    await audit(actor.id, "article.updated", { type: "article", id })
    return { ok: true, id }
  })

export const deleteArticle = createServerFn({ method: "POST" })
  .validator(idSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const [current] = await db.select().from(article).where(eq(article.id, data.id)).limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    await db.delete(article).where(eq(article.id, data.id))
    // Its comments go too, so the inbox has no links to a missing article.
    await db.delete(message).where(eq(message.articleId, data.id))
    await deleteFiles([current.pdfFileId])
    await audit(
      actor.id,
      "article.deleted",
      { type: "article", id: data.id },
      { title: current.title },
    )
    return { ok: true }
  })

/** Publish or reject a researcher's submission and email the researcher. */
export const reviewArticle = createServerFn({ method: "POST" })
  .validator(articleReviewSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const [current] = await db.select().from(article).where(eq(article.id, data.id)).limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    if (!canReview(current.status, data.decision)) return { ok: false, code: "INVALID_TRANSITION" }

    const now = new Date()
    const publish = data.decision === "publish"
    await db
      .update(article)
      .set({
        status: publish ? "published" : "rejected",
        audience: publish ? data.audience : current.audience,
        reviewNote: data.note || null,
        reviewedBy: actor.id,
        reviewedAt: now,
        publishedAt: publish ? now : current.publishedAt,
        dateLabel: publish ? currentDateLabel(now) : current.dateLabel,
      })
      .where(eq(article.id, data.id))
    await audit(
      actor.id,
      publish ? "article.published" : "article.rejected",
      { type: "article", id: data.id },
      data.note ? { note: data.note } : undefined,
    )

    if (current.submittedBy) {
      const [author] = await db
        .select({ name: user.name, email: user.email })
        .from(user)
        .where(eq(user.id, current.submittedBy))
        .limit(1)
      if (author) {
        await sendEmail(
          author.email,
          publish
            ? articlePublishedEmail({
                name: author.name,
                title: current.title,
                articleUrl: appUrl(`/articles/${current.id}`),
              })
            : articleRejectedEmail({
                name: author.name,
                title: current.title,
                note: data.note,
                dashboardUrl: appUrl("/admin/articles"),
              }),
        )
      }
    }
    return { ok: true, id: data.id }
  })

/* ------------------------------------------------------------- Researchers */

export const listMyArticles = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<ArticleAdminItem[]> => {
    const actor = await requireActor("articles:submit")
    const rows = await getDatabase()
      .select()
      .from(article)
      .where(eq(article.submittedBy, actor.id))
      .orderBy(desc(article.createdAt))
    return withSubmitters(rows)
  })

async function notifyAdmins(authorName: string, title: string) {
  try {
    const admins = await getDatabase()
      .select({ email: user.email })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.status, "active")))
    const mail = articleSubmittedAdminEmail({
      authorName,
      title,
      reviewUrl: appUrl("/admin/articles"),
    })
    await Promise.all(admins.map((a) => sendEmail(a.email, mail)))
  } catch (error) {
    console.error("[articles] could not notify admins", error)
  }
}

/** A researcher sends an article for review; it stays hidden until an admin publishes it. */
export const submitArticle = createServerFn({ method: "POST" })
  .validator(articleSubmissionSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("articles:submit")
    if (!(await filesUsable([{ id: data.pdfFileId, kind: "pdf" }], actor.id))) {
      return { ok: false, code: "BAD_FILE" }
    }
    const [result] = await getDatabase()
      .insert(article)
      .values({
        ...data,
        audience: "public",
        status: "pending",
        dateLabel: currentDateLabel(),
        submittedBy: actor.id,
      })
      .$returningId()
    if (!result) return { ok: false, code: "NOT_FOUND" }
    await audit(actor.id, "article.submitted", { type: "article", id: result.id })
    await notifyAdmins(actor.name, data.title)
    return { ok: true, id: result.id }
  })

async function ownSubmission(id: number, actorId: string) {
  const [row] = await getDatabase()
    .select()
    .from(article)
    .where(and(eq(article.id, id), eq(article.submittedBy, actorId)))
    .limit(1)
  return row
}

/** Edit a pending or rejected submission; a rejected one goes back to review. */
export const updateMySubmission = createServerFn({ method: "POST" })
  .validator(articleSubmissionUpdateSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("articles:submit")
    const { id, ...values } = data
    const current = await ownSubmission(id, actor.id)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    if (!canAuthorEdit(current.status)) return { ok: false, code: "NOT_EDITABLE" }
    if (
      !(await filesUsable([{ id: values.pdfFileId, kind: "pdf" }], actor.id, [current.pdfFileId]))
    ) {
      return { ok: false, code: "BAD_FILE" }
    }
    await getDatabase()
      .update(article)
      .set({ ...values, status: "pending", reviewNote: null })
      .where(eq(article.id, id))
    await deleteFiles(replacedFiles([current.pdfFileId], [values.pdfFileId]))
    await audit(actor.id, "article.resubmitted", { type: "article", id })
    if (current.status === "rejected") await notifyAdmins(actor.name, values.title)
    return { ok: true, id }
  })

export const withdrawMySubmission = createServerFn({ method: "POST" })
  .validator(idSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("articles:submit")
    const current = await ownSubmission(data.id, actor.id)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    if (!canAuthorEdit(current.status)) return { ok: false, code: "NOT_EDITABLE" }
    await getDatabase().delete(article).where(eq(article.id, data.id))
    await getDatabase().delete(message).where(eq(message.articleId, data.id))
    await deleteFiles([current.pdfFileId])
    await audit(actor.id, "article.withdrawn", { type: "article", id: data.id })
    return { ok: true }
  })
