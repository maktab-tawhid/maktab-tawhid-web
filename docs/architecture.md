# Application architecture

The application is a single TanStack Start package organized by feature. A monorepo is intentionally deferred until there is more than one independently deployable application or package.

## Dependency direction

```text
routes -> modules -> server/db adapters
            |
            -> shared lib and UI primitives
```

- `src/routes` owns URLs, route loaders, metadata, and page composition.
- `src/modules` owns domain types, validation, policies, server functions, and feature UI.
- `src/components/ui` owns generated shadcn/ui primitives.
- `src/db` owns PostgreSQL schemas, database clients, and migration integration.
- `src/server` owns environment validation and server-only infrastructure adapters.
- `src/lib` contains dependency-free helpers.

Routes may import modules. Modules must not import routes. Cross-module behavior is exposed through explicit exports rather than internal file imports.

## Server boundaries

Files ending in `.server.ts` are server-only. Browser-facing components must import server functions rather than server implementations. Every server function must use a Zod validator at its network boundary.

Database and object-storage clients are created lazily. This keeps secrets out of browser bundles and allows builds and UI-only tests to run without live infrastructure.

## Accounts and access (milestone 1)

- Better Auth (`src/server/auth/auth.server.ts`) stores users and sessions in MySQL through Drizzle; its HTTP endpoints live at `/api/auth/*`.
- Roles are `researcher`, `supervisor`, `admin`; status is `pending`, `active`, `rejected`, `disabled` (`src/modules/access`). Only active accounts hold permissions.
- Public signup can only choose researcher or supervisor and always starts pending (`sanitizeSignup`). Pending, rejected and disabled users cannot get a session.
- The root route loads the current user into router context; `/admin` redirects signed-out visitors to `/auth`.
- Every dashboard server function calls `requireActor(permission)`, which re-reads the session from the request. Route guards decide only what renders.
- The first admin is created with `pnpm db:seed-admin`; later admins are created from the dashboard (milestone 2).

## Users and email (milestone 2)

- `src/modules/users/users.functions.ts`: list, approve, reject, create, change role, enable/disable, send reset link. All require `users:manage`; every change writes `audit_log`.
- `src/modules/users/user-rules.ts`: pure guards. Nobody changes their own role or status; the last active admin cannot be demoted or disabled; disabling deletes the user's sessions.
- Admin-created accounts are active immediately and get a "set your password" email (a password-reset token with a welcome template); admins never handle passwords.
- Password reset: `/auth/forgot` → email → `/auth/reset?token=…`. Tokens last one hour; a reset signs the user out everywhere.
- New signups email every active admin with a link to `/admin/approvals`.
- Email: `src/modules/mail/templates.ts` (pure, RTL HTML + text) and `src/server/mail/mailer.server.ts` (nodemailer over SMTP; logs instead of sending when `SMTP_HOST` is unset; never throws).

Content tables and file storage on disk arrive in milestone 3.
