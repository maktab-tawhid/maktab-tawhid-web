import "dotenv/config"

import { defineConfig } from "drizzle-kit"

export default defineConfig({
  dialect: "mysql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "mysql://maktab_tawhid:maktab_tawhid@localhost:3306/maktab_tawhid",
  },
  strict: true,
  verbose: true,
})
