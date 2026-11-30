import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import { PageHero } from "@/components/patterns/page-hero"
import { SectionHeading } from "@/components/patterns/section-heading"
import { cn } from "@/lib/utils"
import { savanih } from "@/modules/content"
import { listScholars } from "@/modules/content/scholars.functions"

export const Route = createFileRoute("/savanih")({
  head: () => ({ meta: [{ title: savanih.documentTitle }] }),
  loader: () => listScholars({ data: {} }),
  component: SavanihPage,
})

const tones = ["tone-lapis", "tone-turquoise", "tone-saffron"] as const

function SavanihPage() {
  const scholars = Route.useLoaderData()
  const [active, setActive] = useState(0)
  const s = scholars[active] ?? scholars[0]

  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label: savanih.breadcrumb }]}
        title={savanih.title}
        watermark="سوانح"
      />

      {!s ? (
        <p className="container-site section-gap text-body">به‌زودی…</p>
      ) : (
        <div className="container-site section-gap grid gap-8 lg:grid-cols-[300px_1fr]">
          {/* Board list */}
          <aside>
            <SectionHeading title={savanih.listTitle} as="h2" className="mb-4 [&_h2]:text-[18px]" />
            <ul className="flex flex-col gap-2">
              {scholars.map((sc, i) => (
                <li key={sc.id}>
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
                    {sc.image ? (
                      <img
                        src={sc.image}
                        alt=""
                        className="size-12 shrink-0 rounded-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent-ink">
                        {sc.name.charAt(0)}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block text-[14px] font-bold">{sc.name}</span>
                      <span className="block text-[12px] leading-[1.8] text-faint">{sc.title}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          {/* Profile */}
          <article className="panel p-8 max-sm:p-5" aria-live="polite">
            <div className="flex flex-wrap items-center gap-6">
              {s.image ? (
                <span className={cn("arch shrink-0", tones[active % tones.length])}>
                  <img src={s.image} alt={s.name} />
                </span>
              ) : null}
              <div>
                {s.title ? <span className="chip mb-2">{s.title}</span> : null}
                <h2 className="text-section">{s.name}</h2>
              </div>
            </div>
            <p className="mt-6 leading-[2.15] text-body">{s.bio}</p>

            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <section>
                <h3 className="mb-4 text-[16px]">{savanih.educationTitle}</h3>
                <ol className="relative flex flex-col gap-4 border-s border-line ps-5">
                  {s.education.map((ed) => (
                    <li key={`${ed.years}-${ed.text}`} className="relative">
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
                  {s.duties.map((d, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: admin-entered lines may repeat; order is fixed
                    <li key={i} className="flex gap-3 text-[14px] leading-[1.9]">
                      <span
                        className="mt-2.5 size-2 shrink-0 rotate-45 bg-gold"
                        aria-hidden="true"
                      />
                      {d}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </article>
        </div>
      )}
    </>
  )
}
