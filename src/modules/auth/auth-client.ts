import { inferAdditionalFields } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

/** Browser-side auth calls against /api/auth on the same origin. */
export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields({
      user: {
        role: { type: "string", required: false },
        status: { type: "string", required: false, input: false },
      },
    }),
  ],
})
