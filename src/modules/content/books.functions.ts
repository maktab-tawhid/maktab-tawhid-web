import { createServerFn } from "@tanstack/react-start"
import { and, count, desc, eq, ne } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { type BookRow, book } from "@/db/schema"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { fileUrl, imageSrc } from "@/modules/media"
import { audit } from "@/server/audit.server"
import { getViewer, requireActor } from "@/server/auth/guard.server"
import { deleteFiles, fileSizes, filesUsable, replacedFiles } from "@/server/media/files.server"

import type { BookAudience, BookTopic } from "./catalog"
import { canDownloadBook, isMember } from "./content-access"
import { bookInputSchema, bookUpdateSchema, type ContentResult, idSchema } from "./content-rules"

export interface BookView {
  id: number
  title: string
  author: string
  summary: string
  topic: BookTopic
  audience: BookAudience
  cover: string | null
  featured: boolean
  pdfUrl: string | null
  pdfSizeBytes: number | null
}

export interface LibraryPage {
  books: BookView[]
  /** مکتبی books a signed-out visitor cannot see (requirement §4: no access). */
  hiddenMembersOnly: number
}

function toView(row: BookRow, sizes: Map<string, number>, canDownload: boolean): BookView {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    summary: row.summary,
    topic: row.topic,
    audience: row.audience,
    cover: imageSrc(row.coverFileId, row.coverUrl),
    featured: row.featured,
    pdfUrl: row.pdfFileId && canDownload ? fileUrl(row.pdfFileId, true) : null,
    pdfSizeBytes: row.pdfFileId ? (sizes.get(row.pdfFileId) ?? null) : null,
  }
}

/** کتابخانه page: عمومی for everyone, مکتبی for members only. Newest first. */
export const getLibraryPage = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<LibraryPage> => {
    const viewer = await getViewer()
    const member = isMember(viewer)
    const db = getDatabase()
    const rows = await db
      .select()
      .from(book)
      .where(
        member
          ? eq(book.published, true)
          : and(eq(book.published, true), eq(book.audience, "general")),
      )
      .orderBy(desc(book.featured), desc(book.createdAt))

    let hiddenMembersOnly = 0
    if (!member) {
      const [hidden] = await db
        .select({ n: count() })
        .from(book)
        .where(and(eq(book.published, true), eq(book.audience, "maktabi")))
      hiddenMembersOnly = hidden?.n ?? 0
    }
    const sizes = await fileSizes(rows.map((r) => r.pdfFileId))
    return {
      books: rows.map((r) => toView(r, sizes, canDownloadBook(r.audience, viewer))),
      hiddenMembersOnly,
    }
  })

export interface BookAdminItem extends BookView {
  coverFileId: string | null
  pdfFileId: string | null
  published: boolean
}

export const listBooksAdmin = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<BookAdminItem[]> => {
    await requireActor("content:manage")
    const rows = await getDatabase().select().from(book).orderBy(desc(book.createdAt))
    const sizes = await fileSizes(rows.map((r) => r.pdfFileId))
    return rows.map((r) => ({
      ...toView(r, sizes, true),
      coverFileId: r.coverFileId,
      pdfFileId: r.pdfFileId,
      published: r.published,
    }))
  })

/** Only one featured book at a time (the "کتاب گزیده" panel). */
async function clearFeatured(exceptId?: number) {
  await getDatabase()
    .update(book)
    .set({ featured: false })
    .where(exceptId ? and(eq(book.featured, true), ne(book.id, exceptId)) : eq(book.featured, true))
}

export const createBook = createServerFn({ method: "POST" })
  .validator(bookInputSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const files = [
      { id: data.coverFileId, kind: "image" as const },
      { id: data.pdfFileId, kind: "pdf" as const },
    ]
    if (!(await filesUsable(files, actor.id))) return { ok: false, code: "BAD_FILE" }
    if (data.featured) await clearFeatured()
    const { removeLegacyCover: _, ...values } = data
    const [result] = await getDatabase().insert(book).values(values).$returningId()
    if (!result) return { ok: false, code: "NOT_FOUND" }
    await audit(actor.id, "book.created", { type: "book", id: result.id })
    return { ok: true, id: result.id }
  })

export const updateBook = createServerFn({ method: "POST" })
  .validator(bookUpdateSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const { id, removeLegacyCover, ...values } = data
    const [current] = await db.select().from(book).where(eq(book.id, id)).limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    const files = [
      { id: values.coverFileId, kind: "image" as const },
      { id: values.pdfFileId, kind: "pdf" as const },
    ]
    const attached = [current.coverFileId, current.pdfFileId]
    if (!(await filesUsable(files, actor.id, attached))) return { ok: false, code: "BAD_FILE" }
    if (values.featured) await clearFeatured(id)

    await db
      .update(book)
      .set({
        ...values,
        coverUrl: values.coverFileId || removeLegacyCover ? null : current.coverUrl,
      })
      .where(eq(book.id, id))
    await deleteFiles(replacedFiles(attached, [values.coverFileId, values.pdfFileId]))
    await audit(
      actor.id,
      "book.updated",
      { type: "book", id },
      current.audience !== values.audience
        ? { audience: { from: current.audience, to: values.audience } }
        : undefined,
    )
    return { ok: true, id }
  })

export const deleteBook = createServerFn({ method: "POST" })
  .validator(idSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const [current] = await db.select().from(book).where(eq(book.id, data.id)).limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    await db.delete(book).where(eq(book.id, data.id))
    await deleteFiles([current.coverFileId, current.pdfFileId])
    await audit(actor.id, "book.deleted", { type: "book", id: data.id }, { title: current.title })
    return { ok: true }
  })
