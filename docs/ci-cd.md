# CI/CD

## Continuous integration (`.github/workflows/ci.yml`)

Runs on every pull request, every push to `main`, and on demand.

| Job                                | What must pass                                                                                                                                                                                                          |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lint, types, unit tests, build** | `biome ci .` (no auto-fix; fails on any lint or format issue), `pnpm typecheck`, `pnpm test`, `pnpm build` on Node 24                                                                                                   |
| **Migrations on MariaDB**          | Schema changes have a committed migration (`pnpm db:generate` leaves `drizzle/` unchanged), `pnpm db:check`, all migrations apply to an empty MariaDB 11.8 (same as Hostinger) and re-run cleanly, the admin seed works |
| **Browser tests**                  | Playwright (desktop + mobile Chromium) against the app with a migrated database; report uploaded on failure                                                                                                             |

Before pushing, run the same checks locally:

```sh
pnpm lint:fix && pnpm typecheck && pnpm test && pnpm build
```

Dependabot opens weekly dependency PRs (`.github/dependabot.yml`); they merge only when CI is green.

## Protecting `main` (one-time, in GitHub)

Settings → Branches → **Add branch ruleset** (or classic branch protection) for `main`:

1. Require a pull request before merging (approvals: 0 if you work alone, 1 with a second developer).
2. Require status checks to pass, and select:
   - `Lint, types, unit tests, build`
   - `Migrations on MariaDB`
   - `Browser tests`
3. Require branches to be up to date before merging.
4. Block force pushes and deletions.

The check names appear in the list after the workflow has run once.

## Continuous deployment (after hPanel access)

Hostinger's Node.js web apps deploy from a connected GitHub branch and rebuild on every push.
The plan:

| Branch       | Deploys to                            | When                                                          |
| ------------ | ------------------------------------- | ------------------------------------------------------------- |
| `main`       | staging (e.g. `new.maktabtawhid.org`) | every merge, automatically                                    |
| `production` | `maktabtawhid.org`                    | when `main` is fast-forwarded into it after review on staging |

Database migrations are not run by Hostinger's build. Until a deploy workflow exists, run
`pnpm db:migrate` against the target database before merging a PR that adds a migration
(see `docs/deploy-hostinger.md`). Once the staging app exists, a `deploy.yml` workflow can run
migrations over SSH with a dedicated deploy key stored in GitHub secrets.
