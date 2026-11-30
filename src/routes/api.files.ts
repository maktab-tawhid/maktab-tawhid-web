import { createFileRoute } from "@tanstack/react-router"

import { canAny } from "@/modules/access"
import { mediaKinds } from "@/modules/content/catalog"
import { mediaLimits, type UploadErrorCode } from "@/modules/media"
import { getViewer } from "@/server/auth/guard.server"
import { saveUpload } from "@/server/media/files.server"

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  })

const fail = (code: UploadErrorCode, status: number) => json({ ok: false, code }, status)

/**
 * POST /api/files — multipart form with `file` and `kind` (image | pdf).
 * Content managers upload covers and PDFs; researchers upload their article PDF.
 * Responds { ok: true, file: { id, name, sizeBytes, kind } }.
 */
export const Route = createFileRoute("/api/files")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const viewer = await getViewer(request.headers)
        if (!viewer || !canAny(viewer, ["content:manage", "articles:submit"])) {
          return fail("UNAUTHORIZED", 403)
        }

        // Refuse oversized bodies before reading them into memory.
        const declared = Number(request.headers.get("content-length") ?? "0")
        if (declared > mediaLimits.pdf + 64 * 1024) return fail("TOO_LARGE", 413)

        let form: FormData
        try {
          form = await request.formData()
        } catch {
          return fail("NO_FILE", 400)
        }
        const file = form.get("file")
        const kind = form.get("kind")
        if (!(file instanceof File) || file.size === 0) return fail("NO_FILE", 400)
        if (typeof kind !== "string" || !(mediaKinds as readonly string[]).includes(kind)) {
          return fail("WRONG_KIND", 400)
        }
        // Researchers only ever attach a PDF to their own article.
        if (kind === "image" && !canAny(viewer, ["content:manage"])) {
          return fail("UNAUTHORIZED", 403)
        }

        const result = await saveUpload(file, kind as "image" | "pdf", viewer.id)
        if (!result.ok) {
          return fail(result.code, result.code === "STORAGE_UNAVAILABLE" ? 500 : 400)
        }
        return json(result, 201)
      },
    },
  },
})
