import "dotenv/config"

import { count, eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/mysql2"
import mysql from "mysql2/promise"

import { article, auditLog, book, journalIssue, message, scholar } from "../src/db/schema"
import { articles, bookCover, library, mahdaviat, savanih } from "../src/modules/content/content"

/**
 * Loads the content published on the old maktabtawhid.org (as captured in
 * src/modules/content/content.ts) into the content tables, so the new site
 * starts with the same scholars, issues, books and articles.
 *
 * Each table is filled only while it is empty, so re-running never duplicates
 * or overwrites what admins have since edited.
 *
 *   pnpm db:seed-content
 *
 * Images keep pointing at their old addresses (`*_url` columns) until an admin
 * uploads a replacement. Book covers come from the old site, so replace them
 * before the old site is switched off. No PDFs existed to migrate.
 */
const { DATABASE_URL } = process.env
if (!DATABASE_URL) throw new Error("DATABASE_URL is required")

const connection = await mysql.createConnection({ uri: DATABASE_URL })
const db = drizzle(connection)

/** "شمارۀ مسلسل ۲۴" → 24 */
function issueNumber(label: string): number {
  const digits = label.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/\D/g, "")
  return Number(digits)
}

async function isEmpty(
  table: typeof scholar | typeof journalIssue | typeof book | typeof article | typeof message,
) {
  const [row] = await db.select({ n: count() }).from(table)
  return (row?.n ?? 0) === 0
}

const report: string[] = []

try {
  if (await isEmpty(scholar)) {
    await db.insert(scholar).values(
      savanih.scholars.map((s, i) => ({
        name: s.name,
        title: s.role,
        bio: s.bio,
        education: s.education.map((e) => ({ years: e.years, text: e.text })),
        duties: [...s.duties],
        imageUrl: s.image,
        sortOrder: i,
      })),
    )
    report.push(`scholars: ${savanih.scholars.length}`)
  } else report.push("scholars: skipped (table not empty)")

  if (await isEmpty(journalIssue)) {
    const latest = mahdaviat.latest
    await db.insert(journalIssue).values([
      {
        number: issueNumber(latest.title),
        title: latest.coverAlt,
        summary: latest.text,
        highlights: [...latest.highlights],
        topic: "kalam" as const,
        dateLabel: latest.date.replace("تاریخ انتشار: ", ""),
        coverUrl: latest.cover,
      },
      ...mahdaviat.issues.map((is) => ({
        number: issueNumber(is.number),
        title: is.title,
        summary: is.text,
        highlights: [],
        topic: is.category,
        dateLabel: is.date,
        coverUrl: is.cover,
      })),
    ])
    report.push(`journal issues: ${mahdaviat.issues.length + 1}`)
  } else report.push("journal issues: skipped (table not empty)")

  if (await isEmpty(book)) {
    await db.insert(book).values(
      library.books.map((b) => ({
        title: b.title,
        author: b.author,
        summary: b.summary,
        topic: b.category,
        // The old site showed every book to everyone.
        audience: "general" as const,
        coverUrl: bookCover(b.id),
        featured: b.id === library.featured.bookId,
      })),
    )
    report.push(`books: ${library.books.length}`)
  } else report.push("books: skipped (table not empty)")

  if (await isEmpty(article)) {
    const now = new Date()
    await db.insert(article).values(
      articles.items.map((a, i) => ({
        title: a.title,
        author: a.author,
        topic: a.category,
        audience: "public" as const,
        status: "published" as const,
        dateLabel: a.date,
        abstract: a.abstract,
        body: a.body,
        keywords: [...(a.keywords ?? [])],
        views: Number(a.views) || 0,
        featured: a.id === articles.featuredId,
        // Keep the old order: earlier items were newer.
        publishedAt: new Date(now.getTime() - i * 60_000),
      })),
    )
    report.push(`articles: ${articles.items.length}`)
  } else report.push("articles: skipped (table not empty)")

  // The old article page showed one reader comment; keep it, already approved.
  if (await isEmpty(message)) {
    const featured = articles.items.find((a) => a.id === articles.featuredId)
    const [target] = featured
      ? await db
          .select({ id: article.id })
          .from(article)
          .where(eq(article.title, featured.title))
          .limit(1)
      : []
    if (target) {
      await db.insert(message).values(
        articles.detail.comments.map((c) => ({
          kind: "comment" as const,
          status: "approved" as const,
          name: c.name,
          email: "",
          body: c.text,
          articleId: target.id,
          // Shown on the old site as "2 days ago".
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        })),
      )
      report.push(`comments: ${articles.detail.comments.length}`)
    }
  } else report.push("comments: skipped (table not empty)")

  await db.insert(auditLog).values({ actorId: null, action: "content.seeded", details: { report } })
  console.info(`Content seed done.\n  ${report.join("\n  ")}`)
} finally {
  await connection.end()
}
