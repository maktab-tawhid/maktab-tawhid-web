import { describe, expect, it } from "vitest"

import {
  originAllowed,
  parseEvent,
  readCookie,
  reconnectDelay,
} from "@/modules/chat/chat-socket-rules"

describe("WebSocket origin check (cross-site hijacking guard)", () => {
  const base = { appUrl: "https://maktabtawhid.org", host: "maktabtawhid.org", forwardedHost: null }

  it("accepts the site itself", () => {
    expect(originAllowed({ ...base, origin: "https://maktabtawhid.org" })).toBe(true)
  })

  it("accepts the host the request came to (tunnels, staging)", () => {
    expect(
      originAllowed({
        appUrl: "http://localhost:3000",
        host: "localhost:3000",
        forwardedHost: "quiet-river.trycloudflare.com",
        origin: "https://quiet-river.trycloudflare.com",
      }),
    ).toBe(true)
  })

  it("allows local origins only in development (Nitro dev drops Host)", () => {
    const dev = {
      appUrl: "https://x.trycloudflare.com",
      host: "127.0.0.1:41234",
      forwardedHost: null,
    }
    expect(originAllowed({ ...dev, origin: "http://localhost:3000", allowLocal: true })).toBe(true)
    expect(originAllowed({ ...dev, origin: "http://localhost:3000" })).toBe(false)
    expect(originAllowed({ ...dev, origin: "https://evil.example", allowLocal: true })).toBe(false)
  })

  it.each([null, "https://evil.example", "https://maktabtawhid.org.evil.example", "not a url"])(
    "refuses origin %s",
    (origin) => {
      expect(originAllowed({ ...base, origin })).toBe(false)
    },
  )
})

describe("socket helpers", () => {
  it("reads one cookie from a header", () => {
    const header = "a=1; mt_chat=abc.def%3D; theme=dark"
    expect(readCookie(header, "mt_chat")).toBe("abc.def=")
    expect(readCookie(header, "missing")).toBe(undefined)
    expect(readCookie(null, "mt_chat")).toBe(undefined)
  })

  it("parses events and ignores garbage", () => {
    expect(parseEvent('{"type":"presence","online":true}')).toEqual({
      type: "presence",
      online: true,
    })
    expect(parseEvent("not json")).toBeNull()
    expect(parseEvent('{"no":"type"}')).toBeNull()
  })

  it("backs off reconnects up to 30 s", () => {
    expect(reconnectDelay(0)).toBe(1000)
    expect(reconnectDelay(3)).toBe(8000)
    expect(reconnectDelay(20)).toBe(30000)
  })
})
