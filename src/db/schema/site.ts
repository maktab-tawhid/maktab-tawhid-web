import { sql } from "drizzle-orm"
import {
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  timestamp,
  tinyint,
  varchar,
} from "drizzle-orm/mysql-core"

// Relative imports: drizzle-kit and scripts load this file outside Vite's alias resolution.
import { messageKinds, messageStatuses } from "../../modules/messages/catalog"

/**
 * Milestone 5: the dashboard inbox, editable site settings (home poster) and
 * the prayer-time table.
 */

const createdAt = () => timestamp("created_at", { fsp: 3 }).default(sql`CURRENT_TIMESTAMP(3)`).notNull()
const updatedAt = () =>
  timestamp("updated_at", { fsp: 3 })
    .default(sql`CURRENT_TIMESTAMP(3)`)
    .$onUpdate(() => new Date())
    .notNull()

/** Contact-form messages and article comments, with their full text (requirement §2). */
export const message = mysqlTable(
  "message",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    kind: mysqlEnum("kind", messageKinds).notNull(),
    status: mysqlEnum("status", messageStatuses).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 191 }).notNull(),
    subject: varchar("subject", { length: 200 }),
    body: text("body").notNull(),
    /** For comments: the article they belong to. */
    articleId: int("article_id", { unsigned: true }),
    /** Signed-in sender, if any. */
    userId: varchar("user_id", { length: 36 }),
    /** HMAC of the sender's IP: enough for rate limiting, not the address itself. */
    ipHash: varchar("ip_hash", { length: 64 }),
    handledBy: varchar("handled_by", { length: 36 }),
    handledAt: timestamp("handled_at", { fsp: 3 }),
    createdAt: createdAt(),
  },
  (t) => [
    index("message_inbox_idx").on(t.kind, t.status, t.createdAt),
    index("message_article_idx").on(t.articleId, t.status),
    index("message_ip_idx").on(t.ipHash, t.createdAt),
  ],
)

/** Small editable settings, one JSON value per key (e.g. "poster"). */
export const siteSetting = mysqlTable("site_setting", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: json("value").$type<Record<string, unknown>>().notNull(),
  updatedBy: varchar("updated_by", { length: 36 }),
  updatedAt: updatedAt(),
})

/** One row per Afghan solar month and day; the site shows today's row (Kabul). */
export const prayerTime = mysqlTable(
  "prayer_time",
  {
    month: tinyint("month", { unsigned: true }).notNull(),
    day: tinyint("day", { unsigned: true }).notNull(),
    fajr: varchar("fajr", { length: 5 }).notNull(),
    sunrise: varchar("sunrise", { length: 5 }).notNull(),
    dhuhr: varchar("dhuhr", { length: 5 }).notNull(),
    sunset: varchar("sunset", { length: 5 }).notNull(),
    maghrib: varchar("maghrib", { length: 5 }).notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.month, t.day] })],
)

export type MessageRow = typeof message.$inferSelect
export type PrayerTimeRow = typeof prayerTime.$inferSelect
