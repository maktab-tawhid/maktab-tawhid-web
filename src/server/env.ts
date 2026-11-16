import { z } from "zod"

const booleanStringSchema = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true")

export const serverEnvSchema = z.object({
  DATABASE_DRIVER: z.enum(["postgres", "neon"]).default("postgres"),
  DATABASE_URL: z.string().min(1).optional(),
  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().min(1).default("us-east-1"),
  S3_BUCKET: z.string().min(3).max(63).optional(),
  S3_ACCESS_KEY_ID: z.string().min(1).optional(),
  S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  S3_FORCE_PATH_STYLE: booleanStringSchema,
})

export const publicEnvSchema = z.object({
  VITE_APP_NAME: z.string().min(1).default("Maktab Tawhid"),
  VITE_APP_URL: z.url().default("http://localhost:3000"),
})

export const databaseEnvSchema = serverEnvSchema
  .pick({
    DATABASE_DRIVER: true,
    DATABASE_URL: true,
  })
  .extend({
    DATABASE_URL: z.string().min(1),
  })

export const storageEnvSchema = serverEnvSchema
  .pick({
    S3_ENDPOINT: true,
    S3_REGION: true,
    S3_BUCKET: true,
    S3_ACCESS_KEY_ID: true,
    S3_SECRET_ACCESS_KEY: true,
    S3_FORCE_PATH_STYLE: true,
  })
  .extend({
    S3_BUCKET: z.string().min(3).max(63),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
  })

export type ServerEnv = z.infer<typeof serverEnvSchema>
export type PublicEnv = z.infer<typeof publicEnvSchema>
export type DatabaseEnv = z.infer<typeof databaseEnvSchema>
export type StorageEnv = z.infer<typeof storageEnvSchema>

export function parseServerEnv(source: Record<string, unknown>): ServerEnv {
  return serverEnvSchema.parse(source)
}

export function parsePublicEnv(source: Record<string, unknown>): PublicEnv {
  return publicEnvSchema.parse(source)
}

export function parseDatabaseEnv(source: Record<string, unknown>): DatabaseEnv {
  return databaseEnvSchema.parse(source)
}

export function parseStorageEnv(source: Record<string, unknown>): StorageEnv {
  return storageEnvSchema.parse(source)
}
