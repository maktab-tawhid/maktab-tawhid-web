import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** On/off toggle. The thumb starts at the inline-start side, so it moves left in RTL. */
function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-pill bg-line p-0.5 transition-colors duration-200 outline-none focus-visible:ring-[3.5px] focus-visible:ring-accent/25 data-[checked]:bg-accent data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="size-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.2)] transition-transform duration-200 ease-site data-[checked]:translate-x-4 rtl:data-[checked]:-translate-x-4" />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
