import { z } from "zod"

export const emptyInputSchema = z.object({}).strict()

export const foundationInfoSchema = z.object({
  application: z.string().min(1),
  framework: z.literal("TanStack Start"),
  language: z.literal("fa-AF"),
  direction: z.literal("rtl"),
  phase: z.literal("foundation"),
})

export type FoundationInfo = z.infer<typeof foundationInfoSchema>
