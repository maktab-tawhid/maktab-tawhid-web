import { cva, type VariantProps } from "class-variance-authority"
import type { ButtonHTMLAttributes } from "react"

import { cn } from "@/lib/utils"

/**
 * Buttons follow the 3danet anatomy:
 * - default  → solid pill (btn-support)          one per view
 * - cta      → accent-outline pill, fills on hover (slide-cta)
 * - more     → white pill with accent text (section "see all")
 * - outline  → neutral pill
 * - ghost    → text button
 * - icon     → 38px bubble-cornered square (header actions)
 */
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-bold transition-[background-color,border-color,color,transform] duration-200 ease-site outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "rounded-pill bg-accent-btn text-white hover:bg-accent-btn-hover",
        cta: "rounded-pill border border-[color-mix(in_oklab,var(--accent)_42%,var(--line))] text-accent-ink hover:border-accent-btn hover:bg-accent-btn hover:text-white [&:hover_svg]:-translate-x-1 [&_svg]:transition-transform",
        more: "rounded-pill border border-line bg-surface text-accent-ink hover:border-accent hover:bg-accent-soft",
        outline:
          "rounded-pill border border-line bg-surface text-body hover:border-accent hover:text-accent-ink",
        ghost: "rounded-bubble-s text-body hover:bg-line-soft hover:text-ink",
        icon: "rounded-bubble-s border border-line bg-surface font-normal text-body hover:border-accent hover:bg-accent-soft hover:text-accent-ink",
        inverse: "rounded-pill bg-white text-navy-2 hover:bg-accent-soft",
        "inverse-outline":
          "rounded-pill border border-white/40 text-white hover:border-white hover:bg-white/12",
        destructive: "rounded-pill bg-danger text-white hover:opacity-90",
      },
      size: {
        sm: "h-9 px-4 text-meta",
        default: "h-10 px-[18px] text-[13.5px]",
        lg: "h-12 px-[30px] text-[14.5px]",
        icon: "size-[38px] p-0",
      },
    },
    compoundVariants: [
      { variant: "more", size: "default", className: "h-[38px] px-4 text-meta" },
      { variant: "cta", size: "default", className: "h-[46px] px-5" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>

function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  const resolvedSize = variant === "icon" && !size ? "icon" : size
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size: resolvedSize, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
