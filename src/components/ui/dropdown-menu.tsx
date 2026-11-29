import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { Check, ChevronLeft } from "lucide-react"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

import { floatingItem, floatingLabel, floatingSeparator, floatingSurface } from "./popup-styles"

/**
 * Dropdown menu (shadcn naming) on Base UI Menu. Use `render` on the trigger
 * to reuse an existing button: `<DropdownMenuTrigger render={<button className="icon-btn" />}>`.
 */
const DropdownMenu = MenuPrimitive.Root
const DropdownMenuTrigger = MenuPrimitive.Trigger
const DropdownMenuGroup = MenuPrimitive.Group
const DropdownMenuRadioGroup = MenuPrimitive.RadioGroup
const DropdownMenuSub = MenuPrimitive.SubmenuRoot

type Side = "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"
type Align = "start" | "center" | "end"

function DropdownMenuContent({
  className,
  side = "bottom",
  align = "start",
  sideOffset = 6,
  ...props
}: ComponentProps<typeof MenuPrimitive.Popup> & {
  side?: Side
  align?: Align
  sideOffset?: number
}) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        className="z-50 outline-none"
      >
        <MenuPrimitive.Popup
          className={cn(
            floatingSurface,
            "max-h-[var(--available-height)] min-w-48 overflow-y-auto",
            className,
          )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function DropdownMenuItem({
  className,
  variant = "default",
  ...props
}: ComponentProps<typeof MenuPrimitive.Item> & { variant?: "default" | "danger" }) {
  return (
    <MenuPrimitive.Item
      className={cn(
        floatingItem,
        variant === "danger" &&
          "text-danger data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger",
        className,
      )}
      {...props}
    />
  )
}

/** Menu row that navigates: `<DropdownMenuLinkItem href="/admin">…`. */
function DropdownMenuLinkItem({
  className,
  ...props
}: ComponentProps<typeof MenuPrimitive.LinkItem>) {
  return <MenuPrimitive.LinkItem className={cn(floatingItem, className)} {...props} />
}

function DropdownMenuCheckboxItem({
  className,
  children,
  ...props
}: ComponentProps<typeof MenuPrimitive.CheckboxItem>) {
  return (
    <MenuPrimitive.CheckboxItem className={cn(floatingItem, "ps-8", className)} {...props}>
      <MenuPrimitive.CheckboxItemIndicator className="absolute start-2.5 text-accent">
        <Check aria-hidden="true" />
      </MenuPrimitive.CheckboxItemIndicator>
      {children}
    </MenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof MenuPrimitive.RadioItem>) {
  return (
    <MenuPrimitive.RadioItem className={cn(floatingItem, "ps-8", className)} {...props}>
      <MenuPrimitive.RadioItemIndicator className="absolute start-3 grid place-items-center">
        <span className="size-2 rounded-full bg-accent" />
      </MenuPrimitive.RadioItemIndicator>
      {children}
    </MenuPrimitive.RadioItem>
  )
}

function DropdownMenuLabel({
  className,
  ...props
}: ComponentProps<typeof MenuPrimitive.GroupLabel>) {
  return <MenuPrimitive.GroupLabel className={cn(floatingLabel, className)} {...props} />
}

function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof MenuPrimitive.Separator>) {
  return <MenuPrimitive.Separator className={cn(floatingSeparator, className)} {...props} />
}

/** Keyboard hint at the row's end, e.g. ⌘K. */
function DropdownMenuShortcut({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("ms-auto ltr text-[11.5px] text-faint", className)} {...props} />
}

function DropdownMenuSubTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof MenuPrimitive.SubmenuTrigger>) {
  return (
    <MenuPrimitive.SubmenuTrigger
      className={cn(floatingItem, "data-[popup-open]:bg-accent-soft", className)}
      {...props}
    >
      {children}
      {/* RTL: submenus open toward the left, so the chevron points left. */}
      <ChevronLeft className="ms-auto text-faint" aria-hidden="true" />
    </MenuPrimitive.SubmenuTrigger>
  )
}

function DropdownMenuSubContent(props: ComponentProps<typeof DropdownMenuContent>) {
  return <DropdownMenuContent side="inline-end" align="start" sideOffset={4} {...props} />
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
}
