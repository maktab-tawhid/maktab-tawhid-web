import { createFileRoute } from "@tanstack/react-router"

import { getAuth } from "@/server/auth/auth.server"

/** Better Auth endpoints: /api/auth/sign-up/email, /sign-in/email, /sign-out, /get-session … */
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => getAuth().handler(request),
      POST: ({ request }) => getAuth().handler(request),
    },
  },
})
