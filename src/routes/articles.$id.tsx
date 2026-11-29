import { createFileRoute, notFound } from "@tanstack/react-router"
import { Download, Quote } from "lucide-react"
import { useState } from "react"

import { CitationModal } from "@/components/patterns/citation-modal"
import { PageHero } from "@/components/patterns/page-hero"
import { Input, Textarea } from "@/components/ui/input"
import { articles } from "@/modules/content"

export const Route = createFileRoute("/articles/$id")({
  loader: ({ params }) => {
    const article = articles.items.find((a) => String(a.id) === params.id)
    if (!article) throw notFound()
    return article
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.title} | مکتب توحید` : articles.documentTitle }],
  }),
  component: ArticlePage,
})

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n)}...` : s
}

function ArticlePage() {
  const a = Route.useLoaderData()
  const d = articles.detail
  const [cite, setCite] = useState(false)

  return (
    <>
      <PageHero
        breadcrumb={[
          { href: "/", label: "صفحه اصلی" },
          { href: "/articles", label: d.breadcrumb },
          { label: truncate(a.title, 40) },
        ]}
        kicker={a.department}
        title={a.title}
        watermark="پژوهش"
      >
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-white/70">
          <span>
            {d.authorPrefix}
            {a.author}
          </span>
          <span aria-hidden="true">•</span>
          <span>
            {d.datePrefix}
            {a.date}
          </span>
          <span aria-hidden="true">•</span>
          <span>
            {d.viewsPrefix}
            {a.views}
            {d.viewsSuffix}
          </span>
        </p>
      </PageHero>

      <div className="container-site section-gap grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <article className="panel p-8 max-sm:p-5">
            <h2 className="text-[15px]" dir="auto">
              {d.abstractLabel}
            </h2>
            <p className="mt-2 rounded-s bg-tint-sand p-4 leading-[2.1] text-body">{a.abstract}</p>
            <div className="prose-read mt-6 max-w-none">
              <p>{a.body}</p>
            </div>
          </article>

          {/* Comments */}
          <section className="panel mt-6 p-8 max-sm:p-5">
            <h3 className="text-[17px]">{d.commentsTitle}</h3>
            <ul className="mt-4 flex flex-col gap-4">
              {d.comments.map((c) => (
                <li key={c.name} className="flex gap-3 rounded-card bg-paper p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-[13px] font-bold text-accent-ink">
                    {c.initials}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-bold">
                      {c.name}{" "}
                      <span className="ms-2 text-[12px] font-normal text-faint">{c.when}</span>
                    </p>
                    <p className="mt-1 text-[13.5px] leading-[2] text-body">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <form className="mt-6 grid gap-3 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
              <h4 className="text-[14.5px] sm:col-span-2">{d.commentFormTitle}</h4>
              <Input aria-label={d.commentFields.name} placeholder={d.commentFields.name} />
              <Input
                aria-label={d.commentFields.email}
                placeholder={d.commentFields.email}
                type="email"
              />
              <Textarea
                aria-label={d.commentFields.message}
                placeholder={d.commentFields.message}
                className="sm:col-span-2"
              />
              <div className="sm:col-span-2">
                <button type="submit" className="btn-solid h-11 px-6">
                  {d.commentSubmit}
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="panel p-5">
            <h4 className="text-[15px]">{a.author}</h4>
            <p className="text-[12.5px] text-faint">{d.authorRole}</p>
          </div>
          <div className="panel flex flex-col gap-3 p-5">
            <h4 className="text-[15px]">{d.downloadTitle}</h4>
            {/* PDF files are attached in milestone 3 */}
            <button
              type="button"
              disabled
              className="btn-solid h-11 justify-center disabled:opacity-60"
            >
              <Download className="size-4" aria-hidden="true" />
              {d.downloadLabel}
            </button>
            <button
              type="button"
              className="btn-cta cursor-pointer justify-center bg-transparent"
              onClick={() => setCite(true)}
            >
              <Quote className="size-4" aria-hidden="true" />
              {d.citeLabel}
            </button>
          </div>
        </aside>
      </div>

      <CitationModal article={cite ? a : null} onClose={() => setCite(false)} short />
    </>
  )
}
