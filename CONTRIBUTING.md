# Contributing

## Workflow

1. Describe the task in a GitHub issue, including the expected outcome.
2. Create a short-lived branch from `main`, for example `feat/article-editor`, `fix/mobile-navigation`, or `docs/setup`.
3. Keep changes focused and update relevant documentation.
4. Run `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Run `pnpm test:e2e` for route, interaction, or RTL changes.
5. Open a pull request explaining the changes and how they were verified. Include screenshots for visual changes.
6. The maintainer reviews and merges the pull request. Remove the feature branch after merging.

Keep `main` suitable for a working release once application development begins. A permanent `develop` branch is not required initially. Repository protection settings are configured separately in GitHub.

## Content and credentials

- Commit only non-sensitive, approved example content.
- Never commit `.env` files, tokens, passwords, database exports, or production uploads.
- Add variable names and safe example values to `.env.example` when configuration is introduced.
- Keep database schema changes and migrations under version control when database tooling is added.
- Use individual GitHub accounts for attribution and access.

## Implementation expectations

Preserve the agreed routes and content model. Check Dari Persian RTL behaviour, mobile layouts, and keyboard access for relevant UI changes. Test permission boundaries and publication visibility when backend functionality is introduced.

## Architecture boundaries

- Routes compose modules; modules never import routes.
- Shared utilities remain dependency-free and do not contain business rules.
- Server-only code uses a `.server.ts` suffix and must not be imported by client components.
- Every TanStack server function must define a Zod validator, including functions without user input.
- Store media bytes in object storage. PostgreSQL may contain metadata, but never uploaded binary files.
