import { describe, expect, it } from "vitest"

import { safeRedirect } from "@/modules/auth"
import {
  articleInputSchema,
  articleSubmissionSchema,
  bookInputSchema,
  canAuthorEdit,
  canReview,
  journalInputSchema,
  paragraphs,
  scholarInputSchema,
} from "@/modules/content/content-rules"
import {
  articlePublishedEmail,
  articleRejectedEmail,
  articleSubmittedAdminEmail,
} from "@/modules/mail/templates"

describe("content forms", () => {
  it("cleans scholar education rows and duty lines", () => {
    const parsed = scholarInputSchema.parse({
      name: "استاد نمونه",
      bio: "شرح احوال کوتاه برای آزمون.",
      education: [
        { years: "۱۳۸۹ - ۱۳۹۳", text: "دکتورا" },
        { years: "", text: "" },
      ],
      duties: ["ریاست بورد", "", "  "],
    })
    expect(parsed.education).toHaveLength(1)
    expect(parsed.duties).toEqual(["ریاست بورد"])
    expect(parsed.published).toBe(true)
    expect(parsed.imageFileId).toBeNull()
  })

  it("requires a positive journal number and a known topic", () => {
    const base = { title: "عنوان شماره", summary: "معرفی این شماره از مجله.", topic: "kalam" }
    expect(journalInputSchema.parse({ ...base, number: "24" }).number).toBe(24)
    expect(() => journalInputSchema.parse({ ...base, number: 0 })).toThrow()
    expect(() => journalInputSchema.parse({ ...base, number: 1, topic: "other" })).toThrow()
  })

  it("requires every book to say whether it is مکتبی or عمومی", () => {
    const base = { title: "کتاب", author: "مؤلف", summary: "خلاصه", topic: "kalam" }
    expect(() => bookInputSchema.parse(base)).toThrow()
    expect(bookInputSchema.parse({ ...base, audience: "maktabi" }).audience).toBe("maktabi")
  })

  it("does not let researchers choose audience or featured", () => {
    const submission = articleSubmissionSchema.parse({
      title: "عنوان مقالهٔ آزمایشی",
      author: "محقق",
      topic: "falsafe",
      abstract: "چکیدهٔ مقاله که حداقل بیست نویسه دارد.",
      body: "متن کامل مقاله که حداقل بیست نویسه دارد.",
      audience: "members",
      featured: true,
    })
    expect("audience" in submission).toBe(false)
    expect("featured" in submission).toBe(false)
  })

  it("admin articles need an audience", () => {
    expect(() =>
      articleInputSchema.parse({
        title: "عنوان مقالهٔ آزمایشی",
        author: "مدیر",
        topic: "kalam",
        abstract: "چکیدهٔ مقاله که حداقل بیست نویسه دارد.",
        body: "متن کامل مقاله که حداقل بیست نویسه دارد.",
      }),
    ).toThrow()
  })

  it("rejects file ids that are not UUIDs", () => {
    expect(() =>
      bookInputSchema.parse({
        title: "کتاب",
        author: "مؤلف",
        summary: "خلاصه",
        topic: "kalam",
        audience: "general",
        pdfFileId: "../../etc/passwd",
      }),
    ).toThrow()
  })
})

describe("article workflow", () => {
  it("authors can edit until publication", () => {
    expect(canAuthorEdit("pending")).toBe(true)
    expect(canAuthorEdit("rejected")).toBe(true)
    expect(canAuthorEdit("published")).toBe(false)
  })

  it("only pending articles can be rejected; anything unpublished can be published", () => {
    expect(canReview("pending", "publish")).toBe(true)
    expect(canReview("rejected", "publish")).toBe(true)
    expect(canReview("published", "publish")).toBe(false)
    expect(canReview("pending", "reject")).toBe(true)
    expect(canReview("rejected", "reject")).toBe(false)
    expect(canReview("published", "reject")).toBe(false)
  })

  it("splits bodies into paragraphs on blank lines", () => {
    expect(paragraphs("یک\nادامه\n\n  \nدو\n\n")).toEqual(["یک\nادامه", "دو"])
  })

  it("emails the outcome with escaped content", () => {
    const published = articlePublishedEmail({
      name: "علی",
      title: "<b>عنوان</b>",
      articleUrl: "https://x/articles/1",
    })
    expect(published.html).not.toContain("<b>")
    expect(published.text).toContain("https://x/articles/1")
    const rejected = articleRejectedEmail({
      name: "علی",
      title: "عنوان",
      note: "منابع ناقص است",
      dashboardUrl: "https://x/admin/articles",
    })
    expect(rejected.text).toContain("منابع ناقص است")
    expect(
      articleSubmittedAdminEmail({ authorName: "علی", title: "عنوان", reviewUrl: "https://x" })
        .subject,
    ).toContain("عنوان")
  })
})

describe("post-login redirect", () => {
  it.each(["/library", "/api/files/abc?download=1", "/articles/3"])("allows %s", (path) => {
    expect(safeRedirect(path)).toBe(path)
  })

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "library",
    "/a\nb",
    42,
    undefined,
  ])("refuses %s", (value) => {
    expect(safeRedirect(value)).toBeNull()
  })
})
