import { createServerFn } from "@tanstack/react-start"
import { and, asc, eq } from "drizzle-orm"
import { z } from "zod"

import { getDatabase } from "@/db/client.server"
import { type PrayerTimeRow, prayerTime, siteSetting } from "@/db/schema"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { fileUrl } from "@/modules/media"
import { audit } from "@/server/audit.server"
import { requireActor } from "@/server/auth/guard.server"
import { deleteFiles, filesUsable } from "@/server/media/files.server"

import {
  kabulSolarDate,
  type PrayerDay,
  type PrayerTimes,
  prayerMonthSchema,
  solarMonths,
} from "./prayer-rules"

/* ----------------------------------------------------------------- Poster */

/** Requirement §2 (scope default G8): the poster is the home hero image; its text stays fixed. */
export interface Poster {
  /** Uploaded image URL, or null to use the built-in image. */
  image: string | null
  fileId: string | null
  alt: string | null
}

async function readPoster(): Promise<Poster> {
  const [row] = await getDatabase()
    .select({ value: siteSetting.value })
    .from(siteSetting)
    .where(eq(siteSetting.key, "poster"))
    .limit(1)
  const fileId = typeof row?.value.fileId === "string" ? row.value.fileId : null
  const alt = typeof row?.value.alt === "string" ? row.value.alt : null
  return { fileId, alt, image: fileId ? fileUrl(fileId) : null }
}

export const getPoster = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(() => readPoster())

export type SettingResult = { ok: true } | { ok: false; code: "BAD_FILE" }

/** Replace the poster image (or pass null to go back to the built-in one). */
export const setPoster = createServerFn({ method: "POST" })
  .validator(
    z.object({
      fileId: z.uuid().nullable(),
      alt: z.string().trim().max(200).default(""),
    }),
  )
  .handler(async ({ data }): Promise<SettingResult> => {
    const actor = await requireActor("settings:manage")
    const current = await readPoster()
    if (!(await filesUsable([{ id: data.fileId, kind: "image" }], actor.id, [current.fileId]))) {
      return { ok: false, code: "BAD_FILE" }
    }
    const value = { fileId: data.fileId, alt: data.alt || null }
    await getDatabase()
      .insert(siteSetting)
      .values({ key: "poster", value, updatedBy: actor.id })
      .onDuplicateKeyUpdate({ set: { value, updatedBy: actor.id } })
    if (current.fileId && current.fileId !== data.fileId) await deleteFiles([current.fileId])
    await audit(actor.id, "poster.updated", { type: "setting", id: "poster" }, value)
    return { ok: true }
  })

/* ----------------------------------------------------------- Prayer times */

const toTimes = (r: PrayerTimeRow): PrayerTimes => ({
  fajr: r.fajr,
  sunrise: r.sunrise,
  dhuhr: r.dhuhr,
  sunset: r.sunset,
  maghrib: r.maghrib,
})

export interface PrayerToday {
  /** e.g. "۹ قوس" — null when the table has no row for today. */
  dateLabel: string
  month: number
  day: number
  times: PrayerTimes | null
}

/** Today's row in Kabul (requirement §5). Null times → the site shows its built-in times. */
export const getPrayerToday = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<PrayerToday> => {
    const { month, day } = kabulSolarDate()
    const [row] = await getDatabase()
      .select()
      .from(prayerTime)
      .where(and(eq(prayerTime.month, month), eq(prayerTime.day, day)))
      .limit(1)
    return {
      month,
      day,
      dateLabel: `${day} ${solarMonths[month - 1] ?? ""}`,
      times: row ? toTimes(row) : null,
    }
  })

/** One month's table (public: the prayer page shows the whole month). */
export const getPrayerMonth = createServerFn({ method: "GET" })
  .validator(z.object({ month: z.coerce.number().int().min(1).max(12) }))
  .handler(async ({ data }): Promise<PrayerDay[]> => {
    const rows = await getDatabase()
      .select()
      .from(prayerTime)
      .where(eq(prayerTime.month, data.month))
      .orderBy(asc(prayerTime.day))
    return rows.map((r) => ({ day: r.day, ...toTimes(r) }))
  })

/** Replace a month's table. Days left out are removed. */
export const savePrayerMonth = createServerFn({ method: "POST" })
  .validator(prayerMonthSchema)
  .handler(async ({ data }): Promise<{ ok: true; saved: number }> => {
    const actor = await requireActor("settings:manage")
    const db = getDatabase()
    await db.transaction(async (tx) => {
      await tx.delete(prayerTime).where(eq(prayerTime.month, data.month))
      if (data.days.length) {
        await tx.insert(prayerTime).values(
          data.days.map((d) => ({
            month: data.month,
            day: d.day,
            fajr: d.fajr,
            sunrise: d.sunrise,
            dhuhr: d.dhuhr,
            sunset: d.sunset,
            maghrib: d.maghrib,
          })),
        )
      }
    })
    await audit(
      actor.id,
      "prayer.month_saved",
      { type: "setting", id: `prayer-${data.month}` },
      { days: data.days.length },
    )
    return { ok: true, saved: data.days.length }
  })
