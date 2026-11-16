import "dotenv/config"

import { resolve } from "node:path"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg"

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run migrations")
}

const pool = new Pool({ connectionString, max: 1 })

try {
  await migrate(drizzle(pool), { migrationsFolder: resolve("drizzle") })
  console.info("Database migrations completed")
} finally {
  await pool.end()
}
