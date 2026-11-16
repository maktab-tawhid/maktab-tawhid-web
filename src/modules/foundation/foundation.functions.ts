import { createServerFn } from "@tanstack/react-start"

import { createFoundationInfo } from "./foundation"
import { emptyInputSchema } from "./foundation.schemas"

export const getFoundationInfo = createServerFn({ method: "GET" })
  .validator(emptyInputSchema)
  .handler(() => createFoundationInfo())
