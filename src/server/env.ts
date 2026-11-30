import { z } from "zod"

/**
 * An optional setting where an empty value (`SMTP_USER=` in .env) means "not
 * set" rather than an invalid value — .env.example ships several of these.
 */
const blank = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema)
const optional = <T extends z.ZodType>(schema: T) => blank(schema.optional())

/**
 * Environment contract. Production runs as a Node.js web app on Hostinger
 * (Business or Cloud plan) with a Hostinger MySQL database; local development
 * uses the MySQL service from compose.yaml.
 */
export const serverEnvSchema = z.object({
  DATABASE_URL: optional(z.string().min(1)),
  /** Secret used to sign session cookies. At least 32 characters. */
  AUTH_SECRET: optional(z.string().min(32)),
  /** Public origin of the site, used for auth callbacks and links in emails. */
  APP_URL: blank(z.url().default("http://localhost:3000")),
  /** Absolute directory for uploaded files. Must live outside the deployed app folder. */
  MEDIA_ROOT: optional(z.string().min(1)),
})

export const publicEnvSchema = z.object({
  VITE_APP_NAME: z.string().min(1).default("Maktab Tawhid"),
  VITE_APP_URL: z.url().default("http://localhost:3000"),
})

export const databaseEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .refine(
      (value) => /^mysql:\/\//.test(value),
      "DATABASE_URL must be a mysql:// connection string",
    ),
})

export const authEnvSchema = z.object({
  AUTH_SECRET: z.string().min(32),
  APP_URL: blank(z.url().default("http://localhost:3000")),
})

export const mediaEnvSchema = z.object({
  MEDIA_ROOT: z.string().min(1),
})

const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true")

/**
 * Outgoing email. Production: a Hostinger mailbox (smtp.hostinger.com, port 465,
 * SMTP_SECURE=true). Local: Mailpit from compose.yaml (port 1025, no auth).
 * With no SMTP_HOST, emails are written to the server log instead of sent.
 */
export const mailEnvSchema = z.object({
  SMTP_HOST: optional(z.string().min(1)),
  SMTP_PORT: blank(z.coerce.number().int().positive().default(465)),
  SMTP_SECURE: blank(booleanString),
  SMTP_USER: optional(z.string().min(1)),
  SMTP_PASSWORD: optional(z.string().min(1)),
  MAIL_FROM: blank(z.string().min(3).default("مکتب توحید <noreply@maktabtawhid.org>")),
  APP_URL: blank(z.url().default("http://localhost:3000")),
})

export type MailEnv = z.infer<typeof mailEnvSchema>

export function parseMailEnv(source: Record<string, unknown>): MailEnv {
  return mailEnvSchema.parse(source)
}

export type ServerEnv = z.infer<typeof serverEnvSchema>
export type PublicEnv = z.infer<typeof publicEnvSchema>
export type DatabaseEnv = z.infer<typeof databaseEnvSchema>
export type AuthEnv = z.infer<typeof authEnvSchema>
export type MediaEnv = z.infer<typeof mediaEnvSchema>

export function parseServerEnv(source: Record<string, unknown>): ServerEnv {
  return serverEnvSchema.parse(source)
}

export function parsePublicEnv(source: Record<string, unknown>): PublicEnv {
  return publicEnvSchema.parse(source)
}

export function parseDatabaseEnv(source: Record<string, unknown>): DatabaseEnv {
  return databaseEnvSchema.parse(source)
}

export function parseAuthEnv(source: Record<string, unknown>): AuthEnv {
  return authEnvSchema.parse(source)
}

export function parseMediaEnv(source: Record<string, unknown>): MediaEnv {
  return mediaEnvSchema.parse(source)
}
