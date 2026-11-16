import { describe, expect, it } from "vitest"

import {
  AuthorizationError,
  can,
  type Permission,
  permissions,
  type Role,
  requirePermission,
} from "@/modules/access"

const actors: Record<Role, { id: string; roles: readonly Role[] }> = {
  admin: { id: "admin-1", roles: ["admin"] },
  editor: { id: "editor-1", roles: ["editor"] },
  author: { id: "author-1", roles: ["author"] },
}

const expectedPermissions: Record<Role, readonly Permission[]> = {
  admin: permissions,
  editor: [
    "content:read",
    "content:create",
    "content:update:own",
    "content:update:any",
    "content:publish",
    "media:manage",
  ],
  author: ["content:read", "content:create", "content:update:own", "media:manage"],
}

describe("authorization policy", () => {
  for (const role of Object.keys(actors) as Role[]) {
    it(`applies the complete ${role} permission matrix`, () => {
      for (const permission of permissions) {
        const context =
          permission === "content:update:own" ? { ownerId: actors[role].id } : undefined
        expect(can(actors[role], permission, context)).toBe(
          expectedPermissions[role].includes(permission),
        )
      }
    })
  }

  it("rejects anonymous actors", () => {
    expect(can(null, "content:read")).toBe(false)
    expect(() => requirePermission(null, "content:read")).toThrow(AuthorizationError)
  })

  it("allows authors to update only their own content", () => {
    expect(can(actors.author, "content:update:own", { ownerId: "author-1" })).toBe(true)
    expect(can(actors.author, "content:update:own", { ownerId: "another-author" })).toBe(false)
  })

  it("lets editors and admins override ownership", () => {
    expect(can(actors.editor, "content:update:own", { ownerId: "another-author" })).toBe(true)
    expect(can(actors.admin, "content:update:own", { ownerId: "another-author" })).toBe(true)
  })
})
