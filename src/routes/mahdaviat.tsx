import { createFileRoute } from "@tanstack/react-router"
import { BookOpenText, Download } from "lucide-react"
import { useState } from "react"

import { PageHero } from "@/components/patterns/page-hero"
import { SectionHeading } from "@/components/patterns/section-heading"
import { mahdaviat } from "@/modules/content"

export const Route = createFileRoute("/mahdaviat")({
  head: () => ({ meta: [{ title: mahdaviat.documentTitle }] }),
  component: MahdaviatPage,
})

function MahdaviatPage() {
  const [filter, setFilter] = useState("all")
  const { latest } = mahdaviat
  const issues = mahdaviat.issues.filter((i) => filter === "all" || i.category === filter)

  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label: mahdaviat.breadcrumb }]}
        title={mahdaviat.title}
        watermark="مهدویت"
      />

      {/* Latest issue */}
      <section className="container-site section-gap">
        <div className="panel grid gap-8 p-8 md:grid-cols-[260px_1fr] max-sm:p-5">
          <div className="hero-art-wrap self-start">
            <div className="hero-art aspect-[3/4]">
              <img src={latest.cover} alt={latest.coverAlt} />
            </div>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="chip mb-0">{latest.label}</span>
              <span className="text-[12.5px] text-faint">{latest.date}</span>
            </div>
            <h2 className="mt-3 text-section">{latest.title}</h2>
            <p className="mt-2 leading-[2.1] text-body">{latest.text}</p>
            <h3 className="mt-5 text-[15px]">{latest.highlightsTitle}</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {latest.highlights.map((h) => (
                <li key={h} className="flex gap-3 text-[14px] leading-[1.9]">
                  <span className="mt-2.5 size-2 shrink-0 rotate-45 bg-gold" aria-hidden="true" />
                  {h}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={latest.download.href} className="btn-solid h-[46px] px-5">
                <Download className="size-4" aria-hidden="true" />
                {latest.download.label}
              </a>
              <a href={latest.references.href} className="btn-cta">
                <BookOpenText className="size-4" aria-hidden="true" />
                {latest.references.label}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Archive */}
      <section className="container-site section-gap">
        <SectionHeading title={mahdaviat.archiveTitle} watermark="آرشیو" />
        <fieldset
          className="m-0 min-w-0 border-0 p-0 tabs mb-6"
          aria-label={mahdaviat.archiveTitle}
        >
          {mahdaviat.filters.map((f) => (
            <button
              key={f.value}
              type="button"
              className="tab"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </button>
          ))}
        </fieldset>
        <div className="grid-3">
          {issues.map((is) => (
            <article key={is.number} className="pa-card">
              <img
                src={is.cover}
                alt={is.title}
                loading="lazy"
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="card-body">
                <div className="flex items-center justify-between gap-2">
                  <span className="card-cat">{is.number}</span>
                  <span className="text-[12px] text-faint">{is.date}</span>
                </div>
                <h3 className="card-title">{is.title}</h3>
                <p className="mt-1.5 text-[12.75px] leading-[1.9] text-body">{is.text}</p>
                {/* PDF files are attached in milestone 3 */}
                <button
                  type="button"
                  disabled
                  className="btn-more mt-auto w-fit translate-y-1 disabled:opacity-60"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  {mahdaviat.downloadLabel}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
