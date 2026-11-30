import "@tanstack/react-start/server-only"

import { createReadStream } from "node:fs"
import { access, mkdir, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { Readable } from "node:stream"
import { eq, inArray, or } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import {
  article,
  book,
  journalIssue,
  type MediaFileRow,
  mediaFile,
  scholar,
  siteSetting,
} from "@/db/schema"
import type { MediaKind } from "@/modules/content/catalog"
import type { FileOwner } from "@/modules/content/content-access"
import { type ByteRange, checkUpload, storageKeyFor, type UploadErrorCode } from "@/modules/media"
import { getMediaEnv } from "@/server/env.server"

/**
 * Files on local disk under MEDIA_ROOT (outside the deployed app folder so
 * redeploys keep them). One row in media_file per stored file.
 */

function mediaRoot(): string {
  return path.resolve(getMediaEnv().MEDIA_ROOT)
}

/** Absolute path for a key, refusing anything that would escape MEDIA_ROOT. */
function absolutePath(storageKey: string): string {
  const root = mediaRoot()
  const full = path.resolve(root, storageKey)
  if (!full.startsWith(root + path.sep)) throw new Error("Storage key escapes MEDIA_ROOT")
  return full
}

export interface StoredFile {
  id: string
  name: string
  sizeBytes: number
  kind: MediaKind
}

export type SaveResult = { ok: true; file: StoredFile } | { ok: false; code: UploadErrorCode }

export async function saveUpload(
  file: File,
  expected: MediaKind,
  uploadedBy: string,
): Promise<SaveResult> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const check = checkUpload({ expected, sizeBytes: bytes.byteLength, head: bytes.subarray(0, 16) })
  if (!check.ok) return check

  let root: string
  try {
    root = mediaRoot()
  } catch {
    return { ok: false, code: "STORAGE_UNAVAILABLE" }
  }

  const id = crypto.randomUUID()
  const storageKey = storageKeyFor(id, check.type.extension)
  const target = absolutePath(storageKey)
  try {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, bytes, { flag: "wx", mode: 0o640 })
  } catch (error) {
    console.error(`[media] could not write ${storageKey} under ${root}`, error)
    return { ok: false, code: "STORAGE_UNAVAILABLE" }
  }

  const name = file.name || `file.${check.type.extension}`
  try {
    await getDatabase()
      .insert(mediaFile)
      .values({
        id,
        storageKey,
        originalName: name.slice(0, 255),
        contentType: check.type.contentType,
        kind: check.type.kind,
        sizeBytes: bytes.byteLength,
        uploadedBy,
      })
  } catch (error) {
    await rm(target, { force: true })
    throw error
  }
  return { ok: true, file: { id, name, sizeBytes: bytes.byteLength, kind: check.type.kind } }
}

export async function findFile(id: string): Promise<MediaFileRow | undefined> {
  const [row] = await getDatabase().select().from(mediaFile).where(eq(mediaFile.id, id)).limit(1)
  return row
}

/** Sizes of stored files by id, for "PDF (5.4 MB)" labels. */
export async function fileSizes(
  ids: ReadonlyArray<string | null | undefined>,
): Promise<Map<string, number>> {
  const list = ids.filter((id): id is string => !!id)
  if (list.length === 0) return new Map()
  const rows = await getDatabase()
    .select({ id: mediaFile.id, size: mediaFile.sizeBytes })
    .from(mediaFile)
    .where(inArray(mediaFile.id, list))
  return new Map(rows.map((r) => [r.id, r.size]))
}

/** Web stream of a stored file (optionally one byte range), or null when it is missing on disk. */
export async function openFile(
  row: MediaFileRow,
  range?: ByteRange,
): Promise<ReadableStream<Uint8Array> | null> {
  try {
    const full = absolutePath(row.storageKey)
    await access(full)
    const stream = range ? createReadStream(full, range) : createReadStream(full)
    return Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>
  } catch {
    console.error(`[media] file missing on disk: ${row.storageKey}`)
    return null
  }
}

