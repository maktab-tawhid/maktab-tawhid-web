import { describe, expect, it } from "vitest"

import {
  canApprove,
  canReject,
  checkUserUpdate,
  createUserSchema,
  listUsersSchema,
} from "@/modules/users/user-rules"

const admin = { id: "a1", role: "admin", status: "active" } as const
const researcher = { id: "r1", role: "researcher", status: "active" } as const

describe("user update guards", () => {
  it("allows an admin to change someone else's role", () => {
    expect(
      checkUserUpdate({
        actorId: "a1",
        target: researcher,
        change: { role: "supervisor" },
        activeAdminCount: 1,
      }),
    ).toBeNull()
  })

  it("blocks changing your own role or status", () => {
    expect(
      checkUserUpdate({
        actorId: "a1",
        target: admin,
        change: { role: "researcher" },
        activeAdminCount: 3,
      }),
    ).toBe("SELF_CHANGE")
    expect(
      checkUserUpdate({
        actorId: "a1",
        target: admin,
        change: { status: "disabled" },
        activeAdminCount: 3,
      }),
    ).toBe("SELF_CHANGE")
  })

  it("keeps at least one active admin", () => {
    const other = { id: "a2", role: "admin", status: "active" } as const
    expect(
      checkUserUpdate({
        actorId: "a1",
        target: other,
        change: { role: "researcher" },
        activeAdminCount: 1,
      }),
    ).toBe("LAST_ADMIN")
    expect(
      checkUserUpdate({
        actorId: "a1",
        target: other,
        change: { status: "disabled" },
        activeAdminCount: 1,
      }),
    ).toBe("LAST_ADMIN")
    expect(
      checkUserUpdate({
        actorId: "a1",
        target: other,
        change: { status: "disabled" },
        activeAdminCount: 2,
      }),
    ).toBeNull()
  })

  it("only toggles active and disabled accounts", () => {
    const pending = { id: "p1", role: "researcher", status: "pending" } as const
    expect(
      checkUserUpdate({
        actorId: "a1",
        target: pending,
        change: { status: "active" },
        activeAdminCount: 1,
      }),
    ).toBe("INVALID_TRANSITION")
  })

  it("treats a no-op as allowed", () => {
    expect(
      checkUserUpdate({
        actorId: "a1",
        target: admin,
        change: { role: "admin" },
        activeAdminCount: 1,
      }),
    ).toBeNull()
  })
})

describe("approval transitions", () => {
  it("approves pending and rejected signups only", () => {
    expect(canApprove("pending")).toBe(true)
    expect(canApprove("rejected")).toBe(true)
    expect(canApprove("active")).toBe(false)
    expect(canApprove("disabled")).toBe(false)
  })

  it("rejects pending signups only", () => {
    expect(canReject("pending")).toBe(true)
    expect(canReject("rejected")).toBe(false)
    expect(canReject("active")).toBe(false)
  })
})

describe("input contracts", () => {
  it("normalises the email and accepts admin for dashboard-created users", () => {
    expect(
      createUserSchema.parse({ name: "  علی  ", email: " Ali@Example.ORG ", role: "admin" }),
    ).toEqual({
      name: "علی",
      email: "ali@example.org",
      role: "admin",
    })
  })

  it("rejects unknown roles", () => {
    expect(() => createUserSchema.parse({ name: "علی", email: "a@b.co", role: "owner" })).toThrow()
  })

  it("fills list filters with defaults", () => {
    expect(listUsersSchema.parse({})).toEqual({ status: "all", role: "all", q: "" })
  })
})
