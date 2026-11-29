import { describe, expect, it } from "vitest"

import { storageObjectKeySchema, uploadFileSchema } from "@/modules/media"

describe("media storage validation", () => {
  it("accepts safe media object keys", () => {
    expect(storageObjectKeySchema.parse("media/2026/11/example-cover.webp")).toBe(
      "media/2026/11/example-cover.webp",
    )
  })

  it.each(["../secret", "media/../secret", "/media/file.pdf", "uploads/file.pdf"])(
    "rejects unsafe object key %s",
    (key) => {
      expect(() => storageObjectKeySchema.parse(key)).toThrow()
    },
  )

  it("accepts approved covers and documents", () => {
    expect(
      uploadFileSchema.parse({
        key: "media/books/book.pdf",
        fileName: "کتاب.pdf",
        contentType: "application/pdf",
        sizeBytes: 1024,
      }),
    ).toBeTruthy()
  })

  it("rejects executable content and oversized uploads", () => {
    expect(() =>
      uploadFileSchema.parse({
        key: "media/file.exe",
        fileName: "file.exe",
        contentType: "application/x-msdownload",
        sizeBytes: 101 * 1024 * 1024,
      }),
    ).toThrow()
  })
})
