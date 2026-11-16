import { test as base } from "@playwright/test"

export type FutureActorRole = "admin" | "editor" | "author"

interface FoundationFixtures {
  actorRole: FutureActorRole | null
}

export const test = base.extend<FoundationFixtures>({
  actorRole: [null, { option: true }],
})

export { expect } from "@playwright/test"

// Future CMS suites should extend this fixture with authenticated session setup,
// database cleanup, object-storage cleanup, and publishing helpers.
