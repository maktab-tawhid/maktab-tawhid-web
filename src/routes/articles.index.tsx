import { createFileRoute } from "@tanstack/react-router"
import { ArrowLeft, Quote, Search } from "lucide-react"
import { useState } from "react"

import { CitationModal } from "@/components/patterns/citation-modal"
import { PageHero } from "@/components/patterns/page-hero"
import { type Article, articles } from "@/modules/content"

export const Route = createFileRoute("/articles/")({
  head: () => ({ meta: [{ title: articles.documentTitle }] }),
  component: ArticlesPage,
})

function ArticlesPage() {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const [cite, setCite] = useState<Article | null>(null)

  const featured = articles.items.find((a) => a.id === articles.featuredId) ?? articles.items[0]
  const q = query.trim()
  const list = articles.items.filter(
    (a) =>
      (filter === "all" || a.category === filter) &&
      (!q ||
        a.title.includes(q) ||
        a.author.includes(q) ||
        a.abstract.includes(q) ||
        (a.keywords ?? []).some((k) => k.includes(q))),
  )

  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label: articles.breadcrumb }]}
        title={articles.title}
        watermark="پژوهش"
      />

      {/* Featured research (hidden when there are no articles yet) */}
      {featured ? (
        <section className="container-site section-gap">
          <article className="panel p-8 max-sm:p-5">
            <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-faint">
              <span className="chip mb-0">{articles.featuredLabel}</span>
              <span>تاریخ انتشار: {featured.date}</span>
              <span aria-hidden="true">•</span>
              <span>دپارتمان: {featured.department}</span>
            </div>
            <h2 className="mt-3 text-section">{featured.title}</h2>
            <p className="text-[13px] text-accent-ink">
              {articles.authorPrefix}
              {featured.author}
            </p>
            <h3 className="mt-5 text-[14px]" dir="auto">
              {articles.abstractLabel}
            </h3>
            <p className="mt-1 rounded-s bg-tint-sand p-4 leading-[2.1] text-body">
              {featured.abstract}
            </p>
            {featured.keywords ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-bold">{articles.keywordsLabel}</span>
                {featured.keywords.map((k) => (
                  <span
                    key={k}
                    className="rounded-pill border border-line bg-surface px-3 py-0.5 text-[12.5px] text-body"
                  >
                    {k}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={`/articles/${featured.id}`} className="btn-solid h-[46px] px-5">
                {articles.readFull}
              </a>
              <button
                type="button"
                className="btn-cta cursor-pointer bg-transparent"
                onClick={() => setCite(featured)}
              >
                <Quote className="size-4" aria-hidden="true" />
                {articles.citeFeatured}
              </button>
            </div>
          </article>
        </section>
      ) : null}

      {/* Archive */}
      <section className="container-site section-gap">
        <div className="tools">
          <label className="search-field">
            <Search className="size-[18px] shrink-0" aria-hidden="true" />
            <span className="sr-only">{articles.searchPlaceholder}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={articles.searchPlaceholder}
            />
          </label>
        </div>
        <fieldset className="m-0 min-w-0 border-0 p-0 tabs mt-5 mb-6" aria-label="دپارتمان‌ها">
          {articles.filters.map((f) => (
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
          {list.map((a) => (
            <article key={a.id} className="pa-card">
              <div className="card-body">
                <div className="flex items-center justify-between gap-2">
                  <span className="card-cat">{a.department}</span>
                  <span className="text-[12px] text-faint">{a.date}</span>
                </div>
                <h3 className="card-title">
                  <a href={`/articles/${a.id}`} className="hover:text-accent-ink">
                    {a.title}
                  </a>
                </h3>
                <p className="card-lead line-clamp-3">{a.abstract}</p>
                <span className="card-meta">
                  {articles.authorPrefix}
                  {a.author}
                </span>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                  <button
                    type="button"
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-bold text-body hover:text-accent-ink"
                    onClick={() => setCite(a)}
                  >
                    <Quote className="size-3.5" aria-hidden="true" />
                    {articles.cite}
                  </button>
                  <a
                    href={`/articles/${a.id}`}
                    className="inline-flex items-center gap-1 text-[12.5px] font-bold text-accent-ink"
                  >
                    {articles.read.replace(" ←", "")}
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <CitationModal article={cite} onClose={() => setCite(null)} />
    </>
  )
}
