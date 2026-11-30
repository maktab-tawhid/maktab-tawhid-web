import { z } from "zod"

import {
  articleAudiences,
  articleStatuses,
  articleTopics,
  bookAudiences,
  bookTopics,
  journalTopics,
} from "./catalog"

/**
 * Validation for every content form (network boundary of the server functions).
 * Pure; shared by the dashboard forms and the server.
 */

const text = (max: number, min = 1) => z.string().trim().min(min).max(max)
const optionalText = (max: number) => z.string().trim().max(max).default("")
const fileId = z.uuid().nullable().default(null)
/** One entry per line in the form; empty lines dropped. */
const lines = (maxItems: number, maxLen: number) =>
  z
    .array(z.string().trim().max(maxLen))
    .max(200)
    .default([])
    .transform((items) => items.filter(Boolean))
    .pipe(z.array(z.string()).max(maxItems))

export const idSchema = z.object({ id: z.coerce.number().int().positive() })

/* --------------------------------------------------------------- Scholars */
export const scholarInputSchema = z.object({
  name: text(191, 2),
  title: optionalText(191),
  bio: text(5000, 10),
  education: z
    .array(z.object({ years: z.string().trim().max(40), text: z.string().trim().max(300) }))
    .max(100)
    .default([])
    .transform((rows) => rows.filter((r) => r.text))
    .pipe(z.array(z.object({ years: z.string(), text: z.string() })).max(20)),
  duties: lines(20, 300),
  imageFileId: fileId,
  /** Drop the photo link carried over from the old site. */
  removeLegacyImage: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  published: z.boolean().default(true),
})
export type ScholarInput = z.input<typeof scholarInputSchema>
export const scholarUpdateSchema = scholarInputSchema.extend(idSchema.shape)

/* ---------------------------------------------------------------- Journal */
export const journalInputSchema = z.object({
  number: z.coerce.number().int().min(1).max(9999),
  title: text(255, 3),
  summary: text(3000, 10),
  highlights: lines(10, 300),
  topic: z.enum(journalTopics),
  dateLabel: optionalText(64),
  coverFileId: fileId,
  /** Drop the cover link carried over from the old site. */
  removeLegacyCover: z.boolean().default(false),
  pdfFileId: fileId,
  published: z.boolean().default(true),
})
export type JournalInput = z.input<typeof journalInputSchema>
export const journalUpdateSchema = journalInputSchema.extend(idSchema.shape)

/* ------------------------------------------------------------------ Books */
export const bookInputSchema = z.object({
  title: text(255, 2),
  author: text(191, 2),
  summary: text(3000, 2),
  topic: z.enum(bookTopics),
  audience: z.enum(bookAudiences),
  coverFileId: fileId,
  /** Drop the cover link carried over from the old site. */
  removeLegacyCover: z.boolean().default(false),
  pdfFileId: fileId,
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
})
export type BookInput = z.input<typeof bookInputSchema>
export const bookUpdateSchema = bookInputSchema.extend(idSchema.shape)

/* --------------------------------------------------------------- Articles */
/** Fields a researcher fills in. Audience and featured are the admin's call. */
export const articleSubmissionSchema = z.object({
  title: text(255, 5),
  author: text(191, 2),
  topic: z.enum(articleTopics),
  abstract: text(3000, 20),
  body: text(200_000, 20),
  keywords: lines(10, 60),
  pdfFileId: fileId,
})
export type ArticleSubmission = z.input<typeof articleSubmissionSchema>
export const articleSubmissionUpdateSchema = articleSubmissionSchema.extend(idSchema.shape)

export const articleInputSchema = articleSubmissionSchema.extend({
  audience: z.enum(articleAudiences),
  dateLabel: optionalText(64),
  featured: z.boolean().default(false),
})
export type ArticleInput = z.input<typeof articleInputSchema>
export const articleUpdateSchema = articleInputSchema.extend(idSchema.shape)

export const articleListSchema = z.object({
  status: z.enum(articleStatuses).catch("pending"),
})

export const articleReviewSchema = z.object({
  id: z.coerce.number().int().positive(),
  decision: z.enum(["publish", "reject"]),
  audience: z.enum(articleAudiences).default("public"),
  note: z.string().trim().max(500).default(""),
})

/* ----------------------------------------------------------------- Errors */
export const contentErrorCodes = [
  "NOT_FOUND",
  "DUPLICATE_NUMBER",
  "BAD_FILE",
  "NOT_EDITABLE",
  "INVALID_TRANSITION",
] as const
export type ContentErrorCode = (typeof contentErrorCodes)[number]

export const contentErrorMessages: Record<ContentErrorCode, string> = {
  NOT_FOUND: "این مورد پیدا نشد؛ شاید حذف شده باشد.",
  DUPLICATE_NUMBER: "شماره‌ای با این عدد قبلاً ثبت شده است.",
  BAD_FILE: "فایل پیوست معتبر نیست. دوباره بارگذاری کنید.",
  NOT_EDITABLE: "مقالهٔ منتشرشده را فقط مدیر می‌تواند ویرایش کند.",
  INVALID_TRANSITION: "این تغییر وضعیت برای این مقاله ممکن نیست.",
}

export type ContentResult = { ok: true; id?: number } | { ok: false; code: ContentErrorCode }

/** Researchers may edit or withdraw a submission until it is published. */
export function canAuthorEdit(status: (typeof articleStatuses)[number]): boolean {
  return status !== "published"
}

/** Only pending submissions can be reviewed; a rejected one can be published later. */
export function canReview(
  status: (typeof articleStatuses)[number],
  decision: "publish" | "reject",
): boolean {
  if (decision === "publish") return status !== "published"
  return status === "pending"
}

/** Blank lines separate paragraphs in article bodies. */
export function paragraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}
