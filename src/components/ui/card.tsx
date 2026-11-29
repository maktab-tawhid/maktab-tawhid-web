import { cva, type VariantProps } from "class-variance-authority"
import type { HTMLAttributes } from "react"

import { cn } from "@/lib/utils"

/**
 * - default → elevated card: line-soft border + shadow, lifts on hover (3danet .b-card)
 * - outline → flat card with border, shadow only on hover (archive grids, .pa-card)
 * - panel   → bubble-cornered panel (support card, partners, forms)
 * - tint    → soft blue fill, no border
 * - navy    → navy gradient block
 */
const cardVariants = cva("relative overflow-hidden text-ink", {
  variants: {
    variant: {
      default: "rounded-card border border-line-soft bg-surface shadow-card",
      outline: "rounded-card border border-line bg-surface",
      panel: "rounded-bubble border border-line-soft bg-surface shadow-card",
      tint: "rounded-card bg-tint-blue",
      navy: "rounded-bubble bg-linear-155 from-navy-1 to-navy-2 text-white",
    },
    interactive: {
      true: "transition-[transform,box-shadow,border-color] duration-300 ease-site hover:-translate-y-[3px] hover:shadow-up",
      false: "",
    },
  },
  compoundVariants: [
    { variant: "outline", interactive: true, className: "hover:border-transparent" },
  ],
  defaultVariants: { variant: "default", interactive: false },
})

type CardProps = HTMLAttributes<HTMLDivElement> & VariantProps<typeof cardVariants>

function Card({ className, variant, interactive, ...props }: CardProps) {
  return <div className={cn(cardVariants({ variant, interactive }), className)} {...props} />
}

function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1 px-[18px] pt-4 pb-2", className)} {...props} />
}

function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-card font-bold text-ink", className)} {...props} />
}

function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-[12.75px] leading-[1.9] text-body", className)} {...props} />
}

function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-[18px] pb-4", className)} {...props} />
}

function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 border-t border-line-soft px-[18px] py-3 text-[12px] text-faint",
        className,
      )}
      {...props}
    />
  )
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, cardVariants }
