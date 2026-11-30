import { createFileRoute } from "@tanstack/react-router"

import { fileAccess } from "@/modules/content/content-access"
import { parseRange, safeDownloadName } from "@/modules/media"
import { getViewer } from "@/server/auth/guard.server"
import { findFile, openFile, resolveFileOwner } from "@/server/media/files.server"
import { checkReadLink } from "@/server/media/read-links.server"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const text = (body: string, status: number) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  })

/**
 * GET /api/files/:id — serves a stored file after the requirement §4 check.
 *
 * - Images are public and cached.
 * - PDFs go to whoever may download them (session checked on every request);
 *   signed-out visitors who need an account get a 303 to the login page.
 *   `?download=1` asks the browser to save the file.
 * - `?read=1&exp=…&sig=…` is a short-lived signed link from the journal
 *   reader: it opens a published journal PDF inline for anyone holding a fresh
 *   link, never as a download (§4: visitors read the journal only).
 * - Single byte ranges are honoured so the reader can load page by page.
 */
export const Route = createFileRoute("/api/files/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!UUID.test(params.id)) return text("Not found", 404)
        const row = await findFile(params.id)
        if (!row) return text("Not found", 404)

        const url = new URL(request.url)
        const owner = await resolveFileOwner(row)
        const readMode = url.searchParams.get("read") === "1"

        if (readMode) {
          const check = checkReadLink({
            fileId: row.id,
            exp: url.searchParams.get("exp"),
            sig: url.searchParams.get("sig"),
          })
          if (check === "expired") return text("Link expired", 410)
          if (check !== "ok") return text("Forbidden", 403)
          // Signed links only ever open published journal issues.
          if (owner.type !== "journal-pdf" || !owner.published) return text("Forbidden", 403)
        } else if (owner.type !== "image") {
          const access = fileAccess(owner, await getViewer(request.headers))
          if (access === "login") {
            // Relative Location: behind Hostinger's proxy request.url may not be the public origin.
            return new Response(null, {
              status: 303,
              headers: {
                location: `/auth?redirect=${encodeURIComponent(url.pathname + url.search)}`,
                "cache-control": "no-store",
              },
            })
          }
          if (access === "deny") return text("Forbidden", 403)
        }

        const range = parseRange(request.headers.get("range"), row.sizeBytes)
        if (range === "unsatisfiable") {
          return new Response(null, {
            status: 416,
            headers: { "content-range": `bytes */${row.sizeBytes}` },
          })
        }

        const body = await openFile(row, range ?? undefined)
        if (!body) return text("Not found", 404)

        const download = !readMode && url.searchParams.get("download") === "1"
        const name = safeDownloadName(row.originalName, `file-${row.id.slice(0, 8)}`)
        const headers: Record<string, string> = {
          "content-type": row.contentType,
          "accept-ranges": "bytes",
          "x-content-type-options": "nosniff",
          "cache-control":
            owner.type === "image" ? "public, max-age=31536000, immutable" : "private, no-store",
          // Reader links carry no file name, so "save as" offers nothing useful.
          "content-disposition": readMode
            ? "inline"
            : `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(name)}`,
        }
        if (readMode) headers["x-robots-tag"] = "noindex, nofollow"

        if (range) {
          headers["content-range"] = `bytes ${range.start}-${range.end}/${row.sizeBytes}`
          headers["content-length"] = String(range.end - range.start + 1)
          return new Response(body, { status: 206, headers })
        }
        headers["content-length"] = String(row.sizeBytes)
        return new Response(body, { headers })
      },
    },
  },
})
