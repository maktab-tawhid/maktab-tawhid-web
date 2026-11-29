import "dotenv/config"

import { randomUUID } from "node:crypto"
import { hashPassword } from "better-auth/crypto"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/mysql2"
import mysql from "mysql2/promise"

import { account, auditLog, user } from "../src/db/schema"

/**
 * Creates the first administrator (requirement §1: admins exist only by being
 * created from inside the system). Safe to re-run: an existing email is
 * promoted to an active admin and its password is reset.
 *
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... pnpm db:seed-admin
 */
const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env

if (!DATABASE_URL) throw new Error("DATABASE_URL is required")
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required")
if (ADMIN_PASSWORD.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters")

const email = ADMIN_EMAIL.trim().toLowerCase()
const name = ADMIN_NAME?.trim() || "مدیر سامانه"
const connection = await mysql.createConnection({ uri: DATABASE_URL })
const db = drizzle(connection)

try {
  const passwordHash = await hashPassword(ADMIN_PASSWORD)
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1)
  const userId = existing?.id ?? randomUUID()

  await db.transaction(async (tx) => {
    if (existing) {
      await tx
        .update(user)
        .set({ role: "admin", status: "active", name })
        .where(eq(user.id, userId))
      await tx.delete(account).where(eq(account.userId, userId))
    } else {
      await tx.insert(user).values({
        id: userId,
        name,
        email,
        emailVerified: true,
        role: "admin",
        status: "active",
        reviewedAt: new Date(),
      })
    }
    await tx.insert(account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    })
    await tx.insert(auditLog).values({
      actorId: null,
      action: existing ? "admin.promoted_by_seed" : "admin.created_by_seed",
      targetType: "user",
      targetId: userId,
    })
  })

  console.info(`${existing ? "Updated" : "Created"} administrator ${email}`)
} finally {
  await connection.end()
}
