import { type FoundationInfo, foundationInfoSchema } from "./foundation.schemas"

export function createFoundationInfo(): FoundationInfo {
  return foundationInfoSchema.parse({
    application: "Maktab Tawhid",
    framework: "TanStack Start",
    language: "fa-AF",
    direction: "rtl",
    phase: "foundation",
  })
}
