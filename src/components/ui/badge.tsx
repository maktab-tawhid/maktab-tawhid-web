import { cva, type VariantProps } from "class-variance-authority"
import type { HTMLAttributes } from "react"

import { cn } from "@/lib/utils"

/**
 * - default  → accent-soft pill, bold (3danet .chip / .vf-kind)
 * - text     → bare accent category label used inside cards (.cat)
 * - glass    → on photos / navy heroes (.b-feature .cat)
 * - dark     → duration / count overlay on thumbnails (.v-dur, .c-badge)
 * - outline  → neutral pill
 * - count    → small grey count capsule (tab counts)
 */
const badgeVariants = cva(
  "inline-flex w-fit items-center gap-1.5 whitespace-nowrap font-bold [&_svg]:size-3.5",
  {
    variants: {
      variant: {
        default: "rounded-pill bg-accent-soft px-3.5 py-0.5 text-tag text-accent-ink",
        text: "text-[12px] text-accent-ink",
        glass:
          "rounded-pill border border-white/25 bg-white/14 px-[13px] py-0.5 text-[12px] text-white backdrop-blur-sm",
        dark: "rounded-[9px_9px_9px_3px] bg-[rgb(8_20_32/0.68)] px-[11px] py-0.5 text-[11.5px] font-semibold text-white backdrop-blur-sm",
        outline:
          "rounded-pill border border-line bg-surface px-3 py-0.5 text-tag font-medium text-body",
        secondary: "rounded-pill bg-line-soft px-3 py-0.5 text-tag font-medium text-faint",
        count: "rounded-pill bg-line-soft px-[7px] text-micro text-faint",
        gold: "rounded-pill bg-tint-sand px-3.5 py-0.5 text-tag text-[#7e5822] dark:text-gold",
        success: "rounded-pill bg-ok-soft px-3 py-0.5 text-tag text-ok",
        danger: "rounded-pill bg-danger-soft px-3 py-0.5 text-tag text-danger",
      },
    },
    defaultVariants: { variant: "default" },
  },
)

function Badge({
  className,
  variant,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
