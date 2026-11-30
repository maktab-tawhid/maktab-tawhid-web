import { describe, expect, it } from "vitest"

import { newContactMessageAdminEmail } from "@/modules/mail/templates"
import {
  commentSchema,
  contactSchema,
  inboxListSchema,
  looksAutomated,
  MIN_FILL_MS,
  statusFitsKind,
} from "@/modules/messages/message-rules"
import {
  daysInSolarMonth,
  kabulSolarDate,
  normalizeTime,
  parsePastedTable,
  prayerMonthSchema,
} from "@/modules/settings/prayer-rules"

describe("prayer times", () => {
  it.each([
    ["04:52", "04:52"],
    ["4:52", "04:52"],
    ["۴:۵۲", "04:52"],
    ["٠٤:٥٢", "04:52"],
    ["18.16", "18:16"],
    ["۱۸٫۱۶", "18:16"],
  ])("normalizes %s", (raw, expected) => {
    expect(normalizeTime(raw)).toBe(expected)
  })

  it.each(["", "4", "24:00", "12:60", "ab:cd", "1:2"])("rejects %s", (raw) => {
    expect(normalizeTime(raw)).toBeNull()
  })

  it("knows solar month lengths", () => {
    expect(daysInSolarMonth(1)).toBe(31)
    expect(daysInSolarMonth(6)).toBe(31)
    expect(daysInSolarMonth(7)).toBe(30)
    expect(daysInSolarMonth(12)).toBe(30)
  })

  it("reads rows pasted from a spreadsheet, with or without a day column", () => {
    const five = parsePastedTable(
      "04:52\t06:20\t12:12\t17:58\t18:16\n4:53\t6:21\t12:12\t17:57\t18:15",
    )
    expect(five.errors).toEqual([])
    expect(five.rows.map((r) => r.day)).toEqual([1, 2])
    expect(five.rows[1]?.fajr).toBe("04:53")

    const six = parsePastedTable("۱۰  ۰۴:۵۲  ۰۶:۲۰  ۱۲:۱۲  ۱۷:۵۸  ۱۸:۱۶")
    expect(six.rows[0]?.day).toBe(10)
    expect(six.rows[0]?.maghrib).toBe("18:16")
  })

  it("reports the lines it could not read", () => {
    const result = parsePastedTable("04:52 06:20 12:12\n04:52 06:20 12:12 17:58 18:16")
    expect(result.errors).toEqual([1])
    expect(result.rows).toHaveLength(1)
  })

  it("validates a month: days within the month, no duplicates, valid times", () => {
    const day = { fajr: "4:52", sunrise: "6:20", dhuhr: "12:12", sunset: "17:58", maghrib: "18:16" }
    expect(prayerMonthSchema.parse({ month: 1, days: [{ day: 31, ...day }] }).days[0]?.fajr).toBe(
      "04:52",
    )
    expect(() => prayerMonthSchema.parse({ month: 7, days: [{ day: 31, ...day }] })).toThrow()
    expect(() =>
      prayerMonthSchema.parse({
        month: 1,
        days: [
          { day: 2, ...day },
          { day: 2, ...day },
        ],
      }),
    ).toThrow()
    expect(() =>
      prayerMonthSchema.parse({ month: 1, days: [{ day: 2, ...day, fajr: "25:00" }] }),
    ).toThrow()
  })

  it("finds today's solar date in Kabul", () => {
    // 21 March 2026 is 1 Hamal 1405 (Nowruz).
    expect(kabulSolarDate(new Date(Date.UTC(2026, 2, 21, 6)))).toEqual({
      year: 1405,
      month: 1,
      day: 1,
    })
    // Kabul is UTC+4:30: 20:00 UTC on 20 March is already Nowruz there.
    expect(kabulSolarDate(new Date(Date.UTC(2026, 2, 20, 20))).month).toBe(1)
  })
})

describe("public forms", () => {
  const contact = {
    name: "علی",
    email: "Ali@Example.org ",
    subject: "پرسش",
    message: "متن پیام آزمایشی برای تماس.",
  }

  it("accepts a normal contact message and lowercases the email", () => {
    expect(contactSchema.parse(contact).email).toBe("ali@example.org")
  })

  it("rejects incomplete messages", () => {
    expect(() => contactSchema.parse({ ...contact, message: "کوتاه" })).toThrow()
    expect(() => contactSchema.parse({ ...contact, email: "not-an-email" })).toThrow()
    expect(() => commentSchema.parse({ articleId: 0, ...contact })).toThrow()
  })

  it("spots automated submissions", () => {
    expect(looksAutomated({ website: "", elapsedMs: MIN_FILL_MS + 1 })).toBe(false)
    expect(looksAutomated({ website: "http://spam", elapsedMs: 60_000 })).toBe(true)
    expect(looksAutomated({ website: "", elapsedMs: 200 })).toBe(true)
  })
})

describe("inbox", () => {
  it("keeps statuses within their kind", () => {
    expect(statusFitsKind("contact", "read")).toBe(true)
    expect(statusFitsKind("contact", "approved")).toBe(false)
    expect(statusFitsKind("comment", "approved")).toBe(true)
    expect(statusFitsKind("comment", "archived")).toBe(false)
  })

  it("falls back to safe filters for bad URLs", () => {
    expect(inboxListSchema.parse({ kind: "spam", status: "x" })).toEqual({
      kind: "contact",
      status: "all",
    })
  })

  it("emails admins the full, escaped message", () => {
    const mail = newContactMessageAdminEmail({
      name: "علی",
      email: "ali@example.org",
      subject: "<script>",
      message: "متن کامل پیام",
      inboxUrl: "https://x/admin/messages",
    })
    expect(mail.html).not.toContain("<script>")
    expect(mail.text).toContain("متن کامل پیام")
  })
})
