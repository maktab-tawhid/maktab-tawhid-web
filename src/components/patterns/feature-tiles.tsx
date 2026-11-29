import { ArrowLeft, type LucideIcon } from "lucide-react"

import { toFaDigits } from "@/lib/format"
import { cn } from "@/lib/utils"

export type Tone = "lapis" | "turquoise" | "saffron" | "anar"

export type FeatureTile = Readonly<{
  href: string
  title: string
  description: string
  icon: LucideIcon
  tone: Tone
  /** Calligraphic watermark word. */
  word?: string
}>

/**
 * Four Persian-tile coloured shortcuts (3danet .tiles): gradient fill,
 * bubble corners with a large top-end radius, inner frame, watermark word,
 * index number, icon chip. Collapses to compact rows on phones.
 */
export function FeatureTiles({ items }: Readonly<{ items: readonly FeatureTile[] }>) {
  return (
    <div className="tiles">
      {items.map((t, i) => (
        <a key={t.href} href={t.href} className={cn("tile", `tone-${t.tone}`)}>
          <span className="tile-frame" aria-hidden="true" />
          {t.word ? (
            <span className="tile-word" aria-hidden="true">
              {t.word}
            </span>
          ) : null}
          <span className="tile-num" aria-hidden="true">
            {toFaDigits(String(i + 1).padStart(2, "0"))}
          </span>
          <span className="tile-ic">
            <t.icon className="size-5" aria-hidden="true" />
          </span>
          <div className="relative flex flex-1 flex-col">
            <h3>{t.title}</h3>
            <p>{t.description}</p>
          </div>
          <ArrowLeft
            className="relative mt-auto size-4 self-end opacity-80 max-sm:mt-0"
            aria-hidden="true"
          />
        </a>
      ))}
    </div>
  )
}
