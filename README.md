# Maktab Tawhid Web

The official Maktab Tawhid website and content management dashboard for publishing journals, articles, books, and scholar profiles, with a Dari Persian right-to-left interface.

## Foundation

This repository contains a TanStack Start application built with React, Vite, strict TypeScript, Tailwind CSS v4, RTL-enabled shadcn/ui, PostgreSQL through Drizzle ORM, and S3-compatible object storage.

The current phase provides infrastructure and architectural contracts only. Authentication, CMS tables, and publishing workflows will be introduced with their corresponding product requirements.

## Requirements

- Node.js 26 LTS
- pnpm 12.18.0
- PostgreSQL for migrations and future application data
- S3-compatible storage for covers, PDFs, and media
- Docker Desktop is optional, but provides the local PostgreSQL and MinIO services

## Setup

1. Copy `.env.example` to `.env.local` and adjust values when needed.
2. Install dependencies with `pnpm install`.
3. Optionally start PostgreSQL and MinIO with `docker compose up -d`.
4. Apply the database baseline with `pnpm db:migrate`.
5. Start the application with `pnpm dev`.

The site is available at `http://localhost:3000`. MinIO's local console is available at `http://localhost:9001` when Compose is running.

## Quality commands

```text
pnpm check
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm db:migrate
```

See `docs/architecture.md` for module boundaries and `docs/testing.md` for the testing strategy.
