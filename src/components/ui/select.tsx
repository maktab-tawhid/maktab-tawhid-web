import { Select as SelectPrimitive } from "@base-ui/react/select"
import { cva, type VariantProps } from "class-variance-authority"
import { Check, ChevronDown } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

import { cn } from "@/lib/utils"

import { floatingItem, floatingLabel, floatingSeparator, floatingSurface } from "./popup-styles"

/**
 * Select in the site's field style (paper fill, 12px radius, accent focus ring).
 * Composable like shadcn/ui; `SelectField` below covers the common case.
 * With `name` it submits through a hidden input, so it works inside plain forms.
 */
const Select = SelectPrimitive.Root
const SelectGroup = SelectPrimitive.Group
const SelectValue = SelectPrimitive.Value

const selectTriggerVariants = cva(
  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-s border-[1.5px] border-line px-3.5 text-start text-ink transition-[border-color,box-shadow] duration-200 focus-visible:border-accent focus-visible:shadow-[0_0_0_3.5px_color-mix(in_srgb,var(--accent)_14%,transparent)] focus-visible:outline-none data-[popup-open]:border-accent data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60 data-[placeholder]:text-faint aria-invalid:border-danger",
  {
    variants: {
      size: {
        sm: "h-9 px-2.5 text-[13px]",
        md: "h-11 text-[13.5px]",
        lg: "h-[46px] text-[13.5px]",
      },
      tone: {
        paper: "bg-paper",
        surface: "bg-surface",
      },
    },
    defaultVariants: { size: "lg", tone: "paper" },
  },
)

function SelectTrigger({
  className,
  size,
  tone,
  children,
  ...props
}: ComponentProps<typeof SelectPrimitive.Trigger> & VariantProps<typeof selectTriggerVariants>) {
  return (
    <SelectPrimitive.Trigger
      className={cn(selectTriggerVariants({ size, tone }), className)}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon className="text-faint transition-transform duration-200 in-data-[popup-open]:rotate-180">
        <ChevronDown className="size-4" aria-hidden="true" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  sideOffset = 6,
  ...props
}: ComponentProps<typeof SelectPrimitive.Popup> & { sideOffset?: number }) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        sideOffset={sideOffset}
        alignItemWithTrigger={false}
        className="z-50 outline-none"
      >
        <SelectPrimitive.Popup
          className={cn(floatingSurface, "min-w-[var(--anchor-width)]", className)}
          {...props}
        >
          <SelectPrimitive.List className="max-h-[min(320px,var(--available-height))] overflow-y-auto">
            {children}
          </SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectItem({
  className,
  children,
  ...props
}: ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={cn(floatingItem, "pe-8 data-[selected]:font-bold", className)}
      {...props}
    >
      <SelectPrimitive.ItemText className="flex-1">{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="absolute end-2.5 text-accent">
        <Check aria-hidden="true" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function SelectLabel({ className, ...props }: ComponentProps<typeof SelectPrimitive.GroupLabel>) {
  return <SelectPrimitive.GroupLabel className={cn(floatingLabel, className)} {...props} />
}

function SelectSeparator({
  className,
  ...props
}: ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator className={cn(floatingSeparator, className)} {...props} />
}

export interface SelectOption<V extends string = string> {
  value: V
  label: ReactNode
  disabled?: boolean
}

interface SelectFieldProps<V extends string> extends VariantProps<typeof selectTriggerVariants> {
  options: ReadonlyArray<SelectOption<V>>
  name?: string
  id?: string
  value?: V
  defaultValue?: V
  onValueChange?: (value: V) => void
  placeholder?: ReactNode
  disabled?: boolean
  required?: boolean
  className?: string
  "aria-label"?: string
}

/** One-line select: `<SelectField name="role" options={[{ value, label }]} />`. */
function SelectField<V extends string>({
  options,
  name,
  id,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  disabled,
  required,
  size,
  tone,
  className,
  "aria-label": ariaLabel,
}: SelectFieldProps<V>) {
  return (
    <Select<V>
      items={options.map((o) => ({ value: o.value, label: o.label }))}
      name={name}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => {
        if (next !== null) onValueChange?.(next)
      }}
      disabled={disabled}
      required={required}
    >
      <SelectTrigger id={id} aria-label={ariaLabel} size={size} tone={tone} className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export {
  Select,
  SelectContent,
  SelectField,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  selectTriggerVariants,
}
