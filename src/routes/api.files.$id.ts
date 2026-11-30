import { createFileRoute } from "@tanstack/react-router"

import { fileAccess } from "@/modules/content/content-access"
import { safeDownloadName } from "@/modules/media"
import { getViewer } from "@/server/auth/guard.server"
import { findFile, openFile, resolveFileOwner } from "@/server/media/files.server"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/**
 * GET /api/files/:id — serves a stored file after the requirement §4 check.
 * Images are public and cached; PDFs are private to whoever may download them.
 * Signed-out visitors who need an account are sent to the login page.
 * `?download=1` asks the browser to save instead of opening the PDF.
 */
export const Route = createFileRoute("/api/files/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!UUID.test(params.id)) return new Response("Not found", { status: 404 })
        const row = await findFile(params.id)
        if (!row) return new Response("Not found", { status: 404 })

        const owner = await resolveFileOwner(row)
        if (owner.type !== "image") {
          const access = fileAccess(owner, await getViewer(request.headers))
          if (access === "login") {
            // Relative Location: behind Hostinger's proxy request.url may not be the public origin.
            const back = new URL(request.url)
            return new Response(null, {
              status: 303,
              headers: {
                location: `/auth?redirect=${encodeURIComponent(back.pathname + back.search)}`,
              },
            })
          }
          if (access === "deny") return new Response("Forbidden", { status: 403 })
        }

        const body = await openFile(row)
        if (!body) return new Response("Not found", { status: 404 })

        const download = new URL(request.url).searchParams.get("download") === "1"
        const name = safeDownloadName(row.originalName, `file-${row.id.slice(0, 8)}`)
        return new Response(body, {
          headers: {
            "content-type": row.contentType,
            "content-length": String(row.sizeBytes),
            "content-disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(name)}`,
            "x-content-type-options": "nosniff",
            "cache-control":
              owner.type === "image" ? "public, max-age=31536000, immutable" : "private, no-store",
          },
        })
      },
    },
  },
})
