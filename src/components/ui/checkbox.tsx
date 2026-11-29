import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { Check, Minus } from "lucide-react"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** 18px rounded checkbox; with `name` it submits "on" like a native one. */
function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        "grid size-[18px] shrink-0 cursor-pointer place-items-center rounded-[6px] border-[1.5px] border-line bg-surface text-white transition-colors duration-150 outline-none focus-visible:ring-[3.5px] focus-visible:ring-accent/20 focus-visible:border-accent data-[checked]:border-accent data-[checked]:bg-accent data-[indeterminate]:border-accent data-[indeterminate]:bg-accent data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 aria-invalid:border-danger",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="group grid place-items-center">
        <Check
          className="size-3.5 stroke-[3] group-data-[indeterminate]:hidden"
          aria-hidden="true"
        />
        <Minus
          className="hidden size-3.5 stroke-[3] group-data-[indeterminate]:block"
          aria-hidden="true"
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
