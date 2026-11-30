import { createFileRoute } from "@tanstack/react-router"
import { ArrowLeft, Lock, Quote, Search } from "lucide-react"
import { useState } from "react"

import { CitationModal } from "@/components/patterns/citation-modal"
import { PageHero } from "@/components/patterns/page-hero"
import { toFaDigits } from "@/lib/format"
import { type Article, articles, articleTopicLabels } from "@/modules/content"
import { type ArticleCard, getArticlesPage } from "@/modules/content/articles.functions"

export const Route = createFileRoute("/articles/")({
  head: () => ({ meta: [{ title: articles.documentTitle }] }),
  loader: () => getArticlesPage({ data: {} }),
  component: ArticlesPage,
})

type Citable = Pick<Article, "author" | "title" | "date">
const citable = (a: ArticleCard): Citable => ({
  author: a.author,
  title: a.title,
  date: a.dateLabel,
})

function ArticlesPage() {
  const { articles: all, hiddenMembersOnly } = Route.useLoaderData()
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const [cite, setCite] = useState<Citable | null>(null)

  const featured = all.find((a) => a.featured) ?? all[0]
  const q = query.trim()
  const list = all.filter(
    (a) =>
      (filter === "all" || a.topic === filter) &&
      (!q ||
        a.title.includes(q) ||
        a.author.includes(q) ||
        a.abstract.includes(q) ||
        a.keywords.some((k) => k.includes(q))),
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
              <span>تاریخ انتشار: {featured.dateLabel}</span>
              <span aria-hidden="true">•</span>
              <span>دپارتمان: {articleTopicLabels[featured.topic]}</span>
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
            {featured.keywords.length ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-bold">{articles.keywordsLabel}</span>
                {featured.keywords.map((k, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: admin-entered lines may repeat; order is fixed
                    key={i}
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
                onClick={() => setCite(citable(featured))}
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
        {hiddenMembersOnly > 0 ? (
          <p className="mt-5 flex flex-wrap items-center gap-2 rounded-s border border-line bg-surface px-4 py-3 text-[13px] text-body">
            <Lock className="size-4 shrink-0 text-accent-ink" aria-hidden="true" />
            {toFaDigits(hiddenMembersOnly)} مقاله ویژهٔ اعضای ثبت‌نام‌شده است.
            <a
              href={`/auth?redirect=${encodeURIComponent("/articles")}`}
              className="font-bold text-accent-ink hover:underline"
            >
              ورود / ثبت‌نام
            </a>
          </p>
        ) : null}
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
                  <span className="card-cat">{articleTopicLabels[a.topic]}</span>
                  <span className="text-[12px] text-faint">{a.dateLabel}</span>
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
                    onClick={() => setCite(citable(a))}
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
