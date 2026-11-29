import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** Segmented tabs in the `.seg` look: pill track, white active pill. Arrow keys follow RTL. */
const Tabs = TabsPrimitive.Root

function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-pill border border-line bg-paper p-1 no-scrollbar",
        className,
      )}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Tab>) {
  return (
    <TabsPrimitive.Tab
      className={cn(
        "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-pill px-4 text-[13px] font-medium text-body transition-[background-color,color,box-shadow] duration-200 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40 data-[active]:bg-surface data-[active]:font-bold data-[active]:text-accent-ink data-[active]:shadow-card data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 [&_svg]:size-4",
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Panel>) {
  return <TabsPrimitive.Panel className={cn("mt-4 outline-none", className)} {...props} />
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
