import { describe, expect, it } from "vitest"

import {
  type Actor,
  AuthorizationError,
  can,
  homePathFor,
  isSignupRole,
  type Permission,
  permissions,
  type Role,
  requirePermission,
} from "@/modules/access"

const active = (role: Role): Actor => ({ id: `${role}-1`, role, status: "active" })

const expected: Record<Role, readonly Permission[]> = {
  admin: permissions,
  supervisor: ["members:read", "dashboard:access", "messages:read"],
  researcher: ["members:read", "articles:submit", "dashboard:access"],
}

describe("authorization policy", () => {
  for (const role of Object.keys(expected) as Role[]) {
    it(`applies the complete ${role} permission matrix`, () => {
      for (const permission of permissions) {
        expect(can(active(role), permission)).toBe(expected[role].includes(permission))
      }
    })
  }

  it("rejects anonymous actors", () => {
    expect(can(null, "members:read")).toBe(false)
    expect(() => requirePermission(null, "members:read")).toThrow(AuthorizationError)
  })

  it.each(["pending", "rejected", "disabled"] as const)(
    "grants nothing to %s accounts",
    (status) => {
      for (const permission of permissions) {
        expect(can({ id: "a", role: "admin", status }, permission)).toBe(false)
      }
    },
  )

  it("never offers admin on the signup form", () => {
    expect(isSignupRole("researcher")).toBe(true)
    expect(isSignupRole("supervisor")).toBe(true)
    expect(isSignupRole("admin")).toBe(false)
    expect(isSignupRole("anything")).toBe(false)
  })

  it("sends staff to the dashboard and researchers home", () => {
    expect(homePathFor(active("admin"))).toBe("/admin")
    expect(homePathFor(active("supervisor"))).toBe("/admin")
    expect(homePathFor(active("researcher"))).toBe("/")
    expect(homePathFor(null)).toBe("/")
  })
})
