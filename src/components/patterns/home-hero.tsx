import { ArrowLeft } from "lucide-react"

import { toFaDigits } from "@/lib/format"

type Slide = Readonly<{
  href: string
  category: string
  title: string
  excerpt: string
  image?: string
  imageAlt?: string
  cta?: string
}>

type HomeHeroProps = Readonly<{
  topics?: readonly { href: string; label: string }[]
  slide: Slide
  index?: number
  total?: number
}>

/**
 * White homepage hero (3danet .hero): topic chips row, then text + image with an
 * offset accent bubble behind the image, and a "۱ — ۳" counter.
 */
export function HomeHero({ topics, slide, index = 1, total = 1 }: HomeHeroProps) {
  return (
    <section className="hero">
      <div className="hero-in">
        {topics?.length ? (
          <nav className="topics mb-[38px]" aria-label="موضوعات">
            {topics.map((t) => (
              <a key={t.href} href={t.href}>
                {t.label}
              </a>
            ))}
          </nav>
        ) : null}

        <div className="slide">
          <div>
            <span className="chip mb-4">{slide.category}</span>
            <h1 className="slide-title">
              <a href={slide.href} className="hover:text-accent-ink">
                {slide.title}
              </a>
            </h1>
            <p className="slide-excerpt">{slide.excerpt}</p>
            <a href={slide.href} className="btn-cta mt-[22px]">
              {slide.cta ?? "ادامهٔ مطلب"}
              <ArrowLeft className="size-4" aria-hidden="true" />
            </a>
          </div>
          <div className="hero-art-wrap">
            <div className="hero-art">
              {slide.image ? <img src={slide.image} alt={slide.imageAlt ?? ""} /> : null}
            </div>
          </div>
        </div>

        {total > 1 ? (
          <div className="mt-[30px] flex items-center justify-center gap-3.5 text-[12px] text-faint tabular-nums">
            <b className="text-ui text-ink">{toFaDigits(index)}</b>
            <i className="h-px w-[18px] bg-line" aria-hidden="true" />
            <span>{toFaDigits(total)}</span>
          </div>
        ) : null}
      </div>
    </section>
  )
}
