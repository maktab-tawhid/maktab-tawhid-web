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

## Content and files (milestone 3)

- Tables (`src/db/schema/content.ts`): `scholar`, `journal_issue`, `book`, `article`, `media_file`. Enumerations and Dari labels live in `src/modules/content/catalog.ts`.
- **Access (requirement §4)** is one pure module, `src/modules/content/content-access.ts`, used by every page, server function and the file route:

  | Content                 | Members (active accounts)  | Visitors                       |
  | ----------------------- | -------------------------- | ------------------------------ |
  | Journal issue + details | read online + download PDF | read online only (no download) |
  | مکتبی book              | view + download            | hidden                         |
  | عمومی book              | view + download            | view + download                |
  | Members' article        | view (+ PDF)               | hidden ("sign in" page)        |
  | Public article          | view (+ PDF)               | view (+ PDF)                   |

  Content managers see everything, including unpublished records.
- **Files** are stored on disk under `MEDIA_ROOT` (`src/server/media/files.server.ts`), one `media_file` row each, named `yyyy/mm/<uuid>.<ext>`. The type is detected from the first bytes (JPEG, PNG, WebP, PDF only); images ≤ 5 MB, PDFs ≤ 50 MB.
  - `POST /api/files` uploads (content managers; researchers may upload PDFs only). Forms upload first, then save the record with the file id; the server checks the file belongs to the uploader and has the right kind.
  - `GET /api/files/:id` serves a file after resolving which record uses it, so changing a book's audience changes who can download it at once. Signed-out visitors get a 303 to `/auth?redirect=…`.
  - One file belongs to exactly one record (a form can only attach a fresh upload of its own, or a file already on that record), so its access rule is unambiguous. Replacing or deleting a record deletes its old files.
- **Articles workflow** (kept from the old site): researchers submit from `/admin/articles` → `pending` → an admin publishes (choosing اعضا / عمومی) or rejects with a note; the researcher is emailed either way. Researchers can edit or withdraw until publication; a rejected article goes back to review when edited. Admin uploads publish at once.
- Researchers now hold `dashboard:access`, but every section except "مقالات" needs more; the overview shows them only their own submission counts. They still land on the public site after login.
- `pnpm db:seed-content` loads the old site's scholars, issues, books and articles once (each table only while empty). Migrated images keep their old URLs in `*_url` columns until replaced by an upload.

## Access rules hardening (milestone 4)

- **Journal reader** (`/mahdaviat/:number`, `src/components/patterns/pdf-reader.tsx`): pdf.js draws one page at a time on a canvas, with page, zoom and full-screen controls, and no download, print or text-copy affordance (print CSS hides it). It deters casual saving; it is not DRM.
- **Signed reader links** (`src/modules/media/signed-links.ts`, `src/server/media/read-links.server.ts`): `/api/files/:id?read=1&exp=…&sig=…`, HMAC-SHA256 over file id + expiry with `AUTH_SECRET`, valid 2 hours. They open only published journal PDFs, always `inline`, `no-store`, without a file name. Expired → 410 (the reader offers a reload), tampered → 403.
- Session-checked links (`/api/files/:id`, `?download=1`) are unchanged: members download; visitors get a 303 to `/auth?redirect=…`.
- `/api/files/:id` honours single byte ranges (206 / 416) so the reader loads large PDFs page by page.
- Tests: `tests/unit/content-access.test.ts` and `signed-links.test.ts` for the rules; `tests/e2e/content.spec.ts` walks every row of the §4 table as a member and as a visitor.

## Home page and messages (milestone 5)

Scope defaults used (client questions Q7–Q9 / G6–G8, G11 were not answered):

| Question          | Default implemented                                                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Poster (G8)       | The poster is the home hero image only; headline, lead and buttons stay fixed.                                                                 |
| Contact page (G6) | The separate contact form stays; its messages land in the dashboard inbox.                                                                     |
| Prayer times (G7) | The admin enters a table per Afghan solar month (one row per day, the five times the site already shows); the site shows today's row in Kabul. |
| Comments (G11)    | Comments appear on the article only after an admin approves them.                                                                              |

- **Tables** (`src/db/schema/site.ts`): `message` (contact messages and comments, full text), `site_setting` (JSON per key; `poster`), `prayer_time` (PK month + day).
- **Public forms** (`src/components/patterns/public-form.tsx`, `src/modules/messages/`): contact form on `/contact` and the home page; comment form on articles. Spam defences: hidden honeypot field, minimum 3 s fill time (silently dropped), at most 5 submissions per IP per 10 minutes (counted in `message` via an HMAC of the IP, so no addresses are stored). New contact messages email every active admin.
- **Inbox** (`/admin/messages`): contact messages (new → read → archived) and comments (pending → approved / rejected), each with its full text, sender and a "reply by email" link. Supervisors read; admins (`messages:manage`) approve, mark, archive and delete. Incoming mail to the site's mailboxes is not imported; replies are sent from the admin's own mail app.
- **Poster** (`/admin/poster`, `settings:manage`): upload replaces the hero image at once; "back to default" restores the built-in image. The old poster file is deleted when replaced.
- **Prayer times** (`/admin/prayer`, `settings:manage`): month picker, editable day table (Persian or Latin digits, `4:52` → `04:52`), paste from Excel/Sheets, saving replaces that month. `/prayer` shows today's times and the month's table; the home block shows today's times. Without a row for today the site shows the built-in times.
- Tests: `tests/unit/milestone5-rules.test.ts`; `tests/e2e/site.spec.ts` covers the four acceptance checks (message in inbox, comment after approval, prayer change on next load, poster replaces hero).
