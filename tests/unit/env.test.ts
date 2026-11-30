import { describe, expect, it } from "vitest"

import {
  parseAuthEnv,
  parseDatabaseEnv,
  parseMailEnv,
  parsePublicEnv,
  parseServerEnv,
} from "@/server/env"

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
      DATABASE_URL: "mysql://secret",
      AUTH_SECRET: "secret",
    })
    expect(parsed).not.toHaveProperty("DATABASE_URL")
    expect(parsed).not.toHaveProperty("AUTH_SECRET")
  })

  it("parses server defaults without requiring infrastructure during a build", () => {
    expect(parseServerEnv({})).toMatchObject({ APP_URL: "http://localhost:3000" })
  })

  it("requires a MySQL database URL when a database client is requested", () => {
    expect(() => parseDatabaseEnv({})).toThrow()
    expect(() => parseDatabaseEnv({ DATABASE_URL: "postgresql://x" })).toThrow()
    expect(parseDatabaseEnv({ DATABASE_URL: "mysql://u:p@localhost:3306/db" })).toBeTruthy()
  })

  it("requires a long auth secret", () => {
    expect(() => parseAuthEnv({ AUTH_SECRET: "short" })).toThrow()
    expect(parseAuthEnv({ AUTH_SECRET: "x".repeat(32) }).APP_URL).toBe("http://localhost:3000")
  })
})

describe("empty values in .env", () => {
  // `.env.example` ships `SMTP_USER=` etc.; empty must mean "not set", not
  // "invalid" — this once broke live chat (cookie + socket read APP_URL here).
  it("treats blank optional and defaulted mail settings as unset", () => {
    expect(
      parseMailEnv({
        SMTP_HOST: "",
        SMTP_USER: "",
        SMTP_PASSWORD: "",
        SMTP_PORT: "",
        SMTP_SECURE: "",
        MAIL_FROM: "",
        APP_URL: "",
      }),
    ).toEqual({
      SMTP_PORT: 465,
      SMTP_SECURE: false,
      MAIL_FROM: "مکتب توحید <noreply@maktabtawhid.org>",
      APP_URL: "http://localhost:3000",
    })
  })

  it("treats blank server settings as unset", () => {
    const env = parseServerEnv({ DATABASE_URL: "", AUTH_SECRET: "", MEDIA_ROOT: "" })
    expect(env.DATABASE_URL).toBeUndefined()
    expect(env.MEDIA_ROOT).toBeUndefined()
  })
})
