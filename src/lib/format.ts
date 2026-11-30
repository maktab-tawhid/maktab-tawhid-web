/**
 * Locale helpers for Dari/Persian UI.
 * All user-visible numbers, dates and times should go through these so digits
 * are rendered as Persian numerals (۰۱۲۳۴۵۶۷۸۹) consistently.
 */

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹"

/** "Issue 12, 2024" → "Issue ۱۲, ۲۰۲۴" */
export function toFaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d)
}

/** Afghan Solar Hijri date, e.g. "۲۶ عقرب ۱۴۰۵" (Afghan month names). */
export function formatSolarHijri(date: Date, options: Intl.DateTimeFormatOptions = {}): string {
  // Kabul by default, so server (UTC) and browser render the same date.
  return new Intl.DateTimeFormat("fa-AF-u-ca-persian", {
    timeZone: "Asia/Kabul",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...options,
  }).format(date)
}

/** Lunar Hijri date, e.g. "۲۶ جمادی‌الاول ۱۴۴۸". */
export function formatLunarHijri(date: Date, options: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat("fa-AF-u-ca-islamic-umalqura", {
    timeZone: "Asia/Kabul",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...options,
  }).format(date)
}

/** Clock time in Kabul, e.g. "۱۴:۳۵". */
export function formatKabulTime(date: Date, withSeconds = false): string {
  return new Intl.DateTimeFormat("fa-AF", {
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
    hour12: false,
    timeZone: "Asia/Kabul",
  }).format(date)
}

/** File size for labels, e.g. "۵٫۴ مگابایت" or "۸۲۰ کیلوبایت". */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    const mb = new Intl.NumberFormat("fa-AF", { maximumFractionDigits: 1 }).format(
      bytes / (1024 * 1024),
    )
    return `${mb} مگابایت`
  }
  const kb = Math.max(1, Math.round(bytes / 1024))
  return `${toFaDigits(kb)} کیلوبایت`
}
