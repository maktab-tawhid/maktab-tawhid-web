import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

type SectionHeadingProps = Readonly<{
  title: string
  /** Small Latin label shown above the title (e.g. "WEEKLY JOURNAL"). */
  eyebrow?: string
  lead?: string
  /** Calligraphic watermark word behind the title. Decorative only. */
  watermark?: string
  href?: string
  hrefLabel?: string
  tools?: ReactNode
  as?: "h2" | "h3"
  className?: string
}>

/**
 * 3danet .sec-head: 8×26px accent pill bar, 24px title, Reyhan watermark,
 * and a "more" pill on the opposite side. Watermark is aria-hidden.
 */
export function SectionHeading({
  title,
  eyebrow,
  lead,
  watermark,
  href,
  hrefLabel = "مشاهدهٔ همه",
  tools,
  as: Tag = "h2",
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("sec-head", className)}>
      {watermark ? (
        <span className="sec-calli" aria-hidden="true">
          {watermark}
        </span>
      ) : null}
      <div className="min-w-0">
        {eyebrow ? (
          <p
            className="mb-1 ps-5 text-[11px] font-bold tracking-[0.14em] text-accent-ink [.band_&]:text-white/70"
            dir="ltr"
          >
            <span className="block text-end">{eyebrow}</span>
          </p>
        ) : null}
        <Tag>{title}</Tag>
        {lead ? (
          <p className="mt-1.5 ps-5 text-[13.5px] text-faint [.band_&]:text-white/75">{lead}</p>
        ) : null}
      </div>
      {tools || href ? (
        <div className="sec-tools">
          {tools}
          {href ? (
            <a href={href} className="btn-more">
              {hrefLabel}
              <ArrowLeft className="size-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
