import "@tanstack/react-start/server-only"

import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { eq } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { account, session, user, verification } from "@/db/schema"
import { loginBlockFor, sanitizeSignup } from "@/modules/auth/auth-rules"
import { getAuthEnv } from "@/server/env.server"

function createAuth() {
  const env = getAuthEnv()
  const db = getDatabase()

  async function statusOf(where: { id?: string; email?: string }) {
    const condition = where.id
      ? eq(user.id, where.id)
      : eq(user.email, (where.email ?? "").toLowerCase())
    const [row] = await db.select({ status: user.status }).from(user).where(condition).limit(1)
    return row?.status
  }

  return betterAuth({
    appName: "مکتب توحید",
    baseURL: env.APP_URL,
    secret: env.AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "mysql",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: {
      enabled: true,
      // New accounts wait for admin approval, so no session on signup.
      autoSignIn: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "researcher", input: true },
        status: { type: "string", required: false, defaultValue: "pending", input: false },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 14,
      updateAge: 60 * 60 * 24,
    },
    databaseHooks: {
      user: {
        create: {
          // Public signup can never choose admin and always starts pending (§1).
          // Admin-created users are inserted by the dashboard, not through this path.
          before: async (data) => {
            const { role, status } = sanitizeSignup((data as { role?: unknown }).role)
            return { data: { ...data, role, status } }
          },
        },
      },
      session: {
        create: {
          // Safety net: no session is ever issued to an account that is not active.
          before: async (newSession) => {
            const status = await statusOf({ id: newSession.userId })
            if (loginBlockFor(status)) return false
            return { data: newSession }
          },
        },
      },
    },
    hooks: {
      // Give pending, rejected and disabled users a clear reason instead of a generic failure.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/email") return
        const email = (ctx.body as { email?: unknown } | undefined)?.email
        if (typeof email !== "string") return
        const status = await statusOf({ email })
        if (!status) return
        const block = loginBlockFor(status)
        if (block) throw new APIError("FORBIDDEN", { message: block, code: block })
      }),
    },
  })
}

type Auth = ReturnType<typeof createAuth>

let instance: Auth | undefined

/** Created on first use so builds and tests never need database credentials. */
export function getAuth(): Auth {
  instance ??= createAuth()
  return instance
}
