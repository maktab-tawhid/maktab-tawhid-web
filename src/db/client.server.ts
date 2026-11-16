import "@tanstack/react-start/server-only"

import { neon } from "@neondatabase/serverless"
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http"
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { getDatabaseEnv } from "@/server/env.server"

import { schema } from "./schema"

type NeonDatabase = ReturnType<typeof createNeonDatabase>
type PostgresDatabase = ReturnType<typeof createPostgresDatabase>

let database: NeonDatabase | PostgresDatabase | undefined
let pool: Pool | undefined

function createNeonDatabase(connectionString: string) {
  return drizzleNeon(neon(connectionString), { schema })
}

function createPostgresDatabase(connectionString: string) {
  pool ??= new Pool({ connectionString, max: 10 })
  return drizzlePostgres(pool, { schema })
}

export function getDatabase(): NeonDatabase | PostgresDatabase {
  if (database) {
    return database
  }

  const env = getDatabaseEnv()
  database =
    env.DATABASE_DRIVER === "neon"
      ? createNeonDatabase(env.DATABASE_URL)
      : createPostgresDatabase(env.DATABASE_URL)

  return database
}

export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = undefined
  }
  database = undefined
}
