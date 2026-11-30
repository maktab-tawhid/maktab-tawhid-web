import { describe, expect, it } from "vitest"

import type { Actor, Role } from "@/modules/access"
import {
  canDownloadJournal,
  canSeeArticle,
  canSeeBook,
  fileAccess,
  type Viewer,
} from "@/modules/content/content-access"

const active = (role: Role, id = `${role}-1`): Actor => ({ id, role, status: "active" })
const visitor: Viewer = null
const pendingResearcher: Actor = { id: "p", role: "researcher", status: "pending" }
const researcher = active("researcher")
const supervisor = active("supervisor")
const admin = active("admin")

/** Requirement §4 access table, row by row. */
describe("requirement §4 access table", () => {
  it("journal: members read + download, visitors read only", () => {
    expect(canDownloadJournal(researcher)).toBe(true)
    expect(canDownloadJournal(supervisor)).toBe(true)
    expect(canDownloadJournal(visitor)).toBe(false)
    expect(canDownloadJournal(pendingResearcher)).toBe(false)
  })

  it("مکتبی books: members only; visitors have no access", () => {
    expect(canSeeBook("maktabi", researcher)).toBe(true)
    expect(canSeeBook("maktabi", visitor)).toBe(false)
    expect(canSeeBook("maktabi", pendingResearcher)).toBe(false)
  })

  it("عمومی books: everyone views and downloads", () => {
    expect(canSeeBook("general", visitor)).toBe(true)
    expect(canSeeBook("general", researcher)).toBe(true)
  })

  const published = { status: "published" as const, submittedBy: null }

  it("members' articles: members view; visitors have no access", () => {
    expect(canSeeArticle({ ...published, audience: "members" }, researcher)).toBe(true)
    expect(canSeeArticle({ ...published, audience: "members" }, visitor)).toBe(false)
  })

  it("public articles: everyone views", () => {
    expect(canSeeArticle({ ...published, audience: "public" }, visitor)).toBe(true)
  })
})

describe("unpublished articles", () => {
  const submission = { audience: "public" as const, submittedBy: "researcher-1" }

  it.each(["pending", "rejected"] as const)("%s: only the author and admins see it", (status) => {
    const a = { ...submission, status }
    expect(canSeeArticle(a, researcher)).toBe(true)
    expect(canSeeArticle(a, admin)).toBe(true)
    expect(canSeeArticle(a, active("researcher", "someone-else"))).toBe(false)
    expect(canSeeArticle(a, supervisor)).toBe(false)
    expect(canSeeArticle(a, visitor)).toBe(false)
  })

  it("a disabled author loses access to their submission", () => {
    expect(
      canSeeArticle(
        { ...submission, status: "pending" },
        { id: "researcher-1", role: "researcher", status: "disabled" },
      ),
    ).toBe(false)
  })
})

describe("file downloads", () => {
  it("serves images to everyone", () => {
    expect(fileAccess({ type: "image" }, visitor)).toBe("allow")
  })

  it("sends visitors to sign in for members-only PDFs", () => {
    expect(fileAccess({ type: "journal-pdf", published: true }, visitor)).toBe("login")
    expect(fileAccess({ type: "journal-pdf", published: true }, researcher)).toBe("allow")
    expect(fileAccess({ type: "book-pdf", audience: "maktabi", published: true }, visitor)).toBe(
      "login",
    )
    expect(fileAccess({ type: "book-pdf", audience: "general", published: true }, visitor)).toBe(
      "allow",
    )
  })

  it("hides PDFs of unpublished records from everyone but content managers", () => {
    expect(fileAccess({ type: "journal-pdf", published: false }, researcher)).toBe("deny")
    expect(fileAccess({ type: "book-pdf", audience: "general", published: false }, visitor)).toBe(
      "deny",
    )
    expect(fileAccess({ type: "journal-pdf", published: false }, admin)).toBe("allow")
  })

  it("lets an author fetch the PDF of their own pending article", () => {
    const owner = {
      type: "article-pdf" as const,
      audience: "public" as const,
      status: "pending" as const,
      submittedBy: "researcher-1",
    }
    expect(fileAccess(owner, researcher)).toBe("allow")
    expect(fileAccess(owner, active("researcher", "other"))).toBe("deny")
    expect(fileAccess(owner, visitor)).toBe("login")
  })

  it("keeps unattached uploads private to their uploader", () => {
    const owner = { type: "unattached" as const, uploadedBy: "researcher-1" }
    expect(fileAccess(owner, researcher)).toBe("allow")
    expect(fileAccess(owner, active("researcher", "other"))).toBe("deny")
    expect(fileAccess(owner, visitor)).toBe("deny")
  })
})
