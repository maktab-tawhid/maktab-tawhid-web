# Deploying to Hostinger

The site runs as a **Node.js web app** on Hostinger web hosting. Node.js apps need the
**Business** web plan or any **Cloud** plan; the Premium plan cannot run them.

## Limits this app is built around

| Hostinger limit                               | How the app handles it                                 |
| --------------------------------------------- | ------------------------------------------------------ |
| MySQL only (no PostgreSQL) on web/cloud plans | Drizzle with `mysql2`; MySQL 8 locally                 |
| No inbound WebSockets                         | Live chat polls every 3–5 s (milestone 6)              |
| Requests stop after 120 s                     | No long requests; email is sent within the request     |
| No always-running workers                     | Cleanup jobs use hPanel cron                           |
| Node 18–24 available                          | Production runs on Node 24 (`engines.node >= 22`); `.nvmrc` selects Node 26 for local development |
| Redeploys replace the app folder              | Uploads live in `MEDIA_ROOT`, a folder outside the app |

Sources: Hostinger help centre, [Node.js limits](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/),
[Node.js hosting options](https://www.hostinger.com/support/node-js-hosting-options-at-hostinger/),
[supported databases](https://www.hostinger.com/support/which-databases-and-data-tools-are-supported-at-hostinger/) (30 Nov 2026).

## What the account looks like (checked 30 Nov 2026)

- CloudLinux 9 with CageFS and LiteSpeed PHP; about 30 other client sites share this account and its process limit.
- Node is not on the SSH `PATH`; versions 18, 20, 22 and 24 are installed under `/opt/alt/alt-nodejsXX`.
  For one-off commands over SSH: `export PATH=/opt/alt/alt-nodejs24/root/usr/bin:$PATH`.
- The database server is MariaDB 11.8, reached at `127.0.0.1:3306`. Drizzle's MySQL dialect and `mysql2` work with it.
- No `crontab` command over SSH; scheduled jobs are set up in hPanel → Advanced → Cron Jobs.
- The current maktabtawhid.org is an unfinished Laravel 12 app in `~/domains/maktabtawhid.org/maktabtawhid`
  (database `u400129258_maktab`, MariaDB 11.8). It was never used by real users: 17 tables, a few rows
  of sample content, 3 uploaded files. Nothing is migrated from it; the new site starts from the
  content captured in `src/modules/content/content.ts`. **Leave that folder and database untouched**
  until cut-over day.
- Node 24.22.3 with npm and corepack is at `/opt/alt/alt-nodejs24/root/usr/bin`.

## Rollout order

1. Deploy the new app to a staging subdomain (e.g. `new.maktabtawhid.org`) with its own new database.
2. Seed the starting content and the first admin into the new database.
3. Client review on staging.
4. Cut-over: point `maktabtawhid.org` to the Node app; keep the Laravel folder and database as a fallback for 30 days, then remove them.

## One-time setup

1. hPanel → **Databases** → create a MySQL database and user. Note the host, name, user and password.
2. hPanel → **Emails** → create `noreply@<domain>` (used for approval and password-reset mail from milestone 2).
3. hPanel → **Websites** → **Add website** → **Node.js app** → connect the GitHub repository (or upload a zip).
4. Build settings:
   - Node version: **24**
   - Package manager: **pnpm**
   - Build command: `pnpm build`
   - Start/entry: `.output/server/index.mjs` (or `pnpm start`)
5. Environment variables:

   | Name                 | Value                                                                  |
   | -------------------- | ---------------------------------------------------------------------- |
   | `APP_URL`            | `https://<domain>`                                                     |
   | `VITE_APP_URL`       | `https://<domain>`                                                     |
   | `AUTH_SECRET`        | output of `openssl rand -base64 48`                                    |
   | `DATABASE_URL`       | `mysql://<user>:<password>@<host>:3306/<database>`                     |
   | `MEDIA_ROOT`         | `/home/<u123456789>/maktab-media`                                      |
   | `SMTP_HOST`          | `smtp.hostinger.com`                                                   |
   | `SMTP_PORT`          | `465`                                                                  |
   | `SMTP_SECURE`        | `true`                                                                 |
   | `SMTP_USER`          | `noreply@<domain>`                                                     |
   | `SMTP_PASSWORD`      | the mailbox password                                                   |
   | `MAIL_FROM`          | `مکتب توحید <noreply@<domain>>`                                        |
   | `TRUSTED_PROXY_HOPS` | `1` (`2` if Hostinger CDN is enabled)                                  |
   | `FORM_RATE_LIMIT`    | leave empty (8 per IP per 10 min); raise if many visitors share one IP |

6. Run migrations and create the first admin once (from your machine with `DATABASE_URL`
   pointing at the Hostinger database, or from the hPanel terminal/SSH):

   ```sh
   pnpm db:migrate
   ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME="..." pnpm db:seed-admin
   pnpm db:seed-content   # scholars, journal issues, books, articles from the old site (once)
   ```

7. Create the uploads folder outside the app folder and keep it out of the web root:

   ```sh
   mkdir -p ~/maktab-media && chmod 750 ~/maktab-media
   ```

   Files are only served through `/api/files/:id`, which applies the members-only rules.
   Include this folder in backups together with the database: a database restore without the
   matching files (or the reverse) leaves broken downloads.

   Migrated book covers still load from the old site (`maktabtawhid.org/books/:id/cover`).
   Replace them with uploads in Dashboard → کتابخانه **before cut-over**, because the old site
   stops serving them then.

   Remote MySQL access must be allowed for your IP in hPanel → Databases → Remote MySQL
   when running these from your own machine.

## Every release

Push to the connected branch; Hostinger rebuilds and restarts the app. If the release
adds tables, run `pnpm db:migrate` against the production database before or right after.

Upload size: PDFs up to 50 MB go through the app in one request. If Hostinger's proxy
refuses large uploads on the staging site (HTTP 413), lower `mediaLimits.pdf` in
`src/modules/media/storage.ts` to what the plan allows.
