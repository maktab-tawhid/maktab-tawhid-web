import { z } from "zod"

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("maktab-tawhid-web"),
  timestamp: z.iso.datetime(),
})

export type HealthResponse = z.infer<typeof healthResponseSchema>

export function createHealthResponse(now = new Date()): HealthResponse {
  return healthResponseSchema.parse({
    status: "ok",
    service: "maktab-tawhid-web",
    timestamp: now.toISOString(),
  })
}
