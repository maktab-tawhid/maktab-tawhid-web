import { createServerFn } from "@tanstack/react-start"
import { and, asc, desc, eq, gt, lt, ne } from "drizzle-orm"
import { z } from "zod"

import { getDatabase } from "@/db/client.server"
import { type JournalIssueRow, journalIssue } from "@/db/schema"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { fileUrl, imageSrc } from "@/modules/media"
import { audit, currentDateLabel } from "@/server/audit.server"
import { getViewer, requireActor } from "@/server/auth/guard.server"
import { deleteFiles, fileSizes, filesUsable, replacedFiles } from "@/server/media/files.server"
import { journalReadLink } from "@/server/media/read-links.server"

import type { JournalTopic } from "./catalog"
import { canDownloadJournal } from "./content-access"
import {
  type ContentResult,
  idSchema,
  journalInputSchema,
  journalUpdateSchema,
} from "./content-rules"

export interface JournalIssueView {
  id: number
  number: number
  title: string
  summary: string
  highlights: string[]
  topic: JournalTopic
  dateLabel: string
  cover: string | null
  hasPdf: boolean
  pdfSizeBytes: number | null
  /** Only set when the viewer may download (members). */
  pdfUrl: string | null
}

export interface JournalPage {
  issues: JournalIssueView[]
  canDownload: boolean
}

const withoutFlag = <T extends { removeLegacyCover: boolean }>({
  removeLegacyCover: _,
  ...rest
}: T) => rest

const pdfSizes = (rows: JournalIssueRow[]) => fileSizes(rows.map((r) => r.pdfFileId))

function toView(row: JournalIssueRow, canDownload: boolean, sizes: Map<string, number>) {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    summary: row.summary,
    highlights: row.highlights,
    topic: row.topic,
    dateLabel: row.dateLabel,
    cover: imageSrc(row.coverFileId, row.coverUrl),
    hasPdf: !!row.pdfFileId,
    pdfSizeBytes: row.pdfFileId ? (sizes.get(row.pdfFileId) ?? null) : null,
    pdfUrl: row.pdfFileId && canDownload ? fileUrl(row.pdfFileId, true) : null,
  } satisfies JournalIssueView
}

/** مهدویت page: everyone reads; members download (requirement §4). Newest issue first. */
export const getJournalPage = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<JournalPage> => {
    const canDownload = canDownloadJournal(await getViewer())
    const rows = await getDatabase()
      .select()
      .from(journalIssue)
      .where(eq(journalIssue.published, true))
      .orderBy(desc(journalIssue.number))
    const sizes = await pdfSizes(rows)
    return { issues: rows.map((r) => toView(r, canDownload, sizes)), canDownload }
  })

export interface JournalIssuePage {
  issue: JournalIssueView
  /** Signed, expiring link for the in-page reader (everyone, §4 "read"). */
  readUrl: string | null
  canDownload: boolean
  newer: number | null
  older: number | null
}

/**
 * One issue with its online reader. Everyone may read a published issue;
 * the reader gets a signed link valid for two hours. Members also get the
 * download link. Unknown or hidden issues return null.
 */
export const getJournalIssue = createServerFn({ method: "GET" })
  .validator(z.object({ number: z.coerce.number().int().min(1).max(9999) }))
  .handler(async ({ data }): Promise<JournalIssuePage | null> => {
    const db = getDatabase()
    const [row] = await db
      .select()
      .from(journalIssue)
      .where(and(eq(journalIssue.number, data.number), eq(journalIssue.published, true)))
      .limit(1)
    if (!row) return null

    const canDownload = canDownloadJournal(await getViewer())
    const [[newer], [older], sizes] = await Promise.all([
      db
        .select({ n: journalIssue.number })
        .from(journalIssue)
        .where(and(eq(journalIssue.published, true), gt(journalIssue.number, row.number)))
        .orderBy(asc(journalIssue.number))
        .limit(1),
      db
        .select({ n: journalIssue.number })
        .from(journalIssue)
        .where(and(eq(journalIssue.published, true), lt(journalIssue.number, row.number)))
        .orderBy(desc(journalIssue.number))
        .limit(1),
      pdfSizes([row]),
    ])
    return {
      issue: toView(row, canDownload, sizes),
      readUrl: row.pdfFileId ? journalReadLink(row.pdfFileId) : null,
      canDownload,
      newer: newer?.n ?? null,
      older: older?.n ?? null,
    }
  })

