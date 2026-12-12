# Maktab Tawhid Web

The official Maktab Tawhid website and its management dashboard, in Dari Persian, right to left.

TanStack Start (React, Vite, strict TypeScript), Tailwind CSS v4, MySQL through Drizzle ORM,
Better Auth for accounts. Production runs as a Node.js web app on Hostinger
(see `docs/deploy-hostinger.md`).

## Requirements

- Node.js 26 for local development (`.nvmrc`); production is tested on Node.js 24 for Hostinger
- pnpm
- MySQL 8 (Docker Compose provides it locally, plus Mailpit for email)

## Setup

1. Copy `.env.example` to `.env` and set `AUTH_SECRET` (`openssl rand -base64 48`).
2. `pnpm install`
3. `docker compose up -d` (MySQL on 3306, Mailpit UI on http://localhost:8025)
4. `pnpm db:migrate`
5. `pnpm db:seed-admin` (uses `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`)
6. `pnpm db:seed-content` (the old site's scholars, journal issues, books and articles; runs once)
7. `pnpm dev` → http://localhost:3000, dashboard at http://localhost:3000/admin

## Running the production build locally

```sh
pnpm build
pnpm start:local
```

`start:local` loads server settings from `.env`. The `pnpm start` command expects
the hosting environment to supply them; it does not load `.env`. Using it locally
without exported settings causes errors such as `AUTH_SECRET` being undefined.

## Changing the database schema

Edit `src/db/schema/*`, then `pnpm db:generate` to write a migration into `drizzle/`,
review the SQL, and `pnpm db:migrate`.

## Quality commands

```text
pnpm check
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```

CI runs these on every pull request and push to `main` (see `docs/ci-cd.md`).

Docs: `docs/architecture.md` (module boundaries), `docs/ci-cd.md`, `docs/design-system.md`,
`docs/content-migration.md`, `docs/deploy-hostinger.md`, `docs/testing.md`.
