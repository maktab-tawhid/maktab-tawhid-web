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
  const pool = mysql.createPool({
    uri: connectionString,
    connectionLimit: 5,
    waitForConnections: true,
    enableKeepAlive: true,
    charset: "utf8mb4",
    timezone: "Z",
  })
  return { pool, db: drizzle(pool, { schema, mode: "default" }) }
}

type Database = ReturnType<typeof createDatabase>["db"]

let instance: ReturnType<typeof createDatabase> | undefined

export function getDatabase(): Database {
  instance ??= createDatabase(getDatabaseEnv().DATABASE_URL)
  return instance.db
}

export async function closeDatabase(): Promise<void> {
  if (instance) {
    await instance.pool.end()
    instance = undefined
  }
}
