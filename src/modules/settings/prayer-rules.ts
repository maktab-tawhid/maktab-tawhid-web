import { z } from "zod"

/**
 * Prayer times (requirement §5; scope default G7): the admin enters a table
 * per Afghan solar month, one row per day, and the site shows today's row in
 * Kabul. The five columns are the ones the site already publishes. Pure.
 */

export const prayerFields = ["fajr", "sunrise", "dhuhr", "sunset", "maghrib"] as const
export type PrayerField = (typeof prayerFields)[number]

export const prayerLabels: Record<PrayerField, string> = {
  fajr: "اذان صبح",
  sunrise: "طلوع آفتاب",
  dhuhr: "ظهر شرعی",
  sunset: "غروب آفتاب",
  maghrib: "اذان مغرب",
}

/** Afghan solar month names (same order as the Persian calendar). */
export const solarMonths = [
  "حمل",
  "ثور",
  "جوزا",
  "سرطان",
  "اسد",
  "سنبله",
  "میزان",
  "عقرب",
  "قوس",
  "جدی",
  "دلو",
  "حوت",
] as const

/** Days in a solar month; Hoot has 30 days in leap years, so the table allows 30. */
export function daysInSolarMonth(month: number): number {
  if (month <= 6) return 31
  return 30
}

export type PrayerTimes = Record<PrayerField, string>
export interface PrayerDay extends PrayerTimes {
  day: number
}

const PERSIAN = "۰۱۲۳۴۵۶۷۸۹"
const ARABIC = "٠١٢٣٤٥٦٧٨٩"

/** "۴:۵۲", "04:52", "4.52" → "04:52"; anything else → null. */
export function normalizeTime(raw: string): string | null {
  const latin = raw
    .trim()
    .replace(/[۰-۹]/g, (d) => String(PERSIAN.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC.indexOf(d)))
    .replace(/[.٫:]/, ":")
  const match = /^(\d{1,2}):(\d{2})$/.exec(latin)
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (h > 23 || m > 59) return null
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

const time = z.string().transform((v, ctx) => {
  const t = normalizeTime(v)
  if (!t) {
    ctx.addIssue({ code: "custom", message: "INVALID_TIME" })
    return z.NEVER
  }
  return t
})

export const prayerMonthSchema = z
  .object({
    month: z.coerce.number().int().min(1).max(12),
    days: z
      .array(
        z.object({
          day: z.coerce.number().int().min(1).max(31),
          fajr: time,
          sunrise: time,
          dhuhr: time,
          sunset: time,
          maghrib: time,
        }),
      )
      .max(31),
  })
  .refine((v) => v.days.every((d) => d.day <= daysInSolarMonth(v.month)), {
    message: "DAY_OUT_OF_RANGE",
  })
  .refine((v) => new Set(v.days.map((d) => d.day)).size === v.days.length, {
    message: "DUPLICATE_DAY",
  })
export type PrayerMonthInput = z.input<typeof prayerMonthSchema>

/**
 * Rows pasted from Excel / Google Sheets: one line per day, columns separated
 * by tabs, commas or spaces. Either 5 times per line (day = line number) or a
 * day number followed by 5 times. Returns rows and the line numbers that failed.
 */
export function parsePastedTable(text: string): { rows: PrayerDay[]; errors: number[] } {
  const rows: PrayerDay[] = []
  const errors: number[] = []
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  lines.forEach((line, i) => {
    // Times never contain spaces, so any run of tabs, commas, semicolons or spaces separates cells.
    const cells = line
      .trim()
      .split(/[\s,;]+/)
      .filter(Boolean)
    let day = i + 1
    let times = cells
    if (cells.length === 6) {
      const first = cells[0] ?? ""
      day = Number(
        first
          .replace(/[۰-۹]/g, (d) => String(PERSIAN.indexOf(d)))
          .replace(/[٠-٩]/g, (d) => String(ARABIC.indexOf(d))),
      )
      times = cells.slice(1)
    }
    const normalized = times.map(normalizeTime)
    if (
      times.length !== 5 ||
      !Number.isInteger(day) ||
      day < 1 ||
      day > 31 ||
      normalized.some((t) => !t)
    ) {
      errors.push(i + 1)
      return
    }
    const [fajr, sunrise, dhuhr, sunset, maghrib] = normalized as string[]
    rows.push({
      day,
      fajr: fajr as string,
      sunrise: sunrise as string,
      dhuhr: dhuhr as string,
      sunset: sunset as string,
      maghrib: maghrib as string,
    })
  })
  return { rows, errors }
}

/** Today's Afghan solar month and day in Kabul. */
export function kabulSolarDate(now = new Date()): { month: number; day: number; year: number } {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    timeZone: "Asia/Kabul",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get("year"), month: get("month"), day: get("day") }
}
