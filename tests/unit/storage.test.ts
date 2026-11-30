import { describe, expect, it } from "vitest"

import {
  checkUpload,
  detectFileType,
  fileUrl,
  imageSrc,
  mediaLimits,
  safeDownloadName,
  storageKeyFor,
} from "@/modules/media"

const bytes = (...values: number[]) => new Uint8Array([...values, ...new Array(16).fill(0)])
const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0)
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
const WEBP = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50)
const PDF = bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31)
const EXE = bytes(0x4d, 0x5a, 0x90, 0x00)
const HTML = new TextEncoder().encode("<html><script>alert(1)</script>")

describe("file type detection (magic numbers, never the file name)", () => {
  it.each([
    ["jpeg", JPEG, "image/jpeg"],
    ["png", PNG, "image/png"],
    ["webp", WEBP, "image/webp"],
    ["pdf", PDF, "application/pdf"],
  ])("recognises %s", (_, head, type) => {
    expect(detectFileType(head)?.contentType).toBe(type)
  })

  it.each([
    ["exe", EXE],
    ["html", HTML],
    ["empty", new Uint8Array()],
  ])("refuses %s", (_, head) => {
    expect(detectFileType(head)).toBeNull()
  })
})

describe("upload checks", () => {
  it("accepts a cover image and a PDF within limits", () => {
    expect(checkUpload({ expected: "image", sizeBytes: 1000, head: PNG }).ok).toBe(true)
    expect(checkUpload({ expected: "pdf", sizeBytes: 1000, head: PDF }).ok).toBe(true)
  })

  it("rejects a PDF where an image is expected, and the reverse", () => {
    expect(checkUpload({ expected: "image", sizeBytes: 1000, head: PDF })).toEqual({
      ok: false,
      code: "WRONG_KIND",
    })
    expect(checkUpload({ expected: "pdf", sizeBytes: 1000, head: JPEG })).toEqual({
      ok: false,
      code: "WRONG_KIND",
    })
  })

  it("rejects oversized, empty and unknown files", () => {
    expect(
      checkUpload({ expected: "image", sizeBytes: mediaLimits.image + 1, head: JPEG }),
    ).toEqual({ ok: false, code: "TOO_LARGE" })
    expect(checkUpload({ expected: "pdf", sizeBytes: 0, head: PDF })).toEqual({
      ok: false,
      code: "NO_FILE",
    })
    expect(checkUpload({ expected: "pdf", sizeBytes: 10, head: EXE })).toEqual({
      ok: false,
      code: "UNSUPPORTED_TYPE",
    })
  })
})

describe("storage helpers", () => {
  it("builds keys from the server-generated id only", () => {
    const key = storageKeyFor("abc", "pdf", new Date(Date.UTC(2026, 10, 30)))
    expect(key).toBe("2026/11/abc.pdf")
  })

  it("strips paths and control characters from download names", () => {
    expect(safeDownloadName("../../etc/passwd", "x")).toBe("passwd")
    expect(safeDownloadName('bad"\nname.pdf', "x")).toBe("badname.pdf")
    expect(safeDownloadName("   ", "fallback.pdf")).toBe("fallback.pdf")
    expect(safeDownloadName("مجلهٔ مهدویت ۲۴.pdf", "x")).toBe("مجلهٔ مهدویت ۲۴.pdf")
  })

  it("prefers an uploaded image over a legacy link", () => {
    expect(imageSrc("id-1", "https://old.example/cover.jpg")).toBe(fileUrl("id-1"))
    expect(imageSrc(null, "https://old.example/cover.jpg")).toBe("https://old.example/cover.jpg")
    expect(imageSrc(null, null)).toBeNull()
    expect(fileUrl("id-1", true)).toBe("/api/files/id-1?download=1")
  })
})
