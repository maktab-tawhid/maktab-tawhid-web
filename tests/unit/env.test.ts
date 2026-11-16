import { describe, expect, it } from "vitest"

import { parseDatabaseEnv, parsePublicEnv, parseServerEnv, parseStorageEnv } from "@/server/env"

describe("environment parsing", () => {
  it("uses safe public defaults", () => {
    expect(parsePublicEnv({})).toEqual({
      VITE_APP_NAME: "Maktab Tawhid",
      VITE_APP_URL: "http://localhost:3000",
    })
  })

  it("does not place server secrets in the public contract", () => {
    const parsed = parsePublicEnv({
      VITE_APP_NAME: "Maktab Tawhid",
      DATABASE_URL: "postgresql://secret",
      S3_SECRET_ACCESS_KEY: "secret",
    })
    expect(parsed).not.toHaveProperty("DATABASE_URL")
    expect(parsed).not.toHaveProperty("S3_SECRET_ACCESS_KEY")
  })

  it("parses server defaults without requiring infrastructure during a build", () => {
    expect(parseServerEnv({})).toMatchObject({
      DATABASE_DRIVER: "postgres",
      S3_REGION: "us-east-1",
      S3_FORCE_PATH_STYLE: false,
    })
  })

  it("requires a database URL when a database client is requested", () => {
    expect(() => parseDatabaseEnv({ DATABASE_DRIVER: "postgres" })).toThrow()
  })

  it("requires complete storage credentials when storage is requested", () => {
    expect(() => parseStorageEnv({ S3_REGION: "us-east-1" })).toThrow()
  })
})
