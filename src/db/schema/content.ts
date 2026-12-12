import { sql } from "drizzle-orm"
import {
  boolean,
  index,
  int,
  json,
  mediumtext,
  mysqlEnum,
  mysqlTable,
  smallint,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core"

// Relative import: drizzle-kit and scripts load this file outside Vite's alias resolution.
import {
  articleAudiences,
  articleStatuses,
  articleTopics,
  bookAudiences,
  bookTopics,
  type EducationEntry,
  journalTopics,
  mediaKinds,
} from "../../modules/content/catalog"

/**
 * Dashboard-managed content (milestone 3): scholars, journal issues, books,
 * articles, and the uploaded files they point to.
 *
 * `*_url` columns hold image links carried over from the old site; an uploaded
 * file (`*_file_id`) always wins over them.
 */

const createdAt = () => timestamp("created_at", { fsp: 3 }).default(sql`CURRENT_TIMESTAMP(3)`).notNull()
const updatedAt = () =>
  timestamp("updated_at", { fsp: 3 })
    .default(sql`CURRENT_TIMESTAMP(3)`)
    .$onUpdate(() => new Date())
    .notNull()
const fileId = (name: string) => varchar(name, { length: 36 })

/** A file on disk under MEDIA_ROOT. Access is decided by the record that uses it. */
export const mediaFile = mysqlTable(
  "media_file",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    /** Path relative to MEDIA_ROOT, e.g. 2026/11/<uuid>.pdf */
    storageKey: varchar("storage_key", { length: 255 }).notNull().unique(),
    originalName: varchar("original_name", { length: 255 }).notNull(),
    contentType: varchar("content_type", { length: 64 }).notNull(),
    kind: mysqlEnum("kind", mediaKinds).notNull(),
    sizeBytes: int("size_bytes", { unsigned: true }).notNull(),
    uploadedBy: varchar("uploaded_by", { length: 36 }),
    createdAt: createdAt(),
  },
  (t) => [index("media_uploader_idx").on(t.uploadedBy)],
)

/** سوانح علمی: one board member (requirement §3: name, education, duties). */
export const scholar = mysqlTable(
  "scholar",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    name: varchar("name", { length: 191 }).notNull(),
    /** Short line under the name, e.g. "بنیان‌گذار و مدرس ارشد کلام عقلی". */
    title: varchar("title", { length: 191 }).notNull().default(""),
    bio: text("bio").notNull(),
    education: json("education").$type<EducationEntry[]>().notNull(),
    duties: json("duties").$type<string[]>().notNull(),
    imageFileId: fileId("image_file_id"),
    imageUrl: varchar("image_url", { length: 512 }),
    sortOrder: smallint("sort_order").notNull().default(0),
    published: boolean("published").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("scholar_order_idx").on(t.published, t.sortOrder)],
)

/** مجله مهدویت: one issue (requirement §4: issue + its details). */
export const journalIssue = mysqlTable(
  "journal_issue",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    number: smallint("number", { unsigned: true }).notNull().unique(),
    title: varchar("title", { length: 255 }).notNull(),
    summary: text("summary").notNull(),
    highlights: json("highlights").$type<string[]>().notNull(),
    topic: mysqlEnum("topic", journalTopics).notNull(),
    /** Solar month and year as printed on the issue, e.g. "حمل ۱۴۰۳". */
    dateLabel: varchar("date_label", { length: 64 }).notNull(),
    coverFileId: fileId("cover_file_id"),
    coverUrl: varchar("cover_url", { length: 512 }),
    pdfFileId: fileId("pdf_file_id"),
    published: boolean("published").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("journal_pub_idx").on(t.published, t.number)],
)

/** کتابخانه: one book, مکتبی (members) or عمومی (everyone). */
export const book = mysqlTable(
  "book",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    author: varchar("author", { length: 191 }).notNull(),
    summary: text("summary").notNull(),
    topic: mysqlEnum("topic", bookTopics).notNull(),
    audience: mysqlEnum("audience", bookAudiences).notNull().default("general"),
    coverFileId: fileId("cover_file_id"),
    coverUrl: varchar("cover_url", { length: 512 }),
    pdfFileId: fileId("pdf_file_id"),
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("book_pub_idx").on(t.published, t.audience)],
)

/** مقالات: admin uploads (published at once) and researcher submissions (reviewed). */
export const article = mysqlTable(
  "article",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    author: varchar("author", { length: 191 }).notNull(),
    topic: mysqlEnum("topic", articleTopics).notNull(),
    audience: mysqlEnum("audience", articleAudiences).notNull().default("public"),
    status: mysqlEnum("status", articleStatuses).notNull().default("pending"),
    /** Solar month and year, e.g. "ثور ۱۴۰۳". */
    dateLabel: varchar("date_label", { length: 64 }).notNull(),
    abstract: text("abstract").notNull(),
    /** Plain text; blank lines separate paragraphs. */
    body: mediumtext("body").notNull(),
    keywords: json("keywords").$type<string[]>().notNull(),
    pdfFileId: fileId("pdf_file_id"),
    views: int("views", { unsigned: true }).notNull().default(0),
    featured: boolean("featured").notNull().default(false),
    /** Researcher who submitted it; null for admin uploads and migrated articles. */
    submittedBy: varchar("submitted_by", { length: 36 }),
    reviewNote: varchar("review_note", { length: 500 }),
    reviewedBy: varchar("reviewed_by", { length: 36 }),
    reviewedAt: timestamp("reviewed_at", { fsp: 3 }),
    publishedAt: timestamp("published_at", { fsp: 3 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("article_status_idx").on(t.status, t.audience, t.publishedAt),
    index("article_submitter_idx").on(t.submittedBy),
  ],
)

export type ScholarRow = typeof scholar.$inferSelect
export type JournalIssueRow = typeof journalIssue.$inferSelect
export type BookRow = typeof book.$inferSelect
export type ArticleRow = typeof article.$inferSelect
export type MediaFileRow = typeof mediaFile.$inferSelect
export type { EducationEntry }
