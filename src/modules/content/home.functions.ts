import { createServerFn } from "@tanstack/react-start"
import { and, desc, eq } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { article, book, journalIssue } from "@/db/schema"
import { emptyInputSchema } from "@/modules/foundation/foundation.schemas"
import { imageSrc } from "@/modules/media"
import { getViewer } from "@/server/auth/guard.server"

import type { ArticleTopic } from "./catalog"
import { isMember } from "./content-access"

export interface HomeContent {
  issues: { id: number; number: number; title: string; summary: string; cover: string | null }[]
  books: { id: number; title: string; author: string; summary: string; cover: string | null }[]
  articles: {
    id: number
    title: string
    abstract: string
    topic: ArticleTopic
    dateLabel: string
    author: string
  }[]
}

/** Newest items for the home page sections, filtered by the same §4 rules as their pages. */
export const getHomeContent = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(async (): Promise<HomeContent> => {
    const member = isMember(await getViewer())
    const db = getDatabase()
    const [issues, books, articles] = await Promise.all([
      db
        .select()
        .from(journalIssue)
        .where(eq(journalIssue.published, true))
        .orderBy(desc(journalIssue.number))
        .limit(4),
      db
        .select()
        .from(book)
        .where(
          member
            ? eq(book.published, true)
            : and(eq(book.published, true), eq(book.audience, "general")),
        )
        .orderBy(desc(book.featured), desc(book.createdAt))
        .limit(3),
      db
        .select()
        .from(article)
        .where(
          member
            ? eq(article.status, "published")
            : and(eq(article.status, "published"), eq(article.audience, "public")),
        )
        .orderBy(desc(article.publishedAt), desc(article.id))
        .limit(3),
    ])
    return {
      issues: issues.map((i) => ({
        id: i.id,
        number: i.number,
        title: i.title,
        summary: i.summary,
        cover: imageSrc(i.coverFileId, i.coverUrl),
      })),
      books: books.map((b) => ({
        id: b.id,
        title: b.title,
        author: b.author,
        summary: b.summary,
        cover: imageSrc(b.coverFileId, b.coverUrl),
      })),
      articles: articles.map((a) => ({
        id: a.id,
        title: a.title,
        abstract: a.abstract,
        topic: a.topic,
        dateLabel: a.dateLabel,
        author: a.author,
      })),
    }
  })
