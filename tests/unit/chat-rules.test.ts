import { describe, expect, it } from "vitest"

import {
  isOnline,
  MESSAGE_MAX,
  ONLINE_WINDOW_MS,
  POLL,
  parseChatCookie,
  pollDelay,
  startChatSchema,
} from "@/modules/chat/chat-rules"
import { newChatAdminEmail } from "@/modules/mail/templates"

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e"
const SECRET = "a".repeat(43)

describe("chat cookie", () => {
  it("accepts <uuid>.<secret>", () => {
    expect(parseChatCookie(`${ID}.${SECRET}`)).toEqual({ id: ID, secret: SECRET })
  })

  it.each([
    undefined,
    "",
    ID,
    `${ID}.short`,
    `not-a-uuid.${SECRET}`,
    `${ID}.${SECRET}.extra`,
    `${ID}.${"a".repeat(42)}!`,
  ])("rejects %s", (value) => {
    expect(parseChatCookie(value)).toBeNull()
  })
})

describe("polling and presence", () => {
  it("meets the 5-second acceptance check while visible", () => {
    expect(pollDelay(true)).toBe(POLL.visible)
    expect(POLL.visible).toBeLessThan(5000)
    expect(pollDelay(false)).toBe(POLL.hidden)
  })

  it("treats an admin as online within the window only", () => {
    const now = Date.now()
    expect(isOnline(new Date(now - 10_000), now)).toBe(true)
    expect(isOnline(new Date(now - ONLINE_WINDOW_MS - 1), now)).toBe(false)
    expect(isOnline(null, now)).toBe(false)
  })
})

describe("starting a chat", () => {
  const base = { name: "علی", message: "سلام" }

  it("needs a name; email is optional but must be valid", () => {
    expect(startChatSchema.parse(base).email).toBe("")
    expect(startChatSchema.parse({ ...base, email: "Ali@Example.org" }).email).toBe(
      "ali@example.org",
    )
    expect(() => startChatSchema.parse({ ...base, name: "" })).toThrow()
    expect(() => startChatSchema.parse({ ...base, email: "nope" })).toThrow()
  })

  it("limits message length", () => {
    expect(() => startChatSchema.parse({ ...base, message: "x".repeat(MESSAGE_MAX + 1) })).toThrow()
    expect(() => startChatSchema.parse({ ...base, message: "   " })).toThrow()
  })

  it("emails admins an escaped notice", () => {
    const mail = newChatAdminEmail({
      name: "<b>علی</b>",
      email: null,
      message: "سلام",
      chatUrl: "https://x/admin/chat?c=1",
    })
    expect(mail.html).not.toContain("<b>علی")
    expect(mail.text).toContain("https://x/admin/chat?c=1")
  })
})
