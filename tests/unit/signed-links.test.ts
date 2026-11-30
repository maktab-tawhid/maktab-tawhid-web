import { describe, expect, it } from "vitest"

import { parseRange } from "@/modules/media"
import { READ_LINK_TTL_SECONDS, readLinkFor, verifyReadLink } from "@/modules/media/signed-links"

const SECRET = "test-secret-that-is-at-least-32-characters"
const FILE = "0f8fad5b-d9cb-469f-a165-70867728950e"
const OTHER = "7c9e6679-7425-40de-944b-e07fc1f90ae7"
const NOW = Date.UTC(2026, 10, 30, 12)

function parts(link: string) {
  const url = new URL(link, "https://x")
  return {
    fileId: url.pathname.split("/").pop() ?? "",
    exp: url.searchParams.get("exp"),
    sig: url.searchParams.get("sig"),
  }
}

describe("signed journal read links", () => {
  const link = readLinkFor(FILE, SECRET, NOW)

  it("produces a read-mode link to the file", () => {
    expect(link.startsWith(`/api/files/${FILE}?read=1&exp=`)).toBe(true)
  })

  it("verifies within the time limit and expires after it", () => {
    expect(verifyReadLink(parts(link), SECRET, NOW)).toBe("ok")
    expect(verifyReadLink(parts(link), SECRET, NOW + (READ_LINK_TTL_SECONDS - 1) * 1000)).toBe("ok")
    expect(verifyReadLink(parts(link), SECRET, NOW + (READ_LINK_TTL_SECONDS + 1) * 1000)).toBe(
      "expired",
    )
  })

  it("cannot be moved to another file, extended, or forged", () => {
    const p = parts(link)
    expect(verifyReadLink({ ...p, fileId: OTHER }, SECRET, NOW)).toBe("invalid")
    expect(verifyReadLink({ ...p, exp: String(Number(p.exp) + 3600) }, SECRET, NOW)).toBe("invalid")
    expect(verifyReadLink({ ...p, sig: `${p.sig}x` }, SECRET, NOW)).toBe("invalid")
    expect(verifyReadLink(p, "another-secret-of-at-least-32-chars!!", NOW)).toBe("invalid")
  })

  it("rejects missing or malformed parts", () => {
    expect(verifyReadLink({ fileId: FILE, exp: null, sig: null }, SECRET, NOW)).toBe("invalid")
    expect(verifyReadLink({ fileId: FILE, exp: "abc", sig: "x" }, SECRET, NOW)).toBe("invalid")
  })
})

describe("byte ranges for the reader", () => {
  it("serves the whole file without a usable Range header", () => {
    expect(parseRange(null, 100)).toBeNull()
    expect(parseRange("bytes=0-1,5-9", 100)).toBeNull()
    expect(parseRange("items=0-1", 100)).toBeNull()
  })

  it("parses open, closed and suffix ranges", () => {
    expect(parseRange("bytes=0-9", 100)).toEqual({ start: 0, end: 9 })
    expect(parseRange("bytes=90-", 100)).toEqual({ start: 90, end: 99 })
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 })
    expect(parseRange("bytes=50-500", 100)).toEqual({ start: 50, end: 99 })
  })

  it("flags ranges outside the file", () => {
    expect(parseRange("bytes=100-", 100)).toBe("unsatisfiable")
    expect(parseRange("bytes=9-3", 100)).toBe("unsatisfiable")
    expect(parseRange("bytes=-0", 100)).toBe("unsatisfiable")
  })
})
