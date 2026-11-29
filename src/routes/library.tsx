import { createFileRoute } from "@tanstack/react-router"
import { Download, Search } from "lucide-react"
import { useState } from "react"

import { Modal } from "@/components/patterns/modal"
import { PageHero } from "@/components/patterns/page-hero"
import { bookCover, bookDownload, library } from "@/modules/content"

export const Route = createFileRoute("/library")({
  head: () => ({ meta: [{ title: library.documentTitle }] }),
  component: LibraryPage,
})

type Book = (typeof library.books)[number]

function LibraryPage() {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const [open, setOpen] = useState<Book | null>(null)

  const featured = library.books.find((b) => b.id === library.featured.bookId) ?? library.books[0]
  const q = query.trim()
  const books = library.books.filter(
    (b) =>
      (filter === "all" || b.category === filter) &&
      (!q || b.title.includes(q) || b.author.includes(q)),
  )

  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label: library.breadcrumb }]}
        title={library.title}
        watermark="کتابخانه"
      />

      {/* Featured book */}
      <section className="container-site section-gap">
        <div className="panel grid gap-8 p-8 md:grid-cols-[220px_1fr] max-sm:p-5">
          <img
            src={bookCover(featured.id)}
            alt={featured.title}
            className="aspect-[2/3] w-full max-w-[220px] rounded-[6px_12px_12px_6px] object-cover shadow-up"
          />
          <div>
            <span className="chip">{library.featured.label}</span>
            <p className="text-[12.5px] text-faint">
              {library.authorPrefix}
              {featured.author}
            </p>
            <h2 className="mt-1 text-section">{featured.title}</h2>
            <p className="text-[13px] text-accent-ink">{library.featured.department}</p>
            <p className="mt-3 leading-[2.1] text-body">{featured.summary}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={bookDownload(featured.id)} className="btn-solid h-[46px] px-5">
                <Download className="size-4" aria-hidden="true" />
                {library.featured.download}
              </a>
              <button
                type="button"
                className="btn-cta cursor-pointer bg-transparent"
                onClick={() => setOpen(featured)}
              >
                {library.featured.summary}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Catalogue */}
      <section className="container-site section-gap">
        <div className="tools">
          <label className="search-field">
            <Search className="size-[18px] shrink-0" aria-hidden="true" />
            <span className="sr-only">{library.searchPlaceholder}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={library.searchPlaceholder}
            />
          </label>
        </div>
        <fieldset className="m-0 min-w-0 border-0 p-0 tabs mt-5 mb-6" aria-label="دسته‌بندی کتب">
          {library.filters.map((f) => (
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
          {books.map((b) => (
            <article key={b.id} className="pa-card flex-row">
              <img
                src={bookCover(b.id)}
                alt={b.title}
                loading="lazy"
                className="m-4 me-0 aspect-[2/3] w-24 shrink-0 self-start rounded-[4px_8px_8px_4px] bg-tint-blue object-cover shadow-card"
              />
              <div className="card-body">
                <h3 className="card-title mt-0">{b.title}</h3>
                <span className="card-meta mt-0">
                  {library.authorPrefix}
                  {b.author}
                </span>
                <p className="card-lead line-clamp-3">{b.summary}</p>
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
                  <button
                    type="button"
                    className="btn-more cursor-pointer py-1"
                    onClick={() => setOpen(b)}
                  >
                    {library.summaryButton}
                  </button>
                  <a
                    href={bookDownload(b.id)}
                    className="text-[12.5px] font-bold text-accent-ink hover:underline"
                  >
                    {library.downloadButton}
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        title={library.dialogTitle}
        closeLabel={library.dialogClose}
      >
        {open ? (
          <>
            <h4 className="text-[17px]">{open.title}</h4>
            <p className="mt-2 leading-[2.1] text-body">{open.summary}</p>
          </>
        ) : null}
      </Modal>
    </>
  )
}
