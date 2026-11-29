import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

import { floatingSurface } from "./popup-styles"

/** Non-modal floating panel (filters, quick info, small forms). */
const Popover = PopoverPrimitive.Root
const PopoverTrigger = PopoverPrimitive.Trigger
const PopoverClose = PopoverPrimitive.Close

function PopoverContent({
  className,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Popup> & {
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"
  align?: "start" | "center" | "end"
  sideOffset?: number
}) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        className="z-50"
      >
        <PopoverPrimitive.Popup
          className={cn(floatingSurface, "w-72 max-w-[calc(100vw-32px)] p-4", className)}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

function PopoverTitle({ className, ...props }: ComponentProps<typeof PopoverPrimitive.Title>) {
  return <PopoverPrimitive.Title className={cn("text-[14px] font-bold", className)} {...props} />
}

function PopoverDescription({
  className,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Description>) {
  return (
    <PopoverPrimitive.Description
      className={cn("mt-1 text-[13px] leading-[1.9] text-body", className)}
      {...props}
    />
  )
}

export { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger }
