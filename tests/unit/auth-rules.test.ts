import { describe, expect, it } from "vitest"

import { loginBlockFor, sanitizeSignup, toSessionUser } from "@/modules/auth"

describe("signup rules (requirement §1)", () => {
  it("keeps researcher and supervisor choices", () => {
    expect(sanitizeSignup("researcher")).toEqual({ role: "researcher", status: "pending" })
    expect(sanitizeSignup("supervisor")).toEqual({ role: "supervisor", status: "pending" })
  })

  it.each(["admin", "ADMIN", "", undefined, 42])(
    "never grants admin or unknown role %s",
    (role) => {
      expect(sanitizeSignup(role)).toEqual({ role: "researcher", status: "pending" })
    },
  )
})

describe("login rules", () => {
  it("lets only active accounts in", () => {
    expect(loginBlockFor("active")).toBeNull()
    expect(loginBlockFor("pending")).toBe("ACCOUNT_PENDING")
    expect(loginBlockFor("rejected")).toBe("ACCOUNT_REJECTED")
    expect(loginBlockFor("disabled")).toBe("ACCOUNT_DISABLED")
    expect(loginBlockFor(undefined)).toBe("ACCOUNT_PENDING")
  })
})

describe("session user", () => {
  it("narrows unknown values to safe defaults", () => {
    expect(
      toSessionUser({ id: "u1", email: "a@b.c", name: "A", role: "root", status: "x" }),
    ).toEqual({
      id: "u1",
      name: "A",
      email: "a@b.c",
      role: "researcher",
      status: "pending",
    })
    expect(toSessionUser(null)).toBeNull()
    expect(toSessionUser({ email: "a@b.c" })).toBeNull()
  })
})
