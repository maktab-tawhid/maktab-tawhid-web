import { createServerFn } from "@tanstack/react-start"
import { asc, eq } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { type EducationEntry, type ScholarRow, scholar } from "@/db/schema"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { imageSrc } from "@/modules/media"
import { audit } from "@/server/audit.server"
import { requireActor } from "@/server/auth/guard.server"
import { deleteFiles, filesUsable, replacedFiles } from "@/server/media/files.server"

import {
  type ContentResult,
  idSchema,
  scholarInputSchema,
  scholarUpdateSchema,
} from "./content-rules"

export interface ScholarView {
  id: number
  name: string
  title: string
  bio: string
  image: string | null
  education: EducationEntry[]
  duties: string[]
}

export interface ScholarAdminItem extends ScholarView {
  imageFileId: string | null
  sortOrder: number
  published: boolean
}

function toView(row: ScholarRow): ScholarView {
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    bio: row.bio,
    image: imageSrc(row.imageFileId, row.imageUrl),
    education: row.education,
    duties: row.duties,
  }
}

/** سوانح علمی page: published scholars in the board's order. Public. */
export const listScholars = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<ScholarView[]> => {
    const rows = await getDatabase()
      .select()
      .from(scholar)
      .where(eq(scholar.published, true))
      .orderBy(asc(scholar.sortOrder), asc(scholar.id))
    return rows.map(toView)
  })

export const listScholarsAdmin = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<ScholarAdminItem[]> => {
    await requireActor("content:manage")
    const rows = await getDatabase()
      .select()
      .from(scholar)
      .orderBy(asc(scholar.sortOrder), asc(scholar.id))
    return rows.map((r) => ({
      ...toView(r),
      imageFileId: r.imageFileId,
      sortOrder: r.sortOrder,
      published: r.published,
    }))
  })

export const createScholar = createServerFn({ method: "POST" })
  .validator(scholarInputSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    if (!(await filesUsable([{ id: data.imageFileId, kind: "image" }], actor.id))) {
      return { ok: false, code: "BAD_FILE" }
    }
    const { removeLegacyImage: _, ...values } = data
    const [result] = await getDatabase().insert(scholar).values(values).$returningId()
    if (!result) return { ok: false, code: "NOT_FOUND" }
    await audit(actor.id, "scholar.created", { type: "scholar", id: result.id })
    return { ok: true, id: result.id }
  })

export const updateScholar = createServerFn({ method: "POST" })
  .validator(scholarUpdateSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const { id, removeLegacyImage, ...values } = data
    const [current] = await db.select().from(scholar).where(eq(scholar.id, id)).limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    if (
      !(await filesUsable([{ id: values.imageFileId, kind: "image" }], actor.id, [
        current.imageFileId,
      ]))
    ) {
      return { ok: false, code: "BAD_FILE" }
    }
    // A newly uploaded photo replaces the link carried over from the old site.
    const imageUrl = values.imageFileId || removeLegacyImage ? null : current.imageUrl
    await db
      .update(scholar)
      .set({ ...values, imageUrl })
      .where(eq(scholar.id, id))
    await deleteFiles(replacedFiles([current.imageFileId], [values.imageFileId]))
    await audit(actor.id, "scholar.updated", { type: "scholar", id })
    return { ok: true, id }
  })

export const deleteScholar = createServerFn({ method: "POST" })
  .validator(idSchema)
  .handler(async ({ data }): Promise<ContentResult> => {
    const actor = await requireActor("content:manage")
    const db = getDatabase()
    const [current] = await db.select().from(scholar).where(eq(scholar.id, data.id)).limit(1)
    if (!current) return { ok: false, code: "NOT_FOUND" }
    await db.delete(scholar).where(eq(scholar.id, data.id))
    await deleteFiles([current.imageFileId])
    await audit(
      actor.id,
      "scholar.deleted",
      { type: "scholar", id: data.id },
      { name: current.name },
    )
    return { ok: true }
  })
