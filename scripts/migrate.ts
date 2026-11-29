import "dotenv/config"

import { resolve } from "node:path"
import { drizzle } from "drizzle-orm/mysql2"
import { migrate } from "drizzle-orm/mysql2/migrator"
import mysql from "mysql2/promise"

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run migrations")
}

const connection = await mysql.createConnection({ uri: connectionString, multipleStatements: true })

try {
  await migrate(drizzle(connection), { migrationsFolder: resolve("drizzle") })
  console.info("Database migrations completed")
} finally {
  await connection.end()
}
