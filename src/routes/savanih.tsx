import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import { PageHero } from "@/components/patterns/page-hero"
import { SectionHeading } from "@/components/patterns/section-heading"
import { cn } from "@/lib/utils"
import { savanih } from "@/modules/content"

export const Route = createFileRoute("/savanih")({
  head: () => ({ meta: [{ title: savanih.documentTitle }] }),
  component: SavanihPage,
})

const tones = ["tone-lapis", "tone-turquoise", "tone-saffron"] as const

function SavanihPage() {
  const [active, setActive] = useState(0)
  const s = savanih.scholars[active] ?? savanih.scholars[0]

  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label: savanih.breadcrumb }]}
        title={savanih.title}
        watermark="سوانح"
      />

      <div className="container-site section-gap grid gap-8 lg:grid-cols-[300px_1fr]">
        {/* Board list */}
        <aside>
          <SectionHeading title={savanih.listTitle} as="h2" className="mb-4 [&_h2]:text-[18px]" />
          <ul className="flex flex-col gap-2">
            {savanih.scholars.map((sc, i) => (
              <li key={sc.name}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={active === i}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-card border p-3 text-start transition-colors",
                    active === i
                      ? "border-accent bg-accent-soft"
                      : "border-line-soft bg-surface shadow-card hover:border-accent/50",
                  )}
                >
                  <img
                    src={sc.image}
                    alt=""
                    className="size-12 shrink-0 rounded-full object-cover"
                    loading="lazy"
                  />
                  <span className="min-w-0">
                    <span className="block text-[14px] font-bold">{sc.name}</span>
                    <span className="block text-[12px] leading-[1.8] text-faint">{sc.role}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Profile */}
        <article className="panel p-8 max-sm:p-5" aria-live="polite">
          <div className="flex flex-wrap items-center gap-6">
            <span className={cn("arch shrink-0", tones[active])}>
              <img src={s.image} alt={s.name} />
            </span>
            <div>
              <span className="chip mb-2">{s.role}</span>
              <h2 className="text-section">{s.name}</h2>
            </div>
          </div>
          <p className="mt-6 leading-[2.15] text-body">{s.bio}</p>

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <section>
              <h3 className="mb-4 text-[16px]">{savanih.educationTitle}</h3>
              <ol className="relative flex flex-col gap-4 border-s border-line ps-5">
                {s.education.map((ed) => (
                  <li key={ed.years} className="relative">
                    <span
                      className="absolute -start-[27px] top-2 size-3 rounded-full border-2 border-gold bg-surface"
                      aria-hidden="true"
                    />
                    <span className="block text-[12.5px] font-bold text-accent-ink tabular-nums">
                      {ed.years}
                    </span>
                    <span className="block text-[14px] leading-[1.9]">{ed.text}</span>
                  </li>
                ))}
              </ol>
            </section>
            <section>
              <h3 className="mb-4 text-[16px]">{savanih.dutiesTitle}</h3>
              <ul className="flex flex-col gap-3">
                {s.duties.map((d) => (
                  <li key={d} className="flex gap-3 text-[14px] leading-[1.9]">
                    <span className="mt-2.5 size-2 shrink-0 rotate-45 bg-gold" aria-hidden="true" />
                    {d}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </article>
      </div>
    </>
  )
}
