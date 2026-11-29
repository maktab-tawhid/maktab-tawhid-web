import { test as base } from "@playwright/test"

import type { Role } from "@/modules/access"

interface FoundationFixtures {
  actorRole: Role | null
}

export const test = base.extend<FoundationFixtures>({
  actorRole: [null, { option: true }],
})

export { expect } from "@playwright/test"

// Authenticated suites (milestone 2+) will extend this fixture with a seeded
// session per role and database cleanup between tests.
