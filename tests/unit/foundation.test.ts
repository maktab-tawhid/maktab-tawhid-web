import { describe, expect, it } from "vitest"

import { createFoundationInfo } from "@/modules/foundation/foundation"
import { foundationInfoSchema } from "@/modules/foundation/foundation.schemas"
import { createHealthResponse, healthResponseSchema } from "@/modules/foundation/health"

describe("foundation contracts", () => {
  it("returns a stable validated application contract", () => {
    const value = createFoundationInfo()
    expect(foundationInfoSchema.parse(value)).toEqual(value)
    expect(value).toMatchObject({ language: "fa-AF", direction: "rtl", phase: "foundation" })
  })

  it("returns a stable validated health response", () => {
    const value = createHealthResponse(new Date("2026-11-11T08:30:00.000Z"))
    expect(healthResponseSchema.parse(value)).toEqual({
      status: "ok",
      service: "maktab-tawhid-web",
      timestamp: "2026-11-11T08:30:00.000Z",
    })
  })
})
