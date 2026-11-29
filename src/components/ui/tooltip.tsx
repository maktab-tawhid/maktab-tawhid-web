import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import type { ComponentProps, ReactElement, ReactNode } from "react"

import { cn } from "@/lib/utils"

/**
 * Dark navy tooltip. Wrap a region in `TooltipProvider` to share the open delay.
 * Shortcut: `<Tooltip content="ویرایش"><button …/></Tooltip>`.
 */
const TooltipProvider = TooltipPrimitive.Provider
const TooltipRoot = TooltipPrimitive.Root
const TooltipTrigger = TooltipPrimitive.Trigger

function TooltipContent({
  className,
  side = "top",
  sideOffset = 6,
  ...props
}: ComponentProps<typeof TooltipPrimitive.Popup> & {
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"
  sideOffset?: number
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner side={side} sideOffset={sideOffset} className="z-50">
        <TooltipPrimitive.Popup
          className={cn(
            "max-w-64 rounded-lg bg-navy-2 px-2.5 py-1.5 text-[12px] leading-[1.7] text-white shadow-up origin-[var(--transform-origin)] transition-[opacity,scale] duration-150 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
            className,
          )}
          {...props}
        />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

function Tooltip({
  content,
  children,
  side,
}: {
  content: ReactNode
  children: ReactElement
  side?: ComponentProps<typeof TooltipContent>["side"]
}) {
  return (
    <TooltipRoot>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>{content}</TooltipContent>
    </TooltipRoot>
  )
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipRoot, TooltipTrigger }
