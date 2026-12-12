import "@tanstack/react-start/server-only"

import { drizzle } from "drizzle-orm/mysql2"
import mysql from "mysql2/promise"

import { getDatabaseEnv } from "@/server/env.server"

import { schema } from "./schema"

/**
 * One small connection pool per Node process. Hostinger shared plans cap
 * concurrent MySQL connections per user, so the pool stays small.
 */
function createDatabase(connectionString: string) {
  const connectionUrl = new URL(connectionString)
  // Configure TLS through mysql2 options so URL parameters cannot override it.
  connectionUrl.searchParams.delete("ssl")
  const isLocalHost = ["127.0.0.1", "localhost"].includes(
    connectionUrl.hostname.toLowerCase(),
  )
  const pool = mysql.createPool({
    uri: connectionUrl.toString(),
    connectionLimit: 5,
    ...(!isLocalHost && {
      ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    }),
    waitForConnections: true,
    enableKeepAlive: true,
    charset: "utf8mb4",
    timezone: "Z",
  })
  return { pool, db: drizzle(pool, { schema, mode: "default" }) }
}

type Database = ReturnType<typeof createDatabase>["db"]

/**
 * Kept on globalThis: the app and the live-chat WebSocket endpoint are
 * bundled separately but run in one Node process, and must share one pool.
 */
const KEY = "__maktabDatabase"
const g = globalThis as typeof globalThis & { [KEY]?: ReturnType<typeof createDatabase> }

export function getDatabase(): Database {
  g[KEY] ??= createDatabase(getDatabaseEnv().DATABASE_URL)
  return g[KEY].db
}

export async function closeDatabase(): Promise<void> {
  const instance = g[KEY]
  if (instance) {
    await instance.pool.end()
    g[KEY] = undefined
  }
}