export interface JournalAdminItem extends JournalIssueView {
  coverFileId: string | null
  pdfFileId: string | null
  published: boolean
}

export const listJournalAdmin = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<JournalAdminItem[]> => {
    await requireActor("content:manage")
    const rows = await getDatabase().select().from(journalIssue).orderBy(desc(journalIssue.number))
    const sizes = await pdfSizes(rows)
    return rows.map((r) => ({
      ...toView(r, true, sizes),
      coverFileId: r.coverFileId,
      pdfFileId: r.pdfFileId,
      published: r.published,
    }))
  })

async function numberTaken(number: number, exceptId?: number): Promise<boolean> {
  const [row] = await getDatabase()
    .select({ id: journalIssue.id })
    .from(journalIssue)
    .where(
      exceptId
        ? and(eq(journalIssue.number, number), ne(journalIssue.id, exceptId))
        : eq(journalIssue.number, number),
    )
    .limit(1)
  return !!row
}

export const createJournalIssue = createServerFn({ method: "POST" })
  .validator(journalInputSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    if (await numberTaken(data.number)) return { ok: false, code: "DUPLICATE_NUMBER" }
    const files = [
      { id: data.coverFileId, kind: "image" as const },
      { id: data.pdfFileId, kind: "pdf" as const },
    ]
    if (!(await filesUsable(files, actor.id))) return { ok: false, code: "BAD_FILE" }

    const [result] = await getDatabase()
      .insert(journalIssue)
      .values({
        ...withoutFlag(data),
        dateLabel: data.dateLabel || currentDateLabel(),
      })
      .$returningId()
    if (!result) return { ok: false, code: "NOT_FOUND" }
    await audit(
      actor.id,
      "journal.created",
      { type: "journal", id: result.id },
      { number: data.number },
    )
    return { ok: true, id: result.id }
  })

export const updateJournalIssue = createServerFn({ method: "POST" })
  .validator(journalUpdateSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const { id, removeLegacyCover, ...values } = data
    const [current] = await db.select().from(journalIssue).where(eq(journalIssue.id, id)).limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    if (await numberTaken(values.number, id)) return { ok: false, code: "DUPLICATE_NUMBER" }
    const files = [
      { id: values.coverFileId, kind: "image" as const },
      { id: values.pdfFileId, kind: "pdf" as const },
    ]
    const attached = [current.coverFileId, current.pdfFileId]
    if (!(await filesUsable(files, actor.id, attached))) return { ok: false, code: "BAD_FILE" }

    await db
      .update(journalIssue)
      .set({
        ...values,
        dateLabel: values.dateLabel || current.dateLabel,
        coverUrl: values.coverFileId || removeLegacyCover ? null : current.coverUrl,
      })
      .where(eq(journalIssue.id, id))
    await deleteFiles(replacedFiles(attached, [values.coverFileId, values.pdfFileId]))
    await audit(actor.id, "journal.updated", { type: "journal", id })
    return { ok: true, id }
  })

export const deleteJournalIssue = createServerFn({ method: "POST" })
  .validator(idSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const [current] = await db
      .select()
      .from(journalIssue)
      .where(eq(journalIssue.id, data.id))
      .limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    await db.delete(journalIssue).where(eq(journalIssue.id, data.id))
    await deleteFiles([current.coverFileId, current.pdfFileId])
    await audit(
      actor.id,
      "journal.deleted",
      { type: "journal", id: data.id },
      { number: current.number },
    )
    return { ok: true }
  })
