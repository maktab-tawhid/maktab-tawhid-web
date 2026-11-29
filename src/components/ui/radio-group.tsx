import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** Radio group; with `name` it submits the chosen value. Wrap each item in a <label>. */
function RadioGroup({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive>) {
  return <RadioGroupPrimitive className={cn("flex flex-col gap-2.5", className)} {...props} />
}

function RadioGroupItem({ className, ...props }: ComponentProps<typeof RadioPrimitive.Root>) {
  return (
    <RadioPrimitive.Root
      className={cn(
        "grid size-[18px] shrink-0 cursor-pointer place-items-center rounded-full border-[1.5px] border-line bg-surface transition-colors duration-150 outline-none focus-visible:ring-[3.5px] focus-visible:ring-accent/20 data-[checked]:border-accent data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <RadioPrimitive.Indicator className="size-2 rounded-full bg-accent" />
    </RadioPrimitive.Root>
  )
}

export { RadioGroup, RadioGroupItem }
