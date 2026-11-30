import { type Actor, can } from "../access/access"
import type { ArticleAudience, ArticleStatus, BookAudience } from "./catalog"

/**
 * Who may see and download what — requirement §4:
 *
 * | page      | content          | members         | other visitors  |
 * | --------- | ---------------- | --------------- | --------------- |
 * | مهدویت    | issue + details  | read + download | read only       |
 * | کتابخانه  | مکتبی books      | view + download | no access       |
 * | کتابخانه  | عمومی books      | view + download | view + download |
 * | مقالات    | members articles | view            | no access       |
 * | مقالات    | public articles  | view            | view            |
 *
 * "Members" are active accounts (`members:read`). Content managers see
 * everything, including unpublished records. Pure functions, unit-tested.
 */

export type Viewer = Actor | null | undefined

export const isMember = (viewer: Viewer) => can(viewer, "members:read")
export const isContentManager = (viewer: Viewer) => can(viewer, "content:manage")

/** Journal: everyone reads the issue page; only members download the PDF. */
export function canDownloadJournal(viewer: Viewer): boolean {
  return isMember(viewer)
}

export function canSeeBook(audience: BookAudience, viewer: Viewer): boolean {
  return audience === "general" || isMember(viewer)
}

/** Books: whoever may see the book may download it. */
export const canDownloadBook = canSeeBook

export interface ArticleAccessInput {
  audience: ArticleAudience
  status: ArticleStatus
  submittedBy: string | null
}

export function canSeeArticle(a: ArticleAccessInput, viewer: Viewer): boolean {
  if (isContentManager(viewer)) return true
  // Authors always see their own submissions, whatever the review state.
  if (a.submittedBy && viewer?.status === "active" && viewer.id === a.submittedBy) return true
  if (a.status !== "published") return false
  return a.audience === "public" || isMember(viewer)
}

/** The article PDF follows the article (requirement lists "view" only; the old site offered a PDF). */
export const canDownloadArticle = canSeeArticle

/**
 * Which file owner a stored file belongs to; resolved at download time so that
 * changing a book's audience immediately changes who can fetch its PDF.
 */
export type FileOwner =
  | { type: "image" }
  | { type: "journal-pdf"; published: boolean }
  | { type: "book-pdf"; audience: BookAudience; published: boolean }
  | ({ type: "article-pdf" } & ArticleAccessInput)
  | { type: "unattached"; uploadedBy: string | null }

export type FileAccess = "allow" | "login" | "deny"

export function fileAccess(owner: FileOwner, viewer: Viewer): FileAccess {
  if (isContentManager(viewer)) return "allow"
  const signedIn = viewer?.status === "active"
  const decide = (ok: boolean): FileAccess => (ok ? "allow" : signedIn ? "deny" : "login")

  switch (owner.type) {
    case "image":
      return "allow"
    case "journal-pdf":
      return owner.published ? decide(canDownloadJournal(viewer)) : "deny"
    case "book-pdf":
      return owner.published ? decide(canDownloadBook(owner.audience, viewer)) : "deny"
    case "article-pdf":
      return decide(canDownloadArticle(owner, viewer))
    case "unattached":
      // A file uploaded into a form that was never saved: only its uploader.
      return signedIn && owner.uploadedBy === viewer?.id ? "allow" : "deny"
  }
}
