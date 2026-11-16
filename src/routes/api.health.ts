import { createFileRoute } from "@tanstack/react-router"

import { createHealthResponse } from "@/modules/foundation/health"

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: () =>
        Response.json(createHealthResponse(), {
          headers: {
            "Cache-Control": "no-store",
          },
        }),
    },
  },
})