/** Remove files from disk and database. Missing files are ignored. */
export async function deleteFiles(ids: ReadonlyArray<string | null | undefined>): Promise<void> {
  const list = ids.filter((id): id is string => !!id)
  if (list.length === 0) return
  const db = getDatabase()
  const rows = await db.select().from(mediaFile).where(inArray(mediaFile.id, list))
  for (const row of rows) {
    try {
      await rm(absolutePath(row.storageKey), { force: true })
    } catch (error) {
      console.error(`[media] could not delete ${row.storageKey}`, error)
    }
  }
  await db.delete(mediaFile).where(inArray(mediaFile.id, list))
}

/** Files that were replaced by an update: in `before` but no longer in `after`. */
export function replacedFiles(
  before: ReadonlyArray<string | null>,
  after: ReadonlyArray<string | null | undefined>,
): string[] {
  return before.filter((id): id is string => !!id && !after.includes(id))
}

/** True when any content record already points to one of these files. */
async function anyReferenced(ids: string[]): Promise<boolean> {
  const db = getDatabase()
  const checks = await Promise.all([
    db.select({ id: scholar.id }).from(scholar).where(inArray(scholar.imageFileId, ids)).limit(1),
    db
      .select({ id: journalIssue.id })
      .from(journalIssue)
      .where(or(inArray(journalIssue.coverFileId, ids), inArray(journalIssue.pdfFileId, ids)))
      .limit(1),
    db
      .select({ id: book.id })
      .from(book)
      .where(or(inArray(book.coverFileId, ids), inArray(book.pdfFileId, ids)))
      .limit(1),
    db.select({ id: article.id }).from(article).where(inArray(article.pdfFileId, ids)).limit(1),
  ])
  if (checks.some((rows) => rows.length > 0)) return true
  // The home poster (milestone 5) keeps its image id in site_setting.
  const [poster] = await db
    .select({ value: siteSetting.value })
    .from(siteSetting)
    .where(eq(siteSetting.key, "poster"))
    .limit(1)
  const posterId = poster?.value.fileId
  return typeof posterId === "string" && ids.includes(posterId)
}

/**
 * Every file a form submits must exist and have the right kind. A file that is
 * not already on the record being edited must also be a fresh upload by this
 * actor that no other record uses: one file belongs to exactly one record, so
 * its access rule is unambiguous and deleting a record never breaks another.
 */
export async function filesUsable(
  files: ReadonlyArray<{ id: string | null | undefined; kind: MediaKind }>,
  actorId: string,
  alreadyAttached: ReadonlyArray<string | null> = [],
): Promise<boolean> {
  const wanted = files.filter((f): f is { id: string; kind: MediaKind } => !!f.id)
  if (wanted.length === 0) return true
  if (new Set(wanted.map((f) => f.id)).size !== wanted.length) return false

  const rows = await getDatabase()
    .select({ id: mediaFile.id, uploadedBy: mediaFile.uploadedBy, kind: mediaFile.kind })
    .from(mediaFile)
    .where(
      inArray(
        mediaFile.id,
        wanted.map((f) => f.id),
      ),
    )
  const fresh: string[] = []
  for (const f of wanted) {
    const row = rows.find((r) => r.id === f.id)
    if (!row || row.kind !== f.kind) return false
    if (!alreadyAttached.includes(f.id)) {
      if (row.uploadedBy !== actorId) return false
      fresh.push(f.id)
    }
  }
  return fresh.length === 0 || !(await anyReferenced(fresh))
}

/** Which record uses this file, for the download access check. */
export async function resolveFileOwner(row: MediaFileRow): Promise<FileOwner> {
  if (row.kind === "image") return { type: "image" }
  const db = getDatabase()

  const [issue] = await db
    .select({ published: journalIssue.published })
    .from(journalIssue)
    .where(eq(journalIssue.pdfFileId, row.id))
    .limit(1)
  if (issue) return { type: "journal-pdf", published: issue.published }

  const [b] = await db
    .select({ audience: book.audience, published: book.published })
    .from(book)
    .where(eq(book.pdfFileId, row.id))
    .limit(1)
  if (b) return { type: "book-pdf", ...b }

  const [a] = await db
    .select({
      audience: article.audience,
      status: article.status,
      submittedBy: article.submittedBy,
    })
    .from(article)
    .where(eq(article.pdfFileId, row.id))
    .limit(1)
  if (a) return { type: "article-pdf", ...a }

  return { type: "unattached", uploadedBy: row.uploadedBy }
}
