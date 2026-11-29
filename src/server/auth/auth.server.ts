import "@tanstack/react-start/server-only"

import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { and, eq } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { account, session, user, verification } from "@/db/schema"
import { isRole, roleLabels } from "@/modules/access"
import { loginBlockFor, sanitizeSignup } from "@/modules/auth/auth-rules"
import {
  accountCreatedEmail,
  newSignupAdminEmail,
  passwordResetEmail,
} from "@/modules/mail/templates"
import { getAuthEnv } from "@/server/env.server"
import { appUrl, sendEmail } from "@/server/mail/mailer.server"

/** Added to redirectTo when an admin creates an account, to pick the welcome email. */
export const WELCOME_MARKER = "welcome=1"

async function notifyAdminsOfSignup(
  db: ReturnType<typeof getDatabase>,
  applicant: { name: string; email: string; role: unknown },
) {
  try {
    const admins = await db
      .select({ email: user.email })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.status, "active")))
    const message = newSignupAdminEmail({
      applicantName: applicant.name,
      applicantEmail: applicant.email,
      roleLabel: roleLabels[isRole(applicant.role) ? applicant.role : "researcher"],
      reviewUrl: appUrl("/admin/approvals"),
    })
    await Promise.all(admins.map((a) => sendEmail(a.email, message)))
  } catch (error) {
    console.error("[auth] could not notify admins of a new signup", error)
  }
}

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
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      // Links point at our own /auth/reset page, which calls resetPassword with the token.
      // Accounts created by an admin get a welcome email instead of a reset email.
      sendResetPassword: async ({ user: target, url, token }) => {
        const welcome = decodeURIComponent(url).includes(WELCOME_MARKER)
        const resetUrl = appUrl(
          `/auth/reset?token=${encodeURIComponent(token)}${welcome ? "&welcome=1" : ""}`,
        )
        const role = (target as { role?: unknown }).role
        const roleLabel = roleLabels[isRole(role) ? role : "researcher"]
        await sendEmail(
          target.email,
          welcome
            ? accountCreatedEmail({ name: target.name, roleLabel, resetUrl })
            : passwordResetEmail({ name: target.name, resetUrl }),
        )
      },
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
          // Tell active admins a signup is waiting (§1: details reach the admin).
          after: async (created) => {
            void notifyAdminsOfSignup(db, {
              name: created.name,
              email: created.email,
              role: (created as { role?: unknown }).role,
            })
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
